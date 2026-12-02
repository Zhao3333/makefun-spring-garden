import { getCrop } from './crops.js';
import { GRID_COLS, GRID_ROWS, MAX_CAN_WATER, RICH_SOIL_THRESHOLD } from './gardenState.js';

export const CANVAS_W = 976;
export const CANVAS_H = 684;

export const BARREL_RECT = { x: 18, y: 214, w: 102, h: 204 };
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

/**
 * Courtyard garden backdrop: sunlit lawn edge, terracotta corner pots,
 * flagstone terrace, mossy paving joints, ivy border, and rain barrel.
 */
export function drawCourtyardBackdrop(ctx, state, clock) {
  const today = state.getTodayInfo();
  const wx = today.weatherId;
  const isFair = today.isFair;

  // 1. Lush botanical lawn base toned to weather and Market Fair sunlight
  const lawnTop =
    wx === 'rainy' ? '#a5be96' : isFair ? '#cbe09e' : wx === 'dewy' ? '#bed6a2' : '#c6da9e';
  const lawnMid =
    wx === 'rainy' ? '#92ae82' : isFair ? '#b4cc86' : wx === 'dewy' ? '#a9c58b' : '#b2c987';
  const lawnBot =
    wx === 'rainy' ? '#7f9c70' : isFair ? '#9db772' : '#95b274';

  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bgGrad.addColorStop(0, lawnTop);
  bgGrad.addColorStop(0.55, lawnMid);
  bgGrad.addColorStop(1, lawnBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Soft sunlit dappled patches on the left garden margin
  ctx.save();
  for (const [dx, dy, rx, ry] of [
    [52, 118, 44, 24],
    [82, 470, 52, 26],
    [40, 588, 38, 22],
  ]) {
    const patch = ctx.createRadialGradient(dx, dy, 4, dx, dy, rx);
    patch.addColorStop(0, isFair ? 'rgba(255, 245, 190, 0.28)' : 'rgba(244, 250, 210, 0.2)');
    patch.addColorStop(1, 'rgba(244, 250, 210, 0)');
    ctx.fillStyle = patch;
    ctx.beginPath();
    ctx.ellipse(dx, dy, rx, ry, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Warm sandstone flagstone terrace framing the 12 raised beds
  const tx = 132;
  const ty = 12;
  const tw = 832;
  const th = 660;

  // Soft terrace drop shadow onto grass
  roundRectPath(ctx, tx + 3, ty + 6, tw, th, 18);
  ctx.fillStyle = 'rgba(46, 54, 30, 0.24)';
  ctx.fill();

  const stoneGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
  if (wx === 'rainy') {
    stoneGrad.addColorStop(0, '#ddd2bc');
    stoneGrad.addColorStop(1, '#c9bba0');
  } else if (isFair) {
    stoneGrad.addColorStop(0, '#f3e5c7');
    stoneGrad.addColorStop(1, '#e1cca5');
  } else {
    stoneGrad.addColorStop(0, '#ede0c6');
    stoneGrad.addColorStop(1, '#dccaa8');
  }
  roundRectPath(ctx, tx, ty, tw, th, 16);
  ctx.fillStyle = stoneGrad;
  ctx.fill();

  // Clipped flagstone paving grid with varied warm stone tiles & mossy crevices
  ctx.save();
  roundRectPath(ctx, tx, ty, tw, th, 16);
  ctx.clip();

  const rowH = 84;
  for (let r = 0; r < 9; r++) {
    const py = ty + r * rowH;
    const offset = (r % 2) * 58;
    for (let c = -1; c < 10; c++) {
      const px = tx + c * 108 + offset;
      const shade = ((r * 7 + c * 13) % 5) - 2;
      ctx.fillStyle = shade > 0 ? 'rgba(255, 250, 236, 0.16)' : 'rgba(138, 110, 74, 0.08)';
      ctx.fillRect(px + 2, py + 2, 104, rowH - 4);
      ctx.strokeStyle = 'rgba(132, 108, 76, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(px, py, 108, rowH);
    }
  }

  // Moss accents tucked along terrace edges
  ctx.fillStyle = 'rgba(104, 146, 74, 0.28)';
  for (const [mx, my, mr] of [
    [140, 48, 12],
    [138, 250, 10],
    [142, 622, 13],
    [956, 78, 11],
    [954, 434, 12],
    [556, 666, 14],
  ]) {
    ctx.beginPath();
    ctx.ellipse(mx, my, mr, mr * 0.55, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Warm terracotta border trim around terrace
  roundRectPath(ctx, tx, ty, tw, th, 16);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#b49870';
  ctx.stroke();

  // 3. Left garden border: terracotta wall cap, ivy sprigs, pots, daisies & grass
  drawGardenBorderDetails(ctx, clock, wx);
}

function drawGardenBorderDetails(ctx, clock, wx) {
  const sway = Math.sin(clock * (wx === 'breezy' ? 3.2 : 1.7)) * (wx === 'breezy' ? 3.2 : 1.4);

  // Small terracotta edging bricks along top-left
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const bx = 14 + i * 38;
    roundRectPath(ctx, bx, 12, 34, 14, 4);
    ctx.fillStyle = i % 2 === 0 ? '#c46c47' : '#b75f3c';
    ctx.fill();
    ctx.strokeStyle = '#7b3c22';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 224, 196, 0.25)';
    ctx.fillRect(bx + 3, 14, 28, 3);
  }

  // Ivy trail draping softly from the brick border
  ctx.strokeStyle = '#3f7638';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 24);
  ctx.quadraticCurveTo(22 + sway * 0.5, 48, 34 + sway * 0.7, 74);
  ctx.moveTo(96, 24);
  ctx.quadraticCurveTo(104 + sway * 0.4, 44, 92 + sway * 0.6, 62);
  ctx.stroke();
  for (const [lx, ly, rot] of [
    [22, 38, -0.5],
    [33, 52, 0.4],
    [27, 66, -0.3],
    [101, 38, 0.5],
    [93, 52, -0.4],
  ]) {
    ctx.fillStyle = '#539447';
    ctx.beginPath();
    ctx.ellipse(lx + sway * 0.35, ly, 6.5, 3.8, rot, 0, Math.PI * 2);
    ctx.fill();
  }

  // Botanical grass tufts
  const tufts = [
    [26, 124], [94, 148], [40, 184],
    [92, 466], [30, 502], [86, 548], [36, 620], [102, 636],
  ];
  ctx.lineCap = 'round';
  for (let i = 0; i < tufts.length; i++) {
    const [tx, ty] = tufts[i];
    const s = sway * (i % 2 === 0 ? 0.7 : 0.45);
    ctx.strokeStyle = '#588444';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx - 6, ty - 10, tx - 10 + s, ty - 16);
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + 1, ty - 14, tx + 2 + s, ty - 20);
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + 7, ty - 10, tx + 11 + s, ty - 14);
    ctx.stroke();
  }

  // Tiny courtyard white daisies & clover clusters
  for (const [fx, fy] of [
    [82, 108], [32, 448], [98, 512], [58, 650],
  ]) {
    ctx.fillStyle = '#fffdf5';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 4.2, fy + Math.sin(a) * 4.2, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2b830';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Handcrafted terracotta planters at top-left and bottom-left
  drawTerracottaPot(ctx, 64, 104, 1.05, '#c96843');
  drawTerracottaPot(ctx, 64, 578, 1.12, '#be5c38');
  drawSeedCrateAccent(ctx, 56, 480);
  ctx.restore();
}

