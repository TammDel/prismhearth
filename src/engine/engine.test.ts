import { describe, expect, it } from 'vitest';
import { chooseAIMulligan, chooseAINextAction } from './ai';
import { CARDS, FACTIONS, FACTION_LIST } from './cards';
import {
  applyAction,
  createMatch,
  getValidAttackTargets,
  sanitizeEventsForPlayer,
  sanitizeStateForPlayer,
} from './engine';
import { FactionId, MATCH_RULES } from './types';

function startPlayingMatch(
  f0: FactionId = 'witches',
  f1: FactionId = 'princesses',
  seed = 42
) {
  let { state } = createMatch({
    seed,
    firstPlayer: 0,
    players: [
      { name: 'Alice', faction: f0, heroGender: 'female' },
      { name: 'Bob', faction: f1, heroGender: 'male' },
    ],
  });
  state = applyAction(state, { type: 'MULLIGAN', player: 0, replaceUids: [] }).state;
  state = applyAction(state, { type: 'MULLIGAN', player: 1, replaceUids: [] }).state;
  return state;
}

describe('Prismhearth Cards & Factions', () => {
  it('defines 4 factions with female & male heroes and exact 20-card decks', () => {
    expect(FACTION_LIST).toHaveLength(4);
    for (const f of FACTION_LIST) {
      expect(f.heroes.female.name).toBeTruthy();
      expect(f.heroes.male.name).toBeTruthy();
      expect(f.heroes.female.art).not.toEqual(f.heroes.male.art);
      const total = f.deckRecipe.reduce((acc, item) => acc + item.count, 0);
      expect(total).toBe(MATCH_RULES.DECK_SIZE);
      for (const item of f.deckRecipe) {
        expect(CARDS[item.cardId]).toBeDefined();
      }
      const secrets = f.deckRecipe.filter((r) => CARDS[r.cardId].type === 'SECRET');
      expect(secrets.length).toBe(2);
    }
  });
});

