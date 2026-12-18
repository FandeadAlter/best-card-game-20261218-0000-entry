// input.js — mouse and keyboard, translated into game intents. The canvas is
// a fixed 1280x720 stage scaled by CSS, so pointer positions are mapped back
// into stage coordinates before hit-testing the layout boxes from table.js.

import { W, H } from './render.js';
import { LAYOUT, playerCardRect } from './table.js';

export function stagePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

export function inside(point, box) {
  return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}

// Which player-hand card is under the point, or -1. Later cards win overlaps.
export function cardAt(point, handCount, hoverIndex) {
  for (let i = handCount - 1; i >= 0; i--) {
    if (inside(point, playerCardRect(i, handCount, hoverIndex))) return i;
  }
  return -1;
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    handlers.onMove(stagePoint(canvas, event));
  });
  canvas.addEventListener('pointerdown', (event) => {
    handlers.onPress(stagePoint(canvas, event));
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') handlers.onCardKey(Number(key) - 1);
    else if (key === 'e' || key === ' ') {
      event.preventDefault();
      handlers.onEndTurn();
    } else if (key === 'enter') handlers.onConfirm();
    else if (key === 'm') handlers.onMute();
    else if (key === 'h' || key === 'escape') handlers.onHelp();
  });
}

export { LAYOUT };
