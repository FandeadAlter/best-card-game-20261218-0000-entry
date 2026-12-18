// state.js — match state and the rules that change it: rounds, Oil, drawing,
// playing a card (chain bonus, counter bonus, shield absorption), and how a
// duel ends. Pure logic, no drawing and no DOM, so it can be tested in Node.

import { buildDeck, suitBeats, counterVerb, SUITS } from './cards.js';

export const MAX_HULL = 24;
export const MAX_SHIELD = 12;
export const MAX_ROUNDS = 9;
export const HAND_SIZE = 5;

// Small deterministic RNG (mulberry32) so ?seed= replays the same duel.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFerryman(name, deck) {
  return {
    name,
    hull: MAX_HULL,
    shield: 0,
    oil: 0,
    maxOil: 3,
    hand: [],
    deck,
    discard: [],
    lastSuit: null,       // suit of the last card this side played (counter target)
    suitsThisRound: [],   // for the same-suit chain bonus
    anchored: false,      // blocks the opponent's counter bonus
    lanterns: 0,          // score: total Hull damage dealt
    lastPlayed: null,     // card shown in the centre lane
  };
}

export function oilForRound(round) {
  return Math.min(6, 2 + round); // 3, 4, 5, then 6 from round 4 on
}

export function createMatch(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    round: 0,
    phase: 'title', // title | player | ai | over
    winner: null,   // 'player' | 'sable' | null
    winReason: '',
    player: makeFerryman('You', buildDeck(rng)),
    sable: makeFerryman('Captain Sable', buildDeck(rng)),
    log: 'Two ferries. One strait. Light your lanterns.',
    playsThisTurn: 0,
  };
  drawCards(state, state.player, HAND_SIZE);
  drawCards(state, state.sable, HAND_SIZE);
  return state;
}

export function drawCards(state, side, count) {
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) return;
      side.deck = side.discard;
      side.discard = [];
      for (let k = side.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [side.deck[k], side.deck[j]] = [side.deck[j], side.deck[k]];
      }
    }
    if (side.hand.length < 7) side.hand.push(side.deck.pop());
    else side.discard.push(side.deck.pop());
  }
}

// Start a round: refill Oil, clear chains and anchors, top both hands up to 5.
export function startRound(state) {
  state.round += 1;
  for (const side of [state.player, state.sable]) {
    side.maxOil = oilForRound(state.round);
    side.oil = side.maxOil;
    side.suitsThisRound = [];
    side.anchored = false;
    if (side.hand.length < HAND_SIZE) drawCards(state, side, HAND_SIZE - side.hand.length);
  }
  state.phase = 'player';
  state.playsThisTurn = 0;
  state.log = `Round ${state.round} of ${MAX_ROUNDS} — your move. Oil refilled to ${state.player.maxOil}.`;
}

// How many of this suit the side has already played this round (chain level
// the NEXT card of that suit would reach: 0 = first, 1 = second, ...).
export function chainCount(side, suit) {
  return side.suitsThisRound.filter((s) => s === suit).length;
}

export function chainBonus(side, suit) {
  const n = chainCount(side, suit);
  return n === 0 ? 0 : n === 1 ? 2 : 4; // 2nd same-suit card +2, 3rd and beyond +4
}

export function counterBonus(state, attacker, card) {
  const defender = attacker === state.player ? state.sable : state.player;
  if (!defender.lastSuit || defender.anchored) return 0;
  return suitBeats(card.suit, defender.lastSuit) ? 2 : 0;
}

// Total Power a card would hit with right now (for previews and the AI).
export function effectivePower(state, attacker, card) {
  return card.power + chainBonus(attacker, card.suit) + counterBonus(state, attacker, card);
}

