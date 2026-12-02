import { getNeighborIndices } from './gardenState.js';
import {
  CANVAS_H,
  CANVAS_W,
  drawBedRimIndicators,
  drawCompanionLinks,
  drawCourtyardBackdrop,
  drawRainBarrel,
  drawRaisedBedFrame,
  drawWeatherAtmosphere,
  getBarrelRect,
  getPlotRect,
  hitTestCanvas,
} from './courtyardScene.js';
import { drawCropSprite } from './cropSprites.js';
import { drawHeldTool, drawParticlesAndEffects } from './toolCursors.js';

export { CANVAS_H, CANVAS_W, getBarrelRect, getPlotRect, hitTestCanvas };

/**
 * Orchestrates layered 2D canvas rendering for Terracotta & Dew:
 * courtyard & barrel -> raised beds -> botanical crops -> synergy links ->
 * hand-held tools -> weather ambiance -> particles & day fade.
 */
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

    drawCourtyardBackdrop(ctx, state, this.clock);
    drawRainBarrel(ctx, state, this.clock);
    this.drawGardenBeds(ctx, state);
    drawCompanionLinks(ctx, state, this.clock);
    drawHeldTool(ctx, state, this.clock);
    drawWeatherAtmosphere(ctx, state, this.clock);
    drawParticlesAndEffects(ctx, state);
    this.drawDayTransition(ctx, state);

    ctx.restore();
  }

  drawGardenBeds(ctx, state) {
    const activeIdx = state.hoveredPlot >= 0 ? state.hoveredPlot : state.selectedPlot;
    let previewKind = null;
    const previewNeighbors = new Set();
    if (
      state.selectedTool === 'tend' &&
      activeIdx >= 0 &&
      state.plots[activeIdx]?.cropId === null &&
      (state.selectedSeed === 'marigold' || state.selectedSeed === 'dewmint')
    ) {
      previewKind = state.selectedSeed;
      for (const nIdx of getNeighborIndices(activeIdx)) {
        previewNeighbors.add(nIdx);
      }
    }

    for (let i = 0; i < state.plots.length; i++) {
      const plot = state.plots[i];
      const rect = getPlotRect(i);
      const cellPreview = previewNeighbors.has(i) ? previewKind : null;
      drawRaisedBedFrame(ctx, state, plot, rect, cellPreview, this.clock);

      if (plot.cropId) {
        const cx = rect.x + rect.w * 0.5;
        const cy = rect.y + rect.h * 0.67;
        drawCropSprite(ctx, plot, cx, cy, state.isPlotThirsty(plot), this.clock);
      }

      drawBedRimIndicators(ctx, state, plot, rect, this.clock);
    }
  }

  drawDayTransition(ctx, state) {
    if (!state.dayTransition.active) return;
    const t = state.dayTransition.timer / state.dayTransition.duration;
    const alpha = Math.sin(t * Math.PI) * 0.36;
    ctx.save();
    ctx.fillStyle = `rgba(38, 28, 48, ${alpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }
}
