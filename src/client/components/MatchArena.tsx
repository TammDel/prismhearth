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
  onBlockingModalChange?: (open: boolean) => void;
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

interface StrikeBeam {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

interface SecretRevealItem {
  id: number;
  card: CardDefinition;
  ownerName: string;
}

interface ActionFeedItem {
  text: string;
  thumb?: string;
}

interface CardSpotlightItem {
  id: number;
  card: CardDefinition;
  actorName: string;
}

function getTargetCenter(target: TargetRef): { x: number; y: number } {
  const el =
    target.kind === 'HERO'
      ? document.querySelector(
          `[data-target-kind="HERO"][data-target-player="${target.player}"]`
        )
      : document.querySelector(
          `[data-target-kind="MINION"][data-target-uid="${target.uid}"]`
        );
  const rect = el?.getBoundingClientRect();
  return rect
    ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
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
  onBlockingModalChange,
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
  const [secretQueue, setSecretQueue] = useState<SecretRevealItem[]>([]);
  const [floatFx, setFloatFx] = useState<FloatFx[]>([]);
  const [strikeBeams, setStrikeBeams] = useState<StrikeBeam[]>([]);
  const [lungingMap, setLungingMap] = useState<Record<string, { dx: number; dy: number }>>({});
  const [shakingTargets, setShakingTargets] = useState<Set<string>>(new Set());
  const [actionFeed, setActionFeed] = useState<ActionFeedItem | null>(null);
  const [cardSpotlight, setCardSpotlight] = useState<CardSpotlightItem | null>(null);
  const fxCounterRef = useRef(0);

  const isMyTurn = state.phase === 'PLAYING' && state.activePlayer === state.viewer;
  const myFaction = FACTIONS[state.self.faction];
  const oppFaction = FACTIONS[state.opponent.faction];
  const activeSecretModal = secretQueue[0] ?? null;

  // Notify parent (e.g. pause AI turn timer) whenever a click-to-dismiss Secret popup is open
  useEffect(() => {
    onBlockingModalChange?.(secretQueue.length > 0);
  }, [secretQueue.length, onBlockingModalChange]);

  const dismissActiveSecret = useCallback(() => {
    sfx.click();
    setSecretQueue((prev) => prev.slice(1));
  }, []);

  // Clear selection when turn or phase changes
  useEffect(() => {
    setSelection(null);
    setDrag(null);
  }, [state.activePlayer, state.phase, state.turn]);

  // Reset per-match UI on rematch
  useEffect(() => {
    setMulliganSelected(new Set());
    setSecretQueue([]);
    setActionFeed(null);
    setCardSpotlight(null);
  }, [state.matchId]);

  const spawnFxForTarget = useCallback(
    (target: TargetRef, text: string, tone: FloatFx['tone']) => {
      const { x, y } = getTargetCenter(target);
      fxCounterRef.current += 1;
      const id = fxCounterRef.current;
      setFloatFx((prev) => [...prev, { id, x, y, text, tone }]);
      window.setTimeout(() => {
        setFloatFx((prev) => prev.filter((item) => item.id !== id));
      }, 1200);
    },
    []
  );

  const triggerHitShake = useCallback((target: TargetRef) => {
    const key = target.kind === 'HERO' ? `HERO_${target.player}` : `MINION_${target.uid}`;
    setShakingTargets((prev) => new Set(prev).add(key));
    window.setTimeout(() => {
      setShakingTargets((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }, 480);
  }, []);

  const spawnBeam = useCallback((from: TargetRef, to: TargetRef, color: string) => {
    const p1 = getTargetCenter(from);
    const p2 = getTargetCenter(to);
    fxCounterRef.current += 1;
    const id = fxCounterRef.current;
    setStrikeBeams((prev) => [...prev, { id, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, color }]);
    window.setTimeout(() => {
      setStrikeBeams((prev) => prev.filter((b) => b.id !== id));
    }, 620);
  }, []);

  // Process visual & audio events when a new batch arrives
  useEffect(() => {
    if (!latestEvents || latestEvents.length === 0) return;

    for (const ev of latestEvents) {
      switch (ev.type) {
        case 'TURN_START': {
          sfx.turnStart();
          const who = ev.player === state.viewer ? 'YOUR TURN' : `${state.opponent.name}'S TURN`;
          setTurnToast(who);
          setActionFeed({
            text: `Turn ${ev.turn} — ${ev.player === state.viewer ? 'Your turn' : `${state.opponent.name}'s turn`}`,
            thumb:
              ev.player === state.self.id
                ? myFaction.heroes[state.self.heroGender].art
                : oppFaction.heroes[state.opponent.heroGender].art,
          });
          window.setTimeout(() => setTurnToast(null), 1200);
          break;
        }
        case 'CARD_DRAWN':
          if (ev.player === state.viewer) sfx.draw();
          break;
        case 'CARD_PLAYED': {
          const actorName = ev.player === state.self.id ? state.self.name : state.opponent.name;
          if (ev.cardType === 'MINION') sfx.summon();
          else if (ev.cardType === 'SECRET') sfx.secretSet();
          else sfx.spell();

          if (ev.cardId === 'hidden_secret') {
            setActionFeed({
              text: `${actorName} set a hidden Secret (?)`,
              thumb: oppFaction.heroes[state.opponent.heroGender].art,
            });
          } else {
            const cardDef = getCard(ev.cardId);
            setActionFeed({
              text:
                ev.cardType === 'MINION'
                  ? `${actorName} summoned ${cardDef.name}`
                  : ev.cardType === 'SECRET'
                    ? `${actorName} set a Secret`
                    : `${actorName} cast ${cardDef.name}`,
              thumb: cardDef.art,
            });

            // Show a clear card spotlight when opponent/AI plays a visible card
            if (ev.player !== state.viewer && ev.cardType !== 'SECRET') {
              fxCounterRef.current += 1;
              const spotId = fxCounterRef.current;
              setCardSpotlight({ id: spotId, card: cardDef, actorName });
              window.setTimeout(() => {
                setCardSpotlight((curr) => (curr?.id === spotId ? null : curr));
              }, 1600);
            }
          }

          if (ev.target) {
            spawnBeam({ kind: 'HERO', player: ev.player }, ev.target, '#38bdf8');
          }
          break;
        }
        case 'HERO_POWER_USED': {
          const actorName = ev.player === state.self.id ? state.self.name : state.opponent.name;
          const actorArt =
            ev.player === state.self.id
              ? myFaction.heroes[state.self.heroGender].art
              : oppFaction.heroes[state.opponent.heroGender].art;
          setActionFeed({ text: `${actorName} used ${ev.name}`, thumb: actorArt });
          if (ev.target) {
            spawnBeam({ kind: 'HERO', player: ev.player }, ev.target, '#fde047');
          }
          break;
        }
        case 'ATTACK_DECLARED': {
          sfx.attack();
          const fromRef: TargetRef = { kind: 'MINION', uid: ev.attackerUid };
          const p1 = getTargetCenter(fromRef);
          const p2 = getTargetCenter(ev.target);
          const dx = Math.round((p2.x - p1.x) * 0.48);
          const dy = Math.round((p2.y - p1.y) * 0.48);

          setLungingMap((prev) => ({ ...prev, [ev.attackerUid]: { dx, dy } }));
          window.setTimeout(() => {
            setLungingMap((prev) => {
              const copy = { ...prev };
              delete copy[ev.attackerUid];
              return copy;
            });
          }, 480);

          spawnBeam(
            fromRef,
            ev.target,
            ev.attackerOwner === state.viewer ? '#fde047' : '#fb7185'
          );
          triggerHitShake(ev.target);

          const attackerMinion =
            state.self.board.find((m) => m.uid === ev.attackerUid) ??
            state.opponent.board.find((m) => m.uid === ev.attackerUid);
          const atkCard = attackerMinion ? getCard(attackerMinion.cardId) : null;
          const targetLabel =
            ev.target.kind === 'HERO'
              ? ev.target.player === state.self.id
                ? state.self.name
                : state.opponent.name
              : (() => {
                  const targetUid = ev.target.uid;
                  const tm =
                    state.self.board.find((m) => m.uid === targetUid) ??
                    state.opponent.board.find((m) => m.uid === targetUid);
                  return tm ? getCard(tm.cardId).name : 'a minion';
                })();
          setActionFeed({
            text: `${atkCard?.name ?? 'Minion'} attacked ${targetLabel}!`,
            thumb: atkCard?.art,
          });
          break;
        }
        case 'DAMAGE':
          triggerHitShake(ev.target);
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
          triggerHitShake({ kind: 'MINION', uid: ev.targetUid });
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
          fxCounterRef.current += 1;
          const id = fxCounterRef.current;
          // Push to click-to-dismiss queue so player ALWAYS gets time to read it!
          setSecretQueue((prev) => [...prev, { id, card: secCard, ownerName }]);
          setActionFeed({
            text: `Secret Triggered! ${ownerName}'s ${secCard.name}`,
            thumb: secCard.art,
          });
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

  // Keyboard shortcuts: Escape cancels selection / closes modals; Enter/Space dismisses Secret modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeSecretModal && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        dismissActiveSecret();
        return;
      }
      if (e.key === 'Escape') {
        setSelection(null);
        setDrag(null);
        setInspectedCard(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSecretModal, dismissActiveSecret]);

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

      {/* Top-Left Live Action Feed Pill */}
      {actionFeed && state.phase === 'PLAYING' && (
        <div className="action-feed-pill">
          {actionFeed.thumb && (
            <img className="action-feed-thumb" src={actionFeed.thumb} alt="" />
          )}
          <span className="action-feed-text">{actionFeed.text}</span>
        </div>
      )}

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
          isHitShaking={shakingTargets.has(`HERO_${state.opponent.id}`)}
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
                lungeVector={lungingMap[m.uid] ?? null}
                isHitShaking={shakingTargets.has(`MINION_${m.uid}`)}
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
                lungeVector={lungingMap[m.uid] ?? null}
                isHitShaking={shakingTargets.has(`MINION_${m.uid}`)}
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
          isHitShaking={shakingTargets.has(`HERO_${state.self.id}`)}
          secrets={state.self.secrets}
          secretCount={state.self.secrets.length}
          onHeroClick={() => handleHeroClick(state.self.id)}
          onHeroPowerClick={handleHeroPowerClick}
          onInspectCard={setInspectedCard}
        />

        {/* Friendly Hand Tray */}
        <div className="hand-tray" onClick={(e) => e.stopPropagation()}>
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
                  showInspectButton={true}
                  onClick={() => handleHandCardClick(cardInst.uid, def)}
                  onPointerDown={(e) => handleHandCardPointerDown(e, cardInst.uid, def)}
                  onInspect={setInspectedCard}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Opponent Card-Played Spotlight */}
      {cardSpotlight && (
        <div className="played-card-spotlight">
          <div className="played-card-spotlight-label">
            {cardSpotlight.actorName} played:
          </div>
          <CardView card={cardSpotlight.card} />
        </div>
      )}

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

      {/* Animated Combat Strike Beams & Spell Projectiles */}
      {strikeBeams.map((beam) => (
        <svg key={beam.id} className="strike-beam-svg">
          <defs>
            <marker
              id={`strike_head_${beam.id}`}
              markerWidth="14"
              markerHeight="12"
              refX="10"
              refY="6"
              orient="auto"
            >
              <polygon points="0 0, 14 6, 0 12" fill={beam.color} />
            </marker>
          </defs>
          <path
            d={`M ${beam.x1} ${beam.y1} Q ${(beam.x1 + beam.x2) / 2} ${
              Math.min(beam.y1, beam.y2) - 42
            } ${beam.x2} ${beam.y2}`}
            fill="none"
            stroke={beam.color}
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.35"
          />
          <path
            d={`M ${beam.x1} ${beam.y1} Q ${(beam.x1 + beam.x2) / 2} ${
              Math.min(beam.y1, beam.y2) - 42
            } ${beam.x2} ${beam.y2}`}
            fill="none"
            stroke={beam.color}
            strokeWidth="4"
            strokeLinecap="round"
            markerEnd={`url(#strike_head_${beam.id})`}
          />
        </svg>
      ))}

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

      {/* Interactive Click-to-Dismiss Secret Reveal Modal */}
      {activeSecretModal && (
        <div className="modal-backdrop" onClick={dismissActiveSecret}>
          <div className="secret-modal-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                fontSize: '0.82rem',
                textTransform: 'uppercase',
                letterSpacing: '0.14em',
                color: '#f0abfc',
                fontWeight: 800,
              }}
            >
              ★ Secret Triggered · {activeSecretModal.ownerName} ★
            </div>
            <img
              className="secret-modal-art"
              src={activeSecretModal.card.art}
              alt={activeSecretModal.card.name}
            />
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: '1.6rem',
                color: '#ffffff',
              }}
            >
              {activeSecretModal.card.name}
            </h2>
            <p style={{ margin: 0, fontSize: '1.05rem', color: '#f3e8ff', lineHeight: 1.45 }}>
              {activeSecretModal.card.description}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={dismissActiveSecret}
            >
              {secretQueue.length > 1
                ? `Got it — Next Secret (${secretQueue.length - 1} more)`
                : 'Got it — Continue'}
            </button>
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

      {/* Big Card Artwork Showcase Modal */}
      {inspectedCard && (
        <div className="modal-backdrop" onClick={() => setInspectedCard(null)}>
          <div className="art-inspect-modal" onClick={(e) => e.stopPropagation()}>
            <img
              className="art-inspect-card-img"
              src={inspectedCard.art}
              alt={inspectedCard.name}
            />
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--gold-bright)' }}>
              {inspectedCard.name}
            </h2>
            <div className="art-inspect-stats-row">
              <span className="art-stat-pill mana">💎 {inspectedCard.cost} Mana</span>
              <span className="art-stat-pill">
                {inspectedCard.legendary ? '★ Legendary ' : ''}
                {inspectedCard.type}
              </span>
              {inspectedCard.type === 'MINION' && (
                <>
                  <span className="art-stat-pill atk">⚔ {inspectedCard.attack} Attack</span>
                  <span className="art-stat-pill hp">♥ {inspectedCard.health} Health</span>
                </>
              )}
            </div>
            <p style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
              {inspectedCard.description}
            </p>
            <p
              style={{
                margin: 0,
                fontStyle: 'italic',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
              }}
            >
              “{inspectedCard.flavor}”
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setInspectedCard(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Victory / Defeat Modal with Instant Rematch & Swap Decks */}
      {state.phase === 'GAME_OVER' && !activeSecretModal && (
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
