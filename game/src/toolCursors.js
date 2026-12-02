import { getCrop } from './crops.js';
import { MAX_CAN_WATER } from './gardenState.js';
import { dot, ell, getPlotRect, pill } from './courtyardScene.js';

/**
 * Hand-held tools rendered directly over the active garden bed:
 * - Copper watering can gripped in a gardener's gloved hand with pouring stream & ripples
 * - Brass-ferrule seed trowel with crop packet indicator
 * - Wooden compost scoop with rich loam & golden organic flecks
 */
export function drawHeldTool(ctx, state, clock) {
  if (state.canAnim.active) {
    const animPlot = getPlotRect(state.canAnim.plotIndex);
    drawWateringCan(ctx, state, animPlot, true, clock);
    return;
  }

  const targetIdx = state.hoveredPlot >= 0 ? state.hoveredPlot : state.selectedPlot;
  if (targetIdx < 0) return;

  const rect = getPlotRect(targetIdx);
  if (state.selectedTool === 'water') {
    drawWateringCan(ctx, state, rect, false, clock);
  } else if (state.hoveredPlot >= 0 && state.selectedTool === 'tend') {
    drawSeedTrowel(ctx, state, rect, clock);
  } else if (state.hoveredPlot >= 0 && state.selectedTool === 'compost') {
    drawCompostScoop(ctx, rect, clock);
  }
}

export function drawWateringCan(ctx, state, rect, pouring, clock) {
  const fillRatio = Math.max(0, Math.min(1, state.canWater / MAX_CAN_WATER));
  const bob = pouring ? Math.sin(clock * 12) * 1.2 : Math.sin(clock * 2.8) * 2.4;
  const tilt = pouring ? -0.66 : -0.18;
  const scale = pouring ? 1.46 : 1.08;

  const anchorX = rect.x + rect.w - (pouring ? 12 : 18);
  const anchorY = rect.y + (pouring ? 42 : 34) + bob;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);

  ell(ctx, -6, 26, 28, 7, 0.2, 'rgba(32, 18, 8, 0.16)');
  pill(ctx, 11, -28, 17, 18, 6, '#f3dfc0', '#6c492a', 1.4);
  ctx.lineWidth = 1.4;
  ell(ctx, 12, -18, 5, 3.6, -0.3, '#ead0a8', '#6c492a');
  pill(ctx, 22, -27, 13, 16, 4, '#628a54', '#38572e', 1.4);

  ctx.strokeStyle = '#8b4122';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(2, -16, 18.5, Math.PI * 0.94, Math.PI * 1.96); ctx.stroke();
  ctx.beginPath(); ctx.arc(20, -3, 11.5, -Math.PI * 0.45, Math.PI * 0.55); ctx.stroke();

  const spoutGrad = ctx.createLinearGradient(-44, -18, -10, 4);
  spoutGrad.addColorStop(0, '#ec9061'); spoutGrad.addColorStop(0.55, '#c95d31'); spoutGrad.addColorStop(1, '#8c3718');
  ctx.fillStyle = spoutGrad; ctx.strokeStyle = '#642710'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-14, 5); ctx.lineTo(-46, -13); ctx.lineTo(-42, -19); ctx.lineTo(-10, -5);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  const roseGrad = ctx.createLinearGradient(-49, -22, -39, -9);
  roseGrad.addColorStop(0, '#ffe285'); roseGrad.addColorStop(1, '#c88c24');
  ell(ctx, -45, -16, 6.5, 9.8, 0.48, roseGrad, '#642710');

  const bodyGrad = ctx.createLinearGradient(-17, -17, 19, 17);
  bodyGrad.addColorStop(0, '#f4a173'); bodyGrad.addColorStop(0.45, '#cc6234'); bodyGrad.addColorStop(1, '#863416');
  pill(ctx, -17, -17, 36, 32, 7, bodyGrad, '#5e240e', 1.8);

  ctx.strokeStyle = 'rgba(255, 228, 204, 0.52)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-12, -14.5); ctx.lineTo(13, -14.5); ctx.stroke();

  pill(ctx, -6, -11, 10, 20, 3.5, '#e3eef4', '#5c3924', 1.1);
  if (fillRatio > 0) { const h = 16 * fillRatio; pill(ctx, -4.5, 7.5 - h, 7, h, 2, '#3aa4d6'); }

  ctx.restore();

  if (pouring) {
    const progress = Math.min(1, state.canAnim.timer / state.canAnim.duration);
    const spoutX = anchorX - 66;
    const spoutY = anchorY + 20;
    const targetX = rect.x + rect.w * 0.44;
    const targetY = rect.y + rect.h * 0.7;

    ctx.save();
    // 8 luminous cascading streams from brass rose into dark loam
    for (let s = 0; s < 8; s++) {
      const spread = (s - 3.5) * 7.2;
      ctx.strokeStyle = s % 2 === 0 ? 'rgba(66, 190, 244, 0.96)' : 'rgba(232, 250, 255, 0.95)';
      ctx.lineWidth = s % 2 === 0 ? 2.7 : 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(spoutX + ((s % 3) - 1) * 2.2, spoutY + (s % 2) * 2.2);
      ctx.quadraticCurveTo(
        (spoutX + targetX) / 2 - 10 + (s - 3.5) * 2,
        spoutY + 18,
        targetX + spread,
        targetY + (s % 2) * 6
      );
      ctx.stroke();
    }

    const drops = [[-20, -10], [-8, -16], [5, -12], [18, -8], [-26, 2], [-6, 7], [12, 6], [24, -2], [-15, -22], [10, -20]];
    for (let d = 0; d < drops.length; d++) {
      const [dx, dy] = drops[d];
      const fall = ((progress * 1.5 + d * 0.09) % 1) * 12;
      dot(ctx, targetX + dx, targetY + dy - 10 + fall, 2.7, d % 2 === 0 ? 'rgba(130, 226, 255, 0.96)' : 'rgba(246, 253, 255, 0.96)');
    }
    const fade = Math.max(0.24, 1 - progress * 0.78);
    ctx.lineWidth = 2.4;
    ell(ctx, targetX, targetY, 14 + progress * 30, 6.5 + progress * 14, 0, null, `rgba(130, 224, 255, ${fade})`);
    ctx.lineWidth = 1.6;
    ell(ctx, targetX, targetY, 7 + progress * 18, 3.5 + progress * 8, 0, null, `rgba(235, 252, 255, ${fade * 0.85})`);
    ctx.restore();
  }
}

