import { exec } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { WebSocket, WebSocketServer } from 'ws';
import {
  applyAction,
  createMatch,
  sanitizeEventsForPlayer,
  sanitizeStateForPlayer,
} from '../src/engine/engine';
import { FactionId, GameEvent, GameState, HeroGender } from '../src/engine/types';
import {
  ClientMessage,
  LobbyPlayerInfo,
  RoomSnapshot,
  ServerMessage,
} from '../src/shared/protocol';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = fs.existsSync(path.join(__dirname, 'index.html'))
  ? __dirname
  : path.resolve(__dirname, '../dist');
let activePort = Number(process.env.PORT ?? 3000);
const AUTO_OPEN = process.argv.includes('--open') || process.env.OPEN_BROWSER === '1';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

function detectLanIp(): string {
  if (process.env.HOST_IP) return process.env.HOST_IP;
  const interfaces = os.networkInterfaces();
  const candidates: string[] = [];

  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        candidates.push(info.address);
      }
    }
  }

  // Prefer standard private Wi-Fi LAN ranges (192.168.*, 10.*, 172.16-31.*)
  const preferred =
    candidates.find((ip) => ip.startsWith('192.168.')) ??
    candidates.find((ip) => ip.startsWith('10.')) ??
    candidates.find((ip) => /^172\.(1[6-9]|2\d|3[01])\./.test(ip)) ??
    candidates[0] ??
    'localhost';

  return preferred;
}

const LAN_IP = detectLanIp();
function getBaseLanUrl(): string {
  return `http://${LAN_IP}:${activePort}`;
}

interface RoomSeat {
  seat: 0 | 1;
  token: string;
  name: string;
  faction: FactionId;
  heroGender: HeroGender;
  ready: boolean;
  socket: WebSocket | null;
}

interface LanRoom {
  code: string;
  qrSvg: string;
  joinUrl: string;
  seats: [RoomSeat | null, RoomSeat | null];
  matchState: GameState | null;
  rematchVotes: [boolean, boolean];
  lastActivity: number;
}

const rooms = new Map<string, LanRoom>();
const socketMembership = new Map<WebSocket, { room: LanRoom; seat: 0 | 1 }>();

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function sendJson(ws: WebSocket | null, payload: ServerMessage): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload));
}

function makeRoomSnapshot(room: LanRoom, yourSeat: 0 | 1): RoomSnapshot {
  const toInfo = (s: RoomSeat | null): LobbyPlayerInfo | null =>
    s
      ? {
          seat: s.seat,
          name: s.name,
          faction: s.faction,
          heroGender: s.heroGender,
          ready: s.ready,
          connected: Boolean(s.socket && s.socket.readyState === WebSocket.OPEN),
        }
      : null;

  return {
    code: room.code,
    phase: room.matchState ? 'IN_MATCH' : 'LOBBY',
    lanUrl: getBaseLanUrl(),
    joinUrl: room.joinUrl,
    qrSvg: room.qrSvg,
    yourSeat,
    players: [toInfo(room.seats[0]), toInfo(room.seats[1])],
    rematchVotes: [...room.rematchVotes] as [boolean, boolean],
  };
}

function broadcastRoom(room: LanRoom): void {
  room.lastActivity = Date.now();
  for (const seat of room.seats) {
    if (seat?.socket) {
      sendJson(seat.socket, {
        type: 'ROOM_UPDATE',
        room: makeRoomSnapshot(room, seat.seat),
      });
    }
  }
}

function broadcastMatchState(room: LanRoom, events: GameEvent[]): void {
  if (!room.matchState) return;
  room.lastActivity = Date.now();
  for (const seat of room.seats) {
    if (seat?.socket) {
      sendJson(seat.socket, {
        type: 'MATCH_STATE',
        state: sanitizeStateForPlayer(room.matchState, seat.seat),
        events: sanitizeEventsForPlayer(events, seat.seat),
      });
    }
  }
}

