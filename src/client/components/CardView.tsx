import React from 'react';
import { CardDefinition } from '../../engine/types';

interface CardViewProps {
  card: CardDefinition;
  size?: 'compact' | 'default' | 'large';
  playable?: boolean;
  selected?: boolean;
  copies?: number;
  showInspectButton?: boolean;
  onClick?: () => void;
  onInspect?: (card: CardDefinition) => void;
  onPointerDown?: (e: React.PointerEvent) => void;
}

export const CardView: React.FC<CardViewProps> = ({
  card,
  size = 'default',
  playable = false,
  selected = false,
  copies,
  showInspectButton = false,
  onClick,
  onInspect,
  onPointerDown,
}) => {
  const classes = [
    'game-card',
    `faction-${card.faction}`,
    size !== 'default' ? size : '',
    card.legendary ? 'legendary' : '',
    playable ? 'playable' : '',
    selected ? 'selected' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      onClick={onClick}
      onContextMenu={(e) => {
        if (onInspect) {
          e.preventDefault();
          onInspect(card);
        }
      }}
      onPointerDown={onPointerDown}
      role="button"
      tabIndex={0}
      aria-label={`${card.name}, cost ${card.cost}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      <div className="card-mana-gem">{card.cost}</div>

      {copies !== undefined && copies > 1 && (
        <div className="card-copies-badge">×{copies}</div>
      )}

      {card.type === 'SECRET' && <div className="card-type-pill secret">Secret</div>}
      {card.type === 'SPELL' && <div className="card-type-pill spell">Spell</div>}
      {card.type === 'MINION' && card.legendary && (
        <div className="card-type-pill">★ Legend</div>
      )}

      <div className="card-art-window">
        <img src={card.art} alt={card.name} loading="eager" />
      </div>

      <div className="card-nameplate" title={card.name}>
        {card.name}
      </div>

      <div className="card-text-box">
        <span>{card.description}</span>
      </div>

      {showInspectButton && onInspect && (
        <button
          type="button"
          className="card-inspect-btn"
          title="View large artwork & details"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onInspect(card);
          }}
        >
          🔍 View
        </button>
      )}

      {card.type === 'MINION' && (
        <>
          <div className="card-stat-badge attack">{card.attack}</div>
          <div className="card-stat-badge health">{card.health}</div>
        </>
      )}
    </div>
  );
};
