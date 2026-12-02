import { getCrop } from './crops.js';
import { GRID_COLS, GRID_ROWS, MAX_CAN_WATER } from './gardenState.js';

export const CANVAS_W = 976;
export const CANVAS_H = 684;

export const BARREL_RECT = { x: 18, y: 204, w: 102, h: 198 };
export const BED_ORIGIN = { x: 148, y: 58, cellW: 192, cellH: 178, gapX: 14, gapY: 14 };

export function getBarrelRect() {
  return BARREL_RECT;
}

export function getPlotRect(index) {
  const row = Math.floor(index / GRID_COLS);
  const col = index % GRID_COLS;
  return {
    x: BED_ORIGIN.x + col * (BED_ORIGIN.cellW + BED_ORIGIN.gapX),
    y: BED_ORIGIN.y + row * (BED_ORIGIN.cellH + BED_ORIGIN.gapY),
    w: BED_ORIGIN.cellW,
    h: BED_ORIGIN.cellH,
  };
}

export function hitTestCanvas(cx, cy) {
  if (
    cx >= BARREL_RECT.x &&
    cx <= BARREL_RECT.x + BARREL_RECT.w &&
    cy >= BARREL_RECT.y &&
    cy <= BARREL_RECT.y + BARREL_RECT.h
  ) {
    return { kind: 'barrel' };
  }
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
    const r = getPlotRect(i);
    if (cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) {
      return { kind: 'plot', index: i };
    }
  }
  return { kind: 'none' };
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function dot(ctx, x, y, r, fill) {
  if (fill) ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export function ell(ctx, x, y, rx, ry, rot, fill, stroke) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function pill(ctx, x, y, w, h, r, fill, stroke, lw = 1.2) {
  roundRectPath(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function labelText(ctx, text, x, y, font, fill) {
  ctx.fillStyle = fill; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function lerpColor(a, b, t) {
  const c = Math.max(0, Math.min(1, t));
  const r = Math.round(a[0] + (b[0] - a[0]) * c);
  const g = Math.round(a[1] + (b[1] - a[1]) * c);
  const bl = Math.round(a[2] + (b[2] - a[2]) * c);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function drawSparkle(ctx, x, y, radius, color = '#fff7c2') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(0, 0, radius, 0);
  ctx.quadraticCurveTo(0, 0, 0, radius);
  ctx.quadraticCurveTo(0, 0, -radius, 0);
  ctx.quadraticCurveTo(0, 0, 0, -radius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function getSeasonPalette(seasonIndex, wx, isFair) {
  const s = seasonIndex % 3;
  if (s === 1) {
    // Summer: golden-olive sunlit lawn & warm honey sandstone
    return {
      lawnTop: wx === 'rainy' ? '#95b57e' : '#d2da76',
      lawnMid: wx === 'rainy' ? '#81a16b' : '#b7c55c',
      lawnBot: wx === 'rainy' ? '#6d8d59' : '#91ac4a',
      stoneTop: wx === 'rainy' ? '#dfd0b0' : '#faecc2',
      stoneBot: wx === 'rainy' ? '#cbb894' : '#e8cc92',
      rayColor: '255, 222, 112',
      butterflyA: ['#6cd2ff', '#1c5f94'],
      butterflyB: ['#ffe27a', '#c96f16'],
    };
  }
  if (s === 2) {
    // Autumn: warm ochre grass & amber terracotta twilight
    return {
      lawnTop: wx === 'rainy' ? '#adab76' : '#d5be74',
      lawnMid: wx === 'rainy' ? '#95915f' : '#c0a35d',
      lawnBot: wx === 'rainy' ? '#7d7a4b' : '#a38547',
      stoneTop: '#eddac0',
      stoneBot: '#d6bc98',
      rayColor: '255, 206, 132',
      butterflyA: ['#ffb366', '#9e3e12'],
      butterflyB: ['#ffe8a3', '#a66210'],
    };
  }
  // Spring: fresh dew-kissed sage lawn & warm cream-sandstone terrace
  return {
    lawnTop: wx === 'rainy' ? '#a5be96' : isFair ? '#cbe09e' : '#c2d99d',
    lawnMid: wx === 'rainy' ? '#91ad81' : isFair ? '#b4cc86' : '#adc887',
    lawnBot: wx === 'rainy' ? '#7e9b6f' : '#95b472',
    stoneTop: wx === 'rainy' ? '#ddd2bc' : isFair ? '#f5e7c8' : '#efe2c7',
    stoneBot: wx === 'rainy' ? '#c8baa0' : isFair ? '#e2cca3' : '#dccaa7',
    rayColor: '255, 240, 178',
    butterflyA: ['#ffe69a', '#d98a1c'],
    butterflyB: ['#faf3e0', '#c46c47'],
  };
}

/**
 * Seasonal sunlit courtyard: layered lawn, terracotta masonry rim, irregular
 * mossy flagstones, copper downspout, live wicker harvest basket, and oak barrel.
 */
export function drawCourtyardBackdrop(ctx, state, clock) {
  const today = state.getTodayInfo();
  const wx = today.weatherId;
  const pal = getSeasonPalette(state.seasonIndex, wx, today.isFair);

  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bgGrad.addColorStop(0, pal.lawnTop);
  bgGrad.addColorStop(0.55, pal.lawnMid);
  bgGrad.addColorStop(1, pal.lawnBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Soft sunlit dappled patches across left garden lawn
  ctx.save();
  for (const [dx, dy, rx, ry] of [
    [54, 118, 46, 24],
    [82, 474, 54, 28],
    [42, 600, 40, 22],
  ]) {
    const patch = ctx.createRadialGradient(dx, dy, 4, dx, dy, rx);
    patch.addColorStop(0, `rgba(${pal.rayColor}, 0.25)`);
    patch.addColorStop(1, `rgba(${pal.rayColor}, 0)`);
    ctx.fillStyle = patch;
    ctx.beginPath();
    ctx.ellipse(dx, dy, rx, ry, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Warm sandstone terrace framing the 12 raised beds
  const tx = 132;
  const ty = 12;
  const tw = 832;
  const th = 660;

  roundRectPath(ctx, tx + 3, ty + 6, tw, th, 18);
  ctx.fillStyle = 'rgba(44, 52, 28, 0.25)';
  ctx.fill();

  const stoneGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
  stoneGrad.addColorStop(0, pal.stoneTop);
  stoneGrad.addColorStop(1, pal.stoneBot);
  roundRectPath(ctx, tx, ty, tw, th, 16);
  ctx.fillStyle = stoneGrad;
  ctx.fill();

  // Hand-laid rounded flagstones, mortar joints, pebbles & mossy crevices
  ctx.save();
  roundRectPath(ctx, tx, ty, tw, th, 16);
  ctx.clip();

  const rowH = 82;
  for (let r = 0; r < 9; r++) {
    const py = ty + r * rowH;
    const offset = (r % 2) * 56;
    for (let c = -1; c < 10; c++) {
      const px = tx + c * 106 + offset;
      const tone = (r * 11 + c * 17) % 6;
      ctx.fillStyle =
        tone === 0
          ? 'rgba(255, 251, 238, 0.2)'
          : tone === 3
          ? 'rgba(186, 134, 88, 0.09)'
          : 'rgba(136, 108, 74, 0.06)';
      roundRectPath(ctx, px + 3, py + 3, 100, rowH - 6, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 104, 72, 0.25)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }

  // Moss cushions & terracotta mosaic corner tiles along terrace rim
  const mossFill = state.seasonIndex % 3 === 2 ? 'rgba(156, 132, 66, 0.3)' : 'rgba(98, 144, 70, 0.3)';
  for (const [mx, my, mr] of [
    [140, 48, 13], [138, 250, 11], [142, 622, 14],
    [956, 78, 12], [954, 434, 12], [556, 666, 15],
  ]) {
    ell(ctx, mx, my, mr, mr * 0.55, 0.3, mossFill);
  }
  for (const [cx, cy] of [[tx + 7, ty + 7], [tx + tw - 21, ty + 7], [tx + 7, ty + th - 21], [tx + tw - 21, ty + th - 21]]) {
    pill(ctx, cx, cy, 14, 14, 3, 'rgba(184, 92, 54, 0.44)', 'rgba(110, 52, 26, 0.45)', 1);
    dot(ctx, cx + 7, cy + 7, 2.3, 'rgba(255, 232, 190, 0.56)');
  }
  ctx.restore();

  roundRectPath(ctx, tx, ty, tw, th, 16);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#b19369';
  ctx.stroke();

  drawGardenBorderNook(ctx, state, clock, wx);
  if (state.upgrades.drip) drawCopperDripLines(ctx, clock);
}

function drawCopperDripLines(ctx, clock) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const rows = [0, 1, 2].map((r) => BED_ORIGIN.y + r * (BED_ORIGIN.cellH + BED_ORIGIN.gapY) - 4);
  const drawPipe = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(114, 310);
    ctx.lineTo(138, 310);
    ctx.moveTo(138, rows[0]);
    ctx.lineTo(138, rows[2]);
    for (const ry of rows) {
      ctx.moveTo(138, ry);
      ctx.lineTo(940, ry);
    }
    ctx.stroke();
  };
  drawPipe(5.2, '#7d3a1c');
  drawPipe(2.4, '#e59262');

  // Brass manifold valves & pulsing micro-emitters above each bed
  ctx.strokeStyle = '#5e350d';
  ctx.lineWidth = 1;
  for (let row = 0; row < 3; row++) {
    const ry = rows[row];
    for (let col = 0; col < 4; col++) {
      const ex = BED_ORIGIN.x + col * (BED_ORIGIN.cellW + BED_ORIGIN.gapX) + 156;
      dot(ctx, ex, ry, 3.2, '#cf8d30');
      ctx.stroke();
      const pulse = 0.55 + 0.45 * Math.sin(clock * 3.2 + row * 1.4 + col * 0.9);
      dot(ctx, ex, ry + 5.5, 2.1, `rgba(116, 220, 255, ${pulse.toFixed(2)})`);
    }
  }
  ctx.restore();
}

function drawCedarBeehive(ctx, x, y, clock) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(42, 30, 16, 0.24)';
  ctx.beginPath();
  ctx.ellipse(2, 31, 32, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs & cedar stand
  ctx.fillStyle = '#6e4322';
  ctx.fillRect(-20, 18, 5, 11);
  ctx.fillRect(15, 18, 5, 11);

  // Stacked honey supers with warm timber shading
  const boxGrad = ctx.createLinearGradient(-26, 0, 26, 0);
  boxGrad.addColorStop(0, '#c68a46');
  boxGrad.addColorStop(0.5, '#ebbc72');
  boxGrad.addColorStop(1, '#a86e2e');
  roundRectPath(ctx, -25, -16, 50, 36, 4);
  ctx.fillStyle = boxGrad;
  ctx.fill();
  ctx.strokeStyle = '#593414';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Tier seams & hand grips
  ctx.strokeStyle = 'rgba(89, 52, 20, 0.52)';
  ctx.lineWidth = 1.2;
  for (const ty of [-4, 8]) {
    ctx.beginPath();
    ctx.moveTo(-24, ty);
    ctx.lineTo(24, ty);
    ctx.stroke();
  }
  // Arched bee entrance & honey glow
  ctx.fillStyle = '#3a200c';
  ctx.beginPath();
  ctx.arc(0, 19, 6.5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffcf48';
  ctx.beginPath();
  ctx.arc(0, 16, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Pitched copper-clad gabled roof
  ctx.fillStyle = '#c86c42';
  ctx.strokeStyle = '#692d14';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-31, -13);
  ctx.lineTo(0, -31);
  ctx.lineTo(31, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 224, 188, 0.55)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-24, -16);
  ctx.lineTo(0, -28);
  ctx.stroke();

  pill(ctx, -33, 30, 66, 16, 5, '#fff3cf', '#9c6c1e');
  labelText(ctx, 'BEEHIVE +15%', 0, 38.5, '800 8.8px system-ui, sans-serif', '#523406');

  for (let b = 0; b < 2; b++) {
    const a = clock * (2.6 + b * 0.7) + b * 3.1;
    ctx.lineWidth = 0.9;
    ell(ctx, Math.cos(a) * (31 + b * 6), -4 + Math.sin(a * 1.6) * 14, 4, 2.6, 0, '#f8c52b', '#3a2208');
  }
  ctx.restore();
}

function drawGardenBorderNook(ctx, state, clock, wx) {
  const season = state.seasonIndex % 3;
  const sway = Math.sin(clock * (wx === 'breezy' ? 3.2 : 1.7)) * (wx === 'breezy' ? 3.2 : 1.4);

  ctx.save();
  // Terracotta garden wall coping bricks + ivy / summer blossom trail
  for (let i = 0; i < 3; i++) {
    const bx = 14 + i * 38;
    roundRectPath(ctx, bx, 12, 34, 15, 4);
    ctx.fillStyle = i % 2 === 0 ? '#c66a45' : '#b75c39';
    ctx.fill();
    ctx.strokeStyle = '#78381f';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 228, 200, 0.28)';
    ctx.fillRect(bx + 3, 14, 28, 3);
  }

  // Copper roof downspout feeding into the rain barrel
  ctx.strokeStyle = '#9c4c28';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 26);
  ctx.lineTo(22, 168);
  ctx.quadraticCurveTo(22, 198, 44, 210);
  ctx.stroke();
  ctx.strokeStyle = '#df8558';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(20.5, 26);
  ctx.lineTo(20.5, 167);
  ctx.quadraticCurveTo(20.5, 195, 42, 208);
  ctx.stroke();

  // Rainwater trickling from copper downspout into barrel on Rainy days
  if (wx === 'rainy') {
    ctx.strokeStyle = 'rgba(130, 222, 255, 0.88)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(45, 211);
    ctx.quadraticCurveTo(56, 216, 62, 228);
    ctx.stroke();
  }

  // Hanging dried lavender herb bundle tied under terracotta coping
  ctx.save();
  ctx.translate(46, 28);
  ctx.rotate(sway * 0.025);
  ctx.strokeStyle = '#6c7c48';
  ctx.lineWidth = 1.4;
  for (const dx of [-4, 0, 4]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx, 18); ctx.stroke();
    dot(ctx, dx, 18, 2.3, '#a786e6');
    dot(ctx, dx * 0.8, 13.5, 2, '#c8b0ff');
  }
  ctx.strokeStyle = '#c48d46'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(4, 5); ctx.stroke();
  ctx.restore();

  // Trailing vine from wall bricks
  ctx.strokeStyle = season === 2 ? '#8f5a2b' : '#3d7436';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(98, 26);
  ctx.quadraticCurveTo(108 + sway * 0.4, 48, 94 + sway * 0.6, 74);
  ctx.stroke();
  for (const [lx, ly, rot] of [[104, 40, 0.5], [96, 56, -0.4], [95, 69, 0.3]]) {
    ctx.fillStyle = season === 2 ? '#d47432' : '#539647';
    ctx.beginPath();
    ctx.ellipse(lx + sway * 0.35, ly, 6.5, 3.8, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  if (season === 1) {
    for (const [bx, by] of [[106, 46], [92, 62]]) {
      dot(ctx, bx + sway * 0.35, by, 4, '#f27866');
      dot(ctx, bx + sway * 0.35, by, 1.5, '#fff0a8');
    }
  }

  // Grass tufts
  const tufts = [[34, 138], [96, 152], [96, 446], [28, 526], [98, 560], [34, 628], [102, 646]];
  ctx.lineCap = 'round';
  for (let i = 0; i < tufts.length; i++) {
    const [tx, ty] = tufts[i];
    const s = sway * (i % 2 === 0 ? 0.7 : 0.45);
    ctx.strokeStyle = season === 2 ? '#8a7a3e' : '#548040';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx - 6, ty - 10, tx - 10 + s, ty - 16);
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + 1, ty - 14, tx + 2 + s, ty - 19);
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + 7, ty - 10, tx + 11 + s, ty - 14);
    ctx.stroke();
  }

  const flowerSpots = [[88, 122], [30, 426], [102, 514], [48, 650]];
  for (const [fx, fy] of flowerSpots) {
    if (season === 1) {
      for (const [dx, h] of [[-5, 13], [0, 17], [5, 12]]) {
        ctx.strokeStyle = '#4e7e46';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx + dx * 0.5, fy + 6);
        ctx.lineTo(fx + dx, fy - h + 5);
        ctx.stroke();
        for (let b = 0; b < 4; b++) {
          dot(ctx, fx + dx + (b % 2 ? 1.8 : -1.8), fy - b * 3.1 - 1, 2.6, b % 2 === 0 ? '#7e58cf' : '#c0a2ff');
        }
      }
    } else {
      ctx.fillStyle = season === 2 ? '#ffb84d' : '#fffdf5';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        dot(ctx, fx + Math.cos(a) * 4.2, fy + Math.sin(a) * 4.2, 2.5);
      }
      dot(ctx, fx, fy, 2.3, season === 2 ? '#c45218' : '#f2b830');
    }
  }

  if (state.upgrades.beehive) {
    drawCedarBeehive(ctx, 70, 108, clock);
  } else {
    drawTerracottaPot(ctx, 70, 102, 1.02, '#ca6944');
  }
  drawLiveHarvestBasket(ctx, state, 68, 466);
  drawTerracottaPot(ctx, 68, 588, 1.08, '#be5c38');
  ctx.save();
  ctx.translate(92, 608 + Math.sin(clock * 1.4) * 1.2);
  ctx.rotate(-0.4);
  ctx.lineWidth = 1;
  ell(ctx, 0, 0, 4.4, 3.5, 0, '#d62f2f', '#2d1810');
  dot(ctx, 3.8, 0, 1.8, '#241812');
  dot(ctx, -1.2, -1.2, 0.9);
  dot(ctx, -1.2, 1.2, 0.9);
  ctx.restore();
  ctx.restore();
}

/**
 * Live woven wicker basket in the courtyard nook that visibly fills with
 * freshly harvested crops matching the player's current Harvest Basket inventory.
 */
function drawLiveHarvestBasket(ctx, state, x, y) {
  ctx.save();
  ctx.translate(x, y);

  ell(ctx, 2, 25, 36, 10, 0, 'rgba(40, 28, 14, 0.22)');
  ctx.strokeStyle = '#8b5e32';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, -4, 24, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();

  const produce = [];
  const palette = { radish: '#da3239', dewmint: '#58bdb4', snappea: '#f0bc32', marigold: '#ff9c1e', squash: '#e0661e', moonmelon: '#3ca393' };
  for (const [id, col] of Object.entries(palette)) {
    const qty = Math.min(2, state.harvest[id] ?? 0);
    for (let i = 0; i < qty; i++) produce.push({ id, col });
  }
  const slots = [[-14, -4], [0, -6], [14, -4], [-8, -11], [8, -11], [0, -16]];
  ctx.lineWidth = 1.2;
  for (let i = 0; i < Math.min(produce.length, slots.length); i++) {
    const [px, py] = slots[i];
    ell(ctx, px, py, 8.5, 6.8, 0, produce[i].col, '#4e2e14');
    dot(ctx, px - 2.5, py - 2.2, 2, 'rgba(255, 250, 232, 0.45)');
  }

  // Tapered woven wicker body
  const bGrad = ctx.createLinearGradient(-32, 0, 32, 0);
  bGrad.addColorStop(0, '#a6723e');
  bGrad.addColorStop(0.5, '#d19d61');
  bGrad.addColorStop(1, '#8c5c2d');
  ctx.fillStyle = bGrad;
  ctx.strokeStyle = '#5c3818';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-30, -2);
  ctx.lineTo(30, -2);
  ctx.lineTo(23, 24);
  ctx.lineTo(-23, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal & vertical weave texture
  ctx.strokeStyle = 'rgba(92, 56, 24, 0.45)';
  ctx.lineWidth = 1.2;
  for (const wy of [6, 14]) {
    ctx.beginPath();
    ctx.moveTo(-27, wy);
    ctx.lineTo(27, wy);
    ctx.stroke();
  }
  for (const wx of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.moveTo(wx, -1);
    ctx.lineTo(wx * 0.8, 23);
    ctx.stroke();
  }

  pill(ctx, -32, -6, 64, 7, 3.5, '#c48d52', '#5c3818', 1.6);
  pill(ctx, -30, 28, 60, 17, 5, '#faf1dc', '#8b6844');
  const total = Object.values(state.harvest).reduce((a, b) => a + b, 0);
  labelText(ctx, `BASKET (${total})`, 0, 37, '800 9.5px system-ui, sans-serif', '#3c2916');
  ctx.restore();
}

function drawTerracottaPot(ctx, x, y, scale, bodyColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(42, 30, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2, 24, 22, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const potGrad = ctx.createLinearGradient(-18, 0, 18, 0);
  potGrad.addColorStop(0, '#df855c');
  potGrad.addColorStop(0.55, bodyColor);
  potGrad.addColorStop(1, '#8c3c20');
  ctx.fillStyle = potGrad;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(16, 0);
  ctx.lineTo(12, 23);
  ctx.lineTo(-12, 23);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b2c15';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  roundRectPath(ctx, -19, -5, 38, 7, 3);
  ctx.fillStyle = '#db7d54';
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4c8e42';
  ctx.strokeStyle = '#2b5823';
  ctx.lineWidth = 1.1;
  for (const [lx, ly, rx, ry, rot] of [
    [-9, -11, 8, 4.5, -0.55],
    [9, -11, 8, 4.5, 0.55],
    [0, -15, 7.5, 5, 0],
    [-4, -20, 5.5, 3.6, -0.3],
    [5, -19, 5.5, 3.6, 0.3],
  ]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRainBarrel(ctx, state, clock) {
  const { x, y, w, h } = BARREL_RECT;
  const isHot = state.hoverBarrel || state.canWater === 0;
  const cx = x + w / 2;

  ctx.save();
  ctx.fillStyle = 'rgba(40, 32, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, y + h - 32, 48, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d3c4a4';
  ctx.strokeStyle = '#978563';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, y + h - 36, 44, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isHot) {
    roundRectPath(ctx, x - 4, y - 4, w + 8, h + 6, 16);
    ctx.strokeStyle = state.canWater === 0 ? '#2b8cbe' : '#c75a33';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  const bx = x + 12;
  const bw = w - 24;
  const by = y + 20;
  const bh = h - 62;

  const woodGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  woodGrad.addColorStop(0, '#6c4428');
  woodGrad.addColorStop(0.28, '#9f6c42');
  woodGrad.addColorStop(0.55, '#b37d4f');
  woodGrad.addColorStop(0.85, '#7e5130');
  woodGrad.addColorStop(1, '#5d3920');

  roundRectPath(ctx, bx, by, bw, bh, 14);
  ctx.fillStyle = woodGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#472a15';
  ctx.stroke();

  ctx.strokeStyle = 'rgba(54, 30, 14, 0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i <= 4; i++) {
    const sx = bx + (bw * i) / 5;
    ctx.beginPath();
    ctx.moveTo(sx, by + 14);
    ctx.lineTo(sx, by + bh - 6);
    ctx.stroke();
  }

  for (const hy of [by + 26, by + bh - 32]) {
    const ironGrad = ctx.createLinearGradient(bx, hy, bx + bw, hy);
    ironGrad.addColorStop(0, '#3e4449');
    ironGrad.addColorStop(0.5, '#687077');
    ironGrad.addColorStop(1, '#363b40');
    ctx.fillStyle = ironGrad;
    ctx.fillRect(bx - 1, hy, bw + 2, 8);
    ctx.fillStyle = '#b4bcc2';
    for (const rx of [bx + 10, cx, bx + bw - 10]) dot(ctx, rx, hy + 4, 1.5);
  }

  // Brass spigot
  ctx.fillStyle = '#d89e36';
  ctx.strokeStyle = '#6f4b10';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, bx + bw - 3, by + bh - 54, 13, 6, 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx + bw + 8, by + bh - 49, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 1.6;
  ell(ctx, cx, by + 7, bw / 2, 14, 0, '#5a3920', '#3f2512');
  const waterGrad = ctx.createRadialGradient(cx - 8, by + 4, 4, cx, by + 8, bw / 2);
  waterGrad.addColorStop(0, '#78d0ef');
  waterGrad.addColorStop(0.65, '#358eb8');
  waterGrad.addColorStop(1, '#206285');
  ell(ctx, cx, by + 8, bw / 2 - 5, 10.5, 0, waterGrad);
  const r1 = 10 + Math.sin(clock * 2.2) * 2.5;
  ctx.lineWidth = 1.4;
  ell(ctx, cx, by + 8, r1, r1 * 0.34, 0, null, 'rgba(235, 252, 255, 0.8)');

  pill(ctx, x + 2, y + h - 26, w - 4, 24, 7, '#faf1dc', '#8b6844', 1.5);
  labelText(ctx, `WELL ${state.canWater}/${MAX_CAN_WATER} [R]`, cx, y + h - 14, '800 11px system-ui, sans-serif', '#352414');
  ctx.restore();
}

export function drawRaisedBedFrame(ctx, state, plot, r, previewKind, clock) {
  const activeIdx = state.hoveredPlot >= 0 ? state.hoveredPlot : state.selectedPlot;
  const isFocused = activeIdx === plot.index;
  const thirsty = state.isPlotThirsty(plot);
  const richSoil = state.isPlotRichSoil(plot);

  ctx.save();

  roundRectPath(ctx, r.x + 3, r.y + 7, r.w, r.h, 13);
  ctx.fillStyle = 'rgba(42, 29, 15, 0.26)';
  ctx.fill();

  if (plot.marigoldBoost || previewKind === 'marigold') {
    roundRectPath(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 16);
    ctx.strokeStyle = plot.marigoldBoost ? 'rgba(240, 168, 36, 0.88)' : 'rgba(240, 168, 36, 0.5)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (plot.mintShield || previewKind === 'dewmint') {
    roundRectPath(ctx, r.x - 3.5, r.y - 3.5, r.w + 7, r.h + 7, 15);
    ctx.strokeStyle = plot.mintShield ? 'rgba(84, 184, 184, 0.8)' : 'rgba(84, 184, 184, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2.5D cedar front plinth wall with subtle vertical timber grain
  roundRectPath(ctx, r.x, r.y + 6, r.w, r.h - 2, 12);
  ctx.fillStyle = '#5a351c';
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 206, 152, 0.14)';
  ctx.fillRect(r.x + 12, r.y + r.h - 2, r.w - 24, 2);

  // Warm mitered cedar planter frame
  const frameGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h - 5);
  frameGrad.addColorStop(0, '#c9935f');
  frameGrad.addColorStop(0.48, '#a67042');
  frameGrad.addColorStop(1, '#794b28');
  roundRectPath(ctx, r.x, r.y, r.w, r.h - 5, 12);
  ctx.fillStyle = frameGrad;
  ctx.fill();

  // Mitered corner joinery seams & top bevel highlight
  ctx.strokeStyle = 'rgba(72, 42, 18, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(r.x + 2, r.y + 2); ctx.lineTo(r.x + 10, r.y + 10);
  ctx.moveTo(r.x + r.w - 2, r.y + 2); ctx.lineTo(r.x + r.w - 10, r.y + 10);
  ctx.moveTo(r.x + 2, r.y + r.h - 7); ctx.lineTo(r.x + 10, r.y + r.h - 15);
  ctx.moveTo(r.x + r.w - 2, r.y + r.h - 7); ctx.lineTo(r.x + r.w - 10, r.y + r.h - 15);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 238, 206, 0.54)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(r.x + 12, r.y + 1.5);
  ctx.lineTo(r.x + r.w - 12, r.y + 1.5);
  ctx.stroke();

  roundRectPath(ctx, r.x, r.y, r.w, r.h - 5, 12);
  ctx.lineWidth = isFocused ? 2.8 : 1.5;
  ctx.strokeStyle = isFocused ? '#c64b26' : '#4e2e16';
  ctx.stroke();

  for (const [cx, cy] of [
    [r.x + 6, r.y + 6], [r.x + r.w - 6, r.y + 6],
    [r.x + 6, r.y + r.h - 11], [r.x + r.w - 6, r.y + r.h - 11],
  ]) {
    dot(ctx, cx, cy, 2.2, '#b48748');
    dot(ctx, cx - 0.6, cy - 0.6, 0.9, '#fae5af');
  }

  // Interior tilled loam soil
  const sx = r.x + 9;
  const sy = r.y + 9;
  const sw = r.w - 18;
  const sh = r.h - 24;

  const moistT = Math.max(0, Math.min(1, plot.moisture / 100));
  const dryRgb = richSoil ? [188, 146, 102] : [220, 180, 130];
  const wetRgb = richSoil ? [62, 38, 22] : [84, 52, 31];

  roundRectPath(ctx, sx, sy, sw, sh, 8);
  ctx.fillStyle = lerpColor(dryRgb, wetRgb, moistT);
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, sx, sy, sw, sh, 8);
  ctx.clip();

  const innerShade = ctx.createLinearGradient(sx, sy, sx, sy + sh);
  innerShade.addColorStop(0, 'rgba(32, 18, 8, 0.3)');
  innerShade.addColorStop(0.2, 'rgba(32, 18, 8, 0)');
  innerShade.addColorStop(1, 'rgba(32, 18, 8, 0.24)');
  ctx.fillStyle = innerShade;
  ctx.fillRect(sx, sy, sw, sh);

  const sunKiss = ctx.createLinearGradient(sx + sw, sy, sx + sw * 0.3, sy + sh * 0.65);
  sunKiss.addColorStop(0, 'rgba(255, 238, 188, 0.18)');
  sunKiss.addColorStop(1, 'rgba(255, 238, 188, 0)');
  ctx.fillStyle = sunKiss;
  ctx.fillRect(sx, sy, sw, sh);

  if (plot.moisture >= 58) {
    const damp = ctx.createRadialGradient(sx + sw * 0.5, sy + sh * 0.56, 10, sx + sw * 0.5, sy + sh * 0.56, sw * 0.56);
    damp.addColorStop(0, 'rgba(38, 22, 10, 0.36)');
    damp.addColorStop(1, 'rgba(38, 22, 10, 0)');
    ctx.fillStyle = damp;
    ctx.fillRect(sx, sy, sw, sh);
  }

  // Sculpted 3D soil ridges with warm crest highlight & soft shadow trough
  for (let i = 0; i < 4; i++) {
    const fy = sy + 27 + i * 31;
    ctx.strokeStyle = moistT > 0.5 ? 'rgba(32, 16, 8, 0.38)' : 'rgba(130, 88, 48, 0.3)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx + 9, fy);
    ctx.quadraticCurveTo(sx + sw * 0.5, fy + 3, sx + sw - 9, fy);
    ctx.stroke();

    ctx.strokeStyle = moistT > 0.5 ? 'rgba(162, 120, 82, 0.16)' : 'rgba(255, 234, 198, 0.26)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(sx + 11, fy - 2.4);
    ctx.quadraticCurveTo(sx + sw * 0.5, fy + 0.6, sx + sw - 11, fy - 2.4);
    ctx.stroke();
  }

  const seedBase = (plot.index + 1) * 37;
  for (let g = 0; g < 18; g++) {
    const gx = sx + 12 + ((seedBase * (g + 3) * 19) % (sw - 24));
    const gy = sy + 12 + ((seedBase * (g + 5) * 29) % (sh - 24));
    const col = g % 4 === 0 && richSoil ? 'rgba(236,208,128,0.55)' : g % 2 === 0 ? 'rgba(44,24,10,0.26)' : 'rgba(224,192,148,0.22)';
    dot(ctx, gx, gy, g % 3 === 0 ? 1.8 : 1.2, col);
  }
  if (!thirsty && (plot.wateredToday || plot.moisture >= 68)) {
    ctx.fillStyle = 'rgba(176, 238, 255, 0.52)';
    for (const [dx, dy] of [[26, 38], [sw - 28, 46], [40, sh - 30], [sw - 38, sh - 26]]) {
      dot(ctx, sx + dx, sy + dy, 1.8);
    }
  }

  if (plot.moisture < 34) {
    ctx.strokeStyle = 'rgba(116, 72, 34, 0.48)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(sx + 20, sy + sh - 46);
    ctx.lineTo(sx + 34, sy + sh - 38);
    ctx.lineTo(sx + 28, sy + sh - 26);
    ctx.moveTo(sx + sw - 38, sy + 36);
    ctx.lineTo(sx + sw - 24, sy + 45);
    ctx.lineTo(sx + sw - 30, sy + 56);
    ctx.stroke();
  }
  ctx.restore();

  roundRectPath(ctx, sx, sy, sw, sh, 8);
  ctx.strokeStyle = 'rgba(54, 32, 16, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (plot.justGrew && plot.cropId) {
    drawSparkle(ctx, sx + sw - 22, sy + 20, 4.5 + Math.sin(clock * 4) * 1, '#e8ffd2');
  }
  ctx.restore();
}

