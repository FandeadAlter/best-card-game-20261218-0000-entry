// table.js — screen composition: title, the duel table (both hands face-up,
// hull bars, Oil, chain meter, intent telegraph, log), win and loss screens,
// and the help overlay. Drawing primitives live in render.js; rules in
// state.js. Layout constants are exported so input.js hit-tests the same boxes.

import { SUITS, SUIT_ORDER } from './cards.js';
import { MAX_HULL, MAX_ROUNDS, chainBonus, counterBonus } from './state.js';
import {
  W, H, roundRect, drawBackdrop, drawFerry, drawSuitIcon, drawCard,
  drawPanel, drawHullBar, drawOilPips, drawButton,
} from './render.js';

export const LAYOUT = {
  playerCard: { w: 150, h: 205, y: 498, gap: 162 },
  sableCard: { w: 106, h: 145, y: 30, gap: 114 },
  endTurn: { x: 1082, y: 548, w: 178, h: 68 },
  start: { x: 490, y: 586, w: 300, h: 68 },
  again: { x: 490, y: 586, w: 300, h: 68 },
};

export function handX(count, cardW, gap) {
  return W / 2 - ((count - 1) * gap + cardW) / 2;
}

export function playerCardRect(index, count, hoverIndex) {
  const { w, h, y, gap } = LAYOUT.playerCard;
  return {
    x: handX(count, w, gap) + index * gap,
    y: y - (index === hoverIndex ? 20 : 0),
    w, h,
  };
}

function text(ctx, str, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function badgeFor(state, side, card) {
  const chain = chainBonus(side, card.suit);
  const counter = counterBonus(state, side, card);
  if (chain && counter) return `+${chain + counter} COUNTER+CHAIN`;
  if (counter) return '+2 COUNTER';
  if (chain) return `+${chain} CHAIN`;
  return null;
}

function drawSidePanel(ctx, x, y, title, side, color, extra) {
  drawPanel(ctx, x, y, 302, 148);
  text(ctx, title, x + 18, y + 26, '900 24px Georgia, serif', color, 'left');
  if (side.anchored) text(ctx, '⚓ ANCHORED', x + 284, y + 26, '800 15px Georgia, serif', '#8cdcff', 'right');
  drawHullBar(ctx, x + 16, y + 44, 270, side.hull, MAX_HULL, side.shield, color);
  drawOilPips(ctx, x + 18, y + 90, side.oil, side.maxOil);
  text(ctx, `🏮 ${side.lanterns} lanterns`, x + 284, y + 90, '800 15px Georgia, serif', '#ffd98a', 'right');
  text(ctx, extra, x + 18, y + 122, '600 15px Georgia, serif', '#c7d5f2', 'left');
}

function drawCycleLegend(ctx, x, y) {
  // Tide > Ember > Gale > Stone > Tide, as four icons with arrows.
  SUIT_ORDER.forEach((suit, i) => {
    const ix = x + i * 62;
    ctx.fillStyle = SUITS[suit].color;
    ctx.beginPath();
    ctx.arc(ix, y, 19, 0, 6.29);
    ctx.fill();
    drawSuitIcon(ctx, suit, ix, y, 22, '#ffffff');
    text(ctx, '›', ix + 31, y, '900 24px Georgia, serif', '#ffd98a');
  });
  drawSuitIcon(ctx, 'tide', x + 4 * 62, y, 22, SUITS.tide.color);
}

function drawFloaters(ctx, floaters) {
  const tones = {
    damage: '#ff5a4e', block: '#bcd2ff', shield: '#8cdcff',
    heal: '#7be495', oil: '#ffb62e', gust: '#d9c6ff',
  };
  for (const f of floaters) {
    const rise = f.age * 46;
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.5);
    ctx.font = '900 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(4,8,20,0.85)';
    ctx.strokeText(f.text, f.x, f.y - rise);
    ctx.fillStyle = tones[f.tone] || '#fff';
    ctx.fillText(f.text, f.x, f.y - rise);
  }
  ctx.globalAlpha = 1;
}