// Play hand[index] for `side`. Returns a list of floating-text events
// ({side:'player'|'sable', text, tone}) for the renderer, or null if illegal.
export function playCard(state, side, index) {
  const card = side.hand[index];
  if (!card || card.cost > side.oil || state.phase === 'over') return null;
  const foe = side === state.player ? state.sable : state.player;
  const foeKey = side === state.player ? 'sable' : 'player';
  const selfKey = side === state.player ? 'player' : 'sable';
  const events = [];

  side.hand.splice(index, 1);
  side.oil -= card.cost;
  side.discard.push(card);
  side.lastPlayed = card;

  const chain = chainBonus(side, card.suit);
  const counter = counterBonus(state, side, card);
  const bonus = chain + counter;
  const notes = [];

  if (card.gust && foe.shield > 0) {
    events.push({ side: foeKey, text: `Shield blown away (${foe.shield})`, tone: 'gust' });
    notes.push(`gust strips ${foe.shield} Shield`);
    foe.shield = 0;
  }

  if (card.dmg) {
    const raw = card.dmg + bonus;
    const absorbed = Math.min(foe.shield, raw);
    foe.shield -= absorbed;
    const dealt = raw - absorbed;
    foe.hull = Math.max(0, foe.hull - dealt);
    side.lanterns += dealt;
    events.push({
      side: foeKey,
      text: dealt > 0 ? `-${dealt} Hull` : 'Blocked!',
      tone: dealt > 0 ? 'damage' : 'block',
    });
    if (absorbed > 0) notes.push(`${absorbed} soaked by Shield`);
  }
  if (card.shield) {
    const gained = Math.min(MAX_SHIELD, side.shield + card.shield + bonus) - side.shield;
    side.shield += gained;
    events.push({ side: selfKey, text: `+${gained} Shield`, tone: 'shield' });
  }
  if (card.heal) {
    const healed = Math.min(MAX_HULL, side.hull + card.heal + bonus) - side.hull;
    side.hull += healed;
    if (healed > 0) events.push({ side: selfKey, text: `+${healed} Hull`, tone: 'heal' });
  }
  if (card.oil) {
    side.oil += card.oil;
    events.push({ side: selfKey, text: `+${card.oil} Oil`, tone: 'oil' });
  }
  if (card.draw) drawCards(state, side, card.draw);
  if (card.anchor) {
    side.anchored = true;
    events.push({ side: selfKey, text: 'Anchored!', tone: 'shield' });
  }

  side.suitsThisRound.push(card.suit);
  side.lastSuit = card.suit;
  state.playsThisTurn += 1;

  const who = side === state.player ? 'You play' : 'Sable plays';
  let line = `${who} ${card.name} (${SUITS[card.suit].name} ${card.power})`;
  if (counter > 0) line += ` — Counter! ${SUITS[card.suit].name} ${counterVerb(card.suit)} ${SUITS[foe.lastSuit]?.name ?? ''}: +2`;
  if (chain > 0) line += ` — Chain x${chainCount(side, card.suit)}: +${chain}`;
  if (notes.length) line += ` (${notes.join(', ')})`;
  state.log = `${line}.`;

  checkEnd(state);
  return events;
}

export function checkEnd(state) {
  if (state.phase === 'over') return true;
  if (state.sable.hull <= 0) {
    state.phase = 'over';
    state.winner = 'player';
    state.winReason = "Sable's ferry goes dark and drifts to shore.";
    return true;
  }
  if (state.player.hull <= 0) {
    state.phase = 'over';
    state.winner = 'sable';
    state.winReason = 'Your lanterns gutter out on the black water.';
    return true;
  }
  return false;
}

// After Sable's turn in the final round, the healthier hull wins; lanterns
// (damage dealt) break a tie.
export function finishByRounds(state) {
  state.phase = 'over';
  const p = state.player;
  const s = state.sable;
  if (p.hull !== s.hull) {
    state.winner = p.hull > s.hull ? 'player' : 'sable';
    state.winReason = `Nine rounds done — Hull ${p.hull} to ${s.hull} decides the crossing.`;
  } else if (p.lanterns !== s.lanterns) {
    state.winner = p.lanterns > s.lanterns ? 'player' : 'sable';
    state.winReason = `Hull tied at ${p.hull} — lanterns ${p.lanterns} to ${s.lanterns} break the tie.`;
  } else {
    state.winner = 'sable';
    state.winReason = 'Dead even — the strait keeps its toll, and Sable keeps the route.';
  }
}
