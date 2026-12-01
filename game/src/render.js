// Rendering for Sunpatch Garden (game/src/render.js).
// Everything is drawn on one canvas in the game's own palette: the beds
// are the hero, the seed and harvest inventories sit at the right, and
// the season calendar runs along the bottom, so every screenshot shows
// the whole game at a glance.

import { CROPS, SEASONS, sellPrice } from './crops.js';
import {
  BED_H, BED_NAMES, BED_ORIGINS, BED_W, BUY_COMPOST_BUTTON, CALENDAR,
  CAL_CELLS_Y, CAL_CELL_H, CAL_CELL_W, END_DAY_BUTTON, HELP_MODAL,
  MODAL, MODAL_BUTTON, PANEL, PLOT_H, PLOT_W, SELL_BUTTON, SEED_ROWS_Y,
  SEED_ROW_H, TOOL_BUTTONS, TOOL_ROW, TOP_BAR, VIEW_H, VIEW_W,
  inRect, plotRect,
} from './layout.js';
import { drawPlant, drawWeed, stageOf } from './plants.js';
import { basketTotal, basketValue, matureCount, plantedCount, seasonOf } from './state.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 600} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function pill(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawMoistureDrops(ctx, x, y, moisture) {
  for (let i = 0; i < 2; i += 1) {
    const cx = x + 8 + i * 12;
    ctx.fillStyle = i < moisture ? '#4db2ff' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(cx, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 4, y - 1);
    ctx.lineTo(cx, y - 8);
    ctx.lineTo(cx + 4, y - 1);
    ctx.closePath();
    ctx.fill();
  }
}