export function drawTable(ctx, view) {
  const { state, t, hoverIndex, floaters, animCard, intent, muted } = view;
  drawBackdrop(ctx, t);

  // Ferries on the strait, behind the centre lane.
  drawFerry(ctx, 158, 402, 1.02, 'rgba(25,200,185,0.9)', t, false);
  drawFerry(ctx, 1122, 402, 1.02, 'rgba(255,122,41,0.9)', t + 2, true);
  text(ctx, 'YOUR FERRY', 158, 462, '800 15px Georgia, serif', '#9ff0e4');
  text(ctx, "SABLE'S FERRY", 1122, 462, '800 15px Georgia, serif', '#ffc49a');

  // Sable's face-up hand across the top.
  const sc = LAYOUT.sableCard;
  state.sable.hand.forEach((card, i) => {
    const x = handX(state.sable.hand.length, sc.w, sc.gap) + i * sc.gap;
    drawCard(ctx, card, x, sc.y, sc.w, sc.h, {
      affordable: card.cost <= state.sable.maxOil,
      dim: card.cost > state.sable.maxOil,
      badge: badgeFor(state, state.sable, card),
    });
  });

  drawSidePanel(ctx, 14, 18, 'CAPTAIN SABLE', state.sable, '#ff8a3d',
    state.sable.lastSuit ? `Last played: ${SUITS[state.sable.lastSuit].name} — counter it!` : 'Rival ferryman of the night strait');

  // Round / score / counter-cycle panel, top right.
  drawPanel(ctx, 964, 18, 302, 148);
  text(ctx, `ROUND ${Math.max(1, state.round)} / ${MAX_ROUNDS}`, 1115, 44, '900 25px Georgia, serif', '#ffe9a8');
  text(ctx, `Score  You ${state.player.lanterns}  —  ${state.sable.lanterns} Sable`, 1115, 76, '800 17px Georgia, serif', '#eaf2ff');
  text(ctx, 'COUNTERS  +2 POWER', 1115, 104, '700 13px Georgia, serif', '#c7d5f2');
  drawCycleLegend(ctx, 1012, 134);

  // Intent telegraph under Sable's hand.
  drawPanel(ctx, 340, 186, 600, 38, 'rgba(60,18,10,0.85)');
  text(ctx, `👁 ${intent}`, 640, 206, '800 19px Georgia, serif', '#ffd9b0');

  // Centre lane: the last card each side played, angled toward each other.
  const lane = [
    { card: state.player.lastPlayed, x: 520, rot: -0.07, label: 'YOU PLAYED' },
    { card: state.sable.lastPlayed, x: 668, rot: 0.07, label: 'SABLE PLAYED' },
  ];
  for (const slot of lane) {
    if (!slot.card) continue;
    ctx.save();
    ctx.translate(slot.x + 46, 302);
    ctx.rotate(slot.rot);
    drawCard(ctx, slot.card, -46, -64, 92, 128, {});
    ctx.restore();
    text(ctx, slot.label, slot.x + 46, 380, '800 13px Georgia, serif', '#c7d5f2');
  }
  if (!state.player.lastPlayed && !state.sable.lastPlayed) {
    text(ctx, '— the lane is clear —', 640, 302, 'italic 600 19px Georgia, serif', 'rgba(220,232,255,0.75)');
  }

  // Chain meter.
  const chainSuits = state.player.suitsThisRound;
  const lastSuit = chainSuits[chainSuits.length - 1];
  const chainN = lastSuit ? chainSuits.filter((s) => s === lastSuit).length : 0;
  const chainLabel = chainN >= 2
    ? `🔥 CHAIN x${chainN} — next ${SUITS[lastSuit].name} card gets +4 Power`
    : chainN === 1
      ? `Chain armed: another ${SUITS[lastSuit].name} card this round gets +2`
      : 'Chain: play 2 cards of one suit in a round for +2, 3 for +4';
  drawPanel(ctx, 390, 394, 500, 34, chainN >= 2 ? 'rgba(96,36,4,0.88)' : 'rgba(8,16,38,0.72)');
  text(ctx, chainLabel, 640, 412, '800 16px Georgia, serif', chainN >= 2 ? '#ffd98a' : '#c7d5f2');

  // Log line.
  drawPanel(ctx, 240, 438, 800, 40, 'rgba(5,10,26,0.85)');
  text(ctx, state.log, 640, 459, '600 17px Georgia, serif', '#f2e9d8');

  // Player panel, bottom left.
  drawPanel(ctx, 14, 498, 212, 205);
  text(ctx, 'YOU', 32, 526, '900 24px Georgia, serif', '#2ee6cf', 'left');
  if (state.player.anchored) text(ctx, '⚓', 208, 526, '20px Georgia, serif', '#8cdcff', 'right');
  drawHullBar(ctx, 28, 544, 184, state.player.hull, MAX_HULL, state.player.shield, '#19c8b9');
  drawOilPips(ctx, 32, 592, state.player.oil, state.player.maxOil);
  text(ctx, `🏮 Lanterns ${state.player.lanterns}`, 32, 626, '800 16px Georgia, serif', '#ffd98a', 'left');
  text(ctx, state.player.lastSuit ? `Last: ${SUITS[state.player.lastSuit].name}` : 'First crossing', 32, 654, '600 15px Georgia, serif', '#c7d5f2', 'left');
  text(ctx, `Deck ${state.player.deck.length} · Discard ${state.player.discard.length}`, 32, 680, '600 13px Georgia, serif', '#8fa3c8', 'left');

  // Player hand, big cards along the bottom.
  const pc = LAYOUT.playerCard;
  state.player.hand.forEach((card, i) => {
    const r = playerCardRect(i, state.player.hand.length, hoverIndex);
    const affordable = card.cost <= state.player.oil;
    drawCard(ctx, card, r.x, r.y, pc.w, pc.h, {
      affordable,
      dim: !affordable || state.phase !== 'player',
      badge: badgeFor(state, state.player, card),
      keyLabel: String(i + 1),
      glow: affordable && state.phase === 'player' && i === hoverIndex,
    });
  });

  // End turn button + hints.
  const b = LAYOUT.endTurn;
  const yourTurn = state.phase === 'player';
  drawButton(ctx, b.x, b.y, b.w, b.h, yourTurn ? 'END TURN ▸' : 'SABLE…', {
    disabled: !yourTurn,
    hover: view.hoverEndTurn,
    fontSize: 23,
  });
  text(ctx, 'Keys 1–5 play · E end turn', 1171, 640, '600 14px Georgia, serif', '#c7d5f2');
  text(ctx, `H help · M sound ${muted ? 'off' : 'on'}`, 1171, 664, '600 14px Georgia, serif', '#8fa3c8');

  if (animCard) {
    ctx.save();
    ctx.translate(animCard.x, animCard.y);
    ctx.rotate(animCard.rot);
    drawCard(ctx, animCard.card, -animCard.w / 2, -animCard.h / 2, animCard.w, animCard.h, { glow: true });
    ctx.restore();
  }
  drawFloaters(ctx, floaters);
}

