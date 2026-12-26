import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { FACTIONS, getCard } from '../../engine/cards';
import { targetsEqual } from '../../engine/engine';
import {
  CardDefinition,
  GameAction,
  GameEvent,
  MATCH_RULES,
  SanitizedGameState,
  TargetRef,
  TargetType,
} from '../../engine/types';
import { CardView } from './CardView';
import { HeroBar } from './HeroBar';
import { MinionTile } from './MinionTile';

interface MatchArenaProps {
  state: SanitizedGameState;
  latestEvents: GameEvent[];
  eventBatchId: number;
  isAiThinking?: boolean;
  opponentConnected?: boolean;
  rematchStatusText?: string;
  onAction: (action: GameAction) => void;
  onRematch: () => void;
  onSwapDecks: () => void;
  onExit: () => void;
}

type SelectionState =
  | null
  | { kind: 'CARD'; cardUid: string; card: CardDefinition; needsTarget: boolean }
  | { kind: 'HERO_POWER'; needsTarget: boolean }
  | { kind: 'ATTACKER'; attackerUid: string };

interface DragState {
  selection: NonNullable<SelectionState>;
  startX: number;
  startY: number;
  currX: number;
  currY: number;
  active: boolean;
}

interface FloatFx {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'damage' | 'heal' | 'shield' | 'buff';
}

interface SecretRevealState {
  card: CardDefinition;
  ownerName: string;
}

function computeValidTargets(
  state: SanitizedGameState,
  targetType: TargetType | undefined
): TargetRef[] {
  if (!targetType || targetType === 'NONE') return [];
  const selfId = state.self.id;
  const oppId = state.opponent.id;
  const friendlyMinions: TargetRef[] = state.self.board.map((m) => ({
    kind: 'MINION',
    uid: m.uid,
  }));
  const enemyMinions: TargetRef[] = state.opponent.board.map((m) => ({
    kind: 'MINION',
    uid: m.uid,
  }));

  switch (targetType) {
    case 'ANY_ENEMY':
      return [{ kind: 'HERO', player: oppId }, ...enemyMinions];
    case 'ENEMY_MINION':
      return enemyMinions;
    case 'FRIENDLY_MINION':
      return friendlyMinions;
    case 'FRIENDLY_CHARACTER':
      return [{ kind: 'HERO', player: selfId }, ...friendlyMinions];
    case 'ANY_CHARACTER':
      return [
        { kind: 'HERO', player: selfId },
        { kind: 'HERO', player: oppId },
        ...friendlyMinions,
        ...enemyMinions,
      ];
    default:
      return [];
  }
}

function computeValidAttackTargets(
  state: SanitizedGameState,
  attackerUid: string
): TargetRef[] {
  if (state.phase !== 'PLAYING' || state.activePlayer !== state.viewer) return [];
  const attacker = state.self.board.find((m) => m.uid === attackerUid);
  if (!attacker || !attacker.canAttack || attacker.attacksRemaining <= 0 || attacker.attack <= 0) {
    return [];
  }

  const taunts = state.opponent.board.filter((m) => m.keywords.includes('TAUNT'));
  if (taunts.length > 0) {
    return taunts.map((m) => ({ kind: 'MINION', uid: m.uid }));
  }

  const targets: TargetRef[] = state.opponent.board.map((m) => ({
    kind: 'MINION',
    uid: m.uid,
  }));
  const rushOnlyThisTurn =
    attacker.summonedThisTurn &&
    attacker.keywords.includes('RUSH') &&
    !attacker.keywords.includes('CHARGE');
  if (!rushOnlyThisTurn) {
    targets.unshift({ kind: 'HERO', player: state.opponent.id });
  }
  return targets;
}

function isCardPlayable(state: SanitizedGameState, cardUid: string): boolean {
  if (state.phase !== 'PLAYING' || state.activePlayer !== state.viewer) return false;
  const inst = state.self.hand.find((c) => c.uid === cardUid);
  if (!inst) return false;
  const def = getCard(inst.cardId);
  if (def.cost > state.self.mana) return false;
  if (def.type === 'MINION' && state.self.board.length >= MATCH_RULES.MAX_BOARD_SIZE) return false;
  if (def.type === 'SECRET' && state.self.secrets.some((s) => s.cardId === def.id)) return false;
  if (def.type === 'SPELL' && def.targetType && def.targetType !== 'NONE') {
    return computeValidTargets(state, def.targetType).length > 0;
  }
  return true;
}