export function drawBedRimIndicators(ctx, state, plot, r, clock) {
  const crop = getCrop(plot.cropId);
  const thirsty = state.isPlotThirsty(plot);
  const richSoil = state.isPlotRichSoil(plot);

  ctx.save();
  const barW = 78;
  const barH = 7;
  const barX = r.x + 12;
  const barY = r.y + r.h - 14;
  roundRectPath(ctx, barX, barY, barW, barH, 3.5);
  ctx.fillStyle = 'rgba(34, 21, 12, 0.68)';
  ctx.fill();

  const fillW = Math.max(4, (barW - 2) * (plot.moisture / 100));
  roundRectPath(ctx, barX + 1, barY + 1, fillW, barH - 2, 2.5);
  ctx.fillStyle = thirsty || plot.moisture < 30 ? '#e36f3b' : plot.moisture >= 65 ? '#5bcaf5' : '#3ca2d1';
  ctx.fill();

  if (crop && plot.stage < 3) {
    const threshX = barX + 1 + (barW - 2) * (crop.minMoistureToGrow / 100);
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(threshX - 0.8, barY - 1, 1.6, barH + 2);
  }

  if (richSoil) {
    ctx.fillStyle = '#f2c85b';
    ctx.strokeStyle = '#6c4908';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(barX + barW + 9, barY + barH / 2, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (crop && plot.stage < 3) {
    const dotY = r.y + 20;
    for (let i = 0; i < 3; i++) {
      const dotX = r.x + 20 + i * 10;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3.2, 0, Math.PI * 2);
      if (i < plot.stage) {
        ctx.fillStyle = '#9be06e';
        ctx.fill();
        ctx.strokeStyle = '#2d5a1f';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255, 250, 236, 0.42)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(62, 42, 24, 0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  if (thirsty) {
    const bob = Math.sin(clock * 4 + plot.index) * 1.8;
    const dx = r.x + r.w - 22;
    const dy = r.y + 22 + bob;
    ctx.fillStyle = 'rgba(255, 248, 234, 0.94)';
    ctx.strokeStyle = '#2e82ab';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(dx, dy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38a7db';
    ctx.beginPath();
    ctx.moveTo(dx, dy - 5.5);
    ctx.quadraticCurveTo(dx + 5, dy + 0.5, dx + 4.2, dy + 2.8);
    ctx.arc(dx, dy + 2.8, 4.2, 0, Math.PI, false);
    ctx.quadraticCurveTo(dx - 5, dy + 0.5, dx, dy - 5.5);
    ctx.fill();
  } else if (plot.cropId === 'marigold' && plot.stage >= 2) {
    drawCornerMiniBadge(ctx, r.x + r.w - 11, r.y + 12, '✿ +25%', '#ffe48f', '#8e5104', '#5c3100');
  } else if (plot.cropId === 'dewmint' && plot.stage >= 2) {
    drawCornerMiniBadge(ctx, r.x + r.w - 11, r.y + 12, '💧 -35%', '#d3f4f2', '#266d6d', '#154747');
  }

  if (crop && plot.stage >= 3) {
    const isFair = state.isCropFeaturedToday(plot.cropId);
    const val = state.getCropSellPrice(plot.cropId, plot.marigoldBoost, richSoil);
    const label = isFair ? `★ ${val}g` : `${val}g`;
    ctx.font = '800 11px system-ui, sans-serif';
    const w = Math.max(44, Math.ceil(ctx.measureText(label).width) + 14);
    const px = r.x + r.w - 11 - w;
    const py = r.y + r.h - 21;
    pill(ctx, px, py, w, 19, 9.5, isFair ? '#f7ba36' : '#fce89b', isFair ? '#7b3f00' : '#8a590a', 1.4);
    labelText(ctx, label, px + w / 2, py + 10, '800 11px system-ui, sans-serif', isFair ? '#3f1c00' : '#533000');
  }
  ctx.restore();
}

function drawCornerMiniBadge(ctx, rightX, topY, text, fill, stroke, ink) {
  ctx.font = '800 9.5px system-ui, sans-serif';
  const w = Math.ceil(ctx.measureText(text).width) + 11;
  const px = rightX - w;
  pill(ctx, px, topY, w, 17, 8.5, fill, stroke);
  labelText(ctx, text, px + w / 2, topY + 9, '800 9.5px system-ui, sans-serif', ink);
}

export function drawCompanionLinks(ctx, state, clock) {
  const marigoldSources = state.getMarigoldSources();
  const mintSources = state.getMintSources();
  if (!marigoldSources.length && !mintSources.length) return;

  ctx.save();
  for (const { sourceIndex, targets } of marigoldSources) {
    drawSynergyBridges(ctx, sourceIndex, targets, 'rgba(246, 184, 48, 0.92)', '#ffe690', '#925504', '✿', clock);
  }
  for (const { sourceIndex, targets } of mintSources) {
    drawSynergyBridges(ctx, sourceIndex, targets, 'rgba(92, 198, 196, 0.88)', '#d5f6f5', '#216e6e', '💧', clock + 1.4);
  }
  ctx.restore();
}

function drawSynergyBridges(ctx, sourceIndex, targets, lineColor, fill, stroke, glyph, clock) {
  const sr = getPlotRect(sourceIndex);
  const scx = sr.x + sr.w / 2;
  const scy = sr.y + sr.h / 2;
  for (const tIdx of targets) {
    const tr = getPlotRect(tIdx);
    const tcx = tr.x + tr.w / 2;
    const tcy = tr.y + tr.h / 2;
    const dx = tcx - scx;
    const dy = tcy - scy;
    let x1, y1, x2, y2;
    if (Math.abs(dx) > Math.abs(dy)) {
      x1 = dx > 0 ? sr.x + sr.w - 1 : sr.x + 1;
      x2 = dx > 0 ? tr.x + 1 : tr.x + tr.w - 1;
      y1 = scy;
      y2 = scy;
    } else {
      x1 = scx;
      x2 = scx;
      y1 = dy > 0 ? sr.y + sr.h - 2 : sr.y + 1;
      y2 = dy > 0 ? tr.y + 1 : tr.y + tr.h - 2;
    }
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const r = 8.5 + Math.sin(clock * 2.5 + tIdx) * 0.6;
    ctx.lineWidth = 1.4;
    ell(ctx, mx, my, r, r, 0, fill, stroke);
    labelText(ctx, glyph, mx, my + 0.5, '700 9.5px system-ui, sans-serif', stroke);
  }
}

export function drawWeatherAtmosphere(ctx, state, clock) {
  const today = state.getTodayInfo();
  const wx = today.weatherId;
  const pal = getSeasonPalette(state.seasonIndex, wx, today.isFair);

  if (wx === 'rainy') {
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 196, 232, 0.46)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 48; i++) {
      const rx = ((i * 89 + clock * 120) % (CANVAS_W + 40)) - 20;
      const ry = ((i * 57 + clock * 340) % (CANVAS_H + 20)) - 10;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 15);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(216, 244, 255, 0.42)';
    ctx.lineWidth = 1.1;
    for (let p = 0; p < 5; p++) {
      const phase = (clock * 0.9 + p * 0.23) % 1;
      const px = 175 + p * 182;
      const py = 50 + (p % 2) * 580;
      ctx.beginPath();
      ctx.ellipse(px, py, 3 + phase * 10, 1.5 + phase * 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.save();
  const isSummer = state.seasonIndex % 3 === 1;
  const rayAlpha = today.isFair ? 0.18 : isSummer ? 0.17 : wx === 'sunny' ? 0.13 : 0.08;
  for (let i = 0; i < 3; i++) {
    const startX = 560 + i * 160;
    const beam = ctx.createLinearGradient(startX, 0, startX - 240, 340);
    beam.addColorStop(0, `rgba(${pal.rayColor}, ${rayAlpha})`);
    beam.addColorStop(1, `rgba(${pal.rayColor}, 0)`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX + 78, 0);
    ctx.lineTo(startX - 160, 340);
    ctx.lineTo(startX - 240, 340);
    ctx.closePath();
    ctx.fill();
  }

  for (let m = 0; m < 12; m++) {
    const mx = (m * 117 + clock * 14 + Math.sin(clock + m) * 18) % CANVAS_W;
    const my = 40 + ((m * 73 + Math.cos(clock * 0.7 + m) * 20) % (CANVAS_H - 90));
    dot(ctx, mx, my, 1.8 + (m % 2) * 0.9, wx === 'dewy' ? 'rgba(218, 248, 255, 0.56)' : `rgba(${pal.rayColor}, 0.62)`);
  }

  drawButterfly(ctx, 118 + Math.sin(clock * 0.55) * 44, 154 + Math.cos(clock * 0.9) * 24, clock, pal.butterflyA[0], pal.butterflyA[1]);
  drawButterfly(ctx, 888 + Math.cos(clock * 0.45) * 34, 424 + Math.sin(clock * 0.85) * 28, clock + 1.2, pal.butterflyB[0], pal.butterflyB[1]);

  if (state.upgrades.beehive) {
    for (let b = 0; b < 2; b++) {
      const bx = 340 + b * 320 + Math.cos(clock * (1.8 + b * 0.5) + b) * 70;
      const by = 220 + b * 200 + Math.sin(clock * 2.7 + b * 2) * 36;
      ell(ctx, bx - 2, by - 3.5, 3.6, 2, -0.4, 'rgba(245, 252, 255, 0.85)');
      ell(ctx, bx + 2, by - 3.5, 3.6, 2, 0.4, 'rgba(245, 252, 255, 0.85)');
      ctx.lineWidth = 0.9;
      ell(ctx, bx, by, 4.4, 2.8, 0, '#f8c52b', '#3a2208');
    }
  }

  if (wx === 'breezy' || state.seasonIndex % 3 === 2) {
    ctx.fillStyle = state.seasonIndex % 3 === 2 ? 'rgba(214, 108, 42, 0.72)' : 'rgba(134, 182, 92, 0.65)';
    for (let b = 0; b < 8; b++) {
      const bx = ((b * 149 + clock * 72) % (CANVAS_W + 40)) - 20;
      const by = 60 + ((b * 83 + Math.sin(clock * 2.2 + b) * 32) % (CANVAS_H - 120));
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(clock * 1.4 + b);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawButterfly(ctx, x, y, clock, wingColor, edgeColor) {
  const flap = 0.45 + Math.abs(Math.sin(clock * 8)) * 0.55;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(clock * 1.3) * 0.25);

  ctx.fillStyle = wingColor;
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(-4.5 * flap, -2, 5.2 * flap, 3.6, -0.4, 0, Math.PI * 2);
  ctx.ellipse(4.5 * flap, -2, 5.2 * flap, 3.6, 0.4, 0, Math.PI * 2);
  ctx.ellipse(-3.5 * flap, 2.5, 3.8 * flap, 2.6, 0.3, 0, Math.PI * 2);
  ctx.ellipse(3.5 * flap, 2.5, 3.8 * flap, 2.6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4f3822';
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.3, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