export function drawTitle(ctx, view) {
  const { t, sampleCards } = view;
  drawBackdrop(ctx, t);
  drawFerry(ctx, 250, 468, 1.5, 'rgba(25,200,185,0.9)', t, false);
  drawFerry(ctx, 1030, 468, 1.5, 'rgba(255,122,41,0.9)', t + 2, true);

  text(ctx, 'LANTERN TIDE', 640, 104, '900 96px Georgia, serif', '#fdf3cf');
  ctx.save();
  ctx.shadowColor = 'rgba(255,180,60,0.8)';
  ctx.shadowBlur = 34;
  text(ctx, 'LANTERN TIDE', 640, 104, '900 96px Georgia, serif', 'rgba(255,233,168,0.55)');
  ctx.restore();
  text(ctx, 'Duel of the Night Ferries', 640, 168, 'italic 700 34px Georgia, serif', '#9ff0e4');
  text(ctx, 'Out-play Captain Sable across the moonlit strait — sink her Hull from 24 to 0, or lead after 9 rounds.', 640, 212, '600 19px Georgia, serif', '#eaf2ff');

  // One fan card per suit, so the four colours and shapes read at a glance.
  sampleCards.forEach((card, i) => {
    ctx.save();
    ctx.translate(640 + (i - 1.5) * 128, 352);
    ctx.rotate((i - 1.5) * 0.09);
    drawCard(ctx, card, -59, -82, 118, 164, {});
    ctx.restore();
  });

  drawPanel(ctx, 290, 446, 700, 126);
  text(ctx, 'HOW TO PLAY', 640, 472, '900 19px Georgia, serif', '#ffe9a8');
  text(ctx, 'Spend Oil to play cards (keys 1–5 or click). Her hand is face-up — read her intent.', 640, 500, '600 17px Georgia, serif', '#eaf2ff');
  text(ctx, 'Counter her last suit for +2 Power. Chain one suit: 2nd card +2, 3rd +4.', 640, 526, '600 17px Georgia, serif', '#eaf2ff');
  drawCycleLegend(ctx, 548, 552);

  const b = LAYOUT.start;
  drawButton(ctx, b.x, b.y, b.w, b.h, '⛵  START DUEL', { hover: view.hoverStart, fontSize: 26 });
  text(ctx, 'E / Space end turn · H help · M mute', 640, 690, '600 15px Georgia, serif', '#8fa3c8');
}

