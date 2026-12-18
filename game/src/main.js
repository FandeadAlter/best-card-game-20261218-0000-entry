// main.js — orchestration: screens (title / table / end), turn flow between
// the player and Captain Sable, card-flight animation, floating combat text,
// sound cues, deterministic ?seed=, and ?shot= scenes for screenshots.

import { cardByName } from './cards.js';
import { createMatch, startRound, playCard, finishByRounds, MAX_ROUNDS } from './state.js';
import { chooseAiCard, sableIntent } from './ai.js';
import { drawTable, drawTitle, drawEnd, drawHelp, LAYOUT, playerCardRect, handX } from './table.js';
import { attachInput, cardAt, inside } from './input.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;
const shot = params.get('shot');

let state = createMatch(seed);
let screen = 'title';
let help = false;
let hoverIndex = -1;
let hoverEndTurn = false;
let hoverStart = false;
let floaters = [];
let animCard = null;      // {card, x, y, w, h, rot, fromX, fromY, toX, toY, age, dur}
let lockUntil = 0;        // input lock while a card flies / Sable thinks
let aiTimer = 0;
let endTimer = 0;
let elapsed = 0;

const sampleCards = ['Riptide', 'Signal Flare', 'Storm Sail', 'Breakwater'].map(cardByName);

function announce() {
  statusEl.textContent =
    `${state.log} Round ${state.round} of ${MAX_ROUNDS}. ` +
    `Your Hull ${state.player.hull}, Sable's Hull ${state.sable.hull}.`;
}

function spawnFloaters(events) {
  for (const e of events) {
    const atSable = e.side === 'sable';
    floaters.push({
      text: e.text,
      tone: e.tone,
      x: atSable ? 1122 : 158,
      y: 330 - floaters.length * 6,
      age: 0,
    });
  }
}

function flyCard(card, fromX, fromY, toX, toY) {
  animCard = {
    card, x: fromX, y: fromY, fromX, fromY, toX, toY,
    w: 118, h: 164, rot: 0, age: 0, dur: 0.34,
  };
}

function afterPlay(events, card, wasCounter) {
  spawnFloaters(events);
  sfx.playCard(card.suit);
  if (wasCounter) sfx.counter();
  if (events.some((e) => e.tone === 'damage')) sfx.damage(card.power >= 8);
  if (events.some((e) => e.tone === 'shield')) sfx.shield();
  if (events.some((e) => e.tone === 'heal')) sfx.heal();
  announce();
  if (state.phase === 'over' && endTimer === 0) endTimer = 1.15;
}

function tryPlayPlayerCard(index) {
  if (screen !== 'table' || help || state.phase !== 'player' || elapsed < lockUntil) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.oil) {
    state.log = `${card.name} costs ${card.cost} Oil — you have ${state.player.oil}. Pick another card or end the turn.`;
    sfx.denied();
    announce();
    return;
  }
  const rect = playerCardRect(index, state.player.hand.length, hoverIndex);
  const counterBefore = state.sable.lastSuit && !state.sable.anchored;
  const events = playCard(state, state.player, index);
  if (!events) return;
  flyCard(card, rect.x + rect.w / 2, rect.y + rect.h / 2, 566, 302);
  lockUntil = elapsed + 0.36;
  hoverIndex = -1;
  afterPlay(events, card, counterBefore && state.log.includes('Counter'));
}

function endPlayerTurn() {
  if (screen !== 'table' || help || state.phase !== 'player' || elapsed < lockUntil) return;
  state.phase = 'ai';
  state.playsThisTurn = 0;
  state.log = 'You lower your lantern. Captain Sable takes the current…';
  sfx.turn();
  aiTimer = 0.75;
  announce();
}

function aiStep() {
  const index = chooseAiCard(state);
  if (index === -1) {
    if (state.round >= MAX_ROUNDS) {
      finishByRounds(state);
      if (endTimer === 0) endTimer = 1.15;
      announce();
    } else {
      startRound(state);
      sfx.turn();
      announce();
    }
    return;
  }
  const card = state.sable.hand[index];
  const sc = LAYOUT.sableCard;
  const fromX = handX(state.sable.hand.length, sc.w, sc.gap) + index * sc.gap + sc.w / 2;
  const events = playCard(state, state.sable, index);
  if (!events) return;
  flyCard(card, fromX, sc.y + sc.h / 2, 714, 302);
  afterPlay(events, card, state.log.includes('Counter'));
  aiTimer = 0.9;
}

function startDuel() {
  state = createMatch(seed + Math.floor(elapsed * 10) % 997);
  startRound(state);
  screen = 'table';
  floaters = [];
  animCard = null;
  endTimer = 0;
  sfx.turn();
  announce();
}

