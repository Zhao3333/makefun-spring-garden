import { getCrop } from './crops.js';
import { drawSparkle, roundRectPath } from './courtyardScene.js';

/**
 * Hand-crafted botanical sprites for all 6 crops across 4 growth stages,
 * using organic Bezier foliage, distinct blossoms, fruit shading, and dew pearls.
 */
export function drawCropSprite(ctx, plot, cx, cy, thirsty, clock) {
  const stage = plot.stage;
  const sway = thirsty
    ? 0
    : Math.sin(clock * 2.1 + plot.index * 1.15) * (stage >= 2 ? 2.4 : 1.0);

  ctx.save();
  ctx.translate(cx, cy);

  if (stage === 3) {
    const pulse = 0.3 + 0.08 * Math.sin(clock * 3.1 + plot.index);
    const halo = ctx.createRadialGradient(0, -24, 6, 0, -22, 64);
    halo.addColorStop(0, `rgba(255, 246, 192, ${pulse + 0.16})`);
    halo.addColorStop(0.58, `rgba(255, 216, 92, ${pulse})`);
    halo.addColorStop(1, 'rgba(255, 216, 92, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(0, -22, 66, 44, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft ambient occlusion shadow grounded on the soil mound
  ctx.fillStyle = 'rgba(26, 14, 7, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 11, 22 + stage * 9, 6.8 + stage * 2.1, 0, 0, Math.PI * 2);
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
    drawSparkle(ctx, -42, -46, 6.5, '#fffce0');
    drawSparkle(ctx, 43, -34, 5.5, '#ffe585');
    drawSparkle(ctx, 24, -58, 4.2, '#ffffff');
  }

  ctx.restore();
}

function drawOrganicLeaf(ctx, x, y, len, wid, rot, lightFill, darkFill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Left half (sunlit) & right half (shaded) botanical silhouette
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-wid, -len * 0.25, -wid * 0.92, -len * 0.78, 0, -len);
  ctx.bezierCurveTo(wid * 0.92, -len * 0.78, wid, -len * 0.25, 0, 0);
  ctx.closePath();
  ctx.fillStyle = lightFill;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(wid, -len * 0.25, wid * 0.92, -len * 0.78, 0, -len);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = darkFill;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-wid, -len * 0.25, -wid * 0.92, -len * 0.78, 0, -len);
  ctx.bezierCurveTo(wid * 0.92, -len * 0.78, wid, -len * 0.25, 0, 0);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Midrib and two delicate side veins
  ctx.strokeStyle = 'rgba(232, 255, 212, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(0, -len * 0.84);
  ctx.moveTo(0, -len * 0.38);
  ctx.lineTo(-wid * 0.48, -len * 0.54);
  ctx.moveTo(0, -len * 0.54);
  ctx.lineTo(wid * 0.46, -len * 0.68);
  ctx.stroke();
  ctx.restore();
}

