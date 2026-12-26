import React from 'react';
import { FACTIONS, FACTION_LIST } from '../../engine/cards';
import { FactionId, HeroGender } from '../../engine/types';
import { sfx } from '../../audio/sfx';

interface DeckHeroPickerProps {
  faction: FactionId;
  heroGender: HeroGender;
  onChangeFaction: (faction: FactionId) => void;
  onChangeHeroGender: (gender: HeroGender) => void;
  disabled?: boolean;
}

export const DeckHeroPicker: React.FC<DeckHeroPickerProps> = ({
  faction,
  heroGender,
  onChangeFaction,
  onChangeHeroGender,
  disabled = false,
}) => {
  const currentFaction = FACTIONS[faction];
  const activeHero = currentFaction.heroes[heroGender];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div className="faction-picker-grid">
        {FACTION_LIST.map((f) => {
          const isSelected = f.id === faction;
          const previewArt = f.heroes[isSelected ? heroGender : 'female'].art;
          return (
            <button
              key={f.id}
              type="button"
              disabled={disabled}
              className={`faction-choice-btn ${isSelected ? 'selected' : ''}`}
              onClick={() => {
                sfx.click();
                onChangeFaction(f.id);
              }}
            >
              <img className="faction-choice-thumb" src={previewArt} alt={f.name} />
              <div className="faction-choice-meta">
                <div className="faction-choice-name">{f.name}</div>
                <div className="faction-choice-sub">{f.playstyle}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div>
        <div
          style={{
            fontSize: '0.78rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--text-muted)',
            marginBottom: '8px',
          }}
        >
          Choose Hero Portrait (Cosmetic)
        </div>
        <div className="hero-gender-switcher">
          {(['female', 'male'] as const).map((g) => {
            const variant = currentFaction.heroes[g];
            const selected = heroGender === g;
            return (
              <button
                key={g}
                type="button"
                disabled={disabled}
                className={`hero-variant-card ${selected ? 'selected' : ''}`}
                onClick={() => {
                  sfx.click();
                  onChangeHeroGender(g);
                }}
              >
                <img src={variant.art} alt={variant.name} />
                <div className="hero-variant-info">
                  <div className="hero-variant-name">{variant.name}</div>
                  <div className="hero-variant-title">{variant.title}</div>
                  <div className="hero-variant-tag">
                    {g === 'female' ? 'Female Hero' : 'Male Hero'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="selected-faction-summary">
        <div>
          <strong>Hero Power ({currentFaction.heroPower.cost} Mana):</strong>{' '}
          {currentFaction.heroPower.name} — {currentFaction.heroPower.description}
        </div>
        <div style={{ marginTop: '6px', fontStyle: 'italic', color: 'var(--text-muted)' }}>
          “{activeHero.quote}”
        </div>
      </div>
    </div>
  );
};
