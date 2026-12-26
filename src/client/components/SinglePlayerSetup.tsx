import React from 'react';
import { sfx } from '../../audio/sfx';
import { AIDifficulty, FactionId, HeroGender } from '../../engine/types';
import { DeckHeroPicker } from './DeckHeroPicker';

export interface SinglePlayerConfig {
  playerName: string;
  playerFaction: FactionId;
  playerHeroGender: HeroGender;
  aiFaction: FactionId;
  aiHeroGender: HeroGender;
  difficulty: AIDifficulty;
}

interface SinglePlayerSetupProps {
  config: SinglePlayerConfig;
  onChange: (next: SinglePlayerConfig) => void;
  onStartMatch: () => void;
  onBack: () => void;
}

export const SinglePlayerSetup: React.FC<SinglePlayerSetupProps> = ({
  config,
  onChange,
  onStartMatch,
  onBack,
}) => {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Single-Player Skirmish vs AI</h1>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
          ← Back to Home
        </button>
      </div>

      <div className="setup-grid">
        <div className="panel-card">
          <h2>1. Your Deck & Hero</h2>
          <div>
            <label
              htmlFor="sp-player-name"
              style={{
                display: 'block',
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                marginBottom: '6px',
              }}
            >
              Your Display Name
            </label>
            <input
              id="sp-player-name"
              className="text-input"
              maxLength={18}
              value={config.playerName}
              onChange={(e) => onChange({ ...config, playerName: e.target.value })}
              placeholder="Challenger"
            />
          </div>

          <DeckHeroPicker
            faction={config.playerFaction}
            heroGender={config.playerHeroGender}
            onChangeFaction={(f) => onChange({ ...config, playerFaction: f })}
            onChangeHeroGender={(g) => onChange({ ...config, playerHeroGender: g })}
          />
        </div>

        <div className="panel-card">
          <h2>2. AI Opponent & Difficulty</h2>
          <div>
            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              AI Skill Tier
            </div>
            <div className="difficulty-row">
              {(
                [
                  { id: 'easy', label: 'Easy · Casual' },
                  { id: 'medium', label: 'Medium · Sharp' },
                  { id: 'hard', label: 'Hard · Tactical' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`diff-pill ${config.difficulty === d.id ? 'selected' : ''}`}
                  onClick={() => {
                    sfx.click();
                    onChange({ ...config, difficulty: d.id });
                  }}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <DeckHeroPicker
            faction={config.aiFaction}
            heroGender={config.aiHeroGender}
            onChangeFaction={(f) => onChange({ ...config, aiFaction: f })}
            onChangeHeroGender={(g) => onChange({ ...config, aiHeroGender: g })}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '6px' }}>
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => {
            sfx.click();
            onStartMatch();
          }}
        >
          ⚔ Start Skirmish
        </button>
      </div>
    </div>
  );
};