export const MatchArena: React.FC<MatchArenaProps> = ({
  state,
  latestEvents,
  eventBatchId,
  isAiThinking = false,
  opponentConnected = true,
  rematchStatusText,
  onAction,
  onRematch,
  onSwapDecks,
  onExit,
}) => {
  const [selection, setSelection] = useState<SelectionState>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [mulliganSelected, setMulliganSelected] = useState<Set<string>>(new Set());
  const [inspectedCard, setInspectedCard] = useState<CardDefinition | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [muted, setMuted] = useState(() => sfx.isMuted());
  const [turnToast, setTurnToast] = useState<string | null>(null);
  const [secretReveal, setSecretReveal] = useState<SecretRevealState | null>(null);
  const [floatFx, setFloatFx] = useState<FloatFx[]>([]);
  const fxCounterRef = useRef(0);

  const isMyTurn = state.phase === 'PLAYING' && state.activePlayer === state.viewer;
  const myFaction = FACTIONS[state.self.faction];
  const oppFaction = FACTIONS[state.opponent.faction];

  // Clear selection when turn or phase changes
  useEffect(() => {
    setSelection(null);
    setDrag(null);
  }, [state.activePlayer, state.phase, state.turn]);

  // Reset mulligan selection on new match
  useEffect(() => {
    setMulliganSelected(new Set());
  }, [state.matchId]);

  const spawnFxForTarget = useCallback(
    (target: TargetRef, text: string, tone: FloatFx['tone']) => {
      let el: Element | null = null;
      if (target.kind === 'HERO') {
        el = document.querySelector(
          `[data-target-kind="HERO"][data-target-player="${target.player}"]`
        );
      } else {
        el = document.querySelector(
          `[data-target-kind="MINION"][data-target-uid="${target.uid}"]`
        );
      }

      const rect = el?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      fxCounterRef.current += 1;
      const id = fxCounterRef.current;
      setFloatFx((prev) => [...prev, { id, x, y, text, tone }]);
      window.setTimeout(() => {
        setFloatFx((prev) => prev.filter((item) => item.id !== id));
      }, 1100);
    },
    []
  );

  // Process visual & audio events when a new batch arrives
  useEffect(() => {
    if (!latestEvents || latestEvents.length === 0) return;

    for (const ev of latestEvents) {
      switch (ev.type) {
        case 'TURN_START':
          sfx.turnStart();
          setTurnToast(ev.player === state.viewer ? 'YOUR TURN' : `${state.opponent.name}'S TURN`);
          window.setTimeout(() => setTurnToast(null), 1350);
          break;
        case 'CARD_DRAWN':
          if (ev.player === state.viewer) sfx.draw();
          break;
        case 'CARD_PLAYED':
          if (ev.cardType === 'MINION') sfx.summon();
          else if (ev.cardType === 'SECRET') sfx.secretSet();
          else sfx.spell();
          break;
        case 'ATTACK_DECLARED':
          sfx.attack();
          break;
        case 'DAMAGE':
          spawnFxForTarget(ev.target, `-${ev.amount}`, 'damage');
          break;
        case 'HEAL':
          sfx.heal();
          spawnFxForTarget(ev.target, `+${ev.amount}`, 'heal');
          break;
        case 'SHIELD_GAINED':
          sfx.shield();
          spawnFxForTarget({ kind: 'HERO', player: ev.player }, `+${ev.amount} 🛡`, 'shield');
          break;
        case 'DIVINE_SHIELD_POPPED':
          sfx.divineShieldPop();
          spawnFxForTarget({ kind: 'MINION', uid: ev.targetUid }, 'SHIELD POP!', 'buff');
          break;
        case 'BUFF_APPLIED':
          if (ev.attack > 0 || ev.health > 0) {
            spawnFxForTarget(
              { kind: 'MINION', uid: ev.targetUid },
              `+${ev.attack}/+${ev.health}`,
              'buff'
            );
          }
          break;
        case 'MINION_DIED':
          sfx.death();
          break;
        case 'SECRET_TRIGGERED': {
          sfx.secretReveal();
          const secCard = getCard(ev.cardId);
          const ownerName =
            ev.owner === state.self.id ? state.self.name : state.opponent.name;
          setSecretReveal({ card: secCard, ownerName });
          window.setTimeout(() => setSecretReveal(null), 2150);
          break;
        }
        case 'GAME_OVER':
          if (ev.winner === state.viewer) sfx.victory();
          else sfx.defeat();
          break;
      }
    }
  }, [eventBatchId]);

  const canUseMyHeroPower = useMemo(() => {
    if (!isMyTurn) return false;
    if (state.self.heroPowerUsed || state.self.mana < myFaction.heroPower.cost) return false;
    if (myFaction.heroPower.targetType !== 'NONE') {
      return computeValidTargets(state, myFaction.heroPower.targetType).length > 0;
    }
    return true;
  }, [isMyTurn, state, myFaction]);

  const hasAnyPlayableAction = useMemo(() => {
    if (!isMyTurn) return false;
    if (canUseMyHeroPower) return true;
    if (state.self.hand.some((c) => isCardPlayable(state, c.uid))) return true;
    if (state.self.board.some((m) => computeValidAttackTargets(state, m.uid).length > 0)) {
      return true;
    }
    return false;
  }, [isMyTurn, canUseMyHeroPower, state]);

  // Active valid targets for current selection or drag
  const activeSelection = drag?.active ? drag.selection : selection;
  const highlightedTargets = useMemo<TargetRef[]>(() => {
    if (!activeSelection) return [];
    if (activeSelection.kind === 'ATTACKER') {
      return computeValidAttackTargets(state, activeSelection.attackerUid);
    }
    if (activeSelection.kind === 'HERO_POWER') {
      return computeValidTargets(state, myFaction.heroPower.targetType);
    }
    if (activeSelection.kind === 'CARD' && activeSelection.needsTarget) {
      return computeValidTargets(state, activeSelection.card.targetType);
    }
    return [];
  }, [activeSelection, state, myFaction]);

  const isTargetHighlighted = (ref: TargetRef): boolean =>
    highlightedTargets.some((t) => targetsEqual(t, ref));

  const executeSelectionOnTarget = useCallback(
    (sel: NonNullable<SelectionState>, target?: TargetRef) => {
      if (sel.kind === 'CARD') {
        onAction({
          type: 'PLAY_CARD',
          player: state.viewer,
          cardUid: sel.cardUid,
          target,
        });
      } else if (sel.kind === 'HERO_POWER') {
        onAction({
          type: 'HERO_POWER',
          player: state.viewer,
          target,
        });
      } else if (sel.kind === 'ATTACKER' && target) {
        onAction({
          type: 'ATTACK',
          player: state.viewer,
          attackerUid: sel.attackerUid,
          target,
        });
      }
      setSelection(null);
      setDrag(null);
    },
    [onAction, state.viewer]
  );

  // Escape key cancels current selection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelection(null);
        setDrag(null);
        setInspectedCard(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Global pointer move & up for smooth drag-and-drop on mouse & touch
  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const movedFar = drag.active || Math.hypot(dx, dy) > 14;
      setDrag((prev) =>
        prev
          ? {
              ...prev,
              currX: e.clientX,
              currY: e.clientY,
              active: movedFar,
            }
          : null
      );
    };

    const handleUp = (e: PointerEvent) => {
      if (drag.active) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const targetNode = el?.closest('[data-target-kind]') as HTMLElement | null;
        const dropZone = el?.closest('[data-drop-zone]') as HTMLElement | null;

        if (targetNode) {
          const kind = targetNode.dataset.targetKind;
          const ref: TargetRef =
            kind === 'HERO'
              ? { kind: 'HERO', player: Number(targetNode.dataset.targetPlayer) as 0 | 1 }
              : { kind: 'MINION', uid: targetNode.dataset.targetUid! };

          const legal =
            drag.selection.kind === 'ATTACKER'
              ? computeValidAttackTargets(state, drag.selection.attackerUid)
              : drag.selection.kind === 'CARD' && drag.selection.needsTarget
                ? computeValidTargets(state, drag.selection.card.targetType)
                : [];

          if (legal.some((t) => targetsEqual(t, ref))) {
            executeSelectionOnTarget(drag.selection, ref);
            return;
          }
        }

        // Dropping a non-targeted card anywhere on the battlefield plays it immediately!
        if (
          drag.selection.kind === 'CARD' &&
          !drag.selection.needsTarget &&
          (dropZone || e.clientY < window.innerHeight * 0.72)
        ) {
          executeSelectionOnTarget(drag.selection);
          return;
        }
      }
      setDrag(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [drag, state, executeSelectionOnTarget]);

  const handleHandCardClick = (cardUid: string, card: CardDefinition) => {
    if (!isCardPlayable(state, cardUid)) {
      sfx.click();
      setInspectedCard(card);
      return;
    }

    const targets = computeValidTargets(state, card.targetType);
    const needsTarget = Boolean(
      card.targetType && card.targetType !== 'NONE' && targets.length > 0
    );

    // Second tap on an already selected non-targeted card plays it immediately!
    if (selection?.kind === 'CARD' && selection.cardUid === cardUid) {
      if (!needsTarget) {
        executeSelectionOnTarget(selection);
      } else {
        setSelection(null);
      }
      return;
    }

    sfx.click();
    setSelection({ kind: 'CARD', cardUid, card, needsTarget });
  };

  const handleHandCardPointerDown = (
    e: React.PointerEvent,
    cardUid: string,
    card: CardDefinition
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!isCardPlayable(state, cardUid)) return;
    const targets = computeValidTargets(state, card.targetType);
    const needsTarget = Boolean(
      card.targetType && card.targetType !== 'NONE' && targets.length > 0
    );
    setDrag({
      selection: { kind: 'CARD', cardUid, card, needsTarget },
      startX: e.clientX,
      startY: e.clientY,
      currX: e.clientX,
      currY: e.clientY,
      active: false,
    });
  };

  const handleHeroPowerClick = () => {
    if (!canUseMyHeroPower) return;
    const needsTarget = myFaction.heroPower.targetType !== 'NONE';
    if (!needsTarget) {
      executeSelectionOnTarget({ kind: 'HERO_POWER', needsTarget: false });
      return;
    }
    if (selection?.kind === 'HERO_POWER') {
      setSelection(null);
    } else {
      sfx.click();
      setSelection({ kind: 'HERO_POWER', needsTarget: true });
    }
  };

  const handleFriendlyMinionClick = (uid: string) => {
    const ref: TargetRef = { kind: 'MINION', uid };
    if (selection && isTargetHighlighted(ref)) {
      executeSelectionOnTarget(selection, ref);
      return;
    }

    const legalAttacks = computeValidAttackTargets(state, uid);
    if (legalAttacks.length > 0) {
      if (selection?.kind === 'ATTACKER' && selection.attackerUid === uid) {
        setSelection(null);
      } else {
        sfx.click();
        setSelection({ kind: 'ATTACKER', attackerUid: uid });
      }
      return;
    }

    const minion = state.self.board.find((m) => m.uid === uid);
    if (minion) setInspectedCard(getCard(minion.cardId));
  };

  const handleFriendlyMinionPointerDown = (e: React.PointerEvent, uid: string) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (computeValidAttackTargets(state, uid).length === 0) return;
    setDrag({
      selection: { kind: 'ATTACKER', attackerUid: uid },
      startX: e.clientX,
      startY: e.clientY,
      currX: e.clientX,
      currY: e.clientY,
      active: false,
    });
  };

  const handleEnemyMinionClick = (uid: string) => {
    const ref: TargetRef = { kind: 'MINION', uid };
    if (selection && isTargetHighlighted(ref)) {
      executeSelectionOnTarget(selection, ref);
      return;
    }
    const minion = state.opponent.board.find((m) => m.uid === uid);
    if (minion) setInspectedCard(getCard(minion.cardId));
  };

  const handleHeroClick = (playerId: 0 | 1) => {
    const ref: TargetRef = { kind: 'HERO', player: playerId };
    if (selection && isTargetHighlighted(ref)) {
      executeSelectionOnTarget(selection, ref);
    }
  };

  const handleFriendlyBoardClick = () => {
    if (selection?.kind === 'CARD' && !selection.needsTarget) {
      executeSelectionOnTarget(selection);
    } else if (selection) {
      setSelection(null);
    }
  };

  const toggleMulliganCard = (uid: string) => {
    sfx.click();
    setMulliganSelected((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const confirmMulligan = () => {
    sfx.click();
    onAction({
      type: 'MULLIGAN',
      player: state.viewer,
      replaceUids: Array.from(mulliganSelected),
    });
  };

  const nonTargetedCardSelected =
    activeSelection?.kind === 'CARD' && !activeSelection.needsTarget;

  return (
    <div className="arena-root">
      {/* Split-Theme Battlefield Background */}
      <div className="arena-bg-split">
        <div className="arena-bg-half opponent-half">
          <img src={oppFaction.arenaArt} alt={`${oppFaction.name} battlefield`} />
        </div>
        <div className="arena-bg-half self-half">
          <img src={myFaction.arenaArt} alt={`${myFaction.name} battlefield`} />
        </div>
        <div className="arena-center-seam" />
      </div>

      {/* Top-right compact HUD controls */}
      <div className="arena-hud-controls">
        {!opponentConnected && (
          <span className="status-badge offline" style={{ alignSelf: 'center' }}>
            Opponent Reconnecting…
          </span>
        )}
        <button
          type="button"
          className="hud-icon-btn"
          onClick={() => setMuted(sfx.toggleMute())}
          title={muted ? 'Unmute sound' : 'Mute sound'}
        >
          {muted ? '🔇 Muted' : '🔊 SFX'}
        </button>
        <button
          type="button"
          className="hud-icon-btn"
          onClick={() => setShowLog((v) => !v)}
        >
          📜 Log
        </button>
        <button type="button" className="hud-icon-btn" onClick={onExit}>
          ✕ Leave
        </button>
      </div>

      {/* Contextual targeting prompt banner */}
      {selection && (
        <div className="targeting-banner">
          <span>
            {selection.kind === 'ATTACKER'
              ? 'Choose a glowing enemy to attack'
              : selection.kind === 'HERO_POWER'
                ? `Choose a target for ${myFaction.heroPower.name}`
                : selection.needsTarget
                  ? `Choose a target for ${selection.card.name}`
                  : `Tap the battlefield (or tap card again) to play ${selection.card.name}`}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setSelection(null)}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Main Arena Grid */}
      <div className="arena-layout" onClick={() => selection && setSelection(null)}>
        {/* Opponent Hero Bar */}
        <HeroBar
          playerId={state.opponent.id}
          isSelf={false}
          isActiveTurn={state.phase === 'PLAYING' && state.activePlayer === state.opponent.id}
          name={state.opponent.name}
          faction={state.opponent.faction}
          heroGender={state.opponent.heroGender}
          health={state.opponent.health}
          shield={state.opponent.shield}
          mana={state.opponent.mana}
          maxMana={state.opponent.maxMana}
          deckCount={state.opponent.deckCount}
          handCount={state.opponent.handCount}
          heroPowerUsed={state.opponent.heroPowerUsed}
          canUseHeroPower={false}
          isHeroPowerSelected={false}
          isValidEnemyTarget={isTargetHighlighted({
            kind: 'HERO',
            player: state.opponent.id,
          })}
          isValidFriendlyTarget={false}
          secretCount={state.opponent.secretCount}
          onHeroClick={() => handleHeroClick(state.opponent.id)}
        />

        {/* Opponent Minion Board */}
        <div className="board-lane">
          {state.opponent.board.length === 0 ? (
            <div className="board-empty-hint">{oppFaction.name} Frontline</div>
          ) : (
            state.opponent.board.map((m) => (
              <MinionTile
                key={m.uid}
                minion={m}
                isFriendly={false}
                canAttack={false}
                isSelected={false}
                isValidEnemyTarget={isTargetHighlighted({ kind: 'MINION', uid: m.uid })}
                isValidFriendlyTarget={false}
                onClick={() => handleEnemyMinionClick(m.uid)}
                onInspect={setInspectedCard}
              />
            ))
          )}
        </div>

        {/* Friendly Minion Board */}
        <div
          className={`board-lane ${nonTargetedCardSelected ? 'summon-drop-ready' : ''}`}
          data-drop-zone="FRIENDLY_BOARD"
          onClick={(e) => {
            e.stopPropagation();
            handleFriendlyBoardClick();
          }}
        >
          {state.self.board.length === 0 ? (
            <div className="board-empty-hint">
              {nonTargetedCardSelected
                ? 'Tap here to play card!'
                : `${myFaction.name} Frontline (Max ${MATCH_RULES.MAX_BOARD_SIZE})`}
            </div>
          ) : (
            state.self.board.map((m) => (
              <MinionTile
                key={m.uid}
                minion={m}
                isFriendly={true}
                canAttack={computeValidAttackTargets(state, m.uid).length > 0}
                isSelected={
                  selection?.kind === 'ATTACKER' && selection.attackerUid === m.uid
                }
                isValidEnemyTarget={false}
                isValidFriendlyTarget={isTargetHighlighted({ kind: 'MINION', uid: m.uid })}
                onClick={() => handleFriendlyMinionClick(m.uid)}
                onPointerDown={(e) => handleFriendlyMinionPointerDown(e, m.uid)}
                onInspect={setInspectedCard}
              />
            ))
          )}
        </div>

        {/* Friendly Hero Bar */}
        <HeroBar
          playerId={state.self.id}
          isSelf={true}
          isActiveTurn={isMyTurn}
          name={state.self.name}
          faction={state.self.faction}
          heroGender={state.self.heroGender}
          health={state.self.health}
          shield={state.self.shield}
          mana={state.self.mana}
          maxMana={state.self.maxMana}
          deckCount={state.self.deck.length}
          handCount={state.self.hand.length}
          heroPowerUsed={state.self.heroPowerUsed}
          canUseHeroPower={canUseMyHeroPower}
          isHeroPowerSelected={selection?.kind === 'HERO_POWER'}
          isValidEnemyTarget={false}
          isValidFriendlyTarget={isTargetHighlighted({
            kind: 'HERO',
            player: state.self.id,
          })}
          secrets={state.self.secrets}
          secretCount={state.self.secrets.length}
          onHeroClick={() => handleHeroClick(state.self.id)}
          onHeroPowerClick={handleHeroPowerClick}
          onInspectCard={setInspectedCard}
        />

        {/* Friendly Hand Tray */}
        <div
          className="hand-tray"
          onClick={(e) => e.stopPropagation()}
        >
          {state.self.hand.map((cardInst) => {
            const def = getCard(cardInst.cardId);
            const playable = isCardPlayable(state, cardInst.uid);
            const selected =
              selection?.kind === 'CARD' && selection.cardUid === cardInst.uid;
            return (
              <div key={cardInst.uid} className="hand-card-slot">
                <CardView
                  card={def}
                  size="compact"
                  playable={playable}
                  selected={selected}
                  onClick={() => handleHandCardClick(cardInst.uid, def)}
                  onPointerDown={(e) => handleHandCardPointerDown(e, cardInst.uid, def)}
                  onInspect={setInspectedCard}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* End Turn Floating Dock */}
      {state.phase === 'PLAYING' && (
        <div className="turn-action-dock">
          <button
            type="button"
            className={`end-turn-btn ${
              !isMyTurn ? 'enemy-turn' : hasAnyPlayableAction ? 'your-turn' : 'no-moves'
            }`}
            disabled={!isMyTurn}
            onClick={() => {
              sfx.click();
              setSelection(null);
              onAction({ type: 'END_TURN', player: state.viewer });
            }}
          >
            {isMyTurn
              ? hasAnyPlayableAction
                ? 'End Turn'
                : 'Done — End Turn'
              : isAiThinking
                ? 'AI Thinking…'
                : 'Enemy Turn'}
          </button>
        </div>
      )}

      {/* Drag-and-Drop Curved SVG Targeting Arrow */}
      {drag?.active && (
        <svg className="drag-arrow-svg">
          <defs>
            <marker
              id="arrowhead"
              markerWidth="12"
              markerHeight="10"
              refX="9"
              refY="5"
              orient="auto"
            >
              <polygon
                points="0 0, 12 5, 0 10"
                fill={drag.selection.kind === 'ATTACKER' ? '#fb7185' : '#fde047'}
              />
            </marker>
          </defs>
          <path
            d={`M ${drag.startX} ${drag.startY} Q ${(drag.startX + drag.currX) / 2} ${
              Math.min(drag.startY, drag.currY) - 48
            } ${drag.currX} ${drag.currY}`}
            fill="none"
            stroke={drag.selection.kind === 'ATTACKER' ? '#fb7185' : '#fde047'}
            strokeWidth="5"
            strokeDasharray="10 6"
            strokeLinecap="round"
            markerEnd="url(#arrowhead)"
          />
        </svg>
      )}

      {/* Floating Combat FX */}
      <div className="float-fx-layer">
        {floatFx.map((fx) => (
          <div
            key={fx.id}
            className={`float-fx-chip ${fx.tone}`}
            style={{ left: `${fx.x}px`, top: `${fx.y}px` }}
          >
            {fx.text}
          </div>
        ))}
      </div>

      {/* Turn Change Toast */}
      {turnToast && <div className="turn-toast">{turnToast}</div>}

      {/* Secret Reveal Banner */}
      {secretReveal && (
        <div className="secret-reveal-banner">
          <img src={secretReveal.card.art} alt={secretReveal.card.name} />
          <div>
            <div
              style={{
                fontSize: '0.72rem',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: '#f0abfc',
                fontWeight: 700,
              }}
            >
              Secret Revealed · {secretReveal.ownerName}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.15rem',
                fontWeight: 700,
                color: '#fff',
              }}
            >
              {secretReveal.card.name}
            </div>
            <div style={{ fontSize: '0.84rem', color: '#f3e8ff' }}>
              {secretReveal.card.description}
            </div>
          </div>
        </div>
      )}

      {/* Combat Log Drawer */}
      {showLog && (
        <div className="combat-log-drawer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ color: 'var(--gold-bright)' }}>Battle Log</strong>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowLog(false)}>
              Close
            </button>
          </div>
          {[...state.log].reverse().map((entry, idx) => (
            <div key={idx} className="combat-log-entry">
              {entry}
            </div>
          ))}
        </div>
      )}

      {/* Opening Mulligan Overlay */}
      {state.phase === 'MULLIGAN' && (
        <div className="modal-backdrop">
          <div className="modal-panel">
            <h2>Opening Mulligan</h2>
            {state.self.mulliganDone ? (
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                Hand locked! Waiting for {state.opponent.name} to finish choosing cards…
              </p>
            ) : (
              <>
                <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                  {state.activePlayer === state.viewer
                    ? 'You go FIRST! Tap any cards you want to redraw before Turn 1.'
                    : 'You go SECOND (you will receive the Prism Coin for +1 Mana)! Tap any cards to redraw.'}
                </p>
                <div className="mulligan-cards-row">
                  {state.self.hand.map((c) => {
                    const def = getCard(c.cardId);
                    const marked = mulliganSelected.has(c.uid);
                    return (
                      <div
                        key={c.uid}
                        className="mulligan-slot"
                        onClick={() => toggleMulliganCard(c.uid)}
                      >
                        <CardView card={def} />
                        {marked && <div className="mulligan-redraw-tag">REDRAW</div>}
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={confirmMulligan}
                >
                  {mulliganSelected.size > 0
                    ? `Redraw ${mulliganSelected.size} & Start Battle`
                    : 'Keep Hand & Start Battle'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Card Detail Inspector Modal */}
      {inspectedCard && (
        <div className="modal-backdrop" onClick={() => setInspectedCard(null)}>
          <div
            className="modal-panel"
            style={{ maxWidth: '400px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <CardView card={inspectedCard} size="large" />
            <p
              style={{
                margin: 0,
                fontStyle: 'italic',
                color: 'var(--text-secondary)',
                fontSize: '0.9rem',
              }}
            >
              “{inspectedCard.flavor}”
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setInspectedCard(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Victory / Defeat Modal with Instant Rematch & Swap Decks */}
      {state.phase === 'GAME_OVER' && (
        <div className="modal-backdrop">
          <div className="modal-panel" style={{ maxWidth: '460px' }}>
            <h2 style={{ fontSize: '2.1rem' }}>
              {state.winner === state.viewer ? '★ VICTORY! ★' : 'DEFEAT'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '1.02rem' }}>
              {state.winReason}
            </p>
            {rematchStatusText && (
              <div style={{ color: 'var(--gold-bright)', fontWeight: 600, fontSize: '0.92rem' }}>
                {rematchStatusText}
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary btn-lg" onClick={onRematch}>
                Instant Rematch
              </button>
              <button type="button" className="btn btn-secondary btn-lg" onClick={onSwapDecks}>
                Swap Decks
              </button>
              <button type="button" className="btn btn-ghost" onClick={onExit}>
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
