import { getCrop } from './crops.js';
import { GRID_COLS, GRID_ROWS, MAX_CAN_WATER } from './gardenState.js';

export const CANVAS_W = 900;
export const CANVAS_H = 584;

const BARREL_RECT = { x: 18, y: 176, w: 90, h: 152 };
const BED_ORIGIN = { x: 132, y: 18, cellW: 176, cellH: 150, gapX: 14, gapY: 14 };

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

    // Warm stone terrace around the raised bed block
    roundRectPath(ctx, 118, 10, 766, 562, 18);
    ctx.fillStyle = '#e7dac0';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c5b18c';
    ctx.stroke();

    // Subtle stone path joints
    ctx.strokeStyle = 'rgba(145, 122, 88, 0.25)';
    ctx.lineWidth = 1.5;
    for (let x = 140; x < 860; x += 92) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, 570);
      ctx.stroke();
    }

    // Botanical lawn tufts & small daisies outside the terrace
    const tufts = [
      [34, 62], [72, 95], [48, 138], [86, 405], [38, 452], [76, 502], [44, 544],
    ];
    for (const [tx, ty] of tufts) {
      ctx.strokeStyle = '#739557';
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

    // Small decorative terracotta corner pots near the terrace edge
    this.drawCornerPot(ctx, 42, 42, '#c86843');
    this.drawCornerPot(ctx, 84, 546, '#b85636');
  }

  drawCornerPot(ctx, x, y, rimColor) {
    ctx.save();
    ctx.fillStyle = 'rgba(54, 39, 24, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 14, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rimColor;
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x + 9, y + 14);
    ctx.lineTo(x - 9, y + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#5a8f49';
    ctx.beginPath();
    ctx.ellipse(x - 5, y - 5, 6, 3.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 5, y - 5, 6, 3.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawRainBarrel(ctx, state) {
    const { x, y, w, h } = BARREL_RECT;
    const isHot = state.hoverBarrel || state.canWater === 0;
    ctx.save();

    // Stone plinth & drop shadow
    ctx.fillStyle = 'rgba(42, 31, 19, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 8, 42, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isHot) {
      roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, 16);
      ctx.strokeStyle = state.canWater === 0 ? '#2b8cbe' : '#b85636';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Oak barrel body
    const bx = x + 10;
    const bw = w - 20;
    const by = y + 20;
    const bh = h - 52;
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

    // Iron hoops
    ctx.fillStyle = '#4f5459';
    ctx.fillRect(bx - 1, by + 20, bw + 2, 7);
    ctx.fillRect(bx - 1, by + bh - 26, bw + 2, 7);

    // Water surface on barrel top
    ctx.fillStyle = '#5c3c22';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, by + 5, bw / 2, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3d99c2';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, by + 6, bw / 2 - 5, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(235, 250, 255, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const ripple = 9 + Math.sin(this.clock * 2.2) * 2;
    ctx.ellipse(x + w / 2, by + 6, ripple, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Wooden sign plate beneath barrel
    roundRectPath(ctx, x + 2, y + h - 30, w - 4, 26, 6);
    ctx.fillStyle = '#f8f0dc';
    ctx.fill();
    ctx.strokeStyle = '#8b6844';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#352718';
    ctx.font = '700 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`WELL ${state.canWater}/${MAX_CAN_WATER} [R]`, x + w / 2, y + h - 17);

    ctx.restore();
  }

  drawGardenBeds(ctx, state) {
    for (let i = 0; i < state.plots.length; i++) {
      const plot = state.plots[i];
      const rect = getPlotRect(i);
      this.drawSingleBed(ctx, state, plot, rect);
    }
  }

  drawSingleBed(ctx, state, plot, r) {
    const isSelected = state.selectedPlot === plot.index;
    const isHovered = state.hoveredPlot === plot.index;
    ctx.save();

    // Drop shadow under raised wooden bed
    roundRectPath(ctx, r.x + 3, r.y + 6, r.w, r.h, 12);
    ctx.fillStyle = 'rgba(46, 33, 18, 0.2)';
    ctx.fill();

    // Marigold companion golden aura around bed
    if (plot.marigoldBoost) {
      roundRectPath(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 15);
      ctx.strokeStyle = 'rgba(232, 160, 36, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Wooden planter frame (3D lip)
    const frameGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    frameGrad.addColorStop(0, '#a6764b');
    frameGrad.addColorStop(1, '#79502e');
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 11);
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.lineWidth = isSelected ? 3 : isHovered ? 2.2 : 1.5;
    ctx.strokeStyle = isSelected ? '#c6502b' : isHovered ? '#e28848' : '#56361c';
    ctx.stroke();

    // Soil interior colored by moisture (dry warm clay -> rich moist loam)
    const sx = r.x + 9;
    const sy = r.y + 9;
    const sw = r.w - 18;
    const sh = r.h - 20;
    const moistT = Math.max(0, Math.min(1, plot.moisture / 100));
    const dryRgb = [194, 152, 108];
    const wetRgb = [101, 66, 41];
    roundRectPath(ctx, sx, sy, sw, sh, 7);
    ctx.fillStyle = lerpColor(dryRgb, wetRgb, moistT);
    ctx.fill();

    // Subtle furrow rows & soil grain texture
    ctx.strokeStyle = moistT > 0.5 ? 'rgba(54, 33, 18, 0.32)' : 'rgba(128, 92, 58, 0.28)';
    ctx.lineWidth = 2;
    for (let fy = sy + 28; fy < sy + sh - 16; fy += 24) {
      ctx.beginPath();
      ctx.moveTo(sx + 10, fy);
      ctx.lineTo(sx + sw - 10, fy);
      ctx.stroke();
    }

    // Fertility flecks when fertile, or dry cracks when thirsty
    if (plot.fertility >= 68) {
      ctx.fillStyle = 'rgba(218, 198, 128, 0.45)';
      const dots = [[24, 24], [126, 32], [44, 102], [116, 98], [84, 52]];
      for (const [dx, dy] of dots) {
        ctx.beginPath();
        ctx.arc(sx + dx, sy + dy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (plot.moisture < 30) {
      ctx.strokeStyle = 'rgba(116, 78, 46, 0.48)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx + 22, sy + 95);
      ctx.lineTo(sx + 34, sy + 104);
      ctx.lineTo(sx + 28, sy + 113);
      ctx.stroke();
    }

    // Draw the crop inside the soil bed
    if (plot.cropId) {
      const cx = sx + sw / 2;
      const cy = sy + sh * 0.64;
      this.drawCropSprite(ctx, plot, cx, cy);
    }

    // Tiny top-left moisture bar & top-right stage/aura badges
    this.drawBedOverlayBadges(ctx, plot, r);

    ctx.restore();
  }

  drawBedOverlayBadges(ctx, plot, r) {
    // Slim moisture gauge strip along bottom edge of soil
    const barW = 54;
    const barX = r.x + 14;
    const barY = r.y + r.h - 17;
    roundRectPath(ctx, barX, barY, barW, 6, 3);
    ctx.fillStyle = 'rgba(40, 28, 16, 0.55)';
    ctx.fill();
    roundRectPath(ctx, barX + 1, barY + 1, Math.max(3, (barW - 2) * (plot.moisture / 100)), 4, 2);
    ctx.fillStyle = plot.moisture < 32 ? '#e08b47' : '#53b7e4';
    ctx.fill();

    if (plot.marigoldBoost) {
      ctx.fillStyle = '#f6c84c';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 20, r.y + 20, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8b5608';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#6f3e00';
      ctx.font = '700 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', r.x + r.w - 20, r.y + 20.5);
    }

    if (plot.cropId) {
      const crop = getCrop(plot.cropId);
      if (plot.stage >= 3) {
        roundRectPath(ctx, r.x + r.w - 60, r.y + r.h - 22, 48, 16, 8);
        ctx.fillStyle = '#fae596';
        ctx.fill();
        ctx.strokeStyle = '#99640b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#653e00';
        ctx.font = '700 9.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('READY', r.x + r.w - 36, r.y + r.h - 14);
      } else {
        const label = `${crop.shortName} ${plot.stage}/3`;
        ctx.font = '700 9.5px system-ui, sans-serif';
        const pillW = Math.ceil(ctx.measureText(label).width) + 12;
        ctx.fillStyle = 'rgba(255, 250, 236, 0.9)';
        roundRectPath(ctx, r.x + 12, r.y + 13, pillW, 16, 5);
        ctx.fill();
        ctx.fillStyle = '#382a1b';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, r.x + 18, r.y + 21);
      }
    }
  }

  drawCropSprite(ctx, plot, cx, cy) {
    const stage = plot.stage;
    const sway = Math.sin(this.clock * 2.1 + plot.index * 1.1) * (stage >= 2 ? 2.2 : 1.0);
    ctx.save();
    ctx.translate(cx, cy);

    // Mature harvest soft glow halo
    if (stage === 3) {
      const pulse = 0.25 + 0.1 * Math.sin(this.clock * 3.5 + plot.index);
      ctx.fillStyle = `rgba(255, 232, 130, ${pulse})`;
      ctx.beginPath();
      ctx.ellipse(0, -14, 38, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft ground shadow
    ctx.fillStyle = 'rgba(30, 18, 9, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 16 + stage * 5, 6 + stage * 1.5, 0, 0, Math.PI * 2);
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

    ctx.restore();
  }

  drawSeedMound(ctx, tint = '#8f603c') {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 7, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#5a8f49';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -10);
    ctx.stroke();
    ctx.fillStyle = '#6db356';
    ctx.beginPath();
    ctx.ellipse(-5, -11, 5, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5, -11, 5, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRadish(ctx, stage, sway) {
    if (stage === 0) {
      this.drawSeedMound(ctx);
      return;
    }
    ctx.rotate(sway * 0.015);
    const leafScale = stage === 1 ? 0.65 : stage === 2 ? 0.92 : 1.1;
    // Crimson root bulb peeking out in stages 2 & 3
    if (stage >= 2) {
      const r = stage === 2 ? 12 : 18;
      const bulbGrad = ctx.createRadialGradient(-4, -2, 3, 0, 2, r + 4);
      bulbGrad.addColorStop(0, '#f46a6a');
      bulbGrad.addColorStop(0.65, '#c93338');
      bulbGrad.addColorStop(1, '#8c1e24');
      ctx.fillStyle = bulbGrad;
      ctx.beginPath();
      ctx.ellipse(0, stage === 2 ? 0 : -3, r, r * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6d171c';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // White tip & sheen highlight
      if (stage === 3) {
        ctx.fillStyle = '#f8f2eb';
        ctx.beginPath();
        ctx.moveTo(-5, 11);
        ctx.lineTo(5, 11);
        ctx.lineTo(0, 21);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 225, 225, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-6, -8, 4.5, 2.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lush rosette of radish leaves
    const leafY = stage === 1 ? -4 : stage === 2 ? -12 : -18;
    const angles = stage === 1 ? [-0.45, 0.45] : [-0.85, -0.3, 0.3, 0.85];
    for (const ang of angles) {
      ctx.save();
      ctx.translate(0, leafY);
      ctx.rotate(ang);
      ctx.fillStyle = '#4e9642';
      ctx.beginPath();
      ctx.ellipse(0, -14 * leafScale, 7 * leafScale, 15 * leafScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#336a2a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSnapPea(ctx, stage, sway) {
    if (stage === 0) {
      this.drawSeedMound(ctx);
      return;
    }
    // Small bamboo trellis stakes
    ctx.strokeStyle = '#b48c52';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 6);
    ctx.lineTo(-10, -48);
    ctx.moveTo(18, 6);
    ctx.lineTo(10, -48);
    ctx.moveTo(-15, -24);
    ctx.lineTo(15, -24);
    ctx.stroke();

    // Climbing green vines
    ctx.save();
    ctx.strokeStyle = '#4f913d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 5);
    const topY = stage === 1 ? -22 : -44;
    ctx.bezierCurveTo(-16, -12, 16 + sway, -28, sway * 0.6, topY);
    ctx.stroke();

    // Foliage leaves along vine
    const leafCount = stage === 1 ? 3 : 6;
    for (let i = 0; i < leafCount; i++) {
      const ly = 0 - i * (stage === 1 ? 8 : 7);
      const lx = (i % 2 === 0 ? -10 : 10) + sway * 0.3;
      ctx.fillStyle = i % 2 === 0 ? '#5ea649' : '#4a8a39';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 7, 4.2, i % 2 === 0 ? -0.4 : 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stage 2 blossoms, Stage 3 plump amber snap-pea pods
    if (stage === 2) {
      for (const [bx, by] of [[-11, -30], [11, -20], [-4, -40]]) {
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(bx + sway * 0.3, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e5ab33';
        ctx.beginPath();
        ctx.arc(bx + sway * 0.3, by, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (stage === 3) {
      for (const [px, py, rot] of [[-12, -26, 0.2], [11, -22, -0.25], [1, -35, 0.12]]) {
        ctx.save();
        ctx.translate(px + sway * 0.4, py);
        ctx.rotate(rot);
        ctx.fillStyle = '#ecc044';
        ctx.strokeStyle = '#8b6512';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 6, 4.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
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
    ctx.rotate(sway * 0.018);

    // Stem & serrated leaf bush
    ctx.strokeStyle = '#3f7b37';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, stage === 1 ? -16 : -30);
    if (stage >= 2) {
      ctx.moveTo(0, -10);
      ctx.lineTo(-14, -24);
      ctx.moveTo(0, -12);
      ctx.lineTo(14, -26);
    }
    ctx.stroke();

    ctx.fillStyle = '#529342';
    for (const [lx, ly, r] of [[-10, -4, -0.5], [10, -4, 0.5], [-12, -16, -0.4], [12, -16, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 8, 4, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (stage === 2) {
      // Swelling golden buds
      for (const [bx, by] of [[0, -32], [-14, -26], [14, -28]]) {
        ctx.fillStyle = '#ec9d26';
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4c7a36';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by + 2, 6, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    } else if (stage === 3) {
      // Full layered sunlit marigold blooms
      const blooms = [
        [0, -34, 13],
        [-15, -26, 9.5],
        [15, -28, 9.5],
      ];
      for (const [fx, fy, rad] of blooms) {
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2 + this.clock * 0.15;
          ctx.fillStyle = p % 2 === 0 ? '#f6a828' : '#f07f1a';
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * rad * 0.52, fy + Math.sin(a) * rad * 0.52, rad * 0.46, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(fx, fy, rad * 0.42, 0, Math.PI * 2);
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

    // Broad palmate squash foliage
    const spread = stage === 1 ? 0.65 : 1.05;
    for (const [lx, ly, r] of [
      [-18 * spread, -8, -0.4],
      [18 * spread, -8, 0.4],
      [0, -20 * spread, 0],
    ]) {
      ctx.fillStyle = '#3d7d39';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15 * spread, 10 * spread, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2a5a27';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    if (stage === 2) {
      // Golden trumpet squash blossoms
      for (const [bx, by] of [[-10, -14], [12, -10]]) {
        ctx.fillStyle = '#f6bc38';
        ctx.beginPath();
        ctx.moveTo(bx, by + 4);
        ctx.lineTo(bx - 7, by - 9);
        ctx.lineTo(bx + 7, by - 9);
        ctx.closePath();
        ctx.fill();
      }
    } else if (stage === 3) {
      // Ribbed Lantern Squash fruit
      const sqGrad = ctx.createRadialGradient(-5, -8, 4, 0, -2, 24);
      sqGrad.addColorStop(0, '#f79b42');
      sqGrad.addColorStop(0.7, '#d9631d');
      sqGrad.addColorStop(1, '#9b3d0d');
      ctx.fillStyle = sqGrad;
      ctx.beginPath();
      ctx.ellipse(0, -3, 21, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7d300a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Pumpkin ribs & curled stem
      ctx.strokeStyle = 'rgba(122, 46, 8, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, -3, 11, 16, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#4e7733';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(3, -27, 9, -25);
      ctx.stroke();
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

    // Silver-sage star leaves
    ctx.strokeStyle = '#3d7964';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-20, 4);
    ctx.quadraticCurveTo(0, -16, 22, 2);
    ctx.stroke();

    const leaves = stage === 1 ? [[-9, -6], [9, -6]] : [[-20, -6], [0, -18], [20, -6]];
    for (const [lx, ly] of leaves) {
      ctx.fillStyle = '#4c947d';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9dd4c1';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (stage === 2) {
      // Pale moonbell flowers
      for (const [bx, by] of [[-12, -16], [13, -14]]) {
        ctx.fillStyle = '#e7f8f3';
        ctx.beginPath();
        ctx.arc(bx, by, 6, Math.PI, 0);
        ctx.lineTo(bx + 6, by + 5);
        ctx.lineTo(bx - 6, by + 5);
        ctx.closePath();
        ctx.fill();
      }
    } else if (stage === 3) {
      // Luminous teal Moonbell Melon with silver stripes
      const mGrad = ctx.createRadialGradient(-6, -10, 4, 0, -3, 24);
      mGrad.addColorStop(0, '#8fe2d2');
      mGrad.addColorStop(0.65, '#469e8f');
      mGrad.addColorStop(1, '#26665c');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.ellipse(0, -3, 20, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e4f47';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Crescent markings
      ctx.strokeStyle = 'rgba(225, 255, 248, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-4, -3, 11, -0.8, 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5, -3, 11, Math.PI - 0.8, Math.PI + 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawHeldTool(ctx, state) {
    const activeIndex = state.hoveredPlot >= 0 ? state.hoveredPlot : state.selectedPlot;
    const rect = getPlotRect(activeIndex);
    const pouring = state.canAnim.active;
    const animPlot = pouring ? getPlotRect(state.canAnim.plotIndex) : rect;

    if (state.selectedTool === 'water' || pouring) {
      this.drawWateringCan(ctx, state, animPlot, pouring);
    } else if (state.selectedTool === 'tend') {
      this.drawSeedTrowelCursor(ctx, state, rect);
    } else if (state.selectedTool === 'compost') {
      this.drawCompostScoopCursor(ctx, rect);
    }
  }

  drawWateringCan(ctx, state, rect, pouring) {
    const fillRatio = Math.max(0, Math.min(1, state.canWater / MAX_CAN_WATER));
    const bob = pouring ? 0 : Math.sin(this.clock * 3.2) * 2.5;
    const tilt = pouring ? -0.62 : -0.22;

    // Position the watering can clearly at the upper-right rim of the active bed
    const anchorX = rect.x + rect.w - 20;
    const anchorY = rect.y + 34 + bob;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(1.18, 1.18);
    ctx.rotate(tilt);

    // Gardener gloved hand gripping the watering can handles clearly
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

    // Top curved handle
    ctx.strokeStyle = '#8b4628';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(2, -16, 18, Math.PI * 0.95, Math.PI * 1.95);
    ctx.stroke();

    // Rear grip handle
    ctx.beginPath();
    ctx.arc(20, -4, 11, -Math.PI * 0.45, Math.PI * 0.55);
    ctx.stroke();

    // Long gooseneck spout pointing toward the center of the bed
    ctx.fillStyle = '#d47144';
    ctx.strokeStyle = '#6f3218';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.lineTo(-42, -12);
    ctx.lineTo(-39, -18);
    ctx.lineTo(-10, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass sprinkler rose head
    ctx.fillStyle = '#eec25b';
    ctx.beginPath();
    ctx.ellipse(-42, -15, 5.5, 8.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Copper can body
    const bodyGrad = ctx.createLinearGradient(-16, -16, 18, 16);
    bodyGrad.addColorStop(0, '#e88a5a');
    bodyGrad.addColorStop(0.55, '#c25c33');
    bodyGrad.addColorStop(1, '#8b391a');
    roundRectPath(ctx, -16, -16, 34, 30, 6);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = '#622812';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Vertical water level sight-glass on side of can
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

    // Live pouring water streams and splashes onto the bed soil
    if (pouring) {
      const progress = Math.min(1, state.canAnim.timer / state.canAnim.duration);
      const spoutX = anchorX - 48;
      const spoutY = anchorY + 14;
      const targetX = rect.x + rect.w * 0.45;
      const targetY = rect.y + rect.h * 0.62;

      ctx.save();
      for (let s = 0; s < 5; s++) {
        const spread = (s - 2) * 8;
        ctx.strokeStyle = s % 2 === 0 ? 'rgba(92, 194, 240, 0.92)' : 'rgba(218, 246, 255, 0.88)';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(spoutX, spoutY);
        ctx.quadraticCurveTo(
          (spoutX + targetX) / 2 - 10,
          spoutY + 14,
          targetX + spread,
          targetY + (s % 2) * 5
        );
        ctx.stroke();
      }
      // Expanding ripple ring on soil
      ctx.strokeStyle = `rgba(120, 212, 248, ${1 - progress})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(targetX, targetY, 10 + progress * 24, 5 + progress * 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSeedTrowelCursor(ctx, state, rect) {
    const crop = getCrop(state.selectedSeed);
    const x = rect.x + rect.w - 24;
    const y = rect.y + 28 + Math.sin(this.clock * 3) * 2;
    ctx.save();
    ctx.translate(x, y);
    roundRectPath(ctx, -16, -15, 32, 30, 8);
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
    const y = rect.y + 28 + Math.sin(this.clock * 3) * 2;
    ctx.save();
    ctx.translate(x, y);
    roundRectPath(ctx, -16, -15, 32, 30, 8);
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
    ctx.font = '700 11.5px system-ui, sans-serif';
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
        by = r.y + r.h - 28;
      }
      const fy = by - t * 22;
      const textW = Math.ceil(ctx.measureText(fx.text).width) + 14;
      ctx.globalAlpha = alpha;
      roundRectPath(ctx, bx - textW / 2, fy - 10, textW, 20, 9);
      ctx.fillStyle = 'rgba(255, 251, 240, 0.94)';
      ctx.fill();
      ctx.strokeStyle = fx.color || '#2d241b';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = fx.color || '#2d241b';
      ctx.fillText(fx.text, bx, fy + 0.5);
    }
    ctx.restore();
  }

  drawDayTransition(ctx, state) {
    if (!state.dayTransition.active) return;
    const t = state.dayTransition.timer / state.dayTransition.duration;
    const alpha = Math.sin(t * Math.PI) * 0.42;
    ctx.save();
    ctx.fillStyle = `rgba(38, 28, 48, ${alpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }
}
