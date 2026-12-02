import { getCrop } from './crops.js';
import { GRID_COLS, GRID_ROWS, MAX_CAN_WATER } from './gardenState.js';

export const CANVAS_W = 900;
export const CANVAS_H = 584;

const BARREL_RECT = { x: 14, y: 174, w: 94, h: 162 };
const BED_ORIGIN = { x: 124, y: 44, cellW: 180, cellH: 150, gapX: 12, gapY: 12 };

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

function lerpColor(a, b, t) {
  const c = Math.max(0, Math.min(1, t));
  const r = Math.round(a[0] + (b[0] - a[0]) * c);
  const g = Math.round(a[1] + (b[1] - a[1]) * c);
  const bl = Math.round(a[2] + (b[2] - a[2]) * c);
  return `rgb(${r}, ${g}, ${bl})`;
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawSparkle(ctx, x, y, radius, color = '#fff7c2') {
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

export class GardenRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clock = 0;
  }

  render(state, dt) {
    this.clock += dt;
    const ctx = this.ctx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(CANVAS_W * dpr);
    const targetH = Math.round(CANVAS_H * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    this.drawCourtyard(ctx, state);
    this.drawRainBarrel(ctx, state);
    this.drawGardenBeds(ctx, state);
    this.drawCompanionLinks(ctx, state);
    this.drawHeldTool(ctx, state);
    this.drawWeatherAtmosphere(ctx, state);
    this.drawEffects(ctx, state);
    this.drawDayTransition(ctx, state);

    ctx.restore();
  }

  drawCourtyard(ctx, state) {
    const weatherId = state.getTodayInfo().weatherId;
    const grassTop = weatherId === 'rainy' ? '#bdd0aa' : '#d2dfaf';
    const grassBottom = weatherId === 'rainy' ? '#a6bc90' : '#bfd098';
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, grassTop);
    grad.addColorStop(1, grassBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Warm stone terrace framing the 12 raised beds and strategy bar
    roundRectPath(ctx, 114, 6, 774, 570, 16);
    ctx.fillStyle = '#e7dac0';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c5b18c';
    ctx.stroke();

    // Subtle terrace paving lines
    ctx.strokeStyle = 'rgba(145, 122, 88, 0.22)';
    ctx.lineWidth = 1.5;
    for (let x = 142; x < 870; x += 92) {
      ctx.beginPath();
      ctx.moveTo(x, 8);
      ctx.lineTo(x, 574);
      ctx.stroke();
    }

    // Botanical grass tufts on the side lawn
    const tufts = [
      [32, 66], [76, 98], [46, 140], [82, 396], [36, 444], [74, 496], [42, 540],
    ];
    for (const [tx, ty] of tufts) {
      ctx.strokeStyle = '#6c9150';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx - 6, ty - 11, tx - 9, ty - 14);
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + 2, ty - 13, tx + 3, ty - 16);
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + 7, ty - 9, tx + 10, ty - 12);
      ctx.stroke();
    }

    this.drawCornerPot(ctx, 46, 44, '#c86843');
    this.drawCornerPot(ctx, 76, 542, '#b85636');
  }

  drawCornerPot(ctx, x, y, rimColor) {
    ctx.save();
    ctx.fillStyle = 'rgba(54, 39, 24, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 15, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rimColor;
    ctx.beginPath();
    ctx.moveTo(x - 13, y);
    ctx.lineTo(x + 13, y);
    ctx.lineTo(x + 10, y + 15);
    ctx.lineTo(x - 10, y + 15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#5a8f49';
    ctx.beginPath();
    ctx.ellipse(x - 5, y - 5, 6.5, 3.8, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 5, y - 5, 6.5, 3.8, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawRainBarrel(ctx, state) {
    const { x, y, w, h } = BARREL_RECT;
    const isHot = state.hoverBarrel || state.canWater === 0;
    ctx.save();

    ctx.fillStyle = 'rgba(42, 31, 19, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 8, 44, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isHot) {
      roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, 16);
      ctx.strokeStyle = state.canWater === 0 ? '#2b8cbe' : '#b85636';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const bx = x + 10;
    const bw = w - 20;
    const by = y + 20;
    const bh = h - 54;
    const woodGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    woodGrad.addColorStop(0, '#785032');
    woodGrad.addColorStop(0.5, '#9d6c45');
    woodGrad.addColorStop(1, '#684327');
    roundRectPath(ctx, bx, by, bw, bh, 12);
    ctx.fillStyle = woodGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#4e311c';
    ctx.stroke();

    ctx.fillStyle = '#4f5459';
    ctx.fillRect(bx - 1, by + 22, bw + 2, 7);
    ctx.fillRect(bx - 1, by + bh - 28, bw + 2, 7);

    ctx.fillStyle = '#5c3c22';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, by + 5, bw / 2, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3d99c2';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, by + 6, bw / 2 - 5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(235, 250, 255, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const ripple = 10 + Math.sin(this.clock * 2.2) * 2;
    ctx.ellipse(x + w / 2, by + 6, ripple, 3.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    roundRectPath(ctx, x + 2, y + h - 30, w - 4, 26, 6);
    ctx.fillStyle = '#f8f0dc';
    ctx.fill();
    ctx.strokeStyle = '#8b6844';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#352718';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`WELL ${state.canWater}/${MAX_CAN_WATER} [R]`, x + w / 2, y + h - 17);

    ctx.restore();
  }

  drawGardenBeds(ctx, state) {
    const activeIdx = state.hoveredPlot >= 0 ? state.hoveredPlot : state.selectedPlot;
    const previewMarigold =
      state.selectedTool === 'tend' &&
      state.selectedSeed === 'marigold' &&
      activeIdx >= 0 &&
      state.plots[activeIdx]?.cropId === null;
    const previewNeighbors = new Set();
    if (previewMarigold) {
      const row = Math.floor(activeIdx / GRID_COLS);
      const col = activeIdx % GRID_COLS;
      if (row > 0) previewNeighbors.add((row - 1) * GRID_COLS + col);
      if (row < GRID_ROWS - 1) previewNeighbors.add((row + 1) * GRID_COLS + col);
      if (col > 0) previewNeighbors.add(row * GRID_COLS + (col - 1));
      if (col < GRID_COLS - 1) previewNeighbors.add(row * GRID_COLS + (col + 1));
    }

    for (let i = 0; i < state.plots.length; i++) {
      const plot = state.plots[i];
      const rect = getPlotRect(i);
      this.drawSingleBed(ctx, state, plot, rect, previewNeighbors.has(i));
    }
  }

  drawSingleBed(ctx, state, plot, r, isMarigoldPreview) {
    const isSelected = state.selectedPlot === plot.index;
    const isHovered = state.hoveredPlot === plot.index;
    const thirsty = state.isPlotThirsty(plot);
    ctx.save();

    // Drop shadow under raised bed
    roundRectPath(ctx, r.x + 2, r.y + 5, r.w, r.h, 12);
    ctx.fillStyle = 'rgba(46, 33, 18, 0.2)';
    ctx.fill();

    // Companion aura or preview outline around bed
    if (plot.marigoldBoost) {
      roundRectPath(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 15);
      ctx.strokeStyle = 'rgba(232, 160, 32, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (isMarigoldPreview) {
      roundRectPath(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
      ctx.strokeStyle = 'rgba(242, 174, 48, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Wooden planter frame
    const frameGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    frameGrad.addColorStop(0, '#a6764b');
    frameGrad.addColorStop(1, '#79502e');
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 11);
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.lineWidth = isSelected ? 3 : isHovered ? 2.2 : 1.5;
    ctx.strokeStyle = isSelected ? '#c64b26' : isHovered ? '#e28848' : '#56361c';
    ctx.stroke();

    // High-contrast dry vs moist loam soil
    const sx = r.x + 9;
    const sy = r.y + 9;
    const sw = r.w - 18;
    const sh = r.h - 20;
    const moistT = Math.max(0, Math.min(1, plot.moisture / 100));
    const dryRgb = [216, 176, 124];
    const wetRgb = [88, 54, 32];
    roundRectPath(ctx, sx, sy, sw, sh, 7);
    ctx.fillStyle = lerpColor(dryRgb, wetRgb, moistT);
    ctx.fill();

    // Inner alert outline when thirsty & paused overnight
    if (thirsty) {
      roundRectPath(ctx, sx + 2, sy + 2, sw - 4, sh - 4, 6);
      ctx.strokeStyle = 'rgba(214, 62, 32, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Soil furrow lines
    ctx.strokeStyle = moistT > 0.5 ? 'rgba(48, 28, 14, 0.34)' : 'rgba(132, 92, 52, 0.32)';
    ctx.lineWidth = 2;
    for (let fy = sy + 30; fy < sy + sh - 16; fy += 24) {
      ctx.beginPath();
      ctx.moveTo(sx + 10, fy);
      ctx.lineTo(sx + sw - 10, fy);
      ctx.stroke();
    }

    // Fertility flecks & dew glint when soaked
    if (plot.fertility >= 68) {
      ctx.fillStyle = 'rgba(222, 202, 134, 0.5)';
      const dots = [[24, 32], [134, 36], [36, 98], [132, 96], [90, 52]];
      for (const [dx, dy] of dots) {
        ctx.beginPath();
        ctx.arc(sx + dx, sy + dy, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (!thirsty && (plot.wateredToday || plot.moisture >= 66)) {
      ctx.fillStyle = 'rgba(155, 228, 255, 0.52)';
      const drops = [[34, 48], [130, 56], [48, 86], [116, 82]];
      for (const [dx, dy] of drops) {
        ctx.beginPath();
        ctx.arc(sx + dx, sy + dy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Prominent dry soil cracks whenever moisture < 36% or thirsty
    if (thirsty || plot.moisture < 34) {
      ctx.strokeStyle = 'rgba(104, 60, 26, 0.68)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx + 18, sy + 88);
      ctx.lineTo(sx + 32, sy + 96);
      ctx.lineTo(sx + 25, sy + 106);
      ctx.moveTo(sx + 124, sy + 84);
      ctx.lineTo(sx + 138, sy + 95);
      ctx.lineTo(sx + 131, sy + 106);
      ctx.moveTo(sx + 28, sy + 44);
      ctx.lineTo(sx + 40, sy + 52);
      ctx.stroke();
    }

    // Larger centered crop sprite
    if (plot.cropId) {
      const cx = sx + sw / 2;
      const cy = sy + sh * 0.72;
      this.drawCropSprite(ctx, plot, cx, cy, thirsty);
    }

    this.drawBedOverlayBadges(ctx, state, plot, r, thirsty);

    ctx.restore();
  }

  drawBedOverlayBadges(ctx, state, plot, r, thirsty) {
    const crop = getCrop(plot.cropId);

    // Bottom-left: thicker moisture bar with crop threshold marker tick
    const barW = 70;
    const barH = 8;
    const barX = r.x + 12;
    const barY = r.y + r.h - 19;
    roundRectPath(ctx, barX, barY, barW, barH, 4);
    ctx.fillStyle = 'rgba(38, 24, 14, 0.65)';
    ctx.fill();

    const fillW = Math.max(4, (barW - 2) * (plot.moisture / 100));
    roundRectPath(ctx, barX + 1, barY + 1, fillW, barH - 2, 3);
    ctx.fillStyle = thirsty || plot.moisture < 32 ? '#e35535' : plot.moisture >= 65 ? '#55c7f2' : '#3a9fd1';
    ctx.fill();

    if (crop && plot.stage < 3) {
      const threshX = barX + 1 + (barW - 2) * (crop.minMoistureToGrow / 100);
      ctx.fillStyle = '#fff9e6';
      ctx.fillRect(threshX - 1, barY - 1, 2, barH + 2);
    }

    // Top-right: Marigold aura source or boosted +25% pill
    if (plot.cropId === 'marigold' && plot.stage >= 2) {
      const auraText = '✿ AURA +25%';
      ctx.font = '800 10px system-ui, sans-serif';
      const w = Math.ceil(ctx.measureText(auraText).width) + 12;
      const px = r.x + r.w - 11 - w;
      const py = r.y + 12;
      roundRectPath(ctx, px, py, w, 18, 9);
      ctx.fillStyle = '#ffe38a';
      ctx.fill();
      ctx.strokeStyle = '#9a5b04';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#623500';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(auraText, px + w / 2, py + 9.5);
    } else if (plot.marigoldBoost) {
      const auraText = '✿ +25%';
      ctx.font = '800 10.5px system-ui, sans-serif';
      const w = Math.ceil(ctx.measureText(auraText).width) + 12;
      const px = r.x + r.w - 11 - w;
      const py = r.y + 12;
      roundRectPath(ctx, px, py, w, 18, 9);
      ctx.fillStyle = '#fae078';
      ctx.fill();
      ctx.strokeStyle = '#8b5608';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#5c3300';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(auraText, px + w / 2, py + 9.5);
    }

    // Top-left: DRY · PAUSED alert OR stage clarity pill (only for growing stages 0..2)
    if (thirsty) {
      const label = 'DRY · PAUSED';
      ctx.font = '800 10.5px system-ui, sans-serif';
      const pillW = Math.ceil(ctx.measureText(label).width) + 12;
      roundRectPath(ctx, r.x + 11, r.y + 12, pillW, 18, 6);
      ctx.fillStyle = '#c83c24';
      ctx.fill();
      ctx.strokeStyle = '#fff5ea';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#fffaf4';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, r.x + 17, r.y + 21.5);
    } else if (crop && plot.stage < 3) {
      const stageWords = ['SEED', 'SPROUT', 'GROWING'];
      const label = `${stageWords[plot.stage]} ${plot.stage}/3`;
      ctx.font = '800 10.5px system-ui, sans-serif';
      const pillW = Math.ceil(ctx.measureText(label).width) + 12;
      roundRectPath(ctx, r.x + 11, r.y + 12, pillW, 18, 6);
      ctx.fillStyle = plot.stage === 2 ? 'rgba(232, 245, 222, 0.95)' : 'rgba(255, 250, 236, 0.94)';
      ctx.fill();
      ctx.strokeStyle = plot.stage === 2 ? '#4d7c3f' : '#8d6c48';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = plot.stage === 2 ? '#294c1f' : '#3b2b1a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, r.x + 17, r.y + 21.5);
    }

    // Bottom-right: PICK / 1.5x PICK badge when mature, or ORDER need cue when growing
    if (crop && plot.stage >= 3) {
      const isFair = state.isCropFeaturedToday(plot.cropId);
      const pickText = isFair ? '1.5× PICK' : 'PICK';
      ctx.font = '800 10.5px system-ui, sans-serif';
      const w = Math.max(50, Math.ceil(ctx.measureText(pickText).width) + 14);
      const px = r.x + r.w - 11 - w;
      const py = r.y + r.h - 23;
      roundRectPath(ctx, px, py, w, 18, 9);
      ctx.fillStyle = isFair ? '#f7b836' : '#fbe698';
      ctx.fill();
      ctx.strokeStyle = isFair ? '#7a3f00' : '#8d5b08';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = isFair ? '#442000' : '#5b3600';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pickText, px + w / 2, py + 9.5);
    } else if (crop && state.getOrderNeedSet().missing.has(plot.cropId)) {
      const ordText = 'ORDER';
      ctx.font = '800 9.5px system-ui, sans-serif';
      const w = Math.ceil(ctx.measureText(ordText).width) + 10;
      const px = r.x + r.w - 11 - w;
      const py = r.y + r.h - 22;
      roundRectPath(ctx, px, py, w, 16, 6);
      ctx.fillStyle = '#487b39';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ordText, px + w / 2, py + 8.5);
    }
  }

  drawCompanionLinks(ctx, state) {
    const sources = state.getMarigoldSources();
    if (!sources.length) return;
    ctx.save();
    for (const { sourceIndex, targets } of sources) {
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
          // Horizontal neighbors: bridge the gap cleanly at vertical midpoint
          x1 = dx > 0 ? sr.x + sr.w - 2 : sr.x + 2;
          x2 = dx > 0 ? tr.x + 2 : tr.x + tr.w - 2;
          y1 = scy;
          y2 = scy;
        } else {
          // Vertical neighbors: bridge the horizontal midpoint
          x1 = scx;
          x2 = scx;
          y1 = dy > 0 ? sr.y + sr.h - 2 : sr.y + 2;
          y2 = dy > 0 ? tr.y + 2 : tr.y + tr.h - 2;
        }
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;

        // Warm golden aura bridge glow
        ctx.strokeStyle = 'rgba(246, 184, 48, 0.95)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Blossom link medallion in the corridor between source marigold and boosted neighbor
        ctx.fillStyle = '#ffe588';
        ctx.strokeStyle = '#9b5c04';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mx, my, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#7c4300';
        ctx.font = '800 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✿', mx, my + 0.5);
      }
    }
    ctx.restore();
  }

  drawCropSprite(ctx, plot, cx, cy, thirsty) {
    const stage = plot.stage;
    const sway = thirsty
      ? 0
      : Math.sin(this.clock * 2.1 + plot.index * 1.1) * (stage >= 2 ? 2.4 : 1.1);
    ctx.save();
    ctx.translate(cx, cy);

    // Two-layer golden harvest halo and sparkles on mature crops
    if (stage === 3) {
      const pulse = 0.28 + 0.1 * Math.sin(this.clock * 3.4 + plot.index);
      ctx.fillStyle = `rgba(255, 228, 112, ${pulse})`;
      ctx.beginPath();
      ctx.ellipse(0, -18, 52, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 248, 198, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, -20, 34, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft ground contact shadow
    ctx.fillStyle = 'rgba(30, 18, 9, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 18 + stage * 8, 6 + stage * 2, 0, 0, Math.PI * 2);
    ctx.fill();

    switch (plot.cropId) {
      case 'radish':
        this.drawRadish(ctx, stage, sway);
        break;
      case 'snappea':
        this.drawSnapPea(ctx, stage, sway);
        break;
      case 'marigold':
        this.drawMarigold(ctx, stage, sway);
        break;
      case 'squash':
        this.drawSquash(ctx, stage, sway);
        break;
      case 'moonmelon':
        this.drawMoonmelon(ctx, stage, sway);
        break;
    }

    if (stage === 3) {
      drawSparkle(ctx, -34, -38, 6.5, '#fff9ce');
      drawSparkle(ctx, 35, -30, 5.5, '#ffe585');
      drawSparkle(ctx, 22, -46, 4.5, '#ffffff');
    }

    ctx.restore();
  }

  drawSeedMound(ctx) {
    ctx.fillStyle = '#8b5c38';
    ctx.beginPath();
    ctx.ellipse(0, 3, 18, 8.5, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#588e46';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(0, -10);
    ctx.stroke();
    ctx.fillStyle = '#73be59';
    ctx.beginPath();
    ctx.ellipse(-6, -11, 5.5, 3.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(6, -11, 5.5, 3.2, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRadish(ctx, stage, sway) {
    if (stage === 0) {
      this.drawSeedMound(ctx);
      return;
    }
    ctx.rotate(sway * 0.014);

    if (stage === 1) {
      // Clear slender young sprout: no root bulb yet
      ctx.strokeStyle = '#478b3c';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -16);
      ctx.stroke();
      for (const [ang, len] of [[-0.62, 16], [0.62, 16]]) {
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(ang);
        ctx.fillStyle = '#62b34f';
        ctx.strokeStyle = '#336b27';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, -len * 0.5, 7, len * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    // Lush leaf rosette behind root
    const isMature = stage === 3;
    const leafScale = isMature ? 1.38 : 0.98;
    const leafY = isMature ? -22 : -11;
    const angles = isMature ? [-0.95, -0.45, 0, 0.45, 0.95] : [-0.72, -0.22, 0.22, 0.72];
    for (const ang of angles) {
      ctx.save();
      ctx.translate(0, leafY);
      ctx.rotate(ang);
      ctx.fillStyle = isMature ? '#46963d' : '#57a84a';
      ctx.beginPath();
      ctx.ellipse(0, -16 * leafScale, 8.5 * leafScale, 17 * leafScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2d6324';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Crimson root bulb (half-exposed in Stage 2, large plump + side companion bulb in Stage 3)
    const rx = isMature ? 25 : 14;
    const ry = isMature ? 22 : 12;
    const bulbY = isMature ? -4 : 1;
    const bulbGrad = ctx.createRadialGradient(-6, bulbY - 5, 4, 0, bulbY, rx + 5);
    bulbGrad.addColorStop(0, '#ff7b78');
    bulbGrad.addColorStop(0.6, '#d63338');
    bulbGrad.addColorStop(1, '#8c1a22');
    ctx.fillStyle = bulbGrad;
    ctx.beginPath();
    ctx.ellipse(0, bulbY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#661419';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (isMature) {
      ctx.fillStyle = '#faf5ee';
      ctx.beginPath();
      ctx.moveTo(-7, 13);
      ctx.lineTo(7, 13);
      ctx.lineTo(0, 26);
      ctx.closePath();
      ctx.fill();

      // Secondary crisp baby radish beside the main bulb for rich cluster look
      ctx.fillStyle = '#d93a3e';
      ctx.beginPath();
      ctx.ellipse(22, 2, 11, 10, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#661419';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255, 232, 232, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-8, bulbY - 8, rx * 0.28, ry * 0.18, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSnapPea(ctx, stage, sway) {
    if (stage === 0) {
      this.drawSeedMound(ctx);
      return;
    }

    if (stage === 1) {
      // Short seedling twig with tiny support stake
      ctx.strokeStyle = '#b48c52';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(-4, -26);
      ctx.moveTo(10, 6);
      ctx.lineTo(4, -26);
      ctx.stroke();

      ctx.strokeStyle = '#539e40';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-2, 4);
      ctx.quadraticCurveTo(6, -12, 2 + sway, -24);
      ctx.stroke();
      for (const [lx, ly, r] of [[-7, -10, -0.4], [8, -17, 0.4]]) {
        ctx.fillStyle = '#68b853';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 7.5, 4.4, r, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Full bamboo A-frame trellis
    const topY = stage === 3 ? -66 : -54;
    ctx.strokeStyle = '#aa8047';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-26, 6);
    ctx.lineTo(-14, topY);
    ctx.moveTo(26, 6);
    ctx.lineTo(14, topY);
    ctx.moveTo(-21, -24);
    ctx.lineTo(21, -24);
    ctx.moveTo(-17, -46);
    ctx.lineTo(17, -46);
    ctx.stroke();

    // Lush winding green vines
    ctx.save();
    ctx.strokeStyle = '#478f36';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.bezierCurveTo(-24, -18, 22 + sway, -38, sway * 0.6, topY + 6);
    ctx.moveTo(11, 5);
    ctx.bezierCurveTo(22, -20, -18 + sway, -40, -6 + sway * 0.5, topY + 12);
    ctx.stroke();

    const leafCount = stage === 3 ? 9 : 7;
    for (let i = 0; i < leafCount; i++) {
      const ly = 0 - i * 7.2;
      const lx = (i % 2 === 0 ? -15 : 15) + sway * 0.25;
      ctx.fillStyle = i % 2 === 0 ? '#5ead48' : '#468a36';
      ctx.strokeStyle = '#2d5c22';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 9, 5, i % 2 === 0 ? -0.4 : 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (stage === 2) {
      // Distinct crisp white pea blossoms before pods form
      for (const [bx, by] of [[-16, -34], [15, -26], [-4, -48], [10, -44]]) {
        ctx.fillStyle = '#fffef4';
        ctx.strokeStyle = '#c89b32';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(bx + sway * 0.3, by, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e8a825';
        ctx.beginPath();
        ctx.arc(bx + sway * 0.3, by, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (stage === 3) {
      // Plump golden amber snap-pea pods hanging proudly across the trellis
      for (const [px, py, rot] of [
        [-19, -32, 0.22],
        [18, -28, -0.24],
        [0, -48, 0.14],
        [-10, -18, 0.18],
        [12, -52, -0.2],
      ]) {
        ctx.save();
        ctx.translate(px + sway * 0.35, py);
        ctx.rotate(rot);
        ctx.fillStyle = '#f5ca45';
        ctx.strokeStyle = '#855c09';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 7, 6.2, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 250, 215, 0.55)';
        ctx.beginPath();
        ctx.ellipse(-2, 4, 1.8, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  drawMarigold(ctx, stage, sway) {
    if (stage === 0) {
      this.drawSeedMound(ctx);
      return;
    }
    ctx.save();
    ctx.rotate(sway * 0.016);

    if (stage === 1) {
      ctx.strokeStyle = '#3f7d36';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -20);
      ctx.stroke();
      for (const [lx, ly, r] of [[-11, -8, -0.45], [11, -8, 0.45], [-8, -18, -0.3], [8, -18, 0.3]]) {
        ctx.fillStyle = '#5ba349';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 8.5, 4.5, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Dense upright branching stem bush
    ctx.strokeStyle = '#3c7a34';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, -40);
    ctx.moveTo(0, -14);
    ctx.lineTo(-22, -32);
    ctx.moveTo(0, -16);
    ctx.lineTo(22, -34);
    if (stage === 3) {
      ctx.moveTo(0, -24);
      ctx.lineTo(-14, -46);
      ctx.moveTo(0, -24);
      ctx.lineTo(14, -46);
    }
    ctx.stroke();

    ctx.fillStyle = '#529842';
    ctx.strokeStyle = '#2d6122';
    ctx.lineWidth = 1.2;
    for (const [lx, ly, r] of [[-14, -4, -0.5], [14, -4, 0.5], [-18, -18, -0.4], [18, -18, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11, 5.2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (stage === 2) {
      // Closed swelling golden buds inside green calyxes
      for (const [bx, by] of [[0, -42], [-22, -34], [22, -36]]) {
        ctx.fillStyle = '#f2a124';
        ctx.strokeStyle = '#8d4c05';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#477a32';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(bx, by + 2, 8.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    } else if (stage === 3) {
      // Radiant 5-bloom sunburst crown
      const blooms = [
        [0, -48, 17],
        [-23, -34, 12.5],
        [23, -35, 12.5],
        [-14, -50, 10.5],
        [15, -49, 10.5],
      ];
      for (const [fx, fy, rad] of blooms) {
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2 + this.clock * 0.14;
          ctx.fillStyle = p % 2 === 0 ? '#ffad28' : '#ef7914';
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * rad * 0.54, fy + Math.sin(a) * rad * 0.54, rad * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffe873';
        ctx.beginPath();
        ctx.arc(fx, fy, rad * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawSquash(ctx, stage, sway) {
    if (stage === 0) {
      this.drawSeedMound(ctx);
      return;
    }
    ctx.save();
    ctx.rotate(sway * 0.012);

    if (stage === 1) {
      for (const [lx, ly, r] of [[-12, -8, -0.45], [12, -8, 0.45]]) {
        ctx.fillStyle = '#4f9646';
        ctx.strokeStyle = '#2d6126';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 12, 8, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Lush palmate squash foliage backdrop
    const spread = stage === 3 ? 1.32 : 1.02;
    for (const [lx, ly, r] of [
      [-21 * spread, -10, -0.4],
      [21 * spread, -10, 0.4],
      [0, -24 * spread, 0],
    ]) {
      ctx.fillStyle = '#3b7e37';
      ctx.strokeStyle = '#245221';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 18 * spread, 12 * spread, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (stage === 2) {
      // Bright yellow-gold trumpet blossoms
      for (const [bx, by] of [[-14, -18], [15, -14]]) {
        ctx.fillStyle = '#ffcb3d';
        ctx.strokeStyle = '#9b6308';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx, by + 6);
        ctx.lineTo(bx - 10, by - 13);
        ctx.lineTo(bx + 10, by - 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (stage === 3) {
      // Bold oversized ribbed Lantern Squash
      const sqGrad = ctx.createRadialGradient(-8, -12, 5, 0, -5, 32);
      sqGrad.addColorStop(0, '#ffa94c');
      sqGrad.addColorStop(0.65, '#de641b');
      sqGrad.addColorStop(1, '#983908');
      ctx.fillStyle = sqGrad;
      ctx.beginPath();
      ctx.ellipse(0, -6, 30, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#732b06';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(116, 40, 6, 0.52)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -6, 15, 22, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#4c7931';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -27);
      ctx.quadraticCurveTo(4, -38, 12, -35);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 234, 195, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-11, -15, 7, 3.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawMoonmelon(ctx, stage, sway) {
    if (stage === 0) {
      this.drawSeedMound(ctx);
      return;
    }
    ctx.save();
    ctx.rotate(sway * 0.015);

    if (stage === 1) {
      for (const [lx, ly] of [[-10, -8], [10, -8]]) {
        ctx.fillStyle = '#53a388';
        ctx.strokeStyle = '#9dd4c1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    ctx.strokeStyle = '#37735f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, 4);
    ctx.quadraticCurveTo(0, -20, 28, 2);
    ctx.stroke();

    const leaves = stage === 3 ? [[-26, -8], [0, -25], [26, -8]] : [[-22, -8], [0, -20], [22, -8]];
    for (const [lx, ly] of leaves) {
      ctx.fillStyle = '#48937c';
      ctx.strokeStyle = '#a7deca';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (stage === 2) {
      // Glowing silver-white bell flowers
      for (const [bx, by] of [[-16, -20], [16, -18], [0, -30]]) {
        ctx.fillStyle = '#ecfff9';
        ctx.strokeStyle = '#468c75';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, Math.PI, 0);
        ctx.lineTo(bx + 7.5, by + 6.5);
        ctx.lineTo(bx - 7.5, by + 6.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (stage === 3) {
      // Radiant oversized teal Moonbell Melon
      const mGrad = ctx.createRadialGradient(-8, -12, 5, 0, -6, 30);
      mGrad.addColorStop(0, '#9cf0de');
      mGrad.addColorStop(0.62, '#41a392');
      mGrad.addColorStop(1, '#205e54');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.ellipse(0, -6, 28, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#184740';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(232, 255, 250, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-6, -6, 14, -0.82, 0.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, -6, 14, Math.PI - 0.82, Math.PI + 0.82);
      ctx.stroke();

      ctx.fillStyle = 'rgba(240, 255, 252, 0.5)';
      ctx.beginPath();
      ctx.ellipse(-10, -16, 6.5, 3, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawHeldTool(ctx, state) {
    const pouring = state.canAnim.active;
    if (pouring) {
      const animPlot = getPlotRect(state.canAnim.plotIndex);
      this.drawWateringCan(ctx, state, animPlot, true);
      return;
    }

    // Only draw compact tool badge on explicit mouse hover so idle/celebration shots stay unobstructed
    if (state.hoveredPlot < 0 || state.banner) return;
    const rect = getPlotRect(state.hoveredPlot);
    if (state.selectedTool === 'water') {
      this.drawWateringCan(ctx, state, rect, false);
    } else if (state.selectedTool === 'tend') {
      this.drawSeedTrowelCursor(ctx, state, rect);
    } else if (state.selectedTool === 'compost') {
      this.drawCompostScoopCursor(ctx, rect);
    }
  }

  drawWateringCan(ctx, state, rect, pouring) {
    const fillRatio = Math.max(0, Math.min(1, state.canWater / MAX_CAN_WATER));
    const bob = pouring ? 0 : Math.sin(this.clock * 3.2) * 2;
    const tilt = pouring ? -0.68 : -0.2;
    const scale = pouring ? 1.38 : 0.94;

    const anchorX = rect.x + rect.w - (pouring ? 16 : 22);
    const anchorY = rect.y + (pouring ? 40 : 34) + bob;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(scale, scale);
    ctx.rotate(tilt);

    // Gloved hand gripping copper watering can handles
    ctx.fillStyle = '#f2dcb8';
    ctx.strokeStyle = '#6f4b2c';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, 13, -25, 16, 17, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6f915e';
    roundRectPath(ctx, 21, -24, 10, 14, 4);
    ctx.fill();
    ctx.stroke();

    // Top handle
    ctx.strokeStyle = '#8b4628';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(2, -16, 18, Math.PI * 0.95, Math.PI * 1.95);
    ctx.stroke();

    // Rear grip
    ctx.beginPath();
    ctx.arc(20, -4, 11, -Math.PI * 0.45, Math.PI * 0.55);
    ctx.stroke();

    // Long copper spout pointing toward bed center
    ctx.fillStyle = '#d47144';
    ctx.strokeStyle = '#6f3218';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.lineTo(-43, -12);
    ctx.lineTo(-40, -18);
    ctx.lineTo(-10, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass sprinkler rose
    ctx.fillStyle = '#eec25b';
    ctx.beginPath();
    ctx.ellipse(-43, -15, 6, 9, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Copper body
    const bodyGrad = ctx.createLinearGradient(-16, -16, 18, 16);
    bodyGrad.addColorStop(0, '#ee9262');
    bodyGrad.addColorStop(0.55, '#c45b31');
    bodyGrad.addColorStop(1, '#8b391a');
    roundRectPath(ctx, -16, -16, 34, 30, 6);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = '#622812';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Sight-glass water level gauge
    roundRectPath(ctx, -5, -10, 9, 19, 3);
    ctx.fillStyle = '#e4eef3';
    ctx.fill();
    ctx.strokeStyle = '#5e3c28';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (fillRatio > 0) {
      const h = 15 * fillRatio;
      roundRectPath(ctx, -3.5, 7.5 - h, 6, h, 2);
      ctx.fillStyle = '#389dd0';
      ctx.fill();
    }

    ctx.restore();

    if (pouring) {
      const progress = Math.min(1, state.canAnim.timer / state.canAnim.duration);
      const spoutX = anchorX - 58;
      const spoutY = anchorY + 18;
      const targetX = rect.x + rect.w * 0.44;
      const targetY = rect.y + rect.h * 0.66;

      ctx.save();
      // 7 crisp cascading streams from brass rose into the soil
      for (let s = 0; s < 7; s++) {
        const spread = (s - 3) * 7.5;
        ctx.strokeStyle = s % 2 === 0 ? 'rgba(66, 186, 240, 0.96)' : 'rgba(225, 249, 255, 0.94)';
        ctx.lineWidth = s % 2 === 0 ? 2.8 : 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(spoutX + (s % 3 - 1) * 2, spoutY + (s % 2) * 2);
        ctx.quadraticCurveTo(
          (spoutX + targetX) / 2 - 12 + (s - 3) * 2,
          spoutY + 14,
          targetX + spread,
          targetY + (s % 2) * 6
        );
        ctx.stroke();
      }

      // Dynamic water droplets splashing near the soil
      const drops = [
        [-18, -8], [-8, -14], [4, -10], [16, -6], [-24, 3],
        [-6, 6], [10, 5], [22, -2], [-14, -20], [8, -18],
      ];
      for (let d = 0; d < drops.length; d++) {
        const [dx, dy] = drops[d];
        const fall = ((progress * 1.4 + d * 0.08) % 1) * 10;
        ctx.fillStyle = d % 2 === 0 ? 'rgba(130, 224, 255, 0.95)' : 'rgba(245, 252, 255, 0.95)';
        ctx.beginPath();
        ctx.arc(targetX + dx, targetY + dy - 10 + fall, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Double expanding ripple rings on damp soil
      const fade = Math.max(0.22, 1 - progress * 0.8);
      ctx.strokeStyle = `rgba(128, 220, 252, ${fade})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(targetX, targetY, 12 + progress * 28, 6 + progress * 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(232, 250, 255, ${fade * 0.8})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(targetX, targetY, 6 + progress * 16, 3 + progress * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSeedTrowelCursor(ctx, state, rect) {
    const crop = getCrop(state.selectedSeed);
    const x = rect.x + rect.w - 24;
    const y = rect.y + 30 + Math.sin(this.clock * 3) * 2;
    ctx.save();
    ctx.translate(x, y);
    roundRectPath(ctx, -15, -14, 30, 28, 8);
    ctx.fillStyle = '#f8ecd0';
    ctx.fill();
    ctx.strokeStyle = '#7e5a37';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = crop ? crop.color : '#6ea84b';
    ctx.beginPath();
    ctx.arc(0, 1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e8a3e';
    ctx.beginPath();
    ctx.ellipse(4, -7, 5, 2.8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCompostScoopCursor(ctx, rect) {
    const x = rect.x + rect.w - 24;
    const y = rect.y + 30 + Math.sin(this.clock * 3) * 2;
    ctx.save();
    ctx.translate(x, y);
    roundRectPath(ctx, -15, -14, 30, 28, 8);
    ctx.fillStyle = '#e7d5b5';
    ctx.fill();
    ctx.strokeStyle = '#6f4b2b';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#5c3c22';
    ctx.beginPath();
    ctx.ellipse(0, 2, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a4c867';
    ctx.beginPath();
    ctx.arc(-3, -2, 2, 0, Math.PI * 2);
    ctx.arc(4, -1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawWeatherAtmosphere(ctx, state) {
    const wx = state.getTodayInfo().weatherId;
    if (wx === 'rainy') {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 184, 224, 0.42)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 38; i++) {
        const rx = ((i * 97 + this.clock * 110) % (CANVAS_W + 40)) - 20;
        const ry = ((i * 61 + this.clock * 320) % (CANVAS_H + 20)) - 10;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 14);
        ctx.stroke();
      }
      ctx.restore();
    } else if (wx === 'sunny') {
      ctx.save();
      const sunGrad = ctx.createRadialGradient(845, 32, 10, 845, 32, 180);
      sunGrad.addColorStop(0, 'rgba(255, 232, 145, 0.25)');
      sunGrad.addColorStop(1, 'rgba(255, 232, 145, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(620, 0, 280, 220);
      ctx.restore();
    }
  }

  drawEffects(ctx, state) {
    ctx.save();
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const fx of state.effects) {
      const t = fx.age / fx.duration;
      const alpha = Math.max(0, 1 - t);
      let bx = 64;
      let by = 165;
      if (typeof fx.plotIndex === 'number') {
        const r = getPlotRect(fx.plotIndex);
        bx = r.x + r.w / 2;
        by = r.y + r.h - 36;
      }
      const fy = by - t * 22;
      const textW = Math.ceil(ctx.measureText(fx.text).width) + 18;
      ctx.globalAlpha = alpha;
      roundRectPath(ctx, bx - textW / 2, fy - 12, textW, 24, 12);
      ctx.fillStyle = 'rgba(255, 252, 244, 0.96)';
      ctx.fill();
      ctx.strokeStyle = fx.color || '#2d241b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = fx.color || '#2d241b';
      ctx.fillText(fx.text, bx, fy + 0.5);
    }
    ctx.restore();
  }

  drawDayTransition(ctx, state) {
    if (!state.dayTransition.active) return;
    const t = state.dayTransition.timer / state.dayTransition.duration;
    const alpha = Math.sin(t * Math.PI) * 0.4;
    ctx.save();
    ctx.fillStyle = `rgba(38, 28, 48, ${alpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }
}
