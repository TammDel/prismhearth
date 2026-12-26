import { getCard } from './cards';
import { applyAction, getAllLegalActions, otherPlayer } from './engine';
import { AIDifficulty, GameAction, GameState, MinionInstance } from './types';

function scoreMinion(m: MinionInstance): number {
  let val = m.attack * 2.1 + m.health * 1.9 + 1.4;
  if (m.hasDivineShield) val += m.attack * 0.9 + 2.2;
  if (m.keywords.includes('TAUNT')) val += 1.6;
  if (m.keywords.includes('LIFESTEAL')) val += m.attack * 0.8 + 1.2;
  const def = getCard(m.cardId);
  if (def.deathrattle && def.deathrattle.length > 0) val += 1.5;
  return val;
}

export function evaluateState(state: GameState, player: 0 | 1): number {
  const enemy = otherPlayer(player);
  if (state.phase === 'GAME_OVER') {
    return state.winner === player ? 100_000 : -100_000;
  }

  const me = state.players[player];
  const opp = state.players[enemy];

  let score = 0;
  // Hero survivability & lethal pressure
  const myEhp = me.health + me.shield * 0.9;
  const oppEhp = opp.health + opp.shield * 0.9;
  score += myEhp * 2.4 - oppEhp * 2.8;
  if (oppEhp <= 6) score += (7 - oppEhp) * 3.0;
  if (myEhp <= 6) score -= (7 - myEhp) * 3.5;

  // Board value
  for (const m of me.board) score += scoreMinion(m);
  for (const m of opp.board) score -= scoreMinion(m) * 1.12;

  // Card advantage & secrets
  score += me.hand.length * 2.6 - opp.hand.length * 1.8;
  score += me.secrets.length * 3.8 - opp.secrets.length * 2.2;

  // Slightly reward spending mana on tempo during our turn
  if (state.activePlayer === player) {
    score -= me.mana * 0.25;
  }

  return score;
}

export function chooseAIMulligan(
  state: GameState,
  aiPlayer: 0 | 1,
  difficulty: AIDifficulty
): string[] {
  const hand = state.players[aiPlayer].hand;
  if (difficulty === 'easy') {
    return hand.filter((c) => getCard(c.cardId).cost >= 5).map((c) => c.uid);
  }
  const replace: string[] = [];
  let keptOneOrTwo = 0;
  for (const c of hand) {
    const def = getCard(c.cardId);
    if (def.cost <= 2) {
      keptOneOrTwo += 1;
    } else if (def.cost === 3 && keptOneOrTwo > 0 && def.type === 'MINION') {
      // Keep a strong 3-drop minion if we have an early play
    } else {
      replace.push(c.uid);
    }
  }
  return replace;
}

export function chooseAINextAction(
  state: GameState,
  aiPlayer: 0 | 1,
  difficulty: AIDifficulty
): GameAction {
  const legal = getAllLegalActions(state, aiPlayer);
  if (legal.length <= 1) {
    return { type: 'END_TURN', player: aiPlayer };
  }

  const nonEnd = legal.filter((a) => a.type !== 'END_TURN');

  // Easy AI: plays cards and attacks with gentle imperfection so beginners can win
  if (difficulty === 'easy') {
    const playable = nonEnd.filter((a) => a.type === 'PLAY_CARD' || a.type === 'ATTACK');
    if (playable.length === 0) {
      const hp = nonEnd.find((a) => a.type === 'HERO_POWER');
      return hp && Math.random() < 0.7 ? hp : { type: 'END_TURN', player: aiPlayer };
    }
    // Still notice obvious 1-hit lethal
    for (const action of nonEnd) {
      const next = applyAction(state, action).state;
      if (next.phase === 'GAME_OVER' && next.winner === aiPlayer) return action;
    }
    if (Math.random() < 0.35) {
      return playable[Math.floor(Math.random() * playable.length)];
    }
    return bestSingleStep(state, aiPlayer, legal);
  }

  if (difficulty === 'medium') {
    return bestSingleStep(state, aiPlayer, legal);
  }

  // Hard AI: beam search up to 3 actions deep within the current turn
  return bestBeamSearchAction(state, aiPlayer, legal);
}

function bestSingleStep(
  state: GameState,
  aiPlayer: 0 | 1,
  legal: GameAction[]
): GameAction {
  const baseline = evaluateState(state, aiPlayer);
  let bestAction: GameAction = { type: 'END_TURN', player: aiPlayer };
  let bestScore = baseline + 0.05;

  for (const action of legal) {
    if (action.type === 'END_TURN') continue;
    const next = applyAction(state, action).state;
    const score = evaluateState(next, aiPlayer);
    if (score > bestScore) {
      bestScore = score;
      bestAction = action;
    }
  }
  return bestAction;
}

function bestBeamSearchAction(
  state: GameState,
  aiPlayer: 0 | 1,
  legal: GameAction[]
): GameAction {
  interface Node {
    firstAction: GameAction;
    state: GameState;
    score: number;
  }

  const nonEnd = legal.filter((a) => a.type !== 'END_TURN');
  if (nonEnd.length === 0) return { type: 'END_TURN', player: aiPlayer };

  let beam: Node[] = [];
  for (const action of nonEnd) {
    const next = applyAction(state, action).state;
    const score = evaluateState(next, aiPlayer);
    if (next.phase === 'GAME_OVER' && next.winner === aiPlayer) {
      return action;
    }
    beam.push({ firstAction: action, state: next, score });
  }

  beam.sort((a, b) => b.score - a.score);
  let bestOverall: Node = beam[0];
  beam = beam.slice(0, 7);

  // Expand 2 more plies within the same turn
  for (let depth = 0; depth < 2; depth++) {
    const nextBeam: Node[] = [];
    for (const node of beam) {
      if (node.state.phase !== 'PLAYING' || node.state.activePlayer !== aiPlayer) {
        continue;
      }
      const nextActions = getAllLegalActions(node.state, aiPlayer).filter(
        (a) => a.type !== 'END_TURN'
      );
      for (const act of nextActions.slice(0, 12)) {
        const after = applyAction(node.state, act).state;
        const sc = evaluateState(after, aiPlayer);
        const candidate: Node = {
          firstAction: node.firstAction,
          state: after,
          score: sc,
        };
        if (sc > bestOverall.score) {
          bestOverall = candidate;
        }
        if (after.phase === 'GAME_OVER' && after.winner === aiPlayer) {
          return node.firstAction;
        }
        nextBeam.push(candidate);
      }
    }
    if (nextBeam.length === 0) break;
    nextBeam.sort((a, b) => b.score - a.score);
    beam = nextBeam.slice(0, 6);
  }

  const currentScore = evaluateState(state, aiPlayer);
  if (bestOverall.score <= currentScore + 0.05) {
    return { type: 'END_TURN', player: aiPlayer };
  }
  return bestOverall.firstAction;
}
