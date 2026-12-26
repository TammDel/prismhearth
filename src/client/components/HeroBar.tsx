import React from 'react';
import { FACTIONS, getCard } from '../../engine/cards';
import {
  ActiveSecret,
  CardDefinition,
  FactionId,
  HeroGender,
} from '../../engine/types';

interface HeroBarProps {
  playerId: 0 | 1;
  isSelf: boolean;
  isActiveTurn: boolean;
  name: string;
  faction: FactionId;
  heroGender: HeroGender;
  health: number;
  shield: number;
  mana: number;
  maxMana: number;
  deckCount: number;
  handCount: number;
  heroPowerUsed: boolean;
  canUseHeroPower: boolean;
  isHeroPowerSelected: boolean;
  isValidEnemyTarget: boolean;
  isValidFriendlyTarget: boolean;
  isHitShaking?: boolean;
  secrets?: ActiveSecret[];
  secretCount: number;
  onHeroClick: () => void;
  onHeroPowerClick?: () => void;
  onInspectCard?: (card: CardDefinition) => void;
}

export const HeroBar: React.FC<HeroBarProps> = ({
  playerId,
  isSelf,
  isActiveTurn,
  name,
  faction,
  heroGender,
  health,
  shield,
  mana,
  maxMana,
  deckCount,
  handCount,
  heroPowerUsed,
  canUseHeroPower,
  isHeroPowerSelected,
  isValidEnemyTarget,
  isValidFriendlyTarget,
  isHitShaking = false,
  secrets,
  secretCount,
  onHeroClick,
  onHeroPowerClick,
  onInspectCard,
}) => {
  const factionDef = FACTIONS[faction];
  const hero = factionDef.heroes[heroGender];
  const hp = factionDef.heroPower;

  return (
    <div className={`hero-bar ${isActiveTurn ? 'active-turn' : ''}`}>
      <div className="hero-identity">
        <button
          type="button"
          className={[
            'hero-portrait-btn',
            isValidEnemyTarget ? 'valid-target' : '',
            isValidFriendlyTarget ? 'valid-heal-target' : '',
            isHitShaking ? 'hit-shake' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          data-target-kind="HERO"
          data-target-player={playerId}
          onClick={onHeroClick}
          title={`${hero.name} (${factionDef.name})`}
        >
          <img src={hero.art} alt={hero.name} />
          <span className="hero-hp-badge">{health}</span>
          {shield > 0 && <span className="hero-shield-badge">🛡{shield}</span>}
          {secretCount > 0 && (
            <div className="hero-secret-cluster">
              {isSelf && secrets
                ? secrets.map((sec) => {
                    const secCard = getCard(sec.cardId);
                    return (
                      <span
                        key={sec.uid}
                        className="secret-orb"
                        title={`Your Secret: ${secCard.name} — ${secCard.description}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectCard?.(secCard);
                        }}
                      >
                        ?
                      </span>
                    );
                  })
                : Array.from({ length: secretCount }).map((_, idx) => (
                    <span key={idx} className="secret-orb" title="Hidden Enemy Secret">
                      ?
                    </span>
                  ))}
            </div>
          )}
        </button>

        <div className="hero-meta-text">
          <div className="hero-name-line">
            {name} · {hero.name}
          </div>
          <div className="hero-sub-line">
            {factionDef.name} {!isSelf ? `· ${handCount} in hand` : ''}
          </div>
        </div>
      </div>

      <div className="hero-center-widgets">
        <button
          type="button"
          className={[
            'hero-power-btn',
            isSelf && canUseHeroPower ? 'ready' : '',
            isHeroPowerSelected ? 'selected' : '',
            heroPowerUsed ? 'used' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={isSelf ? onHeroPowerClick : undefined}
          disabled={!isSelf || !canUseHeroPower}
          title={`${hp.name} (${hp.cost} Mana): ${hp.description}`}
        >
          <span className="hp-cost-pill">{hp.cost}</span>
          <div className="hp-text-col">
            <div className="hp-name">{hp.name}</div>
            <div className="hp-desc">{hp.description}</div>
          </div>
        </button>
      </div>

      <div className="mana-deck-cluster">
        <div className="mana-tray" title={`Mana: ${mana} / ${maxMana}`}>
          <div className="mana-crystals">
            {Array.from({ length: Math.max(maxMana, 1) }).map((_, i) => (
              <span key={i} className={`mana-crystal ${i < mana ? 'filled' : ''}`} />
            ))}
          </div>
          <span className="mana-label">
            {mana}/{maxMana}
          </span>
        </div>
        <div className="deck-counter" title="Cards remaining in deck">
          Deck {deckCount}
        </div>
      </div>
    </div>
  );
};
