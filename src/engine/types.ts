export type FactionId = 'witches' | 'princesses' | 'cyberpunk' | 'scifi';

export type HeroGender = 'female' | 'male';

export type Keyword =
  | 'TAUNT'
  | 'RUSH'
  | 'CHARGE'
  | 'DIVINE_SHIELD'
  | 'LIFESTEAL';

export type CardType = 'MINION' | 'SPELL' | 'SECRET';

export type TargetType =
  | 'NONE'
  | 'ANY_ENEMY'
  | 'ENEMY_MINION'
  | 'FRIENDLY_MINION'
  | 'FRIENDLY_CHARACTER'
  | 'ANY_CHARACTER';

export type SecretTrigger =
  | 'ON_ATTACK_HERO'
  | 'ON_ATTACK_MINION'
  | 'ON_OPPONENT_PLAY_MINION'
  | 'ON_OPPONENT_CAST_SPELL';

export type EffectSpec =
  | { kind: 'DAMAGE_TARGET'; amount: number; drawIfKilled?: boolean }
  | { kind: 'DAMAGE_ENEMY_HERO'; amount: number }
  | { kind: 'DAMAGE_RANDOM_ENEMY'; amount: number }
  | { kind: 'DAMAGE_ALL_ENEMY_MINIONS'; amount: number }
  | { kind: 'DAMAGE_TARGET_AND_ALL_OTHER_ENEMIES'; primary: number; splash: number }
  | { kind: 'HEAL_HERO'; amount: number }
  | { kind: 'HEAL_TARGET'; amount: number }
  | { kind: 'HEAL_ALL_FRIENDLY_AND_BUFF_MINIONS'; heal: number; attack: number; health: number }
  | { kind: 'BUFF_TARGET'; attack: number; health: number; grantKeywords?: Keyword[]; draw?: number }
  | { kind: 'BUFF_OTHER_FRIENDLY_MINIONS'; attack: number; health: number }
  | { kind: 'GAIN_SHIELD'; amount: number }
  | { kind: 'DRAW_CARDS'; count: number }
  | { kind: 'SUMMON_TOKEN'; cardId: string; count: number }
  | { kind: 'GAIN_TEMP_MANA'; amount: number }
  | { kind: 'SELF_DIVINE_SHIELD' };

export type SecretEffectSpec =
  | { kind: 'DAMAGE_ATTACKER'; amount: number }
  | { kind: 'SUMMON_INTERCEPTOR'; cardId: string }
  | { kind: 'BUFF_DEFENDER'; attack: number; health: number }
  | { kind: 'SUMMON_TOKEN'; cardId: string }
  | { kind: 'DAMAGE_PLAYED_MINION'; amount: number }
  | { kind: 'DAMAGE_ALL_ENEMY_MINIONS'; amount: number }
  | { kind: 'GAIN_SHIELD_AND_DRAW'; shield: number; draw: number }
  | { kind: 'GRANT_RANDOM_DIVINE_SHIELD_OR_SUMMON'; fallbackCardId: string };

export interface CardDefinition {
  id: string;
  name: string;
  faction: FactionId | 'neutral';
  type: CardType;
  cost: number;
  attack?: number;
  health?: number;
  keywords?: Keyword[];
  legendary?: boolean;
  isToken?: boolean;
  targetType?: TargetType;
  description: string;
  flavor: string;
  art: string;
  onPlay?: EffectSpec[];
  deathrattle?: EffectSpec[];
  secretTrigger?: SecretTrigger;
  secretEffect?: SecretEffectSpec;
}

export interface HeroVariant {
  gender: HeroGender;
  name: string;
  title: string;
  art: string;
  quote: string;
}

export interface HeroPowerDefinition {
  id: string;
  name: string;
  cost: number;
  description: string;
  targetType: TargetType;
  effect: EffectSpec;
}

export interface FactionDefinition {
  id: FactionId;
  name: string;
  tagline: string;
  description: string;
  playstyle: string;
  arenaArt: string;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    surface: string;
    glow: string;
  };
  heroes: Record<HeroGender, HeroVariant>;
  heroPower: HeroPowerDefinition;
  deckRecipe: Array<{ cardId: string; count: number }>;
}

export interface CardInstance {
  uid: string;
  cardId: string;
}

