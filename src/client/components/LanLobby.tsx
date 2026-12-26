import React, { useState } from 'react';
import { sfx } from '../../audio/sfx';
import { FACTIONS } from '../../engine/cards';
import { FactionId, HeroGender } from '../../engine/types';
import { RoomSnapshot } from '../../shared/protocol';
import { DeckHeroPicker } from './DeckHeroPicker';

interface LanLobbyProps {
  room: RoomSnapshot | null;
  wsConnected: boolean;
  errorMsg: string | null;
  playerName: string;
  faction: FactionId;
  heroGender: HeroGender;
  initialJoinCode?: string;
  onChangeName: (name: string) => void;
  onChangeFaction: (f: FactionId) => void;
  onChangeHeroGender: (g: HeroGender) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onToggleReady: () => void;
  onLeaveRoom: () => void;
  onBack: () => void;
}

export const LanLobby: React.FC<LanLobbyProps> = ({
  room,
  wsConnected,
  errorMsg,
  playerName,
  faction,
  heroGender,
  initialJoinCode = '',
  onChangeName,
  onChangeFaction,
  onChangeHeroGender,
  onCreateRoom,
  onJoinRoom,
  onToggleReady,
  onLeaveRoom,
  onBack,
}) => {
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [copied, setCopied] = useState(false);

  const mySeat = room ? room.players[room.yourSeat] : null;

  const copyJoinUrl = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.joinUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable on non-HTTPS LAN origins
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Local LAN 2-Player</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className={`status-badge ${wsConnected ? 'ready' : 'offline'}`}>
            {wsConnected ? 'LAN Server Online' : 'Connecting…'}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (room) onLeaveRoom();
              onBack();
            }}
          >
            ← Back
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'rgba(220, 38, 38, 0.2)',
            border: '1px solid rgba(252, 165, 165, 0.45)',
            color: '#fecaca',
            fontWeight: 600,
          }}
        >
          {errorMsg}
        </div>
      )}

      {!room ? (
        <div className="setup-grid">
          <div className="panel-card">
            <h2>Host a LAN Room</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Start a room on your Wi-Fi network. A scannable offline QR code and 4-letter code
              will appear immediately so a second player can join right from their phone browser.
            </p>
            <div>
              <label
                htmlFor="lan-name-input"
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                }}
              >
                Your Player Name
              </label>
              <input
                id="lan-name-input"
                className="text-input"
                maxLength={18}
                value={playerName}
                onChange={(e) => onChangeName(e.target.value)}
                placeholder="Player 1"
              />
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={!wsConnected}
              onClick={() => {
                sfx.click();
                onCreateRoom();
              }}
            >
              📡 Host LAN Match (Generate QR)
            </button>
          </div>

          <div className="panel-card">
            <h2>Join Existing Room</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Already have a 4-letter room code from the host? Enter it below to jump straight
              into Deck & Hero selection.
            </p>
            <input
              className="text-input"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter 4-letter code (e.g. STAR)"
              style={{
                textTransform: 'uppercase',
                letterSpacing: '0.18em',
                fontWeight: 700,
                fontSize: '1.1rem',
              }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              disabled={!wsConnected || joinCode.trim().length < 3}
              onClick={() => {
                sfx.click();
                onJoinRoom(joinCode.trim().toUpperCase());
              }}
            >
              Join Room →
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Active Room QR Banner */}
          <div className="panel-card">
            <div className="lan-qr-card">
              <div
                className="qr-frame"
                aria-label="Scan this QR code to join the LAN match"
                dangerouslySetInnerHTML={{ __html: room.qrSvg }}
              />
              <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  style={{
                    fontSize: '0.76rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--text-muted)',
                    fontWeight: 700,
                  }}
                >
                  Scan QR on Phone (Same Wi-Fi) · Room Code
                </div>
                <div className="room-code-display">{room.code}</div>
                <div className="lan-url-chip">
                  <span>{room.joinUrl}</span>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={copyJoinUrl}>
                    {copied ? '✓ Copied Link' : 'Copy Join Link'}
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={onLeaveRoom}>
                    Leave Room
                  </button>
                </div>
              </div>
            </div>

            {/* Both Players Live Seat Status */}
            <div className="seat-status-row">
              {[0, 1].map((idx) => {
                const seat = room.players[idx as 0 | 1];
                if (!seat) {
                  return (
                    <div key={idx} className="seat-box">
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-muted)' }}>
                          Player {idx + 1} · Open Seat
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          Scan the QR code to join!
                        </div>
                      </div>
                    </div>
                  );
                }
                const fDef = FACTIONS[seat.faction];
                const hero = fDef.heroes[seat.heroGender];
                return (
                  <div key={idx} className={`seat-box ${seat.ready ? 'ready' : ''}`}>
                    <img src={hero.art} alt={hero.name} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                        {seat.name} {room.yourSeat === idx ? '(You)' : ''}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {fDef.name} · {hero.name}
                      </div>
                      <div style={{ marginTop: '4px', display: 'flex', gap: '6px' }}>
                        <span className={`status-badge ${seat.ready ? 'ready' : 'waiting'}`}>
                          {seat.ready ? 'Ready' : 'Choosing…'}
                        </span>
                        {!seat.connected && (
                          <span className="status-badge offline">Reconnecting</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Your Deck & Hero Selection */}
          <div className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <h2>Choose Your Deck & Hero Portrait</h2>
              <button
                type="button"
                className={`btn btn-lg ${mySeat?.ready ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => {
                  sfx.click();
                  onToggleReady();
                }}
              >
                {mySeat?.ready ? '✓ Ready! (Click to Unready)' : '⚔ Ready for Battle'}
              </button>
            </div>

            <DeckHeroPicker
              faction={faction}
              heroGender={heroGender}
              disabled={Boolean(mySeat?.ready)}
              onChangeFaction={onChangeFaction}
              onChangeHeroGender={onChangeHeroGender}
            />
          </div>
        </>
      )}
    </div>
  );
};
