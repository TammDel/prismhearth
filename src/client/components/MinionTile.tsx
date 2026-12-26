import React from 'react';
import { getCard } from '../../engine/cards';
import { CardDefinition, MinionInstance } from '../../engine/types';

interface MinionTileProps {
  minion: MinionInstance;
  isFriendly: boolean;
  canAttack: boolean;
  isSelected: boolean;
  isValidEnemyTarget: boolean;
  isValidFriendlyTarget: boolean;
  lungeVector?: { dx: number; dy: number } | null;
  isHitShaking?: boolean;
  onClick: () => void;
  onPointerDown?: (e: React.PointerEvent) => void;
  onInspect: (card: CardDefinition) => void;
}

export const MinionTile: React.FC<MinionTileProps> = ({
  minion,
  isFriendly,
  canAttack,
  isSelected,
  isValidEnemyTarget,
  isValidFriendlyTarget,
  lungeVector,
  isHitShaking = false,
  onClick,
  onPointerDown,
  onInspect,
}) => {
  const def = getCard(minion.cardId);
  const isTaunt = minion.keywords.includes('TAUNT');
  const isLifesteal = minion.keywords.includes('LIFESTEAL');
  const isCharge = minion.keywords.includes('CHARGE');
  const isRush = minion.keywords.includes('RUSH');
  const hasDeathrattle = Boolean(def.deathrattle && def.deathrattle.length > 0);

  const classes = [
    'minion-tile',
    isTaunt ? 'taunt' : '',
    minion.hasDivineShield ? 'divine-shield' : '',
    isFriendly && canAttack ? 'can-attack' : '',
    isSelected ? 'selected-attacker' : '',
    isValidEnemyTarget ? 'valid-target' : '',
    isValidFriendlyTarget ? 'valid-friendly-target' : '',
    lungeVector ? 'lunging' : '',
    isHitShaking ? 'hit-shake' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const atkBuffed = minion.attack > (def.attack ?? 0);
  const hpDamaged = minion.health < minion.maxHealth;
  const hpBuffed = !hpDamaged && minion.maxHealth > (def.health ?? 0);

  const customStyle = lungeVector
    ? ({
        '--lunge-x': `${lungeVector.dx}px`,
        '--lunge-y': `${lungeVector.dy}px`,
      } as React.CSSProperties)
    : undefined;

  return (
    <div
      className={classes}
      style={customStyle}
      data-target-kind="MINION"
      data-target-uid={minion.uid}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        onInspect(def);
      }}
      onPointerDown={onPointerDown}
      role="button"
      tabIndex={0}
      aria-label={`${def.name} ${minion.attack}/${minion.health}`}
    >
      <div className="minion-kw-icons">
        {isTaunt && <span className="kw-pip" title="Taunt">🛡</span>}
        {isLifesteal && <span className="kw-pip" title="Lifesteal">♥</span>}
        {hasDeathrattle && <span className="kw-pip" title="Deathrattle">☠</span>}
        {minion.summonedThisTurn && isCharge && <span className="kw-pip" title="Charge">⚡</span>}
        {minion.summonedThisTurn && !isCharge && isRush && (
          <span className="kw-pip" title="Rush">»</span>
        )}
      </div>

      <div className="minion-portrait-wrap">
        <img src={def.art} alt={def.name} />
        <div className="minion-name-ribbon">{def.name}</div>
      </div>

      <div className={`minion-stat atk ${atkBuffed ? 'buffed' : ''}`}>{minion.attack}</div>
      <div
        className={`minion-stat hp ${hpDamaged ? 'damaged' : hpBuffed ? 'buffed' : ''}`}
      >
        {minion.health}
      </div>
    </div>
  );
};