function drawSeedTrowel(ctx, state, rect, clock) {
  const crop = getCrop(state.selectedSeed);
  ctx.save();
  ctx.translate(rect.x + rect.w - 26, rect.y + 34 + Math.sin(clock * 3) * 2);
  ctx.rotate(-0.35);
  pill(ctx, 4, -5, 16, 8, 4, '#b47a44', '#603b1a', 1.3);
  ctx.fillStyle = '#c8d2d9'; ctx.strokeStyle = '#4e5b64';
  ctx.beginPath();
  ctx.moveTo(4, -4); ctx.lineTo(-14, -7); ctx.lineTo(-22, -1); ctx.lineTo(-14, 5); ctx.lineTo(4, 2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  dot(ctx, -8, -1, 4.4, crop ? crop.color : '#5ea347');
  ctx.restore();
}

function drawCompostScoop(ctx, rect, clock) {
  ctx.save();
  ctx.translate(rect.x + rect.w - 26, rect.y + 34 + Math.sin(clock * 3) * 2);
  pill(ctx, -16, -15, 32, 30, 9, '#efe0c0', '#754e2c', 1.6);
  ell(ctx, 0, 3, 10, 6.5, 0, '#55361d');
  dot(ctx, -3.5, -2, 2.2, '#f2c85b');
  dot(ctx, 4, -1, 2.2);
  ctx.restore();
}

export function drawParticlesAndEffects(ctx, state) {
  ctx.save();
  for (const pt of state.particles) {
    const t = pt.age / pt.duration;
    const r = getPlotRect(pt.plotIndex);
    const px = r.x + r.w * 0.5 + pt.ox + pt.vx * pt.age;
    const py = r.y + r.h * 0.62 + pt.oy + pt.vy * pt.age + 95 * pt.age * pt.age;
    ctx.globalAlpha = Math.max(0, 1 - t);
    const col = pt.kind === 'water' ? '#7cd7ff' : pt.kind === 'compost' ? '#f0c451' : pt.kind === 'harvest' ? '#ffda6b' : '#7d502d';
    dot(ctx, px, py, pt.size * (1 - t * 0.35), col);
  }
  ctx.restore();

  ctx.save();
  ctx.font = '800 12.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const fx of state.effects) {
    const t = fx.age / fx.duration;
    let bx = 68, by = 204;
    if (typeof fx.plotIndex === 'number') {
      const r = getPlotRect(fx.plotIndex);
      bx = r.x + r.w * 0.42;
      by = Math.max(76, r.y + 24);
    }
    const fy = Math.max(70, by - t * 18);
    const textW = Math.ceil(ctx.measureText(fx.text).width) + 18;
    const col = fx.color || '#2d241b';
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    pill(ctx, bx - textW / 2, fy - 11, textW, 22, 11, 'rgba(255, 252, 244, 0.96)', col, 1.6);
    ctx.fillStyle = col;
    ctx.fillText(fx.text, bx, fy + 0.5);
  }
  ctx.restore();
}
