import { getCrop } from './crops.js';
import { drawSparkle, roundRectPath } from './courtyardScene.js';

/**
 * Illustrated botanical sprites for all 6 crops across 4 distinct growth stages:
 * Stage 0: Labeled seed mound with emerging cotyledon tips
 * Stage 1: Species-distinct young sprout
 * Stage 2: Branching / trellised / budding plant with blossoms
 * Stage 3: Full-volume harvest-ready crop with warm sunlit glow & dew
 */
export function drawCropSprite(ctx, plot, cx, cy, thirsty, clock) {
  const stage = plot.stage;
  const sway = thirsty
    ? 0
    : Math.sin(clock * 2.1 + plot.index * 1.15) * (stage >= 2 ? 2.5 : 1.1);

  ctx.save();
  ctx.translate(cx, cy);

  // Warm double harvest radiance halo on mature crops
  if (stage === 3) {
    const pulse = 0.28 + 0.08 * Math.sin(clock * 3.1 + plot.index);
    const halo = ctx.createRadialGradient(0, -24, 6, 0, -22, 62);
    halo.addColorStop(0, `rgba(255, 245, 185, ${pulse + 0.16})`);
    halo.addColorStop(0.55, `rgba(255, 218, 96, ${pulse})`);
    halo.addColorStop(1, 'rgba(255, 218, 96, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(0, -22, 64, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground contact shadow beneath plant
  ctx.fillStyle = 'rgba(28, 16, 8, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 20 + stage * 9, 6.5 + stage * 2.1, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (plot.cropId) {
    case 'radish':
      drawRadish(ctx, stage, sway);
      break;
    case 'dewmint':
      drawDewmint(ctx, stage, sway, clock);
      break;
    case 'snappea':
      drawSnapPea(ctx, stage, sway);
      break;
    case 'marigold':
      drawMarigold(ctx, stage, sway, clock);
      break;
    case 'squash':
      drawSquash(ctx, stage, sway);
      break;
    case 'moonmelon':
      drawMoonmelon(ctx, stage, sway, clock);
      break;
  }

  if (stage === 3) {
    drawSparkle(ctx, -40, -44, 6.5, '#fffbe0');
    drawSparkle(ctx, 42, -34, 5.5, '#ffe585');
    drawSparkle(ctx, 24, -56, 4.2, '#ffffff');
  }

  ctx.restore();
}

function drawSeedMound(ctx, cropId) {
  const crop = getCrop(cropId);
  const tagColor = crop ? crop.color : '#6da64a';

  // Sculpted dark soil mound
  const moundGrad = ctx.createRadialGradient(-4, 0, 3, 0, 6, 26);
  moundGrad.addColorStop(0, '#8d5d38');
  moundGrad.addColorStop(1, '#58361c');
  ctx.fillStyle = moundGrad;
  ctx.beginPath();
  ctx.ellipse(0, 6, 24, 11, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Miniature wooden plant marker stake on right side of mound
  ctx.save();
  ctx.translate(22, -2);
  ctx.rotate(0.12);
  roundRectPath(ctx, -2.5, -18, 5, 24, 1.5);
  ctx.fillStyle = '#dec08e';
  ctx.fill();
  ctx.strokeStyle = '#7b5832';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  roundRectPath(ctx, -9, -27, 18, 12, 3);
  ctx.fillStyle = '#faf0d7';
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = tagColor;
  ctx.beginPath();
  ctx.arc(0, -21, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tiny emerging cotyledon shoot
  ctx.strokeStyle = '#4e8f3f';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.lineTo(-4, -12);
  ctx.stroke();

  ctx.fillStyle = '#78c95d';
  ctx.strokeStyle = '#336b25';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(-10, -13, 6.2, 3.4, -0.45, 0, Math.PI * 2);
  ctx.ellipse(2, -13, 6.2, 3.4, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawVeinedLeaf(ctx, x, y, rx, ry, rot, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(230, 252, 210, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, ry * 0.72);
  ctx.lineTo(0, -ry * 0.72);
  ctx.stroke();
  ctx.restore();
}

function drawRadish(ctx, stage, sway) {
  if (stage === 0) {
    drawSeedMound(ctx, 'radish');
    return;
  }
  ctx.rotate(sway * 0.014);

  if (stage === 1) {
    // Distinct rose-tinted stem base & feathery young leaves
    ctx.strokeStyle = '#c84b54';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, -10);
    ctx.stroke();

    drawVeinedLeaf(ctx, -11, -18, 7.5, 13, -0.58, '#62b64e', '#2d6624');
    drawVeinedLeaf(ctx, 11, -18, 7.5, 13, 0.58, '#55a644', '#2d6624');
    drawVeinedLeaf(ctx, 0, -24, 6.5, 12, 0, '#6dc458', '#2d6624');
    return;
  }

  const isMature = stage === 3;
  const leafScale = isMature ? 1.38 : 1.0;
  const leafY = isMature ? -24 : -12;
  const angles = isMature ? [-0.95, -0.48, 0, 0.48, 0.95] : [-0.72, -0.22, 0.22, 0.72];

  for (let i = 0; i < angles.length; i++) {
    const ang = angles[i];
    ctx.save();
    ctx.translate(0, leafY);
    ctx.rotate(ang);
    drawVeinedLeaf(
      ctx,
      0,
      -17 * leafScale,
      9 * leafScale,
      19 * leafScale,
      0,
      i % 2 === 0 ? '#42943c' : '#53a847',
      '#245920'
    );
    ctx.restore();
  }

  // Plump crimson bulb with gradient & crisp white taproot
  const rx = isMature ? 28 : 16;
  const ry = isMature ? 24 : 13.5;
  const bulbY = isMature ? -4 : 0;

  const bulbGrad = ctx.createRadialGradient(-8, bulbY - 7, 4, 0, bulbY, rx + 6);
  bulbGrad.addColorStop(0, '#ff8784');
  bulbGrad.addColorStop(0.55, '#da3239');
  bulbGrad.addColorStop(1, '#84151e');
  ctx.fillStyle = bulbGrad;
  ctx.beginPath();
  ctx.ellipse(0, bulbY, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5e1117';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (isMature) {
    // Ivory taproot
    ctx.fillStyle = '#fbf6ee';
    ctx.strokeStyle = '#bba894';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-8, 15);
    ctx.lineTo(8, 15);
    ctx.lineTo(0, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Companion twin baby radish tucked beside the hero bulb
    const subGrad = ctx.createRadialGradient(21, -2, 2, 24, 3, 14);
    subGrad.addColorStop(0, '#ff8e8b');
    subGrad.addColorStop(0.6, '#d9353c');
    subGrad.addColorStop(1, '#861820');
    ctx.fillStyle = subGrad;
    ctx.beginPath();
    ctx.ellipse(25, 3, 12.5, 11, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5e1117';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Glossy dew highlight
  ctx.fillStyle = 'rgba(255, 238, 238, 0.58)';
  ctx.beginPath();
  ctx.ellipse(-9, bulbY - 9, rx * 0.28, ry * 0.17, -0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawDewmint(ctx, stage, sway, clock) {
  if (stage === 0) {
    drawSeedMound(ctx, 'dewmint');
    return;
  }
  ctx.save();
  ctx.rotate(sway * 0.016);

  if (stage === 1) {
    ctx.strokeStyle = '#2d766e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, -22);
    ctx.stroke();
    drawVeinedLeaf(ctx, -11, -11, 10, 5.6, -0.42, '#64c2b8', '#256660');
    drawVeinedLeaf(ctx, 11, -11, 10, 5.6, 0.42, '#55b2a8', '#256660');
    drawVeinedLeaf(ctx, -8, -22, 8.2, 4.6, -0.35, '#82d9d0', '#256660');
    drawVeinedLeaf(ctx, 8, -22, 8.2, 4.6, 0.35, '#72ccc3', '#256660');
    ctx.restore();
    return;
  }

  // Lush frosted-teal mint herb bush with 3 stems
  const stems = stage === 3 ? [[-18, -42], [0, -54], [18, -42]] : [[-13, -34], [0, -42], [13, -34]];
  ctx.strokeStyle = '#266862';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (const [tx, ty] of stems) {
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.quadraticCurveTo(tx * 0.45, ty * 0.45, tx, ty);
    ctx.stroke();
  }

  // Layered opposite mint leaves with bright frosted edges
  const leafRows = stage === 3
    ? [
        [-22, -10, 14, 7.5, -0.45], [22, -10, 14, 7.5, 0.45],
        [-28, -24, 13, 7, -0.38], [28, -24, 13, 7, 0.38],
        [-14, -28, 12, 6.5, -0.3], [14, -28, 12, 6.5, 0.3],
        [-18, -40, 10, 5.6, -0.3], [18, -40, 10, 5.6, 0.3],
        [0, -18, 12, 7.5, 0],
      ]
    : [
        [-18, -10, 12, 6.5, -0.42], [18, -10, 12, 6.5, 0.42],
        [-20, -24, 11, 6, -0.35], [20, -24, 11, 6, 0.35],
        [0, -20, 10.5, 6.2, 0],
      ];

  for (let i = 0; i < leafRows.length; i++) {
    const [lx, ly, rx, ry, rot] = leafRows[i];
    drawVeinedLeaf(ctx, lx, ly, rx, ry, rot, i % 2 === 0 ? '#5ec2b8' : '#4aa9a1', '#1e5c57');
  }

  // Cool lavender-ice flower spikes & sparkling dew pearls
  for (const [fx, fy] of stems) {
    const buds = stage === 3 ? 4 : 2;
    for (let b = 0; b < buds; b++) {
      ctx.fillStyle = b % 2 === 0 ? '#c4f8ff' : '#8fdbf0';
      ctx.strokeStyle = '#2d7a94';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(fx, fy - b * 5.2, stage === 3 ? 5.2 - b * 0.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (stage === 3) {
    // Shimmering dewdrop pearls resting on the leaves
    const glint = 0.78 + Math.sin(clock * 3.5) * 0.2;
    ctx.fillStyle = `rgba(220, 252, 255, ${glint})`;
    for (const [dx, dy] of [[-24, -25], [22, -12], [0, -36]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSnapPea(ctx, stage, sway) {
  if (stage === 0) {
    drawSeedMound(ctx, 'snappea');
    return;
  }

  if (stage === 1) {
    ctx.strokeStyle = '#a87d44';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-4, -30);
    ctx.moveTo(12, 7);
    ctx.lineTo(4, -30);
    ctx.stroke();

    ctx.strokeStyle = '#4c993c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-2, 5);
    ctx.quadraticCurveTo(8, -12, 1 + sway, -28);
    ctx.stroke();
    drawVeinedLeaf(ctx, -9, -11, 8.5, 4.8, -0.45, '#68b954', '#2c6122');
    drawVeinedLeaf(ctx, 10, -20, 8.5, 4.8, 0.45, '#5ba948', '#2c6122');
    return;
  }

  // Hand-lashed bamboo A-frame trellis
  const topY = stage === 3 ? -78 : -64;
  ctx.strokeStyle = '#a4783e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-30, 8);
  ctx.lineTo(-14, topY);
  ctx.moveTo(30, 8);
  ctx.lineTo(14, topY);
  ctx.moveTo(-25, -24);
  ctx.lineTo(25, -24);
  ctx.moveTo(-20, -48);
  ctx.lineTo(20, -48);
  if (stage === 3) {
    ctx.moveTo(-16, -68);
    ctx.lineTo(16, -68);
  }
  ctx.stroke();

  // Twine lashings at bamboo joints
  ctx.strokeStyle = '#6f4e22';
  ctx.lineWidth = 2.2;
  for (const [jx, jy] of [[-23, -24], [23, -24], [-19, -48], [19, -48]]) {
    ctx.beginPath();
    ctx.moveTo(jx - 3, jy - 2);
    ctx.lineTo(jx + 3, jy + 2);
    ctx.stroke();
  }

  // Winding climbing vines & tendrils
  ctx.save();
  ctx.strokeStyle = '#418a32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.bezierCurveTo(-28, -22, 26 + sway, -44, sway * 0.6, topY + 6);
  ctx.moveTo(13, 6);
  ctx.bezierCurveTo(26, -24, -22 + sway, -46, -6 + sway * 0.5, topY + 12);
  ctx.stroke();

  const leafCount = stage === 3 ? 10 : 8;
  for (let i = 0; i < leafCount; i++) {
    const ly = -2 - i * 7.6;
    const lx = (i % 2 === 0 ? -18 : 18) + sway * 0.25;
    drawVeinedLeaf(ctx, lx, ly, 10, 5.4, i % 2 === 0 ? -0.4 : 0.4, i % 2 === 0 ? '#5cb048' : '#469036', '#25541d');
  }

  if (stage === 2) {
    // Delicate ivory butterfly pea blossoms
    for (const [bx, by] of [[-18, -36], [17, -28], [-5, -54], [12, -48]]) {
      ctx.fillStyle = '#fffef2';
      ctx.strokeStyle = '#c4962c';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(bx - 3 + sway * 0.3, by - 2, 5.5, 4.2, -0.35, 0, Math.PI * 2);
      ctx.ellipse(bx + 3 + sway * 0.3, by - 2, 5.5, 4.2, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eba924';
      ctx.beginPath();
      ctx.arc(bx + sway * 0.3, by, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 3) {
    // Plump amber-gold snap-pea pods with subtle pea contours
    const pods = [
      [-22, -36, 0.24],
      [21, -30, -0.26],
      [-2, -56, 0.14],
      [-11, -18, 0.2],
      [14, -58, -0.2],
      [4, -36, -0.1],
    ];
    for (const [px, py, rot] of pods) {
      ctx.save();
      ctx.translate(px + sway * 0.35, py);
      ctx.rotate(rot);
      const podGrad = ctx.createLinearGradient(-6, 0, 6, 16);
      podGrad.addColorStop(0, '#ffe16e');
      podGrad.addColorStop(0.55, '#f0ba30');
      podGrad.addColorStop(1, '#be8410');
      ctx.fillStyle = podGrad;
      ctx.strokeStyle = '#795007';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(0, 8, 6.8, 15.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle glossy highlight along pod spine
      ctx.fillStyle = 'rgba(255, 252, 224, 0.6)';
      ctx.beginPath();
      ctx.ellipse(-2.2, 5, 1.9, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawMarigold(ctx, stage, sway, clock) {
  if (stage === 0) {
    drawSeedMound(ctx, 'marigold');
    return;
  }
  ctx.save();
  ctx.rotate(sway * 0.016);

  if (stage === 1) {
    ctx.strokeStyle = '#387631';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, -24);
    ctx.stroke();
    drawVeinedLeaf(ctx, -12, -9, 9.5, 4.8, -0.48, '#58a346', '#2a5d22');
    drawVeinedLeaf(ctx, 12, -9, 9.5, 4.8, 0.48, '#4e963d', '#2a5d22');
    drawVeinedLeaf(ctx, -9, -20, 8.5, 4.4, -0.35, '#66b252', '#2a5d22');
    drawVeinedLeaf(ctx, 9, -20, 8.5, 4.4, 0.35, '#5ca849', '#2a5d22');
    ctx.restore();
    return;
  }

  // Dense multi-branch stem bush
  ctx.strokeStyle = '#377330';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, -46);
  ctx.moveTo(0, -14);
  ctx.lineTo(-26, -36);
  ctx.moveTo(0, -16);
  ctx.lineTo(26, -38);
  if (stage === 3) {
    ctx.moveTo(0, -26);
    ctx.lineTo(-16, -54);
    ctx.moveTo(0, -26);
    ctx.lineTo(16, -52);
  }
  ctx.stroke();

  for (const [lx, ly, r] of [
    [-18, -5, -0.5],
    [18, -5, 0.5],
    [-22, -21, -0.4],
    [22, -21, 0.4],
  ]) {
    drawVeinedLeaf(ctx, lx, ly, 12.5, 5.6, r, '#4d9640', '#27581f');
  }

  if (stage === 2) {
    for (const [bx, by] of [[0, -48], [-26, -38], [26, -40]]) {
      ctx.fillStyle = '#f5a122';
      ctx.strokeStyle = '#8b4904';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#3e772d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by + 2, 9.5, 0.18, Math.PI - 0.18);
      ctx.stroke();
    }
  } else if (stage === 3) {
    const blooms = [
      [0, -54, 19],
      [-27, -38, 14],
      [27, -39, 14],
      [-16, -56, 12],
      [17, -55, 12],
    ];
    for (const [fx, fy, rad] of blooms) {
      // Outer ruffled petals
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2 + clock * 0.12;
        ctx.fillStyle = p % 2 === 0 ? '#ffab26' : '#ec7312';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * rad * 0.55, fy + Math.sin(a) * rad * 0.55, rad * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
      // Inner sunlit crown
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2 - clock * 0.1;
        ctx.fillStyle = '#ffd54a';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * rad * 0.26, fy + Math.sin(a) * rad * 0.26, rad * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff19c';
      ctx.beginPath();
      ctx.arc(fx, fy, rad * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little golden honeybee hovering beside the blooming marigold
    const beeX = 32 + Math.cos(clock * 2.8) * 9;
    const beeY = -58 + Math.sin(clock * 4.2) * 5;
    ctx.save();
    ctx.translate(beeX, beeY);
    ctx.fillStyle = 'rgba(240, 250, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-2, -4, 3.8, 2.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(2, -4, 3.8, 2.2, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8c22e';
    ctx.strokeStyle = '#3b2408';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3b2408';
    ctx.fillRect(-1.5, -3, 1.5, 6);
    ctx.fillRect(1.5, -2.5, 1.4, 5);
    ctx.restore();
  }
  ctx.restore();
}

function drawSquash(ctx, stage, sway) {
  if (stage === 0) {
    drawSeedMound(ctx, 'squash');
    return;
  }
  ctx.save();
  ctx.rotate(sway * 0.012);

  if (stage === 1) {
    drawVeinedLeaf(ctx, -14, -9, 13.5, 9, -0.45, '#4b9444', '#265921');
    drawVeinedLeaf(ctx, 14, -9, 13.5, 9, 0.45, '#41863a', '#265921');
    ctx.restore();
    return;
  }

  // Broad palmate squash foliage backdrop
  const spread = stage === 3 ? 1.38 : 1.08;
  drawVeinedLeaf(ctx, -24 * spread, -12, 20 * spread, 13 * spread, -0.42, '#397c35', '#1f4d1d');
  drawVeinedLeaf(ctx, 24 * spread, -12, 20 * spread, 13 * spread, 0.42, '#347330', '#1f4d1d');
  drawVeinedLeaf(ctx, 0, -26 * spread, 21 * spread, 13.5 * spread, 0, '#41883c', '#1f4d1d');

  // Curling squash vine tendrils
  ctx.strokeStyle = '#48883c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, 2);
  ctx.bezierCurveTo(-42, 4, -44, -10, -34, -8);
  ctx.moveTo(26, 2);
  ctx.bezierCurveTo(42, 4, 44, -10, 34, -8);
  ctx.stroke();

  if (stage === 2) {
    // Trumpet-shaped golden squash blossoms
    for (const [bx, by, rot] of [[-16, -22, -0.25], [17, -18, 0.25]]) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = '#ffcb38';
      ctx.strokeStyle = '#995e08';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.quadraticCurveTo(-12, -2, -11, -15);
      ctx.quadraticCurveTo(0, -10, 11, -15);
      ctx.quadraticCurveTo(12, -2, 0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (stage === 3) {
    // Sculpted ribbed Lantern Squash
    const sqGrad = ctx.createRadialGradient(-10, -15, 5, 0, -6, 38);
    sqGrad.addColorStop(0, '#ffb45c');
    sqGrad.addColorStop(0.58, '#df6319');
    sqGrad.addColorStop(1, '#8f3206');

    ctx.fillStyle = sqGrad;
    ctx.beginPath();
    ctx.ellipse(0, -7, 34, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6c2604';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Ribbed pumpkin lobes
    ctx.strokeStyle = 'rgba(108, 36, 4, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -7, 19, 25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -7, 8, 25, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Woody curving stem
    ctx.strokeStyle = '#48762f';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.quadraticCurveTo(5, -43, 14, -40);
    ctx.stroke();

    // Glossy sunlit highlight
    ctx.fillStyle = 'rgba(255, 238, 202, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-13, -18, 8.5, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMoonmelon(ctx, stage, sway, clock) {
  if (stage === 0) {
    drawSeedMound(ctx, 'moonmelon');
    return;
  }
  ctx.save();
  ctx.rotate(sway * 0.015);

  if (stage === 1) {
    drawVeinedLeaf(ctx, -12, -9, 12, 7.5, -0.35, '#4da38a', '#98e0cb');
    drawVeinedLeaf(ctx, 12, -9, 12, 7.5, 0.35, '#42947c', '#98e0cb');
    ctx.restore();
    return;
  }

  // Graceful sweeping silver-jade vines
  ctx.strokeStyle = '#32705d';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-32, 6);
  ctx.quadraticCurveTo(0, -24, 34, 4);
  ctx.stroke();

  const leaves = stage === 3 ? [[-30, -10], [0, -30], [30, -10]] : [[-24, -10], [0, -24], [24, -10]];
  for (const [lx, ly] of leaves) {
    drawVeinedLeaf(ctx, lx, ly, 16.5, 10.5, lx < 0 ? -0.3 : lx > 0 ? 0.3 : 0, '#44927a', '#a8e8d4');
  }

  if (stage === 2) {
    // Luminous silver-white bell flowers
    for (const [bx, by] of [[-18, -24], [18, -22], [0, -36]]) {
      ctx.fillStyle = '#effffa';
      ctx.strokeStyle = '#3f8a74';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, 8.2, Math.PI, 0);
      ctx.lineTo(bx + 8.5, by + 7.5);
      ctx.quadraticCurveTo(bx, by + 4.5, bx - 8.5, by + 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7de6d2';
      ctx.beginPath();
      ctx.arc(bx, by + 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 3) {
    // Luminous jade-teal heirloom Moonbell Melon with silver crescent ribs
    const mGlow = 0.24 + 0.08 * Math.sin(clock * 2.6);
    ctx.fillStyle = `rgba(145, 245, 226, ${mGlow})`;
    ctx.beginPath();
    ctx.ellipse(0, -8, 42, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    const mGrad = ctx.createRadialGradient(-10, -16, 5, 0, -7, 36);
    mGrad.addColorStop(0, '#b5faf0');
    mGrad.addColorStop(0.55, '#3da191');
    mGrad.addColorStop(1, '#1a544c');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.ellipse(0, -8, 32, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14403a';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Glowing crescent filigree markings
    ctx.strokeStyle = 'rgba(232, 255, 250, 0.88)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-8, -8, 16, -0.85, 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -8, 16, Math.PI - 0.85, Math.PI + 0.85);
    ctx.stroke();

    // Curled jade stem
    ctx.strokeStyle = '#2d6e58';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(6, -44, 15, -40);
    ctx.stroke();

    ctx.fillStyle = 'rgba(244, 255, 253, 0.6)';
    ctx.beginPath();
    ctx.ellipse(-12, -19, 8, 3.6, -0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
