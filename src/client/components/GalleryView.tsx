import React, { useMemo, useState } from 'react';
import { FACTIONS, FACTION_LIST, getCard } from '../../engine/cards';
import { CardDefinition, FactionId, HeroGender } from '../../engine/types';
import { sfx } from '../../audio/sfx';
import { CardView } from './CardView';

interface GalleryViewProps {
  onBack: () => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({ onBack }) => {
  const [activeFaction, setActiveFaction] = useState<FactionId>('witches');
  const [heroGender, setHeroGender] = useState<HeroGender>('female');
  const [inspectedCard, setInspectedCard] = useState<CardDefinition | null>(null);

  const faction = FACTIONS[activeFaction];
  const hero = faction.heroes[heroGender];

  const manaCurve = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0, 0]; // 1..7+
    for (const item of faction.deckRecipe) {
      const def = getCard(item.cardId);
      const bucket = Math.min(7, Math.max(1, def.cost)) - 1;
      counts[bucket] += item.count;
    }
    const maxVal = Math.max(1, ...counts);
    return counts.map((count, idx) => ({
      label: idx === 6 ? '7+' : String(idx + 1),
      count,
      heightPct: Math.round((count / maxVal) * 100),
    }));
  }, [faction]);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Deck Inspector & Card Gallery</h1>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
          ← Back to Home
        </button>
      </div>

      <div className="gallery-tabs">
        {FACTION_LIST.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`gallery-tab ${f.id === activeFaction ? 'active' : ''}`}
            onClick={() => {
              sfx.click();
              setActiveFaction(f.id);
            }}
          >
            {f.name}
          </button>
        ))}
      </div>

      <div className="panel-card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 320px' }}>
            <img
              src={hero.art}
              alt={hero.name}
              style={{
                width: '92px',
                height: '92px',
                borderRadius: '18px',
                objectFit: 'cover',
                border: '2px solid var(--gold-bright)',
              }}
            />
            <div>
              <h2 style={{ marginBottom: '4px' }}>
                {faction.name} — {hero.name}
              </h2>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                {faction.description}
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${heroGender === 'female' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setHeroGender('female')}
                >
                  {faction.heroes.female.name} (Female)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${heroGender === 'male' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setHeroGender('male')}
                >
                  {faction.heroes.male.name} (Male)
                </button>
              </div>
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                marginBottom: '6px',
              }}
            >
              20-Card Mana Curve
            </div>
            <div className="mana-curve">
              {manaCurve.map((col) => (
                <div key={col.label} className="curve-col" title={`${col.count} cards at ${col.label} mana`}>
                  <span className="curve-label">{col.count || ''}</span>
                  <div
                    className="curve-bar"
                    style={{ height: `${Math.max(4, Math.round(col.heightPct * 0.42))}px` }}
                  />
                  <span className="curve-label">{col.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="selected-faction-summary">
          <strong>Hero Power ({faction.heroPower.cost} Mana):</strong> {faction.heroPower.name} —{' '}
          {faction.heroPower.description}
        </div>
      </div>

      <div className="gallery-cards-grid">
        {faction.deckRecipe.map((entry) => {
          const card = getCard(entry.cardId);
          return (
            <CardView
              key={card.id}
              card={card}
              copies={entry.count}
              onClick={() => {
                sfx.click();
                setInspectedCard(card);
              }}
            />
          );
        })}
      </div>

      {inspectedCard && (
        <div className="modal-backdrop" onClick={() => setInspectedCard(null)}>
          <div className="modal-panel" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <CardView card={inspectedCard} size="large" />
            <p style={{ margin: 0, fontStyle: 'italic', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              “{inspectedCard.flavor}”
            </p>
            <button type="button" className="btn btn-secondary" onClick={() => setInspectedCard(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