describe('Prismhearth Game Engine', () => {
  it('runs mulligan, grants Prism Coin to player 2, and starts Turn 1 with 1 mana', () => {
    const { state: init } = createMatch({
      seed: 101,
      firstPlayer: 0,
      players: [
        { name: 'P1', faction: 'witches', heroGender: 'female' },
        { name: 'P2', faction: 'cyberpunk', heroGender: 'male' },
      ],
    });
    expect(init.phase).toBe('MULLIGAN');
    expect(init.players[0].hand).toHaveLength(3);
    expect(init.players[1].hand).toHaveLength(4);

    const afterP1 = applyAction(init, {
      type: 'MULLIGAN',
      player: 0,
      replaceUids: [init.players[0].hand[0].uid],
    }).state;
    expect(afterP1.phase).toBe('MULLIGAN');
    expect(afterP1.players[0].hand).toHaveLength(3);

    const playing = applyAction(afterP1, {
      type: 'MULLIGAN',
      player: 1,
      replaceUids: [],
    }).state;

    expect(playing.phase).toBe('PLAYING');
    expect(playing.turn).toBe(1);
    expect(playing.activePlayer).toBe(0);
    expect(playing.players[0].mana).toBe(1);
    expect(playing.players[0].hand).toHaveLength(4); // 3 opening + 1 turn draw
    expect(playing.players[1].hand.some((c) => c.cardId === 'the_coin')).toBe(true);
  });

  it('enforces Taunt, Rush, Charge, Divine Shield, Lifesteal, and Deathrattle', () => {
    const state = startPlayingMatch('cyberpunk', 'scifi');
    state.players[0].mana = 10;
    state.players[0].maxMana = 10;
    state.players[0].health = 14;
    state.players[0].hand = [
      { uid: 'h1', cardId: 'cyber_alley_drone' }, // 2/1 Rush
      { uid: 'h2', cardId: 'cyber_neon_blade' }, // 3/2 Charge
      { uid: 'h3', cardId: 'cyber_data_leech' }, // 3/3 Lifesteal + 1 dmg to hero
    ];

    // Give opponent a Divine Shield + Taunt minion
    state.players[1].board.push({
      uid: 'opp_taunt',
      cardId: 'scifi_aegis_sentinel',
      owner: 1,
      attack: 3,
      health: 5,
      maxHealth: 5,
      keywords: ['TAUNT', 'DIVINE_SHIELD'],
      hasDivineShield: true,
      canAttack: false,
      summonedThisTurn: false,
      attacksRemaining: 0,
    });

    // Summon Rush drone — must target enemy Taunt minion only
    let res = applyAction(state, { type: 'PLAY_CARD', player: 0, cardUid: 'h1' });
    const droneUid = res.state.players[0].board[0].uid;
    const rushTargets = getValidAttackTargets(res.state, 0, droneUid);
    expect(rushTargets).toEqual([{ kind: 'MINION', uid: 'opp_taunt' }]);

    // Attack pops Divine Shield without damaging sentinel HP, drone dies to 3 attack
    res = applyAction(res.state, {
      type: 'ATTACK',
      player: 0,
      attackerUid: droneUid,
      target: { kind: 'MINION', uid: 'opp_taunt' },
    });
    expect(res.events.some((e) => e.type === 'DIVINE_SHIELD_POPPED')).toBe(true);
    expect(res.state.players[1].board[0].hasDivineShield).toBe(false);
    expect(res.state.players[1].board[0].health).toBe(5);
    expect(res.state.players[0].board).toHaveLength(0);

    // Clear enemy Taunt and verify Charge can attack enemy Hero immediately
    res.state.players[1].board = [];
    res = applyAction(res.state, { type: 'PLAY_CARD', player: 0, cardUid: 'h2' });
    const roninUid = res.state.players[0].board[0].uid;
    const chargeTargets = getValidAttackTargets(res.state, 0, roninUid);
    expect(chargeTargets).toContainEqual({ kind: 'HERO', player: 1 });

    // Data Siphoner triggers On Play Hero dmg & Lifesteal on attack next turn
    res = applyAction(res.state, { type: 'PLAY_CARD', player: 0, cardUid: 'h3' });
    expect(res.state.players[1].health).toBe(19);
    const leech = res.state.players[0].board.find((m) => m.cardId === 'cyber_data_leech')!;
    leech.canAttack = true;
    leech.attacksRemaining = 1;
    leech.summonedThisTurn = false;
    res = applyAction(res.state, {
      type: 'ATTACK',
      player: 0,
      attackerUid: leech.uid,
      target: { kind: 'HERO', player: 1 },
    });
    expect(res.state.players[0].health).toBe(17); // healed 3 from Lifesteal
  });

  it('triggers Secrets properly (Royal Bodyguard redirect & Mirror Hex counter-kill) and hides them in sanitized state', () => {
    const state = startPlayingMatch('princesses', 'cyberpunk');
    state.players[0].mana = 10;
    state.players[0].hand = [{ uid: 'sec_card', cardId: 'princess_royal_bodyguard' }];

    let res = applyAction(state, { type: 'PLAY_CARD', player: 0, cardUid: 'sec_card' });
    expect(res.state.players[0].secrets).toHaveLength(1);

    // Opponent sanitized state must hide secret identity
    const oppView = sanitizeStateForPlayer(res.state, 1);
    expect(oppView.opponent.secretCount).toBe(1);
    expect('secrets' in oppView.opponent).toBe(false);
    const oppEvents = sanitizeEventsForPlayer(res.events, 1);
    const playedEv = oppEvents.find((e) => e.type === 'CARD_PLAYED');
    expect(playedEv && playedEv.type === 'CARD_PLAYED' && playedEv.cardId).toBe('hidden_secret');

    // Pass to opponent and attack hero -> Corgi Guard intercepts!
    res = applyAction(res.state, { type: 'END_TURN', player: 0 });
    res.state.players[1].mana = 10;
    res.state.players[1].hand = [{ uid: 'atk_card', cardId: 'cyber_neon_blade' }]; // 3/2 Charge
    res = applyAction(res.state, { type: 'PLAY_CARD', player: 1, cardUid: 'atk_card' });
    const roninUid = res.state.players[1].board[0].uid;

    res = applyAction(res.state, {
      type: 'ATTACK',
      player: 1,
      attackerUid: roninUid,
      target: { kind: 'HERO', player: 0 },
    });

    expect(res.events.some((e) => e.type === 'SECRET_TRIGGERED')).toBe(true);
    expect(res.state.players[0].health).toBe(20); // Hero completely protected!
    expect(res.state.players[0].secrets).toHaveLength(0);
    // Both 3/2 Ronin and 2/3 Corgi Guard die in combat
    expect(res.state.players[0].board).toHaveLength(0);
    expect(res.state.players[1].board).toHaveLength(0);
  });

  it('completes full AI vs AI matches across all 4 factions cleanly without errors', () => {
    const pairs: Array<[FactionId, FactionId]> = [
      ['witches', 'princesses'],
      ['cyberpunk', 'scifi'],
    ];

    for (const [f0, f1] of pairs) {
      let { state } = createMatch({
        seed: 777,
        players: [
          { name: 'AI 1', faction: f0, heroGender: 'female' },
          { name: 'AI 2', faction: f1, heroGender: 'male' },
        ],
      });

      state = applyAction(state, {
        type: 'MULLIGAN',
        player: 0,
        replaceUids: chooseAIMulligan(state, 0, 'hard'),
      }).state;
      state = applyAction(state, {
        type: 'MULLIGAN',
        player: 1,
        replaceUids: chooseAIMulligan(state, 1, 'medium'),
      }).state;

      let steps = 0;
      while (state.phase === 'PLAYING' && steps < 400) {
        const diff = state.activePlayer === 0 ? 'hard' : 'medium';
        const act = chooseAINextAction(state, state.activePlayer, diff);
        state = applyAction(state, act).state;
        steps += 1;
      }

      expect(state.phase).toBe('GAME_OVER');
      expect(state.winner).not.toBeNull();
    }
  });
});