function startRoomMatch(room: LanRoom): void {
  const s0 = room.seats[0];
  const s1 = room.seats[1];
  if (!s0 || !s1) return;

  room.rematchVotes = [false, false];
  const { state, events } = createMatch({
    matchId: `lan_${room.code}_${Date.now().toString(36)}`,
    players: [
      { name: s0.name, faction: s0.faction, heroGender: s0.heroGender },
      { name: s1.name, faction: s1.faction, heroGender: s1.heroGender },
    ],
  });
  room.matchState = state;
  broadcastRoom(room);
  broadcastMatchState(room, events);
}

// Cleanup idle rooms periodically (every 10 min, expire after 2h inactive)
setInterval(() => {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    const anyConnected = room.seats.some(
      (s) => s?.socket && s.socket.readyState === WebSocket.OPEN
    );
    if (!anyConnected && room.lastActivity < cutoff) {
      rooms.delete(code);
    }
  }
}, 10 * 60 * 1000).unref();

const httpServer = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (url.pathname === '/api/lan-info') {
    const qrSvg = await QRCode.toString(getBaseLanUrl(), {
      type: 'svg',
      margin: 1,
      color: { dark: '#111118', light: '#ffffff' },
    });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        lanIp: LAN_IP,
        port: activePort,
        lanUrl: getBaseLanUrl(),
        qrSvg,
      })
    );
    return;
  }

  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, lanUrl: getBaseLanUrl() }));
    return;
  }

  // Serve built static assets from dist/
  if (fs.existsSync(DIST_DIR)) {
    const requestedPath = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    let filePath = path.join(DIST_DIR, requestedPath === '/' ? 'index.html' : requestedPath);

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      // SPA fallback (supports /join/XXXX direct QR scans!)
      filePath = path.join(DIST_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
    });
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(
    `Prismhearth LAN server running on ${getBaseLanUrl()}.\nRun "npm run build" to serve the web app from this port, or use "npm run dev" for Vite dev mode.`
  );
});

const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

wss.on('connection', (ws) => {
  ws.on('message', async (raw) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString()) as ClientMessage;
    } catch {
      sendJson(ws, { type: 'ERROR', message: 'Malformed message.' });
      return;
    }

    try {
      if (msg.type === 'CREATE_ROOM') {
        detachSocket(ws);
        const code = generateRoomCode();
        const joinUrl = `${getBaseLanUrl()}/join/${code}`;
        const qrSvg = await QRCode.toString(joinUrl, {
          type: 'svg',
          margin: 1,
          color: { dark: '#12101a', light: '#ffffff' },
        });
        const hostSeat: RoomSeat = {
          seat: 0,
          token: msg.playerToken,
          name: msg.name.trim().slice(0, 18) || 'Player 1',
          faction: msg.faction,
          heroGender: msg.heroGender,
          ready: false,
          socket: ws,
        };
        const room: LanRoom = {
          code,
          qrSvg,
          joinUrl,
          seats: [hostSeat, null],
          matchState: null,
          rematchVotes: [false, false],
          lastActivity: Date.now(),
        };
        rooms.set(code, room);
        socketMembership.set(ws, { room, seat: 0 });
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'JOIN_ROOM') {
        const code = msg.code.trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'ERROR', message: `Room "${code}" was not found on this LAN.` });
          return;
        }
        detachSocket(ws);

        // Reconnect existing seat if token matches (handles phone sleep / browser refresh!)
        const existingSeat = room.seats.find((s) => s?.token === msg.playerToken);
        if (existingSeat) {
          if (existingSeat.socket && existingSeat.socket !== ws) {
            socketMembership.delete(existingSeat.socket);
          }
          existingSeat.socket = ws;
          socketMembership.set(ws, { room, seat: existingSeat.seat });
          broadcastRoom(room);
          if (room.matchState) {
            sendJson(ws, {
              type: 'MATCH_STATE',
              state: sanitizeStateForPlayer(room.matchState, existingSeat.seat),
              events: [],
            });
          }
          return;
        }

        // Assign open seat
        const openIndex: 0 | 1 | null =
          room.seats[0] === null ? 0 : room.seats[1] === null ? 1 : null;
        if (openIndex === null) {
          sendJson(ws, { type: 'ERROR', message: `Room "${code}" is already full.` });
          return;
        }

        const newSeat: RoomSeat = {
          seat: openIndex,
          token: msg.playerToken,
          name: msg.name.trim().slice(0, 18) || `Player ${openIndex + 1}`,
          faction: msg.faction,
          heroGender: msg.heroGender,
          ready: false,
          socket: ws,
        };
        room.seats[openIndex] = newSeat;
        socketMembership.set(ws, { room, seat: openIndex });
        broadcastRoom(room);
        return;
      }

      const member = socketMembership.get(ws);
      if (!member) {
        sendJson(ws, { type: 'ERROR', message: 'You are not in an active LAN room.' });
        return;
      }
      const { room, seat: seatIndex } = member;
      const seat = room.seats[seatIndex];
      if (!seat) return;

      if (msg.type === 'UPDATE_LOADOUT') {
        if (room.matchState) return;
        if (msg.name !== undefined) seat.name = msg.name.trim().slice(0, 18) || seat.name;
        if (msg.faction !== undefined) {
          seat.faction = msg.faction;
          seat.ready = false;
        }
        if (msg.heroGender !== undefined) seat.heroGender = msg.heroGender;
        if (msg.ready !== undefined) seat.ready = msg.ready;

        broadcastRoom(room);

        if (room.seats[0]?.ready && room.seats[1]?.ready) {
          startRoomMatch(room);
        }
        return;
      }

      if (msg.type === 'GAME_ACTION') {
        if (!room.matchState) {
          sendJson(ws, { type: 'ERROR', message: 'Match has not started.' });
          return;
        }
        // Strictly enforce player identity matches their assigned seat
        const enforcedAction = { ...msg.action, player: seatIndex };
        const result = applyAction(room.matchState, enforcedAction);
        room.matchState = result.state;
        broadcastMatchState(room, result.events);
        return;
      }

      if (msg.type === 'REQUEST_REMATCH') {
        if (!room.matchState || room.matchState.phase !== 'GAME_OVER') return;
        room.rematchVotes[seatIndex] = true;
        broadcastRoom(room);
        if (room.rematchVotes[0] && room.rematchVotes[1]) {
          startRoomMatch(room);
        }
        return;
      }

      if (msg.type === 'RETURN_TO_LOBBY') {
        room.matchState = null;
        room.rematchVotes = [false, false];
        if (room.seats[0]) room.seats[0].ready = false;
        if (room.seats[1]) room.seats[1].ready = false;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'LEAVE_ROOM') {
        detachSocket(ws, true);
        return;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Action rejected';
      sendJson(ws, { type: 'ERROR', message });
    }
  });

  ws.on('close', () => {
    detachSocket(ws, false);
  });
});