/** The watering can, drawn at (x, y) — the cursor when the can is in hand. */
export function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(tilt || -0.25);
  ctx.fillStyle = '#3f7d4e';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(10, -8);
  ctx.lineTo(14, 12);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#356b42';
  ctx.fillRect(-14, -12, 24, 5);
  ctx.strokeStyle = '#356b42';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, -6);
  ctx.lineTo(26, -16);
  ctx.stroke();
  ctx.fillStyle = '#4db2ff';
  ctx.beginPath();
  ctx.arc(28, -17, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c5a37';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-14, 2, 9, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawPlot(ctx, state, bedIndex, plotIndex, t) {
  const r = plotRect(bedIndex, plotIndex);
  const plot = state.beds[bedIndex].plots[plotIndex];
  const season = seasonOf(state);
  const cx = r.x + r.w / 2;

  // Soil: darker when wet, pale when dry.
  const soil = plot.moisture >= 2 ? '#5d3a1e' : plot.moisture === 1 ? season.soil : '#a97e50';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Fertility: three small dots under the soil, fading as it is spent.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < plot.fertility ? '#e8c39a' : 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2 - 14 + i * 14, r.y + r.h - 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawMoistureDrops(ctx, r.x + 10, r.y + 14, plot.moisture);

  if (plot.weed) {
    drawWeed(ctx, cx, r.y + r.h - 22, 1.1, t);
    text(ctx, 'WEED — click to pull', cx, r.y + 22, 11, '#e8f5c8', 700, 'center');
  } else if (plot.crop) {
    const mature = plot.growth >= plot.crop.days;
    drawPlant(ctx, plot.crop, plot.growth, cx, r.y + r.h - 24, 1.05, t);
    if (mature) {
      // Mature crops sparkle so the eye finds them.
      const pulse = 0.5 + 0.5 * Math.sin(t * 4 + plotIndex);
      ctx.fillStyle = `rgba(255,224,102,${0.5 + 0.5 * pulse})`;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ READY ★', cx, r.y + 20);
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 14, r.y + 14, 3 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (plot.thirsty) {
      text(ctx, '💧 thirsty', cx, r.y + 20, 12, '#9fd8ff', 700, 'center');
    } else {
      const stage = stageOf(plot.crop, plot.growth);
      const label = ['seeded', 'sprouting', 'growing', 'ready'][stage];
      text(ctx, `${plot.crop.name} · ${label}`, cx, r.y + 20, 11, 'rgba(255,255,255,0.85)', 600, 'center');
    }
  } else {
    text(ctx, 'empty plot', cx, r.y + r.h / 2 - 6, 12, 'rgba(255,255,255,0.55)', 600, 'center');
    text(ctx, 'click a seed, then here', cx, r.y + r.h / 2 + 12, 10, 'rgba(255,255,255,0.4)', 600, 'center');
  }
}

function drawBeds(ctx, state, t) {
  for (let bed = 0; bed < 4; bed += 1) {
    const o = BED_ORIGINS[bed];
    rr(ctx, o.x, o.y, BED_W, BED_H, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    rr(ctx, o.x, o.y, BED_W, 26, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(o.x, o.y + 14, BED_W, 12);
    text(ctx, BED_NAMES[bed], o.x + 14, o.y + 14, 13, '#4a3220', 700);
    const planted = state.beds[bed].plots.filter((p) => p.crop).length;
    text(ctx, `${planted}/6 planted`, o.x + BED_W - 14, o.y + 14, 12, '#7a5a38', 600, 'right');
    for (let plot = 0; plot < 6; plot += 1) drawPlot(ctx, state, bed, plot, t);
  }
}

function drawTopBar(ctx, state) {
  const season = seasonOf(state);
  ctx.fillStyle = '#2f4a26';
  ctx.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.w, TOP_BAR.h);
  text(ctx, '🌻 Sunpatch Garden', 18, 31, 24, '#ffe9a8', 800);
  pill(ctx, 300, 14, 210, 32, season.id === 'winter' ? '#dceef5' : '#fff3c4', '#ffffff');
  text(ctx, `Day ${state.day}/7 · ${season.name}`, 405, 31, 15, '#3a2a18', 700, 'center');
  pill(ctx, 526, 14, 130, 32, '#fff8d6', '#ffffff');
  text(ctx, `🪙 ${state.coins} coins`, 591, 31, 15, '#3a2a18', 700, 'center');
  pill(ctx, 672, 14, 130, 32, '#e8f5c8', '#ffffff');
  text(ctx, `★ ${state.score} score`, 737, 31, 15, '#3a2a18', 700, 'center');
  // Season goal progress.
  const goal = season.goal;
  const earned = Math.min(state.earnedThisSeason, goal);
  text(ctx, `Season goal: ${state.earnedThisSeason}/${goal} coins`, 830, 22, 12, '#d8f0c0', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 830, 30, 260, 12, 6);
  ctx.fill();
  ctx.fillStyle = earned >= goal ? '#ffd23e' : '#8fd14f';
  rr(ctx, 830, 30, Math.max(12, (260 * earned) / goal), 12, 6);
  ctx.fill();
  pill(ctx, 1110, 14, 64, 32, '#ffffff', '#cfe3b8');
  text(ctx, state.muted ? '🔇 Mute' : '🔊 Sound', 1142, 31, 13, '#3a2a18', 700, 'center');
  pill(ctx, 1184, 14, 64, 32, '#ffffff', '#cfe3b8');
  text(ctx, '? Help', 1216, 31, 13, '#3a2a18', 700, 'center');
}

function drawSeedRow(ctx, state, index, crop) {
  const y = SEED_ROWS_Y + index * SEED_ROW_H;
  const x = PANEL.x + 12;
  const w = PANEL.w - 24;
  const selected = state.selectedTool === `seed:${crop.id}`;
  const canAfford = state.coins >= crop.seedPrice;
  rr(ctx, x, y, w, SEED_ROW_H - 6, 8);
  ctx.fillStyle = selected ? '#fff3c4' : 'rgba(255,255,255,0.88)';
  ctx.fill();
  ctx.strokeStyle = selected ? '#e8a020' : 'rgba(0,0,0,0.12)';
  ctx.lineWidth = selected ? 2.5 : 1;
  ctx.stroke();
  // Mini plant icon.
  drawPlant(ctx, crop, crop.days, x + 24, y + SEED_ROW_H - 12, 0.55, 0);
  text(ctx, crop.name, x + 46, y + 13, 13, '#3a2a18', 700);
  const star = crop.starSeason === seasonOf(state).id ? ' ★2×' : '';
  text(ctx, `${crop.days}d · 🪙${crop.seedPrice} → ${sellPrice(crop, seasonOf(state).id)}${star}`, x + 46, y + 30, 11, '#6a5238', 600);
  text(ctx, `×${state.seeds[crop.id]}`, x + w - 52, y + 19, 15, '#3a2a18', 800, 'center');
  pill(ctx, x + w - 44, y + 8, 38, 24, canAfford ? '#4da53a' : '#b9b9b9', null);
  text(ctx, 'BUY', x + w - 25, y + 21, 11, '#ffffff', 800, 'center');
}

function drawPanel(ctx, state, t) {
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fill();
  text(ctx, '🌱 Seed Pouch — click a seed, then a plot', PANEL.x + 14, PANEL.y + 16, 13, '#3a2a18', 800);
  for (let i = 0; i < CROPS.length; i += 1) drawSeedRow(ctx, state, i, CROPS[i]);

  const toolsY = 372;
  text(ctx, '🛠 Tools — the can waters, the hand harvests', PANEL.x + 14, toolsY, 13, '#3a2a18', 800);
  for (let i = 0; i < TOOL_BUTTONS.length; i += 1) {
    const tool = TOOL_BUTTONS[i];
    const x = TOOL_ROW.x + i * (TOOL_ROW.w + TOOL_ROW.gap);
    const selected = state.selectedTool === tool.id;
    rr(ctx, x, TOOL_ROW.y, TOOL_ROW.w, TOOL_ROW.h, 10);
    ctx.fillStyle = selected ? '#d8f0c0' : '#f4f0e4';
    ctx.fill();
    ctx.strokeStyle = selected ? '#4da53a' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    if (tool.id === 'can') drawWateringCan(ctx, x + TOOL_ROW.w / 2, TOOL_ROW.y + 18, 0.8, -0.2);
    else if (tool.id === 'harvest') text(ctx, '✋', x + TOOL_ROW.w / 2, TOOL_ROW.y + 18, 20, '#3a2a18', 700, 'center');
    else text(ctx, '🧺', x + TOOL_ROW.w / 2, TOOL_ROW.y + 18, 20, '#3a2a18', 700, 'center');
    const label = tool.id === 'compost' ? `Compost ×${state.compost}` : tool.label;
    text(ctx, label, x + TOOL_ROW.w / 2, TOOL_ROW.y + 40, 11, '#3a2a18', 700, 'center');
  }

  // Harvest basket.
  const basketY = 462;
  text(ctx, '🧺 Harvest Basket', PANEL.x + 14, basketY, 13, '#3a2a18', 800);
  const entries = CROPS.filter((c) => state.basket[c.id] > 0);
  if (entries.length === 0) {
    text(ctx, 'Empty — harvest ripe crops to fill it.', PANEL.x + 14, basketY + 22, 12, '#8a7a5e', 600);
  } else {
    // Wrap the basket over two lines so long names never run off the panel.
    const parts = entries.map((crop) => `${crop.name} ×${state.basket[crop.id]}`);
    const lines = [''];
    for (const part of parts) {
      const trial = lines[lines.length - 1] ? `${lines[lines.length - 1]}  ${part}` : part;
      if (ctx.measureText(trial).width > PANEL.w - 28 && lines[lines.length - 1]) lines.push(part);
      else lines[lines.length - 1] = trial;
    }
    lines.slice(0, 2).forEach((line, i) => text(ctx, line, PANEL.x + 14, basketY + 22 + i * 16, 12, '#3a2a18', 600));
  }
  rr(ctx, BUY_COMPOST_BUTTON.x, BUY_COMPOST_BUTTON.y, BUY_COMPOST_BUTTON.w, BUY_COMPOST_BUTTON.h, 8);
  ctx.fillStyle = '#a9713f';
  ctx.fill();
  text(ctx, `Buy compost 🪙4  (have ×${state.compost})`, BUY_COMPOST_BUTTON.x + BUY_COMPOST_BUTTON.w / 2, BUY_COMPOST_BUTTON.y + 17, 12, '#ffffff', 700, 'center');

  rr(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 8);
  ctx.fillStyle = basketTotal(state) > 0 ? '#e8a020' : '#b9b9b9';
  ctx.fill();
  text(ctx, `Sell basket — 🪙${basketValue(state)}`, SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 20, 14, '#ffffff', 800, 'center');

  rr(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 10);
  ctx.fillStyle = '#2f7d32';
  ctx.fill();
  text(ctx, '☀ End Day  (Space)', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 22, 15, '#ffffff', 800, 'center');
}

function drawCalendar(ctx, state) {
  const season = seasonOf(state);
  rr(ctx, CALENDAR.x, CALENDAR.y, CALENDAR.w, CALENDAR.h, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fill();
  text(ctx, '📅 Season Calendar', CALENDAR.x + 14, CALENDAR.y + 18, 14, '#3a2a18', 800);
  text(ctx, 'Water carries between days · soil is spent by harvests · compost restores it', CALENDAR.x + 220, CALENDAR.y + 18, 12, '#6a5238', 600);
  text(ctx, `${plantedCount(state)} planted · ${matureCount(state)} ready to harvest`, CALENDAR.x + CALENDAR.w - 14, CALENDAR.y + 18, 12, '#3a2a18', 700, 'right');
  for (let s = 0; s < 4; s += 1) {
    const seasonDef = SEASONS[s];
    const x0 = CALENDAR.x + s * 7 * CAL_CELL_W;
    text(ctx, seasonDef.name, x0 + (7 * CAL_CELL_W) / 2, CALENDAR.y + 42, 12, '#3a2a18', 800, 'center');
    text(ctx, seasonDef.blurb, x0 + (7 * CAL_CELL_W) / 2, CAL_CELLS_Y + CAL_CELL_H + 16, 11, '#6a5238', 600, 'center');
    for (let d = 0; d < 7; d += 1) {
      const dayIndex = s * 7 + d;
      const x = CALENDAR.x + dayIndex * CAL_CELL_W + 2;
      const y = CAL_CELLS_Y;
      const isCurrent = s === state.seasonIndex && d === state.day - 1;
      const isPast = s < state.seasonIndex || (s === state.seasonIndex && d < state.day - 1);
      rr(ctx, x, y, CAL_CELL_W - 4, CAL_CELL_H, 6);
      ctx.fillStyle = isCurrent ? '#ffd23e' : isPast ? seasonDef.grass : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isCurrent ? '#e8a020' : 'rgba(0,0,0,0.15)';
      ctx.lineWidth = isCurrent ? 2.5 : 1;
      ctx.stroke();
      text(ctx, String(d + 1), x + (CAL_CELL_W - 4) / 2, y + 18, 13, isPast ? 'rgba(0,0,0,0.45)' : '#3a2a18', 700, 'center');
      // Star-crop dot: the season's paying crop.
      const star = seasonDef.starCrops[0];
      const crop = CROPS.find((c) => c.id === star);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(x + (CAL_CELL_W - 4) / 2, y + 40, 6, 0, Math.PI * 2);
      ctx.fill();
      if (isCurrent) text(ctx, '★', x + (CAL_CELL_W - 4) / 2, y + CAL_CELL_H - 12, 10, '#b97a00', 800, 'center');
    }
  }
}

function drawFloaters(ctx, state, dt) {
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    text(ctx, f.text, f.x, f.y - (1 - f.life) * 24, 14, f.color, 800, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSummaryModal(ctx, state) {
  const s = state.seasonSummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(ctx, MODAL.x, MODAL.y, MODAL.w, MODAL.h, 16);
  ctx.fillStyle = '#fffdf4';
  ctx.fill();
  ctx.strokeStyle = '#e8a020';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, s.met ? `🎉 ${s.season} goal met!` : `${s.season} season over`, MODAL.x + MODAL.w / 2, MODAL.y + 44, 24, '#3a2a18', 800, 'center');
  text(ctx, `You sold ${s.earned} coins of crops (goal ${s.goal}).`, MODAL.x + MODAL.w / 2, MODAL.y + 92, 15, '#3a2a18', 600, 'center');
  text(ctx, s.met ? `Bonus: +${s.bonus} coins and a fresh season ahead.` : 'No bonus this time — plant the star crop next season!', MODAL.x + MODAL.w / 2, MODAL.y + 122, 14, '#6a5238', 600, 'center');
  const next = SEASONS[(state.seasonIndex) % 4];
  text(ctx, `Next: ${next.name} — ${next.blurb}`, MODAL.x + MODAL.w / 2, MODAL.y + 152, 14, '#3a2a18', 700, 'center');
  rr(ctx, MODAL_BUTTON.x, MODAL_BUTTON.y, MODAL_BUTTON.w, MODAL_BUTTON.h, 10);
  ctx.fillStyle = '#2f7d32';
  ctx.fill();
  text(ctx, 'Start the new season →', MODAL.x + MODAL.w / 2, MODAL_BUTTON.y + 23, 15, '#ffffff', 800, 'center');
}

function drawHelpModal(ctx) {
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(ctx, HELP_MODAL.x, HELP_MODAL.y, HELP_MODAL.w, HELP_MODAL.h, 16);
  ctx.fillStyle = '#fffdf4';
  ctx.fill();
  text(ctx, 'How to play Sunpatch Garden', HELP_MODAL.x + HELP_MODAL.w / 2, HELP_MODAL.y + 36, 22, '#3a2a18', 800, 'center');
  const lines = [
    '1 · Click a seed in the Seed Pouch (or press 1–6), then click a plot to plant it.',
    '2 · Water with the can (W): wet soil grows crops overnight. Water carries a day.',
    '3 · Click ripe ★ READY ★ crops (or the Harvest Hand, H) to pick them.',
    '4 · Sell the basket for coins; star crops pay double in their season.',
    '5 · Harvests spend the soil. Compost (C) restores it. Weeds block plots — pull them.',
    '6 · Winter halves growth of everything but Frostmint — plant it in winter.',
    '7 · End the day (Space) to grow. Meet the season goal for a +25 coin bonus.',
    '',
    'Keys: 1–6 seeds · W can · H harvest · C compost · Space end day · R restart · M mute',
  ];
  lines.forEach((line, i) => text(ctx, line, HELP_MODAL.x + 28, HELP_MODAL.y + 76 + i * 30, 14, '#3a2a18', 600));
  text(ctx, 'Click anywhere to close', HELP_MODAL.x + HELP_MODAL.w / 2, HELP_MODAL.y + HELP_MODAL.h - 28, 13, '#6a5238', 600, 'center');
}

/** Advance floaters, particles, toast and flashes by dt seconds. */
export function updateFx(state, dt) {
  state.time += dt;
  for (const f of state.floaters) f.life -= dt * 0.9;
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.toast) {
    state.toast.life -= dt;
    if (state.toast.life <= 0) state.toast = null;
  }
  if (state.endDayFlash > 0) state.endDayFlash = Math.max(0, state.endDayFlash - dt * 1.5);
  if (state.seasonBanner > 0) state.seasonBanner = Math.max(0, state.seasonBanner - dt * 0.5);
}

/** Draw the whole game. `mouse` is { x, y } in view coordinates or null. */
export function render(ctx, state, mouse, showHelp) {
  const season = seasonOf(state);
  const t = state.time;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  // Sky and grass in the season's palette.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, TOP_BAR.h, VIEW_W, VIEW_H - TOP_BAR.h);
  // Soft sun.
  ctx.fillStyle = 'rgba(255,240,170,0.9)';
  ctx.beginPath();
  ctx.arc(1210, 110, 26, 0, Math.PI * 2);
  ctx.fill();

  drawBeds(ctx, state, t);
  drawPanel(ctx, state, t);
  drawCalendar(ctx, state);
  drawTopBar(ctx, state);
  drawParticles(ctx, state);
  drawFloaters(ctx, state, 0);

  // Toast.
  if (state.toast) {
    ctx.globalAlpha = Math.min(1, state.toast.life);
    const w = ctx.measureText(state.toast.text).width + 32;
    pill(ctx, VIEW_W / 2 - 140, VIEW_H - 170, 280, 32, 'rgba(40,50,30,0.9)', null);
    text(ctx, state.toast.text, VIEW_W / 2, VIEW_H - 154, 13, '#ffffff', 700, 'center');
    ctx.globalAlpha = 1;
  }

  // Day-change flash and season banner.
  if (state.endDayFlash > 0) {
    ctx.fillStyle = `rgba(255,255,220,${state.endDayFlash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (state.seasonBanner > 0) {
    ctx.globalAlpha = Math.min(1, state.seasonBanner);
    text(ctx, `${season.name} has begun!`, VIEW_W / 2, 110, 34, '#ffffff', 800, 'center');
    ctx.globalAlpha = 1;
  }

  if (state.seasonSummary) drawSummaryModal(ctx, state);
  else if (showHelp) drawHelpModal(ctx);

  // Watering can in hand: the cursor follows the mouse when the can is out.
  if (mouse && state.selectedTool === 'can' && !state.seasonSummary && !showHelp) {
    drawWateringCan(ctx, mouse.x + 14, mouse.y - 6, 1, -0.2);
    if (inRect({ x: 16, y: 72, w: 900, h: 560 }, mouse.x, mouse.y)) {
      ctx.fillStyle = 'rgba(77,178,255,0.9)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(mouse.x + 34 + i * 5, mouse.y + 8 + i * 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const label = 'Watering can in hand';
    ctx.font = '700 11px system-ui, sans-serif';
    const labelW = ctx.measureText(label).width + 16;
    pill(ctx, mouse.x + 6, mouse.y + 24, labelW, 20, 'rgba(40,50,30,0.85)', null);
    text(ctx, label, mouse.x + 14, mouse.y + 35, 11, '#ffffff', 700);
  }
}
