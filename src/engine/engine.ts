import { CARDS, FACTIONS, getCard } from './cards';
import {
  CardInstance,
  EffectSpec,
  FactionId,
  GameAction,
  GameEvent,
  GameState,
  HeroGender,
  Keyword,
  MATCH_RULES,
  MinionInstance,
  PlayerState,
  SanitizedGameState,
  SecretTrigger,
  TargetRef,
  TargetType,
} from './types';

export interface CreateMatchOptions {
  matchId?: string;
  seed?: number;
  firstPlayer?: 0 | 1;
  players: [
    { name: string; faction: FactionId; heroGender: HeroGender },
    { name: string; faction: FactionId; heroGender: HeroGender },
  ];
}

export interface ActionResult {
  state: GameState;
  events: GameEvent[];
}

function nextRandom(state: GameState): number {
  let t = (state.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function shuffle<T>(state: GameState, arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(state) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeUid(state: GameState, prefix: string): string {
  state.nextUid += 1;
  return `${prefix}_${state.nextUid}`;
}

export function otherPlayer(p: 0 | 1): 0 | 1 {
  return p === 0 ? 1 : 0;
}

function buildDeck(state: GameState, faction: FactionId): CardInstance[] {
  const recipe = FACTIONS[faction].deckRecipe;
  const deck: CardInstance[] = [];
  for (const entry of recipe) {
    for (let i = 0; i < entry.count; i++) {
      deck.push({ uid: makeUid(state, 'c'), cardId: entry.cardId });
    }
  }
  return shuffle(state, deck);
}

export function createMatch(options: CreateMatchOptions): ActionResult {
  const seed = options.seed ?? Math.floor(Math.random() * 1_000_000_000);
  const state: GameState = {
    matchId: options.matchId ?? `match_${Date.now().toString(36)}`,
    phase: 'MULLIGAN',
    turn: 0,
    activePlayer: 0,
    winner: null,
    winReason: null,
    nextUid: 0,
    rngState: seed,
    players: [
      createEmptyPlayer(0, options.players[0]),
      createEmptyPlayer(1, options.players[1]),
    ],
    log: [],
  };

  state.activePlayer =
    options.firstPlayer !== undefined
      ? options.firstPlayer
      : nextRandom(state) < 0.5
        ? 0
        : 1;

  for (const pid of [0, 1] as const) {
    state.players[pid].deck = buildDeck(state, state.players[pid].faction);
  }

  const first = state.activePlayer;
  const second = otherPlayer(first);

  const events: GameEvent[] = [];
  for (let i = 0; i < MATCH_RULES.P1_STARTING_HAND; i++) {
    drawOneCard(state, first, events, true);
  }
  for (let i = 0; i < MATCH_RULES.P2_STARTING_HAND; i++) {
    drawOneCard(state, second, events, true);
  }

  state.log.push(
    `Match started! ${state.players[first].name} goes first. Mulligan phase begins.`
  );
  return { state, events };
}

function createEmptyPlayer(
  id: 0 | 1,
  cfg: { name: string; faction: FactionId; heroGender: HeroGender }
): PlayerState {
  return {
    id,
    name: cfg.name,
    faction: cfg.faction,
    heroGender: cfg.heroGender,
    health: MATCH_RULES.STARTING_HEALTH,
    maxHealth: MATCH_RULES.STARTING_HEALTH,
    shield: 0,
    mana: 0,
    maxMana: 0,
    heroPowerUsed: false,
    fatigueCount: 0,
    deck: [],
    hand: [],
    board: [],
    secrets: [],
    mulliganDone: false,
  };
}

function drawOneCard(
  state: GameState,
  pid: 0 | 1,
  events: GameEvent[],
  opening = false
): void {
  const player = state.players[pid];
  if (player.deck.length === 0) {
    if (opening) return;
    player.fatigueCount += 1;
    const dmg = player.fatigueCount;
    events.push({ type: 'FATIGUE', player: pid, amount: dmg });
    state.log.push(`${player.name} takes ${dmg} Fatigue damage!`);
    damageHero(state, pid, dmg, events);
    return;
  }

  const card = player.deck.pop()!;
  if (player.hand.length >= MATCH_RULES.MAX_HAND_SIZE) {
    events.push({ type: 'CARD_DRAWN', player: pid, cardId: card.cardId, burned: true });
    state.log.push(`${player.name}'s hand is full! ${getCard(card.cardId).name} burned.`);
    return;
  }

  player.hand.push(card);
  events.push({ type: 'CARD_DRAWN', player: pid, cardId: card.cardId });
}

function startTurn(state: GameState, pid: 0 | 1, events: GameEvent[]): void {
  state.activePlayer = pid;
  state.turn += 1;
  const player = state.players[pid];
  player.maxMana = Math.min(MATCH_RULES.MAX_MANA, player.maxMana + 1);
  player.mana = player.maxMana;
  player.heroPowerUsed = false;

  for (const m of player.board) {
    m.summonedThisTurn = false;
    m.canAttack = true;
    m.attacksRemaining = 1;
  }

  events.push({ type: 'TURN_START', player: pid, turn: state.turn });
  state.log.push(`--- Turn ${state.turn}: ${player.name} (${player.mana} Mana) ---`);
  drawOneCard(state, pid, events);
  checkGameOver(state, events);
}

function summonMinion(
  state: GameState,
  pid: 0 | 1,
  cardId: string,
  events: GameEvent[]
): MinionInstance | null {
  const player = state.players[pid];
  if (player.board.length >= MATCH_RULES.MAX_BOARD_SIZE) {
    return null;
  }
  const def = getCard(cardId);
  const keywords = [...(def.keywords ?? [])];
  const hasCharge = keywords.includes('CHARGE');
  const hasRush = keywords.includes('RUSH');
  const minion: MinionInstance = {
    uid: makeUid(state, 'm'),
    cardId: def.id,
    owner: pid,
    attack: def.attack ?? 1,
    health: def.health ?? 1,
    maxHealth: def.health ?? 1,
    keywords,
    hasDivineShield: keywords.includes('DIVINE_SHIELD'),
    canAttack: hasCharge || hasRush,
    summonedThisTurn: true,
    attacksRemaining: hasCharge || hasRush ? 1 : 0,
  };
  player.board.push(minion);
  events.push({ type: 'MINION_SUMMONED', player: pid, uid: minion.uid, cardId: def.id });
  return minion;
}

function findMinion(state: GameState, uid: string): MinionInstance | null {
  for (const p of state.players) {
    const found = p.board.find((m) => m.uid === uid);
    if (found) return found;
  }
  return null;
}

function damageHero(
  state: GameState,
  pid: 0 | 1,
  amount: number,
  events: GameEvent[]
): number {
  if (amount <= 0) return 0;
  const player = state.players[pid];
  const shieldAbsorbed = Math.min(player.shield, amount);
  player.shield -= shieldAbsorbed;
  const hpDmg = amount - shieldAbsorbed;
  player.health -= hpDmg;
  events.push({
    type: 'DAMAGE',
    target: { kind: 'HERO', player: pid },
    amount,
    shieldAbsorbed,
  });
  return amount;
}

function damageMinion(
  state: GameState,
  minion: MinionInstance,
  amount: number,
  events: GameEvent[]
): number {
  if (amount <= 0) return 0;
  if (minion.hasDivineShield) {
    minion.hasDivineShield = false;
    minion.keywords = minion.keywords.filter((k) => k !== 'DIVINE_SHIELD');
    events.push({ type: 'DIVINE_SHIELD_POPPED', targetUid: minion.uid });
    return 0;
  }
  minion.health -= amount;
  events.push({
    type: 'DAMAGE',
    target: { kind: 'MINION', uid: minion.uid },
    amount,
  });
  return amount;
}

function healHero(
  state: GameState,
  pid: 0 | 1,
  amount: number,
  events: GameEvent[]
): void {
  if (amount <= 0) return;
  const player = state.players[pid];
  const healed = Math.min(amount, player.maxHealth - player.health);
  if (healed > 0) {
    player.health += healed;
    events.push({ type: 'HEAL', target: { kind: 'HERO', player: pid }, amount: healed });
  }
}

function healMinion(minion: MinionInstance, amount: number, events: GameEvent[]): void {
  if (amount <= 0) return;
  const healed = Math.min(amount, minion.maxHealth - minion.health);
  if (healed > 0) {
    minion.health += healed;
    events.push({ type: 'HEAL', target: { kind: 'MINION', uid: minion.uid }, amount: healed });
  }
}

function buffMinion(
  minion: MinionInstance,
  attack: number,
  health: number,
  grantKeywords: Keyword[] | undefined,
  events: GameEvent[]
): void {
  minion.attack += attack;
  minion.health += health;
  minion.maxHealth += health;
  if (grantKeywords) {
    for (const kw of grantKeywords) {
      if (!minion.keywords.includes(kw)) {
        minion.keywords.push(kw);
      }
      if (kw === 'DIVINE_SHIELD') {
        minion.hasDivineShield = true;
      }
      if ((kw === 'RUSH' || kw === 'CHARGE') && minion.summonedThisTurn && !minion.canAttack) {
        minion.canAttack = true;
        minion.attacksRemaining = 1;
      }
    }
  }
  events.push({ type: 'BUFF_APPLIED', targetUid: minion.uid, attack, health });
}

function applyEffects(
  state: GameState,
  caster: 0 | 1,
  effects: EffectSpec[] | undefined,
  target: TargetRef | undefined,
  sourceMinion: MinionInstance | null,
  events: GameEvent[]
): void {
  if (!effects || effects.length === 0) return;
  const enemy = otherPlayer(caster);

  for (const eff of effects) {
    switch (eff.kind) {
      case 'DAMAGE_TARGET': {
        if (!target) break;
        if (target.kind === 'HERO') {
          damageHero(state, target.player, eff.amount, events);
        } else {
          const m = findMinion(state, target.uid);
          if (m) {
            damageMinion(state, m, eff.amount, events);
            if (eff.drawIfKilled && m.health <= 0) {
              drawOneCard(state, caster, events);
            }
          }
        }
        break;
      }
      case 'DAMAGE_ENEMY_HERO': {
        damageHero(state, enemy, eff.amount, events);
        break;
      }
      case 'DAMAGE_RANDOM_ENEMY': {
        const candidates: TargetRef[] = [
          { kind: 'HERO', player: enemy },
          ...state.players[enemy].board
            .filter((m) => m.health > 0)
            .map((m): TargetRef => ({ kind: 'MINION', uid: m.uid })),
        ];
        const chosen = candidates[Math.floor(nextRandom(state) * candidates.length)];
        if (chosen.kind === 'HERO') {
          damageHero(state, chosen.player, eff.amount, events);
        } else {
          const m = findMinion(state, chosen.uid);
          if (m) damageMinion(state, m, eff.amount, events);
        }
        break;
      }
      case 'DAMAGE_ALL_ENEMY_MINIONS': {
        for (const m of [...state.players[enemy].board]) {
          damageMinion(state, m, eff.amount, events);
        }
        break;
      }
      case 'DAMAGE_TARGET_AND_ALL_OTHER_ENEMIES': {
        if (!target) break;
        if (target.kind === 'HERO') {
          damageHero(state, enemy, eff.primary, events);
          for (const m of [...state.players[enemy].board]) {
            damageMinion(state, m, eff.splash, events);
          }
        } else {
          const primaryMinion = findMinion(state, target.uid);
          if (primaryMinion) {
            damageMinion(state, primaryMinion, eff.primary, events);
          }
          damageHero(state, enemy, eff.splash, events);
          for (const m of [...state.players[enemy].board]) {
            if (m.uid !== target.uid) {
              damageMinion(state, m, eff.splash, events);
            }
          }
        }
        break;
      }
      case 'HEAL_HERO': {
        healHero(state, caster, eff.amount, events);
        break;
      }
      case 'HEAL_TARGET': {
        if (!target) break;
        if (target.kind === 'HERO') {
          healHero(state, target.player, eff.amount, events);
        } else {
          const m = findMinion(state, target.uid);
          if (m) healMinion(m, eff.amount, events);
        }
        break;
      }
      case 'HEAL_ALL_FRIENDLY_AND_BUFF_MINIONS': {
        healHero(state, caster, eff.heal, events);
        for (const m of state.players[caster].board) {
          healMinion(m, eff.heal, events);
          buffMinion(m, eff.attack, eff.health, undefined, events);
        }
        break;
      }
      case 'BUFF_TARGET': {
        if (target && target.kind === 'MINION') {
          const m = findMinion(state, target.uid);
          if (m) {
            buffMinion(m, eff.attack, eff.health, eff.grantKeywords, events);
          }
        }
        if (eff.draw) {
          for (let i = 0; i < eff.draw; i++) drawOneCard(state, caster, events);
        }
        break;
      }
      case 'BUFF_OTHER_FRIENDLY_MINIONS': {
        for (const m of state.players[caster].board) {
          if (!sourceMinion || m.uid !== sourceMinion.uid) {
            buffMinion(m, eff.attack, eff.health, undefined, events);
          }
        }
        break;
      }
      case 'GAIN_SHIELD': {
        state.players[caster].shield += eff.amount;
        events.push({ type: 'SHIELD_GAINED', player: caster, amount: eff.amount });
        break;
      }
      case 'DRAW_CARDS': {
        for (let i = 0; i < eff.count; i++) {
          drawOneCard(state, caster, events);
        }
        break;
      }
      case 'SUMMON_TOKEN': {
        for (let i = 0; i < eff.count; i++) {
          summonMinion(state, caster, eff.cardId, events);
        }
        break;
      }
      case 'GAIN_TEMP_MANA': {
        state.players[caster].mana = Math.min(
          MATCH_RULES.MAX_MANA,
          state.players[caster].mana + eff.amount
        );
        break;
      }
      case 'SELF_DIVINE_SHIELD': {
        if (sourceMinion) {
          sourceMinion.hasDivineShield = true;
          if (!sourceMinion.keywords.includes('DIVINE_SHIELD')) {
            sourceMinion.keywords.push('DIVINE_SHIELD');
          }
        }
        break;
      }
    }
  }
}

function processDeaths(state: GameState, events: GameEvent[]): void {
  // Loop until no new minions die from chained deathrattles
  let safety = 0;
  while (safety < 12) {
    safety += 1;
    const dead: MinionInstance[] = [];
    for (const p of state.players) {
      const survivors: MinionInstance[] = [];
      for (const m of p.board) {
        if (m.health <= 0) {
          dead.push(m);
        } else {
          survivors.push(m);
        }
      }
      p.board = survivors;
    }

    if (dead.length === 0) break;

    for (const d of dead) {
      events.push({
        type: 'MINION_DIED',
        player: d.owner,
        uid: d.uid,
        cardId: d.cardId,
      });
      const def = getCard(d.cardId);
      if (def.deathrattle && def.deathrattle.length > 0) {
        state.log.push(`${def.name}'s Deathrattle triggered!`);
        applyEffects(state, d.owner, def.deathrattle, undefined, d, events);
      }
    }
  }

  checkGameOver(state, events);
}

function checkGameOver(state: GameState, events: GameEvent[]): void {
  if (state.phase === 'GAME_OVER') return;
  const p0Dead = state.players[0].health <= 0;
  const p1Dead = state.players[1].health <= 0;
  if (!p0Dead && !p1Dead) return;

  state.phase = 'GAME_OVER';
  if (p0Dead && p1Dead) {
    // Active player wins tie-breaker if both die simultaneously, or opponent if active died on own fatigue
    state.winner = otherPlayer(state.activePlayer);
    state.winReason = 'Both Heroes fell simultaneously!';
  } else if (p0Dead) {
    state.winner = 1;
    state.winReason = `${state.players[1].name} defeated ${state.players[0].name}!`;
  } else {
    state.winner = 0;
    state.winReason = `${state.players[0].name} defeated ${state.players[1].name}!`;
  }

  events.push({ type: 'GAME_OVER', winner: state.winner, reason: state.winReason });
  state.log.push(`Victory! ${state.winReason}`);
}

interface SecretTriggerContext {
  attacker?: MinionInstance;
  defender?: MinionInstance;
  playedMinion?: MinionInstance;
  redirectTarget?: TargetRef;
}

function triggerSecrets(
  state: GameState,
  secretOwner: 0 | 1,
  trigger: SecretTrigger,
  ctx: SecretTriggerContext,
  events: GameEvent[]
): void {
  const ownerState = state.players[secretOwner];
  const remaining: typeof ownerState.secrets = [];
  const enemy = otherPlayer(secretOwner);

  for (const sec of ownerState.secrets) {
    const def = getCard(sec.cardId);
    if (def.secretTrigger !== trigger || !def.secretEffect) {
      remaining.push(sec);
      continue;
    }

    // Check condition validity before popping
    if (
      def.secretEffect.kind === 'SUMMON_INTERCEPTOR' &&
      ownerState.board.length >= MATCH_RULES.MAX_BOARD_SIZE
    ) {
      remaining.push(sec);
      continue;
    }

    events.push({
      type: 'SECRET_TRIGGERED',
      owner: secretOwner,
      cardId: def.id,
      name: def.name,
    });
    state.log.push(`Secret triggered: ${ownerState.name}'s ${def.name}!`);

    const eff = def.secretEffect;
    switch (eff.kind) {
      case 'DAMAGE_ATTACKER': {
        if (ctx.attacker) {
          damageMinion(state, ctx.attacker, eff.amount, events);
        }
        break;
      }
      case 'SUMMON_INTERCEPTOR': {
        const guard = summonMinion(state, secretOwner, eff.cardId, events);
        if (guard) {
          ctx.redirectTarget = { kind: 'MINION', uid: guard.uid };
        }
        break;
      }
      case 'BUFF_DEFENDER': {
        if (ctx.defender) {
          buffMinion(ctx.defender, eff.attack, eff.health, undefined, events);
        }
        break;
      }
      case 'SUMMON_TOKEN': {
        summonMinion(state, secretOwner, eff.cardId, events);
        break;
      }
      case 'DAMAGE_PLAYED_MINION': {
        if (ctx.playedMinion) {
          damageMinion(state, ctx.playedMinion, eff.amount, events);
        }
        break;
      }
      case 'DAMAGE_ALL_ENEMY_MINIONS': {
        for (const m of [...state.players[enemy].board]) {
          damageMinion(state, m, eff.amount, events);
        }
        break;
      }
      case 'GAIN_SHIELD_AND_DRAW': {
        ownerState.shield += eff.shield;
        events.push({ type: 'SHIELD_GAINED', player: secretOwner, amount: eff.shield });
        for (let i = 0; i < eff.draw; i++) {
          drawOneCard(state, secretOwner, events);
        }
        break;
      }
      case 'GRANT_RANDOM_DIVINE_SHIELD_OR_SUMMON': {
        const eligible = ownerState.board.filter((m) => !m.hasDivineShield);
        if (eligible.length > 0) {
          const chosen = eligible[Math.floor(nextRandom(state) * eligible.length)];
          chosen.hasDivineShield = true;
          if (!chosen.keywords.includes('DIVINE_SHIELD')) {
            chosen.keywords.push('DIVINE_SHIELD');
          }
          events.push({ type: 'BUFF_APPLIED', targetUid: chosen.uid, attack: 0, health: 0 });
        } else {
          summonMinion(state, secretOwner, eff.fallbackCardId, events);
        }
        break;
      }
    }
  }

  ownerState.secrets = remaining;
}

export function getValidTargets(
  state: GameState,
  player: 0 | 1,
  targetType: TargetType | undefined
): TargetRef[] {
  if (!targetType || targetType === 'NONE') return [];
  const enemy = otherPlayer(player);
  const friendlyMinions: TargetRef[] = state.players[player].board.map((m) => ({
    kind: 'MINION',
    uid: m.uid,
  }));
  const enemyMinions: TargetRef[] = state.players[enemy].board.map((m) => ({
    kind: 'MINION',
    uid: m.uid,
  }));

  switch (targetType) {
    case 'ANY_ENEMY':
      return [{ kind: 'HERO', player: enemy }, ...enemyMinions];
    case 'ENEMY_MINION':
      return enemyMinions;
    case 'FRIENDLY_MINION':
      return friendlyMinions;
    case 'FRIENDLY_CHARACTER':
      return [{ kind: 'HERO', player }, ...friendlyMinions];
    case 'ANY_CHARACTER':
      return [
        { kind: 'HERO', player },
        { kind: 'HERO', player: enemy },
        ...friendlyMinions,
        ...enemyMinions,
      ];
    default:
      return [];
  }
}

export function getValidAttackTargets(
  state: GameState,
  player: 0 | 1,
  attackerUid: string
): TargetRef[] {
  if (state.phase !== 'PLAYING' || state.activePlayer !== player) return [];
  const attacker = state.players[player].board.find((m) => m.uid === attackerUid);
  if (!attacker || !attacker.canAttack || attacker.attacksRemaining <= 0 || attacker.attack <= 0) {
    return [];
  }

  const enemy = otherPlayer(player);
  const enemyBoard = state.players[enemy].board;
  const tauntMinions = enemyBoard.filter((m) => m.keywords.includes('TAUNT'));

  if (tauntMinions.length > 0) {
    return tauntMinions.map((m) => ({ kind: 'MINION', uid: m.uid }));
  }

  const targets: TargetRef[] = enemyBoard.map((m) => ({ kind: 'MINION', uid: m.uid }));
  const rushOnlyThisTurn =
    attacker.summonedThisTurn &&
    attacker.keywords.includes('RUSH') &&
    !attacker.keywords.includes('CHARGE');

  if (!rushOnlyThisTurn) {
    targets.unshift({ kind: 'HERO', player: enemy });
  }
  return targets;
}

export function canPlayCard(state: GameState, player: 0 | 1, cardUid: string): boolean {
  if (state.phase !== 'PLAYING' || state.activePlayer !== player) return false;
  const pState = state.players[player];
  const cardInst = pState.hand.find((c) => c.uid === cardUid);
  if (!cardInst) return false;
  const def = getCard(cardInst.cardId);

  if (def.cost > pState.mana) return false;
  if (def.type === 'MINION' && pState.board.length >= MATCH_RULES.MAX_BOARD_SIZE) return false;
  if (def.type === 'SECRET' && pState.secrets.some((s) => s.cardId === def.id)) return false;

  if (def.type === 'SPELL' && def.targetType && def.targetType !== 'NONE') {
    return getValidTargets(state, player, def.targetType).length > 0;
  }

  return true;
}

export function canUseHeroPower(state: GameState, player: 0 | 1): boolean {
  if (state.phase !== 'PLAYING' || state.activePlayer !== player) return false;
  const pState = state.players[player];
  const hp = FACTIONS[pState.faction].heroPower;
  if (pState.heroPowerUsed || pState.mana < hp.cost) return false;
  if (hp.targetType !== 'NONE') {
    return getValidTargets(state, player, hp.targetType).length > 0;
  }
  return true;
}

export function targetsEqual(a: TargetRef, b: TargetRef): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind === 'HERO' ? a.player === (b as { kind: 'HERO'; player: 0 | 1 }).player : a.uid === (b as { kind: 'MINION'; uid: string }).uid;
}

export function applyAction(prevState: GameState, action: GameAction): ActionResult {
  const state: GameState = structuredClone(prevState);
  const events: GameEvent[] = [];

  if (state.phase === 'GAME_OVER') {
    throw new Error('Match is already over');
  }

  switch (action.type) {
    case 'MULLIGAN': {
      if (state.phase !== 'MULLIGAN') throw new Error('Not in mulligan phase');
      const player = state.players[action.player];
      if (player.mulliganDone) throw new Error('Mulligan already submitted');

      const replaceSet = new Set(action.replaceUids);
      const kept: CardInstance[] = [];
      const returned: CardInstance[] = [];
      for (const c of player.hand) {
        if (replaceSet.has(c.uid)) {
          returned.push(c);
        } else {
          kept.push(c);
        }
      }

      player.hand = kept;
      for (let i = 0; i < returned.length; i++) {
        drawOneCard(state, action.player, events, true);
      }
      player.deck.push(...returned);
      player.deck = shuffle(state, player.deck);
      player.mulliganDone = true;

      if (state.players[0].mulliganDone && state.players[1].mulliganDone) {
        const second = otherPlayer(state.activePlayer);
        state.players[second].hand.push({
          uid: makeUid(state, 'coin'),
          cardId: 'the_coin',
        });
        state.phase = 'PLAYING';
        startTurn(state, state.activePlayer, events);
      }
      return { state, events };
    }

    case 'PLAY_CARD': {
      if (state.phase !== 'PLAYING' || state.activePlayer !== action.player) {
        throw new Error('Not your turn');
      }
      if (!canPlayCard(state, action.player, action.cardUid)) {
        throw new Error('Cannot play this card right now');
      }

      const player = state.players[action.player];
      const enemy = otherPlayer(action.player);
      const idx = player.hand.findIndex((c) => c.uid === action.cardUid);
      const [cardInst] = player.hand.splice(idx, 1);
      const def = getCard(cardInst.cardId);

      // Validate target when required
      const validTargets = getValidTargets(state, action.player, def.targetType);
      let chosenTarget = action.target;
      if (def.targetType && def.targetType !== 'NONE') {
        if (validTargets.length > 0) {
          if (!chosenTarget || !validTargets.some((t) => targetsEqual(t, chosenTarget!))) {
            throw new Error(`Invalid target for ${def.name}`);
          }
        } else {
          chosenTarget = undefined;
        }
      }

      player.mana -= def.cost;
      events.push({
        type: 'CARD_PLAYED',
        player: action.player,
        cardId: def.id,
        cardType: def.type,
        target: chosenTarget,
      });

      if (def.type === 'SECRET') {
        player.secrets.push({
          uid: makeUid(state, 'sec'),
          cardId: def.id,
          owner: action.player,
        });
        events.push({ type: 'SECRET_PLAYED', player: action.player });
        state.log.push(`${player.name} played a Secret.`);
      } else if (def.type === 'MINION') {
        state.log.push(`${player.name} summoned ${def.name}.`);
        const summoned = summonMinion(state, action.player, def.id, events);
        applyEffects(state, action.player, def.onPlay, chosenTarget, summoned, events);
        if (summoned) {
          triggerSecrets(
            state,
            enemy,
            'ON_OPPONENT_PLAY_MINION',
            { playedMinion: summoned },
            events
          );
        }
        processDeaths(state, events);
      } else {
        state.log.push(`${player.name} cast ${def.name}.`);
        triggerSecrets(state, enemy, 'ON_OPPONENT_CAST_SPELL', {}, events);
        applyEffects(state, action.player, def.onPlay, chosenTarget, null, events);
        processDeaths(state, events);
      }

      return { state, events };
    }

    case 'HERO_POWER': {
      if (state.phase !== 'PLAYING' || state.activePlayer !== action.player) {
        throw new Error('Not your turn');
      }
      if (!canUseHeroPower(state, action.player)) {
        throw new Error('Hero Power unavailable');
      }
      const player = state.players[action.player];
      const hp = FACTIONS[player.faction].heroPower;
      const validTargets = getValidTargets(state, action.player, hp.targetType);
      if (hp.targetType !== 'NONE') {
        if (!action.target || !validTargets.some((t) => targetsEqual(t, action.target!))) {
          throw new Error('Invalid Hero Power target');
        }
      }

      player.mana -= hp.cost;
      player.heroPowerUsed = true;
      events.push({
        type: 'HERO_POWER_USED',
        player: action.player,
        name: hp.name,
        target: action.target,
      });
      state.log.push(`${player.name} used ${hp.name}.`);
      applyEffects(state, action.player, [hp.effect], action.target, null, events);
      processDeaths(state, events);
      return { state, events };
    }

    case 'ATTACK': {
      if (state.phase !== 'PLAYING' || state.activePlayer !== action.player) {
        throw new Error('Not your turn');
      }
      const legalTargets = getValidAttackTargets(state, action.player, action.attackerUid);
      if (!legalTargets.some((t) => targetsEqual(t, action.target))) {
        throw new Error('Illegal attack target');
      }

      const attacker = state.players[action.player].board.find(
        (m) => m.uid === action.attackerUid
      )!;
      const enemy = otherPlayer(action.player);

      attacker.attacksRemaining -= 1;
      if (attacker.attacksRemaining <= 0) {
        attacker.canAttack = false;
      }

      let resolvedTarget: TargetRef = action.target;
      const secretCtx: SecretTriggerContext = {
        attacker,
        defender:
          action.target.kind === 'MINION'
            ? findMinion(state, action.target.uid) ?? undefined
            : undefined,
      };

      if (action.target.kind === 'HERO') {
        triggerSecrets(state, enemy, 'ON_ATTACK_HERO', secretCtx, events);
        if (secretCtx.redirectTarget) {
          resolvedTarget = secretCtx.redirectTarget;
        }
      } else {
        triggerSecrets(state, enemy, 'ON_ATTACK_MINION', secretCtx, events);
      }

      // Check if attacker died to a Secret before landing its hit
      if (attacker.health <= 0) {
        processDeaths(state, events);
        return { state, events };
      }

      events.push({
        type: 'ATTACK_DECLARED',
        attackerUid: attacker.uid,
        attackerOwner: action.player,
        target: resolvedTarget,
      });

      const atkDef = getCard(attacker.cardId);

      if (resolvedTarget.kind === 'HERO') {
        state.log.push(
          `${atkDef.name} attacked ${state.players[resolvedTarget.player].name} for ${attacker.attack}!`
        );
        const dealt = damageHero(state, resolvedTarget.player, attacker.attack, events);
        if (dealt > 0 && attacker.keywords.includes('LIFESTEAL')) {
          healHero(state, action.player, dealt, events);
        }
      } else {
        const defender = findMinion(state, resolvedTarget.uid);
        if (defender && defender.health > 0) {
          const defCard = getCard(defender.cardId);
          state.log.push(`${atkDef.name} clashed with ${defCard.name}!`);
          const dmgToDef = damageMinion(state, defender, attacker.attack, events);
          const dmgToAtk = damageMinion(state, attacker, defender.attack, events);

          if (dmgToDef > 0 && attacker.keywords.includes('LIFESTEAL')) {
            healHero(state, action.player, dmgToDef, events);
          }
          if (dmgToAtk > 0 && defender.keywords.includes('LIFESTEAL')) {
            healHero(state, defender.owner, dmgToAtk, events);
          }
        }
      }

      processDeaths(state, events);
      return { state, events };
    }

    case 'END_TURN': {
      if (state.phase !== 'PLAYING' || state.activePlayer !== action.player) {
        throw new Error('Not your turn');
      }
      startTurn(state, otherPlayer(action.player), events);
      return { state, events };
    }
  }
}

export function getAllLegalActions(state: GameState, player: 0 | 1): GameAction[] {
  if (state.phase !== 'PLAYING' || state.activePlayer !== player) return [];
  const actions: GameAction[] = [];
  const pState = state.players[player];

  // Playable cards
  for (const card of pState.hand) {
    if (!canPlayCard(state, player, card.uid)) continue;
    const def = getCard(card.cardId);
    const targets = getValidTargets(state, player, def.targetType);
    if (def.targetType && def.targetType !== 'NONE' && targets.length > 0) {
      for (const target of targets) {
        actions.push({ type: 'PLAY_CARD', player, cardUid: card.uid, target });
      }
    } else {
      actions.push({ type: 'PLAY_CARD', player, cardUid: card.uid });
    }
  }

  // Hero Power
  if (canUseHeroPower(state, player)) {
    const hp = FACTIONS[pState.faction].heroPower;
    const targets = getValidTargets(state, player, hp.targetType);
    if (hp.targetType !== 'NONE' && targets.length > 0) {
      for (const target of targets) {
        actions.push({ type: 'HERO_POWER', player, target });
      }
    } else {
      actions.push({ type: 'HERO_POWER', player });
    }
  }

  // Attacks
  for (const minion of pState.board) {
    const targets = getValidAttackTargets(state, player, minion.uid);
    for (const target of targets) {
      actions.push({ type: 'ATTACK', player, attackerUid: minion.uid, target });
    }
  }

  actions.push({ type: 'END_TURN', player });
  return actions;
}

export function sanitizeStateForPlayer(state: GameState, viewer: 0 | 1): SanitizedGameState {
  const self = structuredClone(state.players[viewer]);
  const oppRaw = state.players[otherPlayer(viewer)];

  return {
    matchId: state.matchId,
    viewer,
    phase: state.phase,
    turn: state.turn,
    activePlayer: state.activePlayer,
    winner: state.winner,
    winReason: state.winReason,
    self,
    opponent: {
      id: oppRaw.id,
      name: oppRaw.name,
      faction: oppRaw.faction,
      heroGender: oppRaw.heroGender,
      health: oppRaw.health,
      maxHealth: oppRaw.maxHealth,
      shield: oppRaw.shield,
      mana: oppRaw.mana,
      maxMana: oppRaw.maxMana,
      heroPowerUsed: oppRaw.heroPowerUsed,
      fatigueCount: oppRaw.fatigueCount,
      deckCount: oppRaw.deck.length,
      handCount: oppRaw.hand.length,
      board: structuredClone(oppRaw.board),
      secretCount: oppRaw.secrets.length,
      mulliganDone: oppRaw.mulliganDone,
    },
    log: [...state.log.slice(-40)],
  };
}

export function sanitizeEventsForPlayer(events: GameEvent[], viewer: 0 | 1): GameEvent[] {
  return events.map((ev) => {
    if (ev.type === 'CARD_DRAWN' && ev.player !== viewer && !ev.burned) {
      return { type: 'CARD_DRAWN', player: ev.player };
    }
    if (ev.type === 'CARD_PLAYED' && ev.player !== viewer && ev.cardType === 'SECRET') {
      return {
        type: 'CARD_PLAYED',
        player: ev.player,
        cardId: 'hidden_secret',
        cardType: 'SECRET',
      };
    }
    return ev;
  });
}

export { CARDS };
