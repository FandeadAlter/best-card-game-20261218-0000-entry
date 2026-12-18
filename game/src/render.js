// render.js — all the painting: night sky, moonlit strait, the two lantern
// ferries, suit icons (told apart by colour AND shape), card faces with big
// readable Power numbers, hull bars, Oil pips and buttons. No image assets;
// everything is drawn on the canvas each frame.

import { SUITS } from './cards.js';

export const W = 1280;
export const H = 720;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function seededStars() {
  const stars = [];
  let a = 1234567;
  const rand = () => {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };
  for (let i = 0; i < 130; i++) stars.push({ x: rand() * W, y: rand() * 300, r: 0.6 + rand() * 1.7, tw: rand() * 6.28 });
  return stars;
}
const STARS = seededStars();

export function drawBackdrop(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#070d2b');
  sky.addColorStop(0.55, '#12275c');
  sky.addColorStop(1, '#17556b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  for (const s of STARS) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.6 + s.tw);
    ctx.fillStyle = '#eaf2ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo, upper right.
  const moon = ctx.createRadialGradient(1135, 78, 8, 1135, 78, 120);
  moon.addColorStop(0, 'rgba(255,244,200,0.85)');
  moon.addColorStop(0.35, 'rgba(255,240,190,0.28)');
  moon.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(990, 0, 290, 230);
  ctx.fillStyle = '#fdf3cf';
  ctx.beginPath();
  ctx.arc(1135, 78, 34, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(220,200,150,0.5)';
  for (const [dx, dy, r] of [[-10, -6, 7], [12, 10, 5], [4, -16, 4]]) {
    ctx.beginPath();
    ctx.arc(1135 + dx, 78 + dy, r, 0, 6.29);
    ctx.fill();
  }

  // Far shore hills.
  ctx.fillStyle = '#0c1e42';
  ctx.beginPath();
  ctx.moveTo(0, 330);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 300 + 26 * Math.sin(x * 0.011 + 2));
  ctx.lineTo(W, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();

  // The strait: layered animated wave strokes and a moon glitter path.
  const sea = ctx.createLinearGradient(0, 330, 0, 720);
  sea.addColorStop(0, '#0d3d5c');
  sea.addColorStop(1, '#06182e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 338, W, H - 338);
  for (let row = 0; row < 9; row++) {
    const y = 356 + row * 40;
    ctx.strokeStyle = `rgba(90,200,220,${0.20 - row * 0.014})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 16) {
      const yy = y + 5 * Math.sin(x * 0.02 + t * 1.7 + row * 1.3);
      if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,238,180,0.20)';
  for (let i = 0; i < 26; i++) {
    const y = 350 + i * 14;
    const spread = 14 + i * 3.2;
    const x = 1135 + Math.sin(i * 12.9898) * spread + 6 * Math.sin(t * 2 + i);
    ctx.fillRect(x - spread * 0.35, y, spread * 0.7, 2.6);
  }

  // Drifting paper lanterns on the water.
  for (let i = 0; i < 14; i++) {
    const x = ((i * 173 + t * 9) % (W + 60)) - 30;
    const y = 372 + ((i * 67) % 260) + 3 * Math.sin(t * 1.4 + i * 2);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 17);
    glow.addColorStop(0, 'rgba(255,196,92,0.85)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.ellipse(x, y, 4.6, 6, 0, 0, 6.29);
    ctx.fill();
  }
}

// A ferry silhouette with a string of glowing lanterns. flip=true faces left.
export function drawFerry(ctx, x, y, scale, lanternColor, t, flip = false) {
  ctx.save();
  ctx.translate(x, y + 3.5 * Math.sin(t * 1.3 + x));
  ctx.scale((flip ? -1 : 1) * scale, scale);

  // Hull with an upturned prow.
  ctx.fillStyle = '#131a30';
  ctx.beginPath();
  ctx.moveTo(-86, 0);
  ctx.quadraticCurveTo(-70, 30, -30, 36);
  ctx.lineTo(52, 36);
  ctx.quadraticCurveTo(88, 30, 98, -16);
  ctx.quadraticCurveTo(84, 4, 62, 8);
  ctx.lineTo(-62, 8);
  ctx.quadraticCurveTo(-80, 6, -86, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d2748';
  ctx.fillRect(-64, -4, 128, 9);

  // Cabin with lit windows.
  ctx.fillStyle = '#182242';
  ctx.fillRect(-46, -38, 78, 36);
  ctx.fillStyle = '#0e1730';
  ctx.beginPath();
  ctx.moveTo(-54, -38);
  ctx.lineTo(-7, -56);
  ctx.lineTo(40, -38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 4; i++) ctx.fillRect(-38 + i * 19, -29, 11, 15);

  // Mast, sail, and the lantern string.
  ctx.strokeStyle = '#0b1226';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(48, 4);
  ctx.lineTo(48, -84);
  ctx.stroke();
  ctx.fillStyle = 'rgba(238,230,210,0.92)';
  ctx.beginPath();
  ctx.moveTo(52, -82);
  ctx.quadraticCurveTo(92, -52, 54, -14);
  ctx.closePath();
  ctx.fill();

  const lanterns = [[-70, -18], [-46, -44], [-14, -52], [20, -50], [48, -84], [76, -34], [94, -18]];
  ctx.strokeStyle = 'rgba(10,14,30,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  lanterns.forEach(([lx, ly], i) => (i === 0 ? ctx.moveTo(lx, ly) : ctx.lineTo(lx, ly)));
  ctx.stroke();
  lanterns.forEach(([lx, ly], i) => {
    const flicker = 0.85 + 0.15 * Math.sin(t * 5 + i * 1.7 + x);
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 20);
    glow.addColorStop(0, lanternColor);
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.globalAlpha = 0.55 * flicker;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 20, 0, 6.29);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 5.5, 7.5, 0, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = lanternColor;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });
  ctx.restore();
}

// Suit glyphs: wave, flame, swirl, diamond — shape backs up colour.
export function drawSuitIcon(ctx, suit, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.16);
  ctx.lineCap = 'round';
  const s = size / 2;
  if (suit === 'tide') {
    for (const dy of [-s * 0.45, s * 0.35]) {
      ctx.beginPath();
      ctx.moveTo(-s, dy);
      ctx.quadraticCurveTo(-s * 0.5, dy - s * 0.75, 0, dy);
      ctx.quadraticCurveTo(s * 0.5, dy + s * 0.75, s, dy);
      ctx.stroke();
    }
  } else if (suit === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.95, -s * 0.1, s * 0.55, s * 0.55);
    ctx.quadraticCurveTo(s * 0.3, s, 0, s);
    ctx.quadraticCurveTo(-s * 0.3, s, -s * 0.55, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.95, -s * 0.1, 0, -s);
    ctx.fill();
  } else if (suit === 'gale') {
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 4.4; a += 0.22) {
      const r = s * (a / (Math.PI * 4.4));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.72, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.72, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

// One card face. opts: {affordable, dim, badge, keyLabel, glow}
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  const s = w / 150;
  ctx.save();

  // Drop shadow + parchment body tinted by suit.
  ctx.fillStyle = 'rgba(2,6,18,0.55)';
  roundRect(ctx, x + 4, y + 7, w, h, 14 * s);
  ctx.fill();
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fffaf0');
  body.addColorStop(1, suit.pale);
  ctx.fillStyle = body;
  roundRect(ctx, x, y, w, h, 14 * s);
  ctx.fill();
  ctx.lineWidth = opts.glow ? 5 : 3.4;
  ctx.strokeStyle = opts.glow ? '#ffe27a' : suit.color;
  ctx.stroke();
  if (opts.glow) {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#ffca3a';
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 16 * s);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Title band in the suit colour, icon + name.
  ctx.save();
  roundRect(ctx, x, y, w, h, 14 * s);
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, 36 * s);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x, y + 36 * s, w, 3 * s);
  ctx.restore();
  drawSuitIcon(ctx, card.suit, x + 19 * s, y + 18 * s, 21 * s, '#ffffff');
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.max(11, 16.5 * s)}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.name, x + 34 * s, y + 19 * s, w - 40 * s);

  // Big Power numeral with a large suit glyph beside it.
  ctx.fillStyle = suit.dark;
  ctx.font = `900 ${64 * s}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(card.power), x + w * 0.38, y + h * 0.47);
  drawSuitIcon(ctx, card.suit, x + w * 0.74, y + h * 0.46, 44 * s, suit.color);
  ctx.font = `700 ${13 * s}px Georgia, serif`;
  ctx.fillStyle = suit.dark;
  ctx.fillText(`${suit.name.toUpperCase()} · ${card.kind.toUpperCase()}`, x + w / 2, y + h * 0.665);

  // Effect text.
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  roundRect(ctx, x + 8 * s, y + h * 0.71, w - 16 * s, h * 0.25, 8 * s);
  ctx.fill();
  ctx.fillStyle = '#26304a';
  ctx.font = `600 ${Math.max(10, 13.5 * s)}px Georgia, serif`;
  wrapText(ctx, card.text, x + w / 2, y + h * 0.775, w - 22 * s, 16 * s, 3);

  // Oil cost: a droplet coin overlapping the top-left corner.
  const cx = x + 4 * s;
  const cy = y + 2 * s;
  const cr = 17 * s;
  const coin = ctx.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, cr);
  coin.addColorStop(0, '#ffe9a8');
  coin.addColorStop(1, '#e8960c');
  ctx.fillStyle = coin;
  ctx.beginPath();
  ctx.arc(cx, cy, cr, 0, 6.29);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = opts.affordable === false ? '#c0392b' : '#8a5a05';
  ctx.stroke();
  ctx.fillStyle = opts.affordable === false ? '#c0392b' : '#4a2f02';
  ctx.font = `900 ${21 * s}px Georgia, serif`;
  ctx.fillText(String(card.cost), cx, cy + 1);

  // Bonus badge (counter / chain) across the top-right.
  if (opts.badge) {
    ctx.font = `800 ${12.5 * s}px Georgia, serif`;
    const tw = ctx.measureText(opts.badge).width + 16 * s;
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, x + w - tw + 6 * s, y - 18 * s, tw, 22 * s, 11 * s);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(opts.badge, x + w - tw / 2 + 6 * s, y - 6.5 * s);
  }

  // Keyboard hint chip.
  if (opts.keyLabel) {
    ctx.fillStyle = 'rgba(10,16,36,0.88)';
    roundRect(ctx, x + w / 2 - 13 * s, y + h - 12 * s, 26 * s, 20 * s, 6 * s);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `800 ${13 * s}px Georgia, serif`;
    ctx.fillText(opts.keyLabel, x + w / 2, y + h - 1.5 * s);
  }

  if (opts.dim) {
    ctx.fillStyle = 'rgba(8,12,28,0.45)';
    roundRect(ctx, x, y, w, h, 14 * s);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPanel(ctx, x, y, w, h, fill = 'rgba(8,16,38,0.82)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,201,92,0.55)';
  ctx.stroke();
}

// Hull bar with shield segment and a big numeric readout.
export function drawHullBar(ctx, x, y, w, hull, maxHull, shield, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, 22, 11);
  ctx.fill();
  const frac = Math.max(0, hull / maxHull);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd98a');
  ctx.fillStyle = grad;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(22, w * frac), 22, 11);
    ctx.fill();
  }
  if (shield > 0) {
    ctx.fillStyle = 'rgba(140,220,255,0.9)';
    const sx = x + w * frac;
    roundRect(ctx, sx, y, Math.min(w - w * frac, shield * 7), 22, 11);
    ctx.fill();
  }
  ctx.font = '800 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(4,10,24,0.75)';
  ctx.strokeText(`HULL ${hull}/${maxHull}${shield > 0 ? `  +${shield} SHIELD` : ''}`, x + w / 2, y + 12);
  ctx.fillStyle = '#fff';
  ctx.fillText(`HULL ${hull}/${maxHull}${shield > 0 ? `  +${shield} SHIELD` : ''}`, x + w / 2, y + 12);
}