function drawPalmateLeaf(ctx, x, y, size, rot, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.bezierCurveTo(-size * 0.95, 2, -size * 1.15, -size * 0.55, -size * 0.58, -size * 0.72);
  ctx.bezierCurveTo(-size * 0.52, -size * 1.18, -size * 0.16, -size * 1.32, 0, -size * 1.12);
  ctx.bezierCurveTo(size * 0.16, -size * 1.32, size * 0.52, -size * 1.18, size * 0.58, -size * 0.72);
  ctx.bezierCurveTo(size * 1.15, -size * 0.55, size * 0.95, 2, 0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(208, 245, 186, 0.46)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.lineTo(0, -size * 0.92);
  ctx.moveTo(0, -size * 0.28);
  ctx.lineTo(-size * 0.56, -size * 0.58);
  ctx.moveTo(0, -size * 0.28);
  ctx.lineTo(size * 0.56, -size * 0.58);
  ctx.stroke();
  ctx.restore();
}

function drawSeedMound(ctx, cropId) {
  const crop = getCrop(cropId);
  const tagColor = crop ? crop.color : '#6da64a';

  const moundGrad = ctx.createRadialGradient(-4, 0, 3, 0, 6, 26);
  moundGrad.addColorStop(0, '#96643d');
  moundGrad.addColorStop(1, '#553219');
  ctx.fillStyle = moundGrad;
  ctx.beginPath();
  ctx.ellipse(0, 6, 25, 11.5, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Miniature hand-painted wooden garden stake with crop color emblem
  ctx.save();
  ctx.translate(22, -2);
  ctx.rotate(0.11);
  roundRectPath(ctx, -2.5, -18, 5, 24, 1.5);
  ctx.fillStyle = '#e0c290';
  ctx.fill();
  ctx.strokeStyle = '#79552f';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  roundRectPath(ctx, -9.5, -28, 19, 13, 3);
  ctx.fillStyle = '#fbf2db';
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = tagColor;
  ctx.beginPath();
  ctx.arc(0, -21.5, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tender curved twin cotyledon shoot
  ctx.strokeStyle = '#478b3b';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(-5, -6, -4, -12);
  ctx.stroke();
  drawOrganicLeaf(ctx, -4, -11, 13, 5.5, -1.05, '#86d668', '#68b94d', '#2f6524');
  drawOrganicLeaf(ctx, -4, -11, 13, 5.5, 1.05, '#78c95c', '#5ca944', '#2f6524');
}

function drawRadish(ctx, stage, sway) {
  if (stage === 0) {
    drawSeedMound(ctx, 'radish');
    return;
  }
  ctx.rotate(sway * 0.014);

  if (stage === 1) {
    ctx.strokeStyle = '#c8424c';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -9);
    ctx.stroke();
    drawOrganicLeaf(ctx, -1, -8, 26, 9, -0.62, '#69be55', '#4e9f41', '#275b20');
    drawOrganicLeaf(ctx, 1, -8, 26, 9, 0.62, '#5eb34c', '#459138', '#275b20');
    drawOrganicLeaf(ctx, 0, -10, 28, 8.2, 0, '#78cc62', '#59ad47', '#275b20');
    return;
  }

  const isMature = stage === 3;
  const scale = isMature ? 1.3 : 0.96;
  const crownY = isMature ? -20 : -9;
  const angles = isMature ? [-0.95, -0.48, 0, 0.48, 0.95] : [-0.68, -0.22, 0.22, 0.68];

  for (let i = 0; i < angles.length; i++) {
    drawOrganicLeaf(
      ctx,
      0,
      crownY,
      36 * scale,
      11.5 * scale,
      angles[i],
      i % 2 === 0 ? '#57b048' : '#66be54',
      i % 2 === 0 ? '#3b8833' : '#48983c',
      '#21521c'
    );
  }

  // Sculpted ruby-to-ivory radish root bulb
  const rx = isMature ? 27 : 16;
  const ry = isMature ? 23 : 13.5;
  const by = isMature ? -3 : 1;

  const bulbGrad = ctx.createRadialGradient(-9, by - 7, 4, 0, by + 3, rx + 8);
  bulbGrad.addColorStop(0, '#ff8e8b');
  bulbGrad.addColorStop(0.52, '#da2d39');
  bulbGrad.addColorStop(0.84, '#9e1928');
  bulbGrad.addColorStop(1, '#f3e7dc');
  ctx.fillStyle = bulbGrad;
  ctx.beginPath();
  ctx.moveTo(0, by - ry);
  ctx.bezierCurveTo(rx * 1.15, by - ry, rx * 1.12, by + ry * 0.72, 0, by + ry * 1.12);
  ctx.bezierCurveTo(-rx * 1.12, by + ry * 0.72, -rx * 1.15, by - ry, 0, by - ry);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5e1118';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (isMature) {
    // Ivory taproot & fine root hair
    ctx.fillStyle = '#fcf7f0';
    ctx.strokeStyle = '#b9a38c';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-8, by + ry * 0.85);
    ctx.quadraticCurveTo(0, by + ry * 1.65, 2, by + ry * 1.62);
    ctx.quadraticCurveTo(4, by + ry * 1.15, 8, by + ry * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin companion baby radish emerging at right
    const subGrad = ctx.createRadialGradient(21, -2, 2, 25, 3, 15);
    subGrad.addColorStop(0, '#ff9692');
    subGrad.addColorStop(0.58, '#d9333e');
    subGrad.addColorStop(1, '#851621');
    ctx.fillStyle = subGrad;
    ctx.beginPath();
    ctx.ellipse(25, 3, 12.5, 11, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5e1118';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Glossy dew drop reflection
  ctx.fillStyle = 'rgba(255, 240, 240, 0.62)';
  ctx.beginPath();
  ctx.ellipse(-9, by - 8, rx * 0.27, ry * 0.16, -0.45, 0, Math.PI * 2);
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
    ctx.strokeStyle = '#29726b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, -23);
    ctx.stroke();
    drawOrganicLeaf(ctx, 0, -9, 20, 8, -0.95, '#72cfc5', '#52aea5', '#1f5e58');
    drawOrganicLeaf(ctx, 0, -9, 20, 8, 0.95, '#64c2b8', '#48a198', '#1f5e58');
    drawOrganicLeaf(ctx, 0, -19, 17, 6.8, -0.78, '#8be0d8', '#68bfb6', '#1f5e58');
    drawOrganicLeaf(ctx, 0, -19, 17, 6.8, 0.78, '#7dd6cd', '#5bb4ab', '#1f5e58');
    ctx.restore();
    return;
  }

  const stems = stage === 3 ? [[-20, -44], [0, -56], [20, -44]] : [[-14, -36], [0, -44], [14, -36]];
  ctx.strokeStyle = '#246660';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (const [tx, ty] of stems) {
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(tx * 0.45, ty * 0.45, tx, ty);
    ctx.stroke();
  }

  const pairs = stage === 3
    ? [[0, -8, 28, 10], [-10, -22, 24, 9], [10, -22, 24, 9], [0, -34, 21, 8]]
    : [[0, -8, 22, 8.5], [0, -22, 19, 7.5]];
  for (const [bx, by, l, w] of pairs) {
    drawOrganicLeaf(ctx, bx, by, l, w, -0.92, '#70cec4', '#4ea89f', '#1d5853');
    drawOrganicLeaf(ctx, bx, by, l, w, 0.92, '#62c0b6', '#429a91', '#1d5853');
  }

  // Frosted blue-lavender flower spires
  for (const [fx, fy] of stems) {
    const count = stage === 3 ? 4 : 2;
    for (let b = 0; b < count; b++) {
      ctx.fillStyle = b % 2 === 0 ? '#d2fbff' : '#8fdcf2';
      ctx.strokeStyle = '#29748f';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(fx, fy - b * 5.2, stage === 3 ? 5.2 - b * 0.45 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (stage === 3) {
    const glint = 0.78 + Math.sin(clock * 3.4) * 0.2;
    ctx.fillStyle = `rgba(225, 253, 255, ${glint})`;
    for (const [dx, dy] of [[-24, -20], [22, -14], [0, -38]]) {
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
    ctx.lineTo(-4, -32);
    ctx.moveTo(12, 7);
    ctx.lineTo(4, -32);
    ctx.stroke();

    ctx.strokeStyle = '#479438';
    ctx.lineWidth = 3.1;
    ctx.beginPath();
    ctx.moveTo(-2, 5);
    ctx.quadraticCurveTo(8, -12, 1 + sway, -30);
    ctx.stroke();
    drawOrganicLeaf(ctx, 0, -10, 18, 7, -0.95, '#6ec258', '#52a141', '#285a1f');
    drawOrganicLeaf(ctx, 2, -20, 17, 6.8, 0.95, '#60b54c', '#479438', '#285a1f');
    return;
  }

  // Bamboo A-frame trellis with joint nodes & twine ties
  const topY = stage === 3 ? -80 : -66;
  ctx.strokeStyle = '#a77c41';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-31, 8);
  ctx.lineTo(-14, topY);
  ctx.moveTo(31, 8);
  ctx.lineTo(14, topY);
  ctx.moveTo(-26, -24);
  ctx.lineTo(26, -24);
  ctx.moveTo(-20, -48);
  ctx.lineTo(20, -48);
  if (stage === 3) {
    ctx.moveTo(-16, -69);
    ctx.lineTo(16, -69);
  }
  ctx.stroke();

  ctx.strokeStyle = '#6c4b20';
  ctx.lineWidth = 2.2;
  for (const [jx, jy] of [[-24, -24], [24, -24], [-19, -48], [19, -48]]) {
    ctx.beginPath();
    ctx.moveTo(jx - 3, jy - 2);
    ctx.lineTo(jx + 3, jy + 2);
    ctx.stroke();
  }

  // Winding vines + curly green tendrils
  ctx.save();
  ctx.strokeStyle = '#3f8830';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.bezierCurveTo(-28, -22, 26 + sway, -44, sway * 0.6, topY + 6);
  ctx.moveTo(13, 6);
  ctx.bezierCurveTo(26, -24, -22 + sway, -46, -6 + sway * 0.5, topY + 12);
  ctx.stroke();

  const leafCount = stage === 3 ? 10 : 8;
  for (let i = 0; i < leafCount; i++) {
    const ly = -2 - i * 7.8;
    const side = i % 2 === 0 ? -1 : 1;
    drawOrganicLeaf(
      ctx,
      side * 12 + sway * 0.25,
      ly,
      19,
      7.2,
      side * 0.95,
      side < 0 ? '#65ba50' : '#58ac44',
      side < 0 ? '#49983a' : '#3d8630',
      '#24521c'
    );
  }

  if (stage === 2) {
    for (const [bx, by] of [[-18, -36], [17, -28], [-5, -54], [12, -48]]) {
      ctx.fillStyle = '#fffef2';
      ctx.strokeStyle = '#c4962c';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(bx - 3.5 + sway * 0.3, by - 2, 6, 4.4, -0.35, 0, Math.PI * 2);
      ctx.ellipse(bx + 3.5 + sway * 0.3, by - 2, 6, 4.4, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eba924';
      ctx.beginPath();
      ctx.arc(bx + sway * 0.3, by, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 3) {
    // Curved amber snap-pea pods with subtle pea contours
    const pods = [
      [-22, -38, 0.24],
      [21, -32, -0.26],
      [-2, -58, 0.14],
      [-11, -20, 0.2],
      [14, -60, -0.2],
      [4, -38, -0.1],
    ];
    for (const [px, py, rot] of pods) {
      ctx.save();
      ctx.translate(px + sway * 0.35, py);
      ctx.rotate(rot);
      const podGrad = ctx.createLinearGradient(-7, 0, 7, 18);
      podGrad.addColorStop(0, '#ffe473');
      podGrad.addColorStop(0.52, '#f0b82e');
      podGrad.addColorStop(1, '#ba7e0c');
      ctx.fillStyle = podGrad;
      ctx.strokeStyle = '#754c06';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(9, 1, 9, 16, -1, 22);
      ctx.bezierCurveTo(-7, 15, -7, 2, 0, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle glossy highlight along curve
      ctx.strokeStyle = 'rgba(255, 253, 224, 0.72)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-1, -1);
      ctx.quadraticCurveTo(4, 7, 0, 15);
      ctx.stroke();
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
    ctx.strokeStyle = '#367430';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, -25);
    ctx.stroke();
    drawOrganicLeaf(ctx, 0, -8, 22, 7.6, -0.95, '#61af4d', '#448d36', '#25551e');
    drawOrganicLeaf(ctx, 0, -8, 22, 7.6, 0.95, '#55a243', '#3c8230', '#25551e');
    drawOrganicLeaf(ctx, 0, -18, 19, 6.8, -0.75, '#6ec059', '#4f9c3e', '#25551e');
    drawOrganicLeaf(ctx, 0, -18, 19, 6.8, 0.75, '#60b14d', '#448f36', '#25551e');
    ctx.restore();
    return;
  }

  ctx.strokeStyle = '#35702e';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, -48);
  ctx.moveTo(0, -14);
  ctx.lineTo(-27, -37);
  ctx.moveTo(0, -16);
  ctx.lineTo(27, -39);
  if (stage === 3) {
    ctx.moveTo(0, -26);
    ctx.lineTo(-17, -56);
    ctx.moveTo(0, -26);
    ctx.lineTo(17, -54);
  }
  ctx.stroke();

  for (const [lx, ly, rot] of [
    [-4, -6, -1.05],
    [4, -6, 1.05],
    [-12, -20, -0.88],
    [12, -20, 0.88],
  ]) {
    drawOrganicLeaf(ctx, lx, ly, 24, 8.2, rot, '#58a846', '#3d8330', '#23511c');
  }

  if (stage === 2) {
    for (const [bx, by] of [[0, -49], [-27, -39], [27, -41]]) {
      ctx.fillStyle = '#f5a122';
      ctx.strokeStyle = '#8b4904';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, 9.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#3c762c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by + 2, 9.8, 0.18, Math.PI - 0.18);
      ctx.stroke();
    }
  } else if (stage === 3) {
    const blooms = [
      [0, -56, 19.5],
      [-27, -39, 14.5],
      [27, -40, 14.5],
      [-16, -57, 12.2],
      [17, -56, 12.2],
    ];
    for (const [fx, fy, rad] of blooms) {
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2 + clock * 0.12;
        ctx.fillStyle = p % 2 === 0 ? '#ffab26' : '#ea7010';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * rad * 0.56, fy + Math.sin(a) * rad * 0.56, rad * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2 - clock * 0.1;
        ctx.fillStyle = '#ffd74c';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * rad * 0.27, fy + Math.sin(a) * rad * 0.27, rad * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff2a0';
      ctx.beginPath();
      ctx.arc(fx, fy, rad * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden honeybee hovering beside the blooming marigold
    const beeX = 33 + Math.cos(clock * 2.8) * 9;
    const beeY = -60 + Math.sin(clock * 4.2) * 5;
    ctx.save();
    ctx.translate(beeX, beeY);
    ctx.fillStyle = 'rgba(240, 250, 255, 0.88)';
    ctx.beginPath();
    ctx.ellipse(-2.2, -4, 4, 2.3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(2.2, -4, 4, 2.3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8c22e';
    ctx.strokeStyle = '#3b2408';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3b2408';
    ctx.fillRect(-1.5, -3.1, 1.5, 6.2);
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
    drawPalmateLeaf(ctx, -10, 0, 20, -0.45, '#4c9643', '#23541f');
    drawPalmateLeaf(ctx, 10, 0, 20, 0.45, '#41873a', '#23541f');
    ctx.restore();
    return;
  }

  // Broad 5-lobed palmate squash leaves + curling tendrils
  const size = stage === 3 ? 38 : 30;
  drawPalmateLeaf(ctx, -20, -2, size, -0.55, '#3b8236', '#1e4a1c');
  drawPalmateLeaf(ctx, 20, -2, size, 0.55, '#347530', '#1e4a1c');
  drawPalmateLeaf(ctx, 0, -10, size * 1.05, 0, '#448d3e', '#1e4a1c');

  ctx.strokeStyle = '#48883c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, 2);
  ctx.bezierCurveTo(-44, 5, -46, -11, -35, -9);
  ctx.moveTo(26, 2);
  ctx.bezierCurveTo(44, 5, 46, -11, 35, -9);
  ctx.stroke();

  if (stage === 2) {
    // 5-petal star-shaped golden squash blossoms
    for (const [bx, by, rot] of [[-17, -25, -0.25], [18, -22, 0.25]]) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = '#ffcb36';
      ctx.strokeStyle = '#995c06';
      ctx.lineWidth = 1.3;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 4.2, 7.2, a + Math.PI / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#e58812';
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (stage === 3) {
    // Sculpted multi-lobe ribbed terracotta Lantern Squash
    for (const [ox, rx, c0, c1] of [
      [-15, 19, '#f58a34', '#9e3808'],
      [15, 19, '#e67422', '#8f3006'],
      [0, 20, '#ffb45c', '#c85012'],
    ]) {
      const lobeGrad = ctx.createRadialGradient(ox - 5, -16, 4, ox, -7, 28);
      lobeGrad.addColorStop(0, c0);
      lobeGrad.addColorStop(1, c1);
      ctx.fillStyle = lobeGrad;
      ctx.beginPath();
      ctx.ellipse(ox, -7, rx, 24.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6c2504';
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }

    // Curving woody pumpkin stem
    ctx.strokeStyle = '#47752e';
    ctx.lineWidth = 5.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.quadraticCurveTo(5, -43, 15, -40);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 240, 208, 0.56)';
    ctx.beginPath();
    ctx.ellipse(-7, -18, 7.2, 3.4, -0.35, 0, Math.PI * 2);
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
    drawOrganicLeaf(ctx, -2, 0, 22, 10, -0.78, '#5ab69a', '#3d8f77', '#a6ebda');
    drawOrganicLeaf(ctx, 2, 0, 22, 10, 0.78, '#4ea88d', '#35816b', '#a6ebda');
    ctx.restore();
    return;
  }

  // Sweeping silver-jade vines with spiral tendrils
  ctx.strokeStyle = '#2f6e5b';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, 6);
  ctx.quadraticCurveTo(0, -24, 36, 4);
  ctx.stroke();

  const size = stage === 3 ? 33 : 26;
  drawPalmateLeaf(ctx, -26, -2, size, -0.5, '#44927a', '#a8ebd6');
  drawPalmateLeaf(ctx, 26, -2, size, 0.5, '#3b846d', '#a8ebd6');
  drawPalmateLeaf(ctx, 0, -12, size, 0, '#4ca086', '#a8ebd6');

  if (stage === 2) {
    // Glowing silver-white hanging bell blossoms with soft aura
    for (const [bx, by] of [[-18, -26], [18, -24], [0, -38]]) {
      ctx.fillStyle = 'rgba(182, 255, 240, 0.32)';
      ctx.beginPath();
      ctx.arc(bx, by + 2, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f2fffb';
      ctx.strokeStyle = '#3b8670';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, 8.2, Math.PI, 0);
      ctx.lineTo(bx + 9, by + 8);
      ctx.quadraticCurveTo(bx, by + 4.5, bx - 9, by + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#7de8d4';
      ctx.beginPath();
      ctx.arc(bx, by + 5.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 3) {
    const mGlow = 0.28 + 0.08 * Math.sin(clock * 2.6);
    ctx.fillStyle = `rgba(145, 248, 228, ${mGlow})`;
    ctx.beginPath();
    ctx.ellipse(0, -9, 44, 35, 0, 0, Math.PI * 2);
    ctx.fill();

    const mGrad = ctx.createRadialGradient(-10, -17, 5, 0, -8, 38);
    mGrad.addColorStop(0, '#c2fcf2');
    mGrad.addColorStop(0.54, '#3da393');
    mGrad.addColorStop(1, '#174f47');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.ellipse(0, -8, 33, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#123d37';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Glowing silver crescent filigree
    ctx.strokeStyle = 'rgba(235, 255, 250, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-8, -8, 16.5, -0.86, 0.86);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -8, 16.5, Math.PI - 0.86, Math.PI + 0.86);
    ctx.stroke();

    ctx.strokeStyle = '#2d6e58';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.quadraticCurveTo(6, -45, 16, -41);
    ctx.stroke();

    ctx.fillStyle = 'rgba(246, 255, 253, 0.64)';
    ctx.beginPath();
    ctx.ellipse(-12, -19, 8.5, 3.8, -0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