export interface MinionInstance {
  uid: string;
  cardId: string;
  owner: 0 | 1;
  attack: number;
  health: number;
  maxHealth: number;
  keywords: Keyword[];
  hasDivineShield: boolean;
  canAttack: boolean;
  summonedThisTurn: boolean;
  attacksRemaining: number;
}

export interface ActiveSecret {
  uid: string;
  cardId: string;
  owner: 0 | 1;
}

export interface PlayerState {
  id: 0 | 1;
  name: string;
  faction: FactionId;
  heroGender: HeroGender;
  health: number;
  maxHealth: number;
  shield: number;
  mana: number;
  maxMana: number;
  heroPowerUsed: boolean;
  fatigueCount: number;
  deck: CardInstance[];
  hand: CardInstance[];
  board: MinionInstance[];
  secrets: ActiveSecret[];
  mulliganDone: boolean;
}

export type MatchPhase = 'MULLIGAN' | 'PLAYING' | 'GAME_OVER';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export type TargetRef =
  | { kind: 'HERO'; player: 0 | 1 }
  | { kind: 'MINION'; uid: string };

export type GameAction =
  | { type: 'MULLIGAN'; player: 0 | 1; replaceUids: string[] }
  | { type: 'PLAY_CARD'; player: 0 | 1; cardUid: string; target?: TargetRef }
  | { type: 'ATTACK'; player: 0 | 1; attackerUid: string; target: TargetRef }
  | { type: 'HERO_POWER'; player: 0 | 1; target?: TargetRef }
  | { type: 'END_TURN'; player: 0 | 1 };

export type GameEvent =
  | { type: 'TURN_START'; player: 0 | 1; turn: number }
  | { type: 'CARD_DRAWN'; player: 0 | 1; cardId?: string; burned?: boolean }
  | { type: 'CARD_PLAYED'; player: 0 | 1; cardId: string; cardType: CardType; target?: TargetRef }
  | { type: 'HERO_POWER_USED'; player: 0 | 1; name: string; target?: TargetRef }
  | { type: 'ATTACK_DECLARED'; attackerUid: string; attackerOwner: 0 | 1; target: TargetRef }
  | { type: 'DAMAGE'; target: TargetRef; amount: number; shieldAbsorbed?: number }
  | { type: 'HEAL'; target: TargetRef; amount: number }
  | { type: 'SHIELD_GAINED'; player: 0 | 1; amount: number }
  | { type: 'DIVINE_SHIELD_POPPED'; targetUid: string }
  | { type: 'MINION_SUMMONED'; player: 0 | 1; uid: string; cardId: string }
  | { type: 'MINION_DIED'; player: 0 | 1; uid: string; cardId: string }
  | { type: 'BUFF_APPLIED'; targetUid: string; attack: number; health: number }
  | { type: 'SECRET_PLAYED'; player: 0 | 1 }
  | { type: 'SECRET_TRIGGERED'; owner: 0 | 1; cardId: string; name: string }
  | { type: 'FATIGUE'; player: 0 | 1; amount: number }
  | { type: 'GAME_OVER'; winner: 0 | 1; reason: string };

export interface GameState {
  matchId: string;
  phase: MatchPhase;
  turn: number;
  activePlayer: 0 | 1;
  winner: 0 | 1 | null;
  winReason: string | null;
  nextUid: number;
  rngState: number;
  players: [PlayerState, PlayerState];
  log: string[];
}

export interface SanitizedOpponentState {
  id: 0 | 1;
  name: string;
  faction: FactionId;
  heroGender: HeroGender;
  health: number;
  maxHealth: number;
  shield: number;
  mana: number;
  maxMana: number;
  heroPowerUsed: boolean;
  fatigueCount: number;
  deckCount: number;
  handCount: number;
  board: MinionInstance[];
  secretCount: number;
  mulliganDone: boolean;
}

export interface SanitizedGameState {
  matchId: string;
  viewer: 0 | 1;
  phase: MatchPhase;
  turn: number;
  activePlayer: 0 | 1;
  winner: 0 | 1 | null;
  winReason: string | null;
  self: PlayerState;
  opponent: SanitizedOpponentState;
  log: string[];
}

export const MATCH_RULES = {
  STARTING_HEALTH: 20,
  MAX_MANA: 10,
  MAX_BOARD_SIZE: 5,
  MAX_HAND_SIZE: 8,
  DECK_SIZE: 20,
  P1_STARTING_HAND: 3,
  P2_STARTING_HAND: 4,
} as const;