function detachSocket(ws: WebSocket, permanent = false): void {
  const member = socketMembership.get(ws);
  if (!member) return;
  socketMembership.delete(ws);
  const { room, seat: seatIdx } = member;
  const seat = room.seats[seatIdx];
  if (seat && seat.socket === ws) {
    seat.socket = null;
    if (permanent && !room.matchState) {
      room.seats[seatIdx] = null;
      if (!room.seats[0] && !room.seats[1]) {
        rooms.delete(room.code);
        return;
      }
    }
    broadcastRoom(room);
  }
}

function openBrowserUrl(url: string): void {
  const cmd =
    process.platform === 'darwin'
      ? `open "${url}"`
      : process.platform === 'win32'
        ? `cmd /c start "" "${url}"`
        : `xdg-open "${url}"`;
  exec(cmd, () => {
    // Ignore errors on headless environments
  });
}

let portAttempts = 0;
httpServer.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE' && portAttempts < 20) {
    portAttempts += 1;
    activePort += 1;
    httpServer.listen(activePort, '0.0.0.0');
    return;
  }
  console.error('Failed to start Prismhearth server:', err);
  process.exit(1);
});

httpServer.listen(activePort, '0.0.0.0', () => {
  const localUrl = `http://localhost:${activePort}`;
  console.log(`\n✨ Prismhearth LAN Server ready!`);
  console.log(`   Local:   ${localUrl}`);
  console.log(`   LAN URL: ${getBaseLanUrl()}  (Scan QR in-app from phones on the same Wi-Fi)\n`);
  console.log(`   Keep this window open while playing. Press Ctrl+C to stop.\n`);
  if (AUTO_OPEN) {
    openBrowserUrl(localUrl);
  }
});