function risingLanterns(ctx, t, count, warm) {
  for (let i = 0; i < count; i++) {
    const speed = 26 + (i % 5) * 9;
    const x = (i * 211 + 60) % W + 22 * Math.sin(t * 0.9 + i * 1.9);
    const y = H + 40 - ((t * speed + i * 137) % (H + 120));
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 34);
    glow.addColorStop(0, warm ? 'rgba(255,200,92,0.9)' : 'rgba(140,170,255,0.55)');
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = warm ? '#fff3cf' : '#c9d8ff';
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 12, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = warm ? '#e8960c' : '#5a76b8';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

export function drawEnd(ctx, view) {
  const { state, t } = view;
  const won = state.winner === 'player';
  drawBackdrop(ctx, t);
  if (won) risingLanterns(ctx, t, 26, true);
  drawFerry(ctx, won ? 640 : 300, won ? 512 : 470, won ? 1.45 : 1.7, won ? 'rgba(25,200,185,0.95)' : 'rgba(90,110,160,0.7)', t, false);
  if (!won) drawFerry(ctx, 980, 470, 1.7, 'rgba(255,122,41,0.95)', t + 2, true);

  text(ctx, won ? '🏮 VICTORY 🏮' : 'THE STRAIT WINS', 640, 120, '900 84px Georgia, serif', won ? '#ffe27a' : '#b9c8e8');
  text(ctx, won ? 'Your lanterns light the whole crossing.' : 'Captain Sable keeps the night route — this time.', 640, 186, 'italic 700 27px Georgia, serif', '#eaf2ff');
  text(ctx, state.winReason, 640, 228, '600 19px Georgia, serif', '#c7d5f2');

  drawPanel(ctx, 390, 258, 500, 168, 'rgba(8,16,38,0.94)');
  text(ctx, 'FINAL SCORE', 640, 288, '900 20px Georgia, serif', '#ffe9a8');
  text(ctx, `🏮 Lanterns   You ${state.player.lanterns}  —  ${state.sable.lanterns} Sable`, 640, 330, '800 24px Georgia, serif', '#ffffff');
  text(ctx, `Hull   You ${state.player.hull}/${MAX_HULL}  —  ${state.sable.hull}/${MAX_HULL} Sable`, 640, 370, '700 21px Georgia, serif', '#eaf2ff');
  text(ctx, `Rounds sailed: ${state.round} of ${MAX_ROUNDS}`, 640, 404, '600 18px Georgia, serif', '#c7d5f2');

  const b = LAYOUT.again;
  drawButton(ctx, b.x, b.y, b.w, b.h, '↻  PLAY AGAIN', { hover: view.hoverStart, fontSize: 25 });
  text(ctx, 'Enter / click to sail again', 640, 690, '600 15px Georgia, serif', '#8fa3c8');
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(3,6,16,0.78)';
  ctx.fillRect(0, 0, W, H);
  drawPanel(ctx, 240, 92, 800, 536, 'rgba(9,18,42,0.97)');
  text(ctx, 'HOW TO PLAY — LANTERN TIDE', 640, 140, '900 32px Georgia, serif', '#ffe9a8');
  const lines = [
    'Goal: reduce Captain Sable’s Hull from 24 to 0 within 9 rounds,',
    'or finish round 9 with the healthier Hull (lanterns break ties).',
    '',
    'Each round your Oil refills (3, growing to 6) and your hand tops up to 5.',
    'Click a card or press 1–5 to play it. E or Space ends your turn;',
    'Sable then plays from her face-up hand — her intent is telegraphed.',
    '',
    'COUNTER +2: play a suit that beats her last-played suit.',
    'CHAIN: 2nd card of one suit in a round +2 Power, 3rd and beyond +4.',
    'Shield soaks damage first. Gust blows Shield away. Anchor blocks counters.',
    'Cards combine: damage+draw, shield+oil, heal+shield — sequence matters.',
    '',
    'H close help · M mute · Enter start / play again',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 192 + i * 31, '600 19px Georgia, serif', '#eaf2ff');
  });
  drawCycleLegend(ctx, 548, 640);
}
