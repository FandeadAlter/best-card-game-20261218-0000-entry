// cards.js — the four lantern suits, the counter cycle, and the 24-card pool.
// Every card is plain data: cost in Oil, a big Power number, and effect fields
// (dmg / shield / heal / draw / oil / gust / anchor) that state.js resolves.

export const SUITS = {
  tide:  { key: 'tide',  name: 'Tide',  color: '#19c8b9', dark: '#0a5f63', pale: '#c9f7f0', shape: 'wave' },
  ember: { key: 'ember', name: 'Ember', color: '#ff7a29', dark: '#8a3405', pale: '#ffe3cb', shape: 'flame' },
  gale:  { key: 'gale',  name: 'Gale',  color: '#a678ff', dark: '#4b2a8f', pale: '#e7dcff', shape: 'swirl' },
  stone: { key: 'stone', name: 'Stone', color: '#ffb62e', dark: '#7d5410', pale: '#ffefc4', shape: 'diamond' },
};

export const SUIT_ORDER = ['tide', 'ember', 'gale', 'stone'];

// The counter cycle: Tide douses Ember, Ember burns Gale's sails, Gale scours
// Stone, Stone dams the Tide. Playing a suit that counters the opponent's
// last-played suit adds +2 Power (unless they are Anchored).
export const COUNTERS = { tide: 'ember', ember: 'gale', gale: 'stone', stone: 'tide' };

export function suitBeats(attackerSuit, defenderSuit) {
  return COUNTERS[attackerSuit] === defenderSuit;
}

export function counterVerb(attackerSuit) {
  return { tide: 'douses', ember: 'burns', gale: 'scours', stone: 'dams' }[attackerSuit] || 'counters';
}

// kind is only a label for the card face; the effect fields do the work, so
// most cards combine two ideas (damage+draw, shield+oil, heal+shield...).
export const CARD_POOL = [
  // ---- Tide (teal wave) ----
  { name: 'Moonwash',      suit: 'tide',  cost: 1, power: 3,  kind: 'Strike',  dmg: 3, draw: 1, text: 'Deal 3. Draw 1.' },
  { name: 'Crosscurrent',  suit: 'tide',  cost: 2, power: 5,  kind: 'Strike',  dmg: 5, text: 'Deal 5.' },
  { name: 'Deep Lantern',  suit: 'tide',  cost: 1, power: 4,  kind: 'Ward',    shield: 4, oil: 1, text: 'Shield 4. Gain 1 Oil.' },
  { name: 'Riptide',       suit: 'tide',  cost: 3, power: 8,  kind: 'Strike',  dmg: 8, text: 'Deal 8.' },
  { name: 'Harbor Mist',   suit: 'tide',  cost: 2, power: 6,  kind: 'Ward',    shield: 6, draw: 1, text: 'Shield 6. Draw 1.' },
  { name: 'Sunken Bell',   suit: 'tide',  cost: 2, power: 4,  kind: 'Chime',   dmg: 4, heal: 3, text: 'Deal 4. Repair Hull 3.' },

  // ---- Ember (orange flame) ----
  { name: 'Spark Oar',     suit: 'ember', cost: 1, power: 3,  kind: 'Strike',  dmg: 3, oil: 1, text: 'Deal 3. Gain 1 Oil.' },
  { name: 'Signal Flare',  suit: 'ember', cost: 2, power: 7,  kind: 'Strike',  dmg: 7, draw: 1, text: 'Deal 7. Draw 1.' },
  { name: 'Coal Basket',   suit: 'ember', cost: 1, power: 3,  kind: 'Stoke',   shield: 3, oil: 2, text: 'Shield 3. Gain 2 Oil.' },
  { name: 'Wildfire Wake', suit: 'ember', cost: 4, power: 10, kind: 'Strike',  dmg: 10, text: 'Deal 10.' },
  { name: 'Ember Ward',    suit: 'ember', cost: 2, power: 7,  kind: 'Ward',    shield: 7, text: 'Shield 7.' },
  { name: 'Phoenix Lamp',  suit: 'ember', cost: 3, power: 6,  kind: 'Chime',   dmg: 6, heal: 4, text: 'Deal 6. Repair Hull 4.' },

  // ---- Gale (violet swirl) ----
  { name: 'Tailwind',      suit: 'gale',  cost: 1, power: 2,  kind: 'Sail',    oil: 2, draw: 1, text: 'Gain 2 Oil. Draw 1.' },
  { name: 'Crosswind Cut', suit: 'gale',  cost: 2, power: 5,  kind: 'Strike',  dmg: 5, text: 'Deal 5.' },
  { name: 'Storm Sail',    suit: 'gale',  cost: 3, power: 7,  kind: 'Gust',    dmg: 7, gust: true, text: 'Blow away all Shield, then deal 7.' },
  { name: 'Mistral Veil',  suit: 'gale',  cost: 2, power: 6,  kind: 'Ward',    shield: 6, oil: 1, text: 'Shield 6. Gain 1 Oil.' },
  { name: 'Cyclone Lamp',  suit: 'gale',  cost: 4, power: 9,  kind: 'Strike',  dmg: 9, draw: 1, text: 'Deal 9. Draw 1.' },
  { name: 'Fair Wind',     suit: 'gale',  cost: 1, power: 3,  kind: 'Chime',   heal: 3, draw: 1, text: 'Repair Hull 3. Draw 1.' },

  // ---- Stone (amber diamond) ----
  { name: 'Anchor Drop',   suit: 'stone', cost: 2, power: 5,  kind: 'Anchor',  shield: 5, anchor: true, text: 'Shield 5. Anchor: block counter bonus.' },
  { name: 'Reef Ram',      suit: 'stone', cost: 3, power: 8,  kind: 'Strike',  dmg: 8, text: 'Deal 8.' },
  { name: 'Stone Keel',    suit: 'stone', cost: 1, power: 5,  kind: 'Ward',    shield: 5, text: 'Shield 5.' },
  { name: 'Granite Lamp',  suit: 'stone', cost: 2, power: 4,  kind: 'Chime',   shield: 4, heal: 3, text: 'Shield 4. Repair Hull 3.' },
  { name: 'Breakwater',    suit: 'stone', cost: 3, power: 9,  kind: 'Anchor',  shield: 9, anchor: true, text: 'Shield 9. Anchor: block counter bonus.' },
  { name: 'Quarry Bell',   suit: 'stone', cost: 2, power: 5,  kind: 'Chime',   dmg: 5, shield: 3, text: 'Deal 5. Shield 3.' },
];

export function cardByName(name) {
  const found = CARD_POOL.find((c) => c.name === name);
  if (!found) throw new Error(`unknown card: ${name}`);
  return { ...found };
}

// A 30-card deck: the 24 unique cards plus a second copy of six cheap,
// flexible commons, so early rounds always have a playable decision.
const EXTRA_COPIES = ['Moonwash', 'Spark Oar', 'Tailwind', 'Stone Keel', 'Deep Lantern', 'Fair Wind'];

export function buildDeck(rng) {
  const deck = CARD_POOL.map((c) => ({ ...c }));
  for (const name of EXTRA_COPIES) deck.push(cardByName(name));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
