import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { chooseAIMulligan, chooseAINextAction } from '../engine/ai';
import { FACTIONS, FACTION_LIST } from '../engine/cards';
import {
  applyAction,
  createMatch,
  sanitizeEventsForPlayer,
  sanitizeStateForPlayer,
} from '../engine/engine';
import {
  FactionId,
  GameAction,
  GameEvent,
  GameState,
  HeroGender,
  SanitizedGameState,
} from '../engine/types';
import { ClientMessage, RoomSnapshot, ServerMessage } from '../shared/protocol';
import { GalleryView } from './components/GalleryView';
import { LanLobby } from './components/LanLobby';
import { MatchArena } from './components/MatchArena';
import { SinglePlayerConfig, SinglePlayerSetup } from './components/SinglePlayerSetup';

type Screen = 'HOME' | 'SP_SETUP' | 'SP_MATCH' | 'LAN_LOBBY' | 'LAN_MATCH' | 'GALLERY';

function getOrCreatePlayerToken(): string {
  const key = 'prismhearth_player_token';
  let tok = window.localStorage.getItem(key);
  if (!tok) {
    tok = `tok_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, tok);
  }
  return tok;
}

function getInitialJoinCodeFromPath(): string {
  const m = window.location.pathname.match(/^\/join\/([A-Za-z0-9]{3,8})/i);
  return m ? m[1].toUpperCase() : '';
}

export const App: React.FC = () => {
  const initialUrlCode = getInitialJoinCodeFromPath();
  const [screen, setScreen] = useState<Screen>(initialUrlCode ? 'LAN_LOBBY' : 'HOME');
  const [muted, setMuted] = useState(() => sfx.isMuted());

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [screen]);

  // ---------------- Single-Player State ----------------
  const [spConfig, setSpConfig] = useState<SinglePlayerConfig>({
    playerName: 'You',
    playerFaction: 'witches',
    playerHeroGender: 'female',
    aiFaction: 'cyberpunk',
    aiHeroGender: 'male',
    difficulty: 'medium',
  });
  const [spState, setSpState] = useState<GameState | null>(null);
  const [spEvents, setSpEvents] = useState<GameEvent[]>([]);
  const [spEventBatch, setSpEventBatch] = useState(0);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isArenaModalOpen, setIsArenaModalOpen] = useState(false);

  // ---------------- LAN Multiplayer State ----------------
  const playerTokenRef = useRef<string>(getOrCreatePlayerToken());
  const wsRef = useRef<WebSocket | null>(null);
  const pendingAutoJoinRef = useRef<string>(
    initialUrlCode || window.sessionStorage.getItem('prismhearth_lan_code') || ''
  );
  const [wsConnected, setWsConnected] = useState(false);
  const [lanError, setLanError] = useState<string | null>(null);
  const [lanName, setLanName] = useState(
    () => window.localStorage.getItem('prismhearth_lan_name') || 'Player'
  );
  const [lanFaction, setLanFaction] = useState<FactionId>('princesses');
  const [lanGender, setLanGender] = useState<HeroGender>('female');
  const [lanRoom, setLanRoom] = useState<RoomSnapshot | null>(null);
  const [lanMatchState, setLanMatchState] = useState<SanitizedGameState | null>(null);
  const [lanEvents, setLanEvents] = useState<GameEvent[]>([]);
  const [lanEventBatch, setLanEventBatch] = useState(0);

  // =========================================================================
  // SINGLE-PLAYER ENGINE RUNNER
  // =========================================================================
  const startSinglePlayerMatch = useCallback(() => {
    const { state, events } = createMatch({
      players: [
        {
          name: spConfig.playerName.trim() || 'You',
          faction: spConfig.playerFaction,
          heroGender: spConfig.playerHeroGender,
        },
        {
          name: `AI (${spConfig.difficulty[0].toUpperCase()}${spConfig.difficulty.slice(1)})`,
          faction: spConfig.aiFaction,
          heroGender: spConfig.aiHeroGender,
        },
      ],
    });
    // AI immediately picks its mulligan quietly behind the scenes
    const aiMulliganUids = chooseAIMulligan(state, 1, spConfig.difficulty);
    const afterAi = applyAction(state, {
      type: 'MULLIGAN',
      player: 1,
      replaceUids: aiMulliganUids,
    });
    setSpState(afterAi.state);
    setSpEvents([...events, ...afterAi.events]);
    setSpEventBatch((n) => n + 1);
    setScreen('SP_MATCH');
  }, [spConfig]);

  const handleSinglePlayerAction = useCallback((action: GameAction) => {
    setSpState((prev) => {
      if (!prev) return prev;
      try {
        const res = applyAction(prev, action);
        setSpEvents(sanitizeEventsForPlayer(res.events, 0));
        setSpEventBatch((n) => n + 1);
        return res.state;
      } catch (err) {
        console.warn('Action error:', err);
        return prev;
      }
    });
  }, []);

  // Animated, readable AI turn pacing (pauses while click-to-dismiss Secret popup is open!)
  useEffect(() => {
    if (screen !== 'SP_MATCH' || !spState) return;
    if (spState.phase !== 'PLAYING' || spState.activePlayer !== 1) {
      setIsAiThinking(false);
      return;
    }
    if (isArenaModalOpen) {
      return;
    }

    setIsAiThinking(true);
    const timer = window.setTimeout(() => {
      const nextAction = chooseAINextAction(spState, 1, spConfig.difficulty);
      const res = applyAction(spState, nextAction);
      setSpState(res.state);
      setSpEvents(sanitizeEventsForPlayer(res.events, 0));
      setSpEventBatch((n) => n + 1);
    }, 1150);

    return () => window.clearTimeout(timer);
  }, [screen, spState, spConfig.difficulty, isArenaModalOpen]);

  // =========================================================================
  // OFFLINE LAN WEBSOCKET CONNECTION & AUTO-RECONNECT
  // =========================================================================
  const sendWs = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    if (screen !== 'LAN_LOBBY' && screen !== 'LAN_MATCH') return;

    let cancelled = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setWsConnected(true);
        setLanError(null);
        // Auto-join from QR URL or auto-reconnect after phone screen lock / refresh!
        const savedCode = pendingAutoJoinRef.current;
        if (savedCode) {
          ws.send(
            JSON.stringify({
              type: 'JOIN_ROOM',
              code: savedCode,
              playerToken: playerTokenRef.current,
              name: window.localStorage.getItem('prismhearth_lan_name') || 'Player',
              faction: lanFaction,
              heroGender: lanGender,
            } satisfies ClientMessage)
          );
        }
      };

      ws.onmessage = (ev) => {
        if (cancelled) return;
        let msg: ServerMessage;
        try {
          msg = JSON.parse(String(ev.data)) as ServerMessage;
        } catch {
          return;
        }
        if (msg.type === 'ERROR') {
          setLanError(msg.message);
          if (msg.message.includes('not found')) {
            pendingAutoJoinRef.current = '';
            window.sessionStorage.removeItem('prismhearth_lan_code');
          }
          return;
        }
        if (msg.type === 'ROOM_UPDATE') {
          setLanError(null);
          setLanRoom(msg.room);
          pendingAutoJoinRef.current = msg.room.code;
          window.sessionStorage.setItem('prismhearth_lan_code', msg.room.code);
          const mySeat = msg.room.players[msg.room.yourSeat];
          if (mySeat) {
            setLanFaction(mySeat.faction);
            setLanGender(mySeat.heroGender);
          }
          if (msg.room.phase === 'LOBBY') {
            setLanMatchState(null);
            setScreen('LAN_LOBBY');
          }
          return;
        }
        if (msg.type === 'MATCH_STATE') {
          setLanMatchState(msg.state);
          setLanEvents(msg.events);
          setLanEventBatch((n) => n + 1);
          setScreen('LAN_MATCH');
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connect, 1400);
      };
    };

    connect();
    return () => {
      cancelled = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [screen === 'LAN_LOBBY' || screen === 'LAN_MATCH']);

  const handleLanNameChange = (name: string) => {
    setLanName(name);
    window.localStorage.setItem('prismhearth_lan_name', name);
    if (lanRoom) {
      sendWs({ type: 'UPDATE_LOADOUT', name });
    }
  };

  const handleLanFactionChange = (f: FactionId) => {
    setLanFaction(f);
    if (lanRoom) {
      sendWs({ type: 'UPDATE_LOADOUT', faction: f });
    }
  };

  const handleLanGenderChange = (g: HeroGender) => {
    setLanGender(g);
    if (lanRoom) {
      sendWs({ type: 'UPDATE_LOADOUT', heroGender: g });
    }
  };

  const handleCreateLanRoom = () => {
    setLanError(null);
    sendWs({
      type: 'CREATE_ROOM',
      playerToken: playerTokenRef.current,
      name: lanName.trim() || 'Player 1',
      faction: lanFaction,
      heroGender: lanGender,
    });
  };

  const handleJoinLanRoom = (code: string) => {
    setLanError(null);
    sendWs({
      type: 'JOIN_ROOM',
      code,
      playerToken: playerTokenRef.current,
      name: lanName.trim() || 'Player 2',
      faction: lanFaction,
      heroGender: lanGender,
    });
  };

  const handleLeaveLanRoom = () => {
    sendWs({ type: 'LEAVE_ROOM' });
    setLanRoom(null);
    setLanMatchState(null);
    pendingAutoJoinRef.current = '';
    window.sessionStorage.removeItem('prismhearth_lan_code');
    if (window.location.pathname.startsWith('/join/')) {
      window.history.replaceState({}, '', '/');
    }
  };

  // =========================================================================
  // RENDER ACTIVE SCREEN
  // =========================================================================
  if (screen === 'SP_MATCH' && spState) {
    return (
      <MatchArena
        state={sanitizeStateForPlayer(spState, 0)}
        latestEvents={spEvents}
        eventBatchId={spEventBatch}
        isAiThinking={isAiThinking}
        onBlockingModalChange={setIsArenaModalOpen}
        onAction={handleSinglePlayerAction}
        onRematch={startSinglePlayerMatch}
        onSwapDecks={() => setScreen('SP_SETUP')}
        onExit={() => setScreen('HOME')}
      />
    );
  }

  if (screen === 'LAN_MATCH' && lanMatchState && lanRoom) {
    const oppSeat = lanRoom.players[lanRoom.yourSeat === 0 ? 1 : 0];
    const myVote = lanRoom.rematchVotes[lanRoom.yourSeat];
    const oppVote = lanRoom.rematchVotes[lanRoom.yourSeat === 0 ? 1 : 0];
    const rematchStatusText =
      myVote && !oppVote
        ? 'Rematch requested — waiting for opponent…'
        : !myVote && oppVote
          ? `${oppSeat?.name ?? 'Opponent'} wants a rematch!`
          : undefined;

    return (
      <MatchArena
        state={lanMatchState}
        latestEvents={lanEvents}
        eventBatchId={lanEventBatch}
        opponentConnected={Boolean(oppSeat?.connected)}
        rematchStatusText={rematchStatusText}
        onAction={(action) => sendWs({ type: 'GAME_ACTION', action })}
        onRematch={() => sendWs({ type: 'REQUEST_REMATCH' })}
        onSwapDecks={() => sendWs({ type: 'RETURN_TO_LOBBY' })}
        onExit={() => {
          handleLeaveLanRoom();
          setScreen('HOME');
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <button
          type="button"
          className="brand-mark"
          onClick={() => {
            sfx.click();
            setScreen('HOME');
          }}
        >
          <span className="brand-gem" />
          <span>Prismhearth</span>
        </button>

        <nav className="nav-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              sfx.click();
              setScreen('GALLERY');
            }}
          >
            Card Gallery
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setMuted(sfx.toggleMute())}
          >
            {muted ? '🔇 Muted' : '🔊 SFX'}
          </button>
        </nav>
      </header>

      {screen === 'HOME' && (
        <main className="home-container">
          <section className="hero-banner">
            <div className="hero-copy">
              <h1>Four Worlds Collide on One Tabletop</h1>
              <p>
                A brisk, Hearthstone-inspired tactical card battler built for offline play and
                instant Wi-Fi LAN duels. Pick your themed deck, choose a female or male Hero,
                lay hidden Secrets, and clash on a split-theme battlefield.
              </p>
              <div className="hero-cta-row">
                <button
                  id="btn-play-ai"
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => {
                    sfx.click();
                    setScreen('SP_SETUP');
                  }}
                >
                  ⚔ Play vs AI
                </button>
                <button
                  id="btn-play-lan"
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={() => {
                    sfx.click();
                    setScreen('LAN_LOBBY');
                  }}
                >
                  📡 Host / Join LAN (QR)
                </button>
                <button
                  id="btn-open-gallery"
                  type="button"
                  className="btn btn-ghost btn-lg"
                  onClick={() => {
                    sfx.click();
                    setScreen('GALLERY');
                  }}
                >
                  Deck Inspector
                </button>
              </div>
            </div>

            <div className="hero-portrait-fan">
              <div className="hero-showcase-tile">
                <img src={FACTIONS.witches.heroes.female.art} alt="Seraphina" />
                <div className="hero-showcase-label">Moonbloom Coven</div>
              </div>
              <div className="hero-showcase-tile">
                <img src={FACTIONS.princesses.heroes.female.art} alt="Aurelia" />
                <div className="hero-showcase-label">Petalcrown Court</div>
              </div>
              <div className="hero-showcase-tile">
                <img src={FACTIONS.cyberpunk.heroes.male.art} alt="Kairo" />
                <div className="hero-showcase-label">Neon Syndicate</div>
              </div>
              <div className="hero-showcase-tile">
                <img src={FACTIONS.scifi.heroes.female.art} alt="Commander Lyra" />
                <div className="hero-showcase-label">Aegis Vanguard</div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="home-section-title">The 4 Playable Realms</h2>
            <div className="faction-overview-grid">
              {FACTION_LIST.map((f) => (
                <article key={f.id} className="faction-overview-card">
                  <div className="faction-overview-banner">
                    <img className="arena-preview" src={f.arenaArt} alt={f.name} />
                    <div className="faction-dual-avatars">
                      <img src={f.heroes.female.art} alt={f.heroes.female.name} />
                      <img src={f.heroes.male.art} alt={f.heroes.male.name} />
                    </div>
                  </div>
                  <div className="faction-overview-body">
                    <h3>{f.name}</h3>
                    <p>{f.tagline}</p>
                    <div className="faction-power-line">
                      Hero Power: {f.heroPower.name} — {f.heroPower.description}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </main>
      )}

      {screen === 'SP_SETUP' && (
        <SinglePlayerSetup
          config={spConfig}
          onChange={setSpConfig}
          onStartMatch={startSinglePlayerMatch}
          onBack={() => setScreen('HOME')}
        />
      )}

      {screen === 'LAN_LOBBY' && (
        <LanLobby
          room={lanRoom}
          wsConnected={wsConnected}
          errorMsg={lanError}
          playerName={lanName}
          faction={lanFaction}
          heroGender={lanGender}
          initialJoinCode={initialUrlCode}
          onChangeName={handleLanNameChange}
          onChangeFaction={handleLanFactionChange}
          onChangeHeroGender={handleLanGenderChange}
          onCreateRoom={handleCreateLanRoom}
          onJoinRoom={handleJoinLanRoom}
          onToggleReady={() => {
            if (!lanRoom) return;
            const currentReady = Boolean(lanRoom.players[lanRoom.yourSeat]?.ready);
            sendWs({ type: 'UPDATE_LOADOUT', ready: !currentReady });
          }}
          onLeaveRoom={handleLeaveLanRoom}
          onBack={() => setScreen('HOME')}
        />
      )}

      {screen === 'GALLERY' && <GalleryView onBack={() => setScreen('HOME')} />}
    </div>
  );
};