function drawTerracottaPot(ctx, x, y, scale, bodyColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(42, 30, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2, 24, 22, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tapered terracotta pot body
  const potGrad = ctx.createLinearGradient(-18, 0, 18, 0);
  potGrad.addColorStop(0, '#dd8259');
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

  // Rolled lip rim
  roundRectPath(ctx, -19, -5, 38, 7, 3);
  ctx.fillStyle = '#d97b52';
  ctx.fill();
  ctx.stroke();

  // Herb foliage tuft
  ctx.fillStyle = '#4c8c42';
  ctx.strokeStyle = '#2c5a24';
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

function drawSeedCrateAccent(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(42, 30, 16, 0.18)';
  ctx.beginPath();
  ctx.ellipse(2, 20, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  roundRectPath(ctx, -22, -6, 44, 24, 4);
  ctx.fillStyle = '#b48350';
  ctx.fill();
  ctx.strokeStyle = '#634121';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Crate slats
  ctx.strokeStyle = '#7c532c';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-22, 3);
  ctx.lineTo(22, 3);
  ctx.moveTo(-22, 11);
  ctx.lineTo(22, 11);
  ctx.stroke();

  // Little colorful seed envelopes peeking out
  const packets = [
    [-12, -13, '#e0605e'],
    [-1, -15, '#f2b838'],
    [10, -12, '#62b8b3'],
  ];
  for (const [px, py, col] of packets) {
    roundRectPath(ctx, px - 5, py, 10, 10, 2);
    ctx.fillStyle = '#fbf4e2';
    ctx.fill();
    ctx.strokeStyle = '#7e5d3b';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py + 4.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Handcrafted oak rain barrel with forged bands, brass spigot, animated ripples,
 * and clickable well label.
 */
export function drawRainBarrel(ctx, state, clock) {
  const { x, y, w, h } = BARREL_RECT;
  const isHot = state.hoverBarrel || state.canWater === 0;
  const cx = x + w / 2;

  ctx.save();

  // Stone plinth shadow + stepping stone under barrel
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

  // Barrel stave body
  const bx = x + 12;
  const bw = w - 24;
  const by = y + 20;
  const bh = h - 62;

  const woodGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  woodGrad.addColorStop(0, '#6c4428');
  woodGrad.addColorStop(0.28, '#9f6c42');
  woodGrad.addColorStop(0.55, '#b17b4d');
  woodGrad.addColorStop(0.85, '#7e5130');
  woodGrad.addColorStop(1, '#5d3920');

  roundRectPath(ctx, bx, by, bw, bh, 14);
  ctx.fillStyle = woodGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#472a15';
  ctx.stroke();

  // Vertical oak stave lines
  ctx.strokeStyle = 'rgba(54, 30, 14, 0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i <= 4; i++) {
    const sx = bx + (bw * i) / 5;
    ctx.beginPath();
    ctx.moveTo(sx, by + 14);
    ctx.lineTo(sx, by + bh - 6);
    ctx.stroke();
  }

  // Forged iron bands with tiny rivets
  for (const hy of [by + 28, by + bh - 34]) {
    const ironGrad = ctx.createLinearGradient(bx, hy, bx + bw, hy);
    ironGrad.addColorStop(0, '#3e4449');
    ironGrad.addColorStop(0.5, '#666e75');
    ironGrad.addColorStop(1, '#363b40');
    ctx.fillStyle = ironGrad;
    ctx.fillRect(bx - 1, hy, bw + 2, 8);
    ctx.fillStyle = '#aeb6bc';
    for (const rx of [bx + 10, cx, bx + bw - 10]) {
      ctx.beginPath();
      ctx.arc(rx, hy + 4, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Brass spigot on lower right side
  ctx.fillStyle = '#d49a35';
  ctx.strokeStyle = '#6f4b10';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, bx + bw - 3, by + bh - 56, 13, 6, 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx + bw + 8, by + bh - 51, 3, 0, Math.PI * 2);
  ctx.fill();

  // Barrel top rim & shimmering rainwater surface
  ctx.fillStyle = '#5a3920';
  ctx.beginPath();
  ctx.ellipse(cx, by + 7, bw / 2, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3f2512';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const waterGrad = ctx.createRadialGradient(cx - 8, by + 4, 4, cx, by + 8, bw / 2);
  waterGrad.addColorStop(0, '#72cceb');
  waterGrad.addColorStop(0.65, '#358eb8');
  waterGrad.addColorStop(1, '#206285');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.ellipse(cx, by + 8, bw / 2 - 5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated water ripple
  ctx.strokeStyle = 'rgba(235, 252, 255, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  const r1 = 10 + Math.sin(clock * 2.2) * 2.5;
  ctx.ellipse(cx, by + 8, r1, r1 * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Clean wooden plaque under the barrel
  roundRectPath(ctx, x + 2, y + h - 26, w - 4, 24, 7);
  ctx.fillStyle = '#faf1dc';
  ctx.fill();
  ctx.strokeStyle = '#8b6844';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#352414';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`WELL ${state.canWater}/${MAX_CAN_WATER} [R]`, cx, y + h - 14);
  ctx.restore();
}

/**
 * 2.5D cedar raised bed with beveled lip, textured dry-to-moist loam soil,
 * curved furrows, minimal rim gauges, and unobtrusive harvest price tag.
 */
export function drawRaisedBedFrame(ctx, state, plot, r, previewKind, clock) {
  const activeIdx = state.hoveredPlot >= 0 ? state.hoveredPlot : state.selectedPlot;
  const isFocused = activeIdx === plot.index;
  const thirsty = state.isPlotThirsty(plot);
  const richSoil = state.isPlotRichSoil(plot);

  ctx.save();

  // Ground cast shadow
  roundRectPath(ctx, r.x + 3, r.y + 7, r.w, r.h, 13);
  ctx.fillStyle = 'rgba(42, 29, 15, 0.25)';
  ctx.fill();

  // Soft companion aura halo around boosted bed (subtle & refined)
  if (plot.marigoldBoost || previewKind === 'marigold') {
    roundRectPath(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 16);
    ctx.strokeStyle = plot.marigoldBoost ? 'rgba(240, 168, 36, 0.85)' : 'rgba(240, 168, 36, 0.5)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (plot.mintShield || previewKind === 'dewmint') {
    roundRectPath(ctx, r.x - 3.5, r.y - 3.5, r.w + 7, r.h + 7, 15);
    ctx.strokeStyle = plot.mintShield ? 'rgba(84, 184, 184, 0.78)' : 'rgba(84, 184, 184, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2.5D lower cedar planter side wall
  roundRectPath(ctx, r.x, r.y + 5, r.w, r.h - 2, 12);
  ctx.fillStyle = '#5e3a1f';
  ctx.fill();

  // Main cedar top rim frame
  const frameGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h - 4);
  frameGrad.addColorStop(0, '#be8a58');
  frameGrad.addColorStop(0.45, '#a26e41');
  frameGrad.addColorStop(1, '#7c4f2b');
  roundRectPath(ctx, r.x, r.y, r.w, r.h - 4, 12);
  ctx.fillStyle = frameGrad;
  ctx.fill();

  // Highlight along top cedar bevel
  ctx.strokeStyle = 'rgba(255, 232, 198, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(r.x + 12, r.y + 1.5);
  ctx.lineTo(r.x + r.w - 12, r.y + 1.5);
  ctx.stroke();

  // Selection or hover focus outline (single unified active border)
  roundRectPath(ctx, r.x, r.y, r.w, r.h - 4, 12);
  ctx.lineWidth = isFocused ? 2.8 : 1.5;
  ctx.strokeStyle = isFocused ? '#c64b26' : '#53331a';
  ctx.stroke();

  // Corner brass joinery pins on wood frame
  ctx.fillStyle = '#dfc28a';
  for (const [cx, cy] of [
    [r.x + 6, r.y + 6],
    [r.x + r.w - 6, r.y + 6],
    [r.x + 6, r.y + r.h - 10],
    [r.x + r.w - 6, r.y + r.h - 10],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Interior soil bed rectangle
  const sx = r.x + 9;
  const sy = r.y + 9;
  const sw = r.w - 18;
  const sh = r.h - 24;

  const moistT = Math.max(0, Math.min(1, plot.moisture / 100));
  const dryRgb = richSoil ? [188, 146, 102] : [218, 178, 128];
  const wetRgb = richSoil ? [64, 40, 24] : [86, 54, 32];
  const baseSoil = lerpColor(dryRgb, wetRgb, moistT);

  roundRectPath(ctx, sx, sy, sw, sh, 8);
  ctx.fillStyle = baseSoil;
  ctx.fill();

  // Soft soil interior lighting & ambient occlusion around timber lip
  ctx.save();
  roundRectPath(ctx, sx, sy, sw, sh, 8);
  ctx.clip();

  const innerShade = ctx.createLinearGradient(sx, sy, sx, sy + sh);
  innerShade.addColorStop(0, 'rgba(34, 19, 9, 0.28)');
  innerShade.addColorStop(0.18, 'rgba(34, 19, 9, 0)');
  innerShade.addColorStop(0.86, 'rgba(255, 232, 194, 0.05)');
  innerShade.addColorStop(1, 'rgba(34, 19, 9, 0.22)');
  ctx.fillStyle = innerShade;
  ctx.fillRect(sx, sy, sw, sh);

  // Damp center pooling gradient when freshly watered or soaked
  if (plot.moisture >= 58) {
    const damp = ctx.createRadialGradient(
      sx + sw * 0.5,
      sy + sh * 0.56,
      10,
      sx + sw * 0.5,
      sy + sh * 0.56,
      sw * 0.54
    );
    damp.addColorStop(0, 'rgba(42, 24, 12, 0.34)');
    damp.addColorStop(1, 'rgba(42, 24, 12, 0)');
    ctx.fillStyle = damp;
    ctx.fillRect(sx, sy, sw, sh);
  }

  // Gently sculpted soil furrow ridges (light top, dark underside)
  for (let i = 0; i < 4; i++) {
    const fy = sy + 26 + i * 31;
    ctx.strokeStyle = moistT > 0.5 ? 'rgba(34, 18, 9, 0.34)' : 'rgba(130, 88, 48, 0.28)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx + 10, fy);
    ctx.quadraticCurveTo(sx + sw * 0.5, fy + 2.5, sx + sw - 10, fy);
    ctx.stroke();

    ctx.strokeStyle = moistT > 0.5 ? 'rgba(155, 114, 78, 0.14)' : 'rgba(252, 230, 194, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx + 12, fy - 2);
    ctx.quadraticCurveTo(sx + sw * 0.5, fy + 0.5, sx + sw - 12, fy - 2);
    ctx.stroke();
  }

  // Deterministic soil loam texture granules & rich compost mineral flecks
  const seedBase = (plot.index + 1) * 37;
  for (let g = 0; g < 18; g++) {
    const gx = sx + 12 + ((seedBase * (g + 3) * 19) % (sw - 24));
    const gy = sy + 12 + ((seedBase * (g + 5) * 29) % (sh - 24));
    const rad = g % 3 === 0 ? 1.8 : 1.2;
    ctx.fillStyle =
      g % 4 === 0 && richSoil
        ? 'rgba(232, 206, 128, 0.52)'
        : g % 2 === 0
        ? 'rgba(46, 26, 12, 0.25)'
        : 'rgba(222, 190, 146, 0.22)';
    ctx.beginPath();
    ctx.arc(gx, gy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dew highlights on moist beds
  if (!thirsty && (plot.wateredToday || plot.moisture >= 68)) {
    ctx.fillStyle = 'rgba(174, 236, 255, 0.5)';
    for (const [dx, dy] of [
      [26, 38],
      [sw - 28, 46],
      [40, sh - 30],
      [sw - 38, sh - 26],
    ]) {
      ctx.beginPath();
      ctx.arc(sx + dx, sy + dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle organic cracks on genuinely dry soil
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

  // Subtle top-to-bottom inner border crispness
  roundRectPath(ctx, sx, sy, sw, sh, 8);
  ctx.strokeStyle = 'rgba(54, 32, 16, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Gentle overnight growth shimmer ring on freshly grown plots
  if (plot.justGrew && plot.cropId) {
    drawSparkle(ctx, sx + sw - 22, sy + 20, 4.5 + Math.sin(clock * 4) * 1, '#e8ffd2');
  }

  ctx.restore();
}

/**
 * Clean, minimal bed indicators tucked along the wooden rim so crops stay the hero.
 */
export function drawBedRimIndicators(ctx, state, plot, r, clock) {
  const crop = getCrop(plot.cropId);
  const thirsty = state.isPlotThirsty(plot);
  const richSoil = state.isPlotRichSoil(plot);

  ctx.save();

  // Bottom-left rim: slim moisture bar with crop requirement tick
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

  // Tiny rich-loam gold leaf dot beside moisture bar when fertility >= threshold
  if (richSoil) {
    ctx.fillStyle = '#f2c85b';
    ctx.strokeStyle = '#6c4908';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(barX + barW + 9, barY + barH / 2, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Top-left inside corner: minimalist stage dots (no loud text pill covering the bed)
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

  // Gentle thirsty water-drop badge (poetic visual cue instead of harsh red alert box)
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

  // Bottom-right rim: compact harvest payout medallion when mature
  if (crop && plot.stage >= 3) {
    const isFair = state.isCropFeaturedToday(plot.cropId);
    const val = state.getCropSellPrice(plot.cropId, plot.marigoldBoost, richSoil);
    const label = isFair ? `★ ${val}g` : `${val}g`;
    ctx.font = '800 11px system-ui, sans-serif';
    const w = Math.max(44, Math.ceil(ctx.measureText(label).width) + 14);
    const px = r.x + r.w - 11 - w;
    const py = r.y + r.h - 21;
    roundRectPath(ctx, px, py, w, 19, 9.5);
    ctx.fillStyle = isFair ? '#f7ba36' : '#fce89b';
    ctx.fill();
    ctx.strokeStyle = isFair ? '#7b3f00' : '#8a590a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = isFair ? '#3f1c00' : '#533000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + w / 2, py + 10);
  }

  ctx.restore();
}

function drawCornerMiniBadge(ctx, rightX, topY, text, fill, stroke, ink) {
  ctx.font = '800 9.5px system-ui, sans-serif';
  const w = Math.ceil(ctx.measureText(text).width) + 11;
  const px = rightX - w;
  roundRectPath(ctx, px, topY, w, 17, 8.5);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + w / 2, topY + 9);
}

/**
 * Companion synergy bridges: golden marigold pollination links & cool dewmint moisture rings.
 */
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
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = stroke;
    ctx.font = '700 9.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, mx, my + 0.5);
  }
}

/**
 * Ambient sunlight rays, gentle rain streaks, floating petals, and courtyard butterflies.
 */
export function drawWeatherAtmosphere(ctx, state, clock) {
  const today = state.getTodayInfo();
  const wx = today.weatherId;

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
    // Delicate rain ripples on sandstone terrace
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

  // Diagonal warm sunbeams on Sunny / Fair / Dewy mornings
  ctx.save();
  const rayAlpha = today.isFair ? 0.16 : wx === 'sunny' ? 0.12 : 0.08;
  for (let i = 0; i < 3; i++) {
    const startX = 560 + i * 160;
    const beam = ctx.createLinearGradient(startX, 0, startX - 240, 340);
    beam.addColorStop(0, `rgba(255, 240, 178, ${rayAlpha})`);
    beam.addColorStop(1, 'rgba(255, 240, 178, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX + 76, 0);
    ctx.lineTo(startX - 160, 340);
    ctx.lineTo(startX - 240, 340);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting golden pollen / morning dew motes
  for (let m = 0; m < 12; m++) {
    const mx = (m * 117 + clock * 14 + Math.sin(clock + m) * 18) % CANVAS_W;
    const my = 40 + ((m * 73 + Math.cos(clock * 0.7 + m) * 20) % (CANVAS_H - 90));
    ctx.fillStyle = wx === 'dewy' ? 'rgba(218, 248, 255, 0.55)' : 'rgba(255, 242, 186, 0.58)';
    ctx.beginPath();
    ctx.arc(mx, my, 1.8 + (m % 2) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two gentle butterflies wandering across the sunlit courtyard
  drawButterfly(ctx, 118 + Math.sin(clock * 0.55) * 44, 154 + Math.cos(clock * 0.9) * 24, clock, '#ffe69a', '#d98a1c');
  drawButterfly(ctx, 888 + Math.cos(clock * 0.45) * 34, 424 + Math.sin(clock * 0.85) * 28, clock + 1.2, '#f9f2df', '#c46c47');

  // Breezy drifting leaf petals
  if (wx === 'breezy') {
    ctx.fillStyle = 'rgba(134, 182, 92, 0.65)';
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