export function drawOilPips(ctx, x, y, oil, maxOil, alignRight = false) {
  ctx.font = '800 15px Georgia, serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  const label = `OIL ${oil}/${maxOil}`;
  ctx.fillText(label, x, y);
  const labelW = ctx.measureText(label).width;
  const startX = alignRight ? x - labelW - 16 : x + labelW + 14;
  for (let i = 0; i < maxOil; i++) {
    const px = startX + (alignRight ? -i * 19 : i * 19);
    const lit = i < oil;
    ctx.fillStyle = lit ? '#ffb62e' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(px, y - 10);
    ctx.quadraticCurveTo(px + 8, y + 2, px + 5, y + 7);
    ctx.quadraticCurveTo(px, y + 11, px - 5, y + 7);
    ctx.quadraticCurveTo(px - 8, y + 2, px, y - 10);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.arc(px - 2, y + 3, 2, 0, 6.29);
      ctx.fill();
    }
  }
}

export function drawButton(ctx, x, y, w, h, label, opts = {}) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) {
    grad.addColorStop(0, '#3a4358');
    grad.addColorStop(1, '#232b3d');
  } else {
    grad.addColorStop(0, opts.hover ? '#ffc65c' : '#f5a623');
    grad.addColorStop(1, '#c96a08');
  }
  ctx.fillStyle = 'rgba(2,6,18,0.5)';
  roundRect(ctx, x + 3, y + 5, w, h, 14);
  ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = opts.disabled ? '#55617a' : '#ffe9a8';
  ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#93a0ba' : '#2b1a02';
  ctx.font = `900 ${opts.fontSize || 21}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}