// ---- screenshot scenes: real game states, staged for the camera ----
function stageShot(name) {
  if (name === 'title') {
    screen = 'title';
    return;
  }
  state = createMatch(11);
  startRound(state);
  if (name === 'table') {
    state.round = 4;
    state.phase = 'player';
    state.player.hull = 17; state.player.shield = 5;
    state.player.oil = 4; state.player.maxOil = 6; state.player.lanterns = 11;
    state.sable.hull = 13; state.sable.shield = 4;
    state.sable.oil = 6; state.sable.maxOil = 6; state.sable.lanterns = 9;
    state.player.hand = ['Crosscurrent', 'Moonwash', 'Ember Ward', 'Storm Sail', 'Anchor Drop'].map(cardByName);
    state.sable.hand = ['Signal Flare', 'Stone Keel', 'Tailwind', 'Fair Wind', 'Deep Lantern'].map(cardByName);
    state.player.suitsThisRound = ['tide', 'tide'];
    state.player.lastSuit = 'tide';
    state.sable.lastSuit = 'ember';
    state.player.lastPlayed = cardByName('Moonwash');
    state.sable.lastPlayed = cardByName('Ember Ward');
    state.log = 'You play Moonwash (Tide 3) — Counter! Tide douses Ember: +2 — Chain x2 armed.';
    floaters = [
      { text: '-5 Hull', tone: 'damage', x: 1122, y: 318, age: 0.35 },
      { text: '+5 Shield', tone: 'shield', x: 158, y: 318, age: 0.5 },
    ];
    screen = 'table';
  } else if (name === 'win' || name === 'loss') {
    const won = name === 'win';
    state.round = won ? 6 : 9;
    state.phase = 'over';
    state.winner = won ? 'player' : 'sable';
    state.winReason = won
      ? "Sable's ferry goes dark and drifts to shore."
      : 'Nine rounds done — Hull 0 to 9 decides the crossing.';
    state.player.hull = won ? 14 : 0;
    state.sable.hull = won ? 0 : 9;
    state.player.lanterns = won ? 24 : 15;
    state.sable.lanterns = won ? 13 : 24;
    screen = 'end';
  }
}

if (shot) stageShot(shot);

attachInput(canvas, {
  onMove(point) {
    hoverIndex = screen === 'table' ? cardAt(point, state.player.hand.length, hoverIndex) : -1;
    hoverEndTurn = inside(point, LAYOUT.endTurn);
    hoverStart = inside(point, LAYOUT.start);
    canvas.style.cursor =
      hoverIndex >= 0 || hoverEndTurn || hoverStart ? 'pointer' : 'default';
  },
  onPress(point) {
    if (help) { help = false; return; }
    if (screen === 'title' && inside(point, LAYOUT.start)) startDuel();
    else if (screen === 'end' && inside(point, LAYOUT.again)) startDuel();
    else if (screen === 'table') {
      if (inside(point, LAYOUT.endTurn)) endPlayerTurn();
      else {
        const index = cardAt(point, state.player.hand.length, hoverIndex);
        if (index >= 0) tryPlayPlayerCard(index);
      }
    }
  },
  onCardKey(index) { tryPlayPlayerCard(index); },
  onEndTurn() { endPlayerTurn(); },
  onConfirm() { if (screen !== 'table') startDuel(); },
  onMute() { toggleMute(); },
  onHelp() { help = !help; },
});

// Read-only snapshot for automated play-testing.
window.__game = {
  snapshot() {
    return {
      screen,
      phase: state.phase,
      round: state.round,
      winner: state.winner,
      playerHull: state.player.hull,
      sableHull: state.sable.hull,
      playerShield: state.player.shield,
      sableShield: state.sable.shield,
      playerOil: state.player.oil,
      playerHand: state.player.hand.map((c) => c.name),
      sableHand: state.sable.hand.map((c) => c.name),
      log: state.log,
      muted: isMuted(),
    };
  },
};

let lastTime = performance.now();
let shotFrames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  const t = shot ? 2.4 : elapsed;

  if (!shot) {
    for (const f of floaters) f.age += dt;
    floaters = floaters.filter((f) => f.age < 1.5);
    if (animCard) {
      animCard.age += dt;
      const k = Math.min(1, animCard.age / animCard.dur);
      const ease = 1 - (1 - k) * (1 - k);
      animCard.x = animCard.fromX + (animCard.toX - animCard.fromX) * ease;
      animCard.y = animCard.fromY + (animCard.toY - animCard.fromY) * ease - Math.sin(k * Math.PI) * 46;
      animCard.rot = Math.sin(k * Math.PI) * 0.16;
      animCard.w = 118 - 26 * ease;
      animCard.h = 164 - 36 * ease;
      if (k >= 1) animCard = null;
    }
    if (screen === 'table' && state.phase === 'ai' && endTimer === 0) {
      aiTimer -= dt;
      if (aiTimer <= 0) aiStep();
    }
    if (endTimer > 0) {
      endTimer -= dt;
      if (endTimer <= 0 && screen === 'table') {
        screen = 'end';
        if (state.winner === 'player') sfx.win(); else sfx.lose();
      }
    }
  }

  const view = {
    state, t, hoverIndex, hoverEndTurn, hoverStart,
    floaters, animCard, sampleCards,
    intent: sableIntent(state),
    muted: isMuted(),
  };
  if (screen === 'title') drawTitle(ctx, view);
  else if (screen === 'end') drawEnd(ctx, view);
  else drawTable(ctx, view);
  if (help) drawHelp(ctx);

  if (shot && ++shotFrames === 12) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();
