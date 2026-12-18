// ai.js — Captain Sable's readable brain. Her hand is face-up and her intent
// is telegraphed, so the player can counter her suit or raise a shield first.
// She picks one card at a time with a simple scored heuristic: finish the
// player if possible, counter their last suit, chain her own suit, defend
// when her hull is low, otherwise take the best value per Oil.

import { chainBonus, counterBonus, effectivePower, MAX_HULL } from './state.js';

function scoreCard(state, card) {
  const sable = state.sable;
  const player = state.player;
  let score = 0;

  if (card.dmg) {
    const raw = card.dmg + chainBonus(sable, card.suit) + counterBonus(state, sable, card);
    const through = Math.max(0, raw - player.shield);
    score += through * 3 + Math.min(raw, player.shield); // chewing shield still counts a little
    if (through >= player.hull) score += 200;              // lethal: take it
    if (card.gust && player.shield >= 4) score += player.shield * 2;
  }
  if (card.shield) {
    const urgency = sable.hull <= 8 ? 2.2 : sable.hull <= 14 ? 1.2 : 0.55;
    score += card.shield * urgency;
    if (card.anchor) score += 3;
  }
  if (card.heal) score += Math.min(card.heal, MAX_HULL - sable.hull) * 1.6;
  if (card.draw) score += card.draw * 2.5;
  if (card.oil) score += card.oil * 2;

  // She loves a chain and a counter, and dislikes wasting Oil.
  score += chainBonus(sable, card.suit) * 2;
  score += counterBonus(state, sable, card) * 2;
  score -= card.cost * 1.4;
  return score;
}

// Index of the next card Sable will play, or -1 when she is done this turn.
export function chooseAiCard(state) {
  const sable = state.sable;
  let best = -1;
  let bestScore = 1.5; // she passes rather than play a card worth almost nothing
  sable.hand.forEach((card, i) => {
    if (card.cost > sable.oil) return;
    const s = scoreCard(state, card);
    if (s > bestScore) {
      bestScore = s;
      best = i;
    }
  });
  return best;
}

// The telegraph shown during the player's turn: the strongest affordable
// threat in Sable's face-up hand, so the player can plan around it.
export function sableIntent(state) {
  const sable = state.sable;
  let threat = null;
  for (const card of sable.hand) {
    if (card.cost > sable.maxOil) continue;
    const power = effectivePower(state, sable, card);
    const menace = (card.dmg || 0) + power * 0.1;
    if (!threat || menace > threat.menace) threat = { card, power, menace };
  }
  if (!threat) return 'Sable intends: hold course';
  const { card, power } = threat;
  if (card.dmg) return `Sable intends: ${card.name} — ${card.suit} ${power} damage`;
  if (card.shield) return `Sable intends: ${card.name} — shield ${power}`;
  return `Sable intends: ${card.name} — ${card.suit} ${power}`;
}
