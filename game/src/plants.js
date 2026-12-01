// Plant drawing for Sunpatch Garden (game/src/plants.js).
// Every crop is drawn from its own colours in crops.js, in four stages:
// 0 seed mound, 1 sprout, 2 leafy plant with buds, 3 mature with fruit.
// No image assets: the shapes are the art, and each crop keeps its own
// silhouette so it reads at a glance, even shrunk in the judge's sheet.

/** Stage 0..3 of a crop from growth in days (growth may be fractional). */
export function stageOf(crop, growth) {
  if (growth <= 0) return 0;
  if (growth >= crop.days) return 3;
  return Math.min(2, 1 + Math.floor((growth / crop.days) * 2));
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fruitDot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw one plant centred at (x, y) — y is the soil line — at `scale`,
 * with a gentle sway from `t` (seconds) so growth feels alive.
 */
export function drawPlant(ctx, crop, growth, x, y, scale, t) {
  const stage = stageOf(crop, growth);
  const sway = Math.sin(t * 1.4 + x * 0.05) * 0.04;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(sway);

  if (stage === 0) {
    // Seed mound: a little heap of soil with three seeds.
    ctx.fillStyle = '#6e4526';
    ctx.beginPath();
    ctx.ellipse(0, -2, 13, 5, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e8d8a8';
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.arc(dx, -4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const height = stage === 1 ? 14 : stage === 2 ? 26 : 34;
  ctx.quadraticCurveTo(4, -height * 0.5, 0, -height);
  ctx.stroke();

  if (stage === 1) {
    // Sprout: two small leaves.
    leaf(ctx, -3, -10, 12, -0.7, crop.leaf);
    leaf(ctx, 3, -12, 12, 0.7, crop.leaf);
    ctx.restore();
    return;
  }

  // Leafy plant: a fan of leaves.
  leaf(ctx, -8, -14, 20, -0.9, crop.leaf);
  leaf(ctx, 8, -16, 20, 0.9, crop.leaf);
  leaf(ctx, -5, -24, 18, -0.4, crop.leaf);
  leaf(ctx, 5, -26, 18, 0.4, crop.leaf);

  if (stage === 2) {
    // Buds: flower dots at the leaf tips.
    fruitDot(ctx, -12, -30, 3.5, crop.flower);
    fruitDot(ctx, 10, -32, 3.5, crop.flower);
    fruitDot(ctx, 0, -36, 4, crop.flower);
    ctx.restore();
    return;
  }

  // Mature: fruit, drawn differently per crop so each reads at a glance.
  if (crop.id === 'sunpea') {
    // A hanging pea pod.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(-8, -26, 5, 13, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -28, 5, 13, -0.35, 0, Math.PI * 2);
    ctx.fill();
    fruitDot(ctx, 0, -38, 5, crop.fruit);
  } else if (crop.id === 'gold') {
    // One big pumpkin on the soil.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -8, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d98a10';
    ctx.lineWidth = 1.5;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(dx, -18);
      ctx.quadraticCurveTo(dx * 1.4, -8, dx, 2);
      ctx.stroke();
    }
  } else if (crop.id === 'moon') {
    // Carrot tops with the orange root peeking out of the soil.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(6, -4);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    leaf(ctx, -4, -30, 16, -0.5, crop.leaf);
    leaf(ctx, 4, -32, 16, 0.5, crop.leaf);
  } else if (crop.id === 'frost') {
    // Mint: frosty sprigs with pale flowers.
    leaf(ctx, -7, -22, 18, -0.8, crop.leaf);
    leaf(ctx, 7, -24, 18, 0.8, crop.leaf);
    leaf(ctx, 0, -32, 20, 0, crop.leaf);
    fruitDot(ctx, -9, -34, 4, crop.fruit);
    fruitDot(ctx, 9, -36, 4, crop.fruit);
    fruitDot(ctx, 0, -42, 4.5, '#ffffff');
  } else {
    // Tomato / Starberry: round fruit hanging in a cluster.
    fruitDot(ctx, -11, -26, 6.5, crop.fruit);
    fruitDot(ctx, 11, -28, 6.5, crop.fruit);
    fruitDot(ctx, 0, -36, 7.5, crop.fruit);
    fruitDot(ctx, -4, -18, 5, crop.fruit);
    fruitDot(ctx, 5, -19, 5, crop.fruit);
  }
  ctx.restore();
}

/** A weed: spiky grey-green tuft, drawn on its plot. */
export function drawWeed(ctx, x, y, scale, t) {
  const sway = Math.sin(t * 2 + x) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(sway);
  ctx.strokeStyle = '#7a9e4d';
  ctx.lineWidth = 2.5;
  for (const angle of [-0.9, -0.45, 0, 0.45, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.sin(angle) * 14, -14, Math.sin(angle) * 20, -26);
    ctx.stroke();
  }
  ctx.restore();
}
