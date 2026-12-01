// Input for Sunpatch Garden (game/src/input.js).
// Mouse and keyboard both drive the same actions: pick a seed or tool,
// then click a plot. Clicking a ripe crop always harvests it, and a weed
// is always pulled first, so the game answers at once whatever is out.

import { CROPS } from './crops.js';
import {
  BUY_COMPOST_BUTTON, END_DAY_BUTTON, MODAL_BUTTON, PANEL, SEED_ROWS_Y,
  SEED_ROW_H, SELL_BUTTON, TOOL_ROW, inRect, plotAt,
} from './layout.js';
import {
  buyCompost, buySeed, compostAt, dismissSummary, endDay, harvestAt,
  plantAt, pullWeedAt, sellBasket, waterAt,
} from './simulation.js';
import { plotRect } from './layout.js';

function seedRowAt(state, px, py) {
  for (let i = 0; i < CROPS.length; i += 1) {
    const rect = {
      x: PANEL.x + 12, y: SEED_ROWS_Y + i * SEED_ROW_H,
      w: PANEL.w - 24, h: SEED_ROW_H - 6,
    };
    if (inRect(rect, px, py)) return CROPS[i];
  }
  return null;
}

function toolAt(px, py) {
  const tools = ['can', 'harvest', 'compost'];
  for (let i = 0; i < tools.length; i += 1) {
    const rect = {
      x: TOOL_ROW.x + i * (TOOL_ROW.w + TOOL_ROW.gap),
      y: TOOL_ROW.y, w: TOOL_ROW.w, h: TOOL_ROW.h,
    };
    if (inRect(rect, px, py)) return tools[i];
  }
  return null;
}

function buyButtonAt(px, py) {
  for (let i = 0; i < CROPS.length; i += 1) {
    const rect = {
      x: PANEL.x + 12 + PANEL.w - 24 - 44, y: SEED_ROWS_Y + i * SEED_ROW_H + 8,
      w: 38, h: 24,
    };
    if (inRect(rect, px, py)) return CROPS[i];
  }
  return null;
}

/**
 * Handle a click at view coordinates (px, py). `sfx` plays a named blip.
 * Returns true when the click did something in the game.
 */
export function handleClick(state, rand, px, py, sfx) {
  // Season summary modal swallows clicks until it is dismissed.
  if (state.seasonSummary) {
    if (inRect(MODAL_BUTTON, px, py)) {
      dismissSummary(state);
      sfx('click');
      return true;
    }
    return false;
  }

  // Top bar: mute and help buttons.
  if (inRect({ x: 1110, y: 14, w: 64, h: 32 }, px, py)) {
    state.muted = !state.muted;
    return true;
  }
  if (inRect({ x: 1184, y: 14, w: 64, h: 32 }, px, py)) {
    state.showHelp = !state.showHelp;
    sfx('click');
    return true;
  }
  if (state.showHelp) {
    state.showHelp = false;
    return true;
  }

  // Panel buttons.
  if (inRect(SELL_BUTTON, px, py)) {
    if (sellBasket(state) > 0) sfx('coin');
    return true;
  }
  if (inRect(END_DAY_BUTTON, px, py)) {
    endDay(state, rand);
    sfx('day');
    return true;
  }
  if (inRect(BUY_COMPOST_BUTTON, px, py)) {
    if (buyCompost(state)) sfx('coin');
    return true;
  }

  const buyCrop = buyButtonAt(px, py);
  if (buyCrop) {
    if (buySeed(state, buyCrop.id)) sfx('coin');
    return true;
  }
  const seed = seedRowAt(state, px, py);
  if (seed) {
    state.selectedTool = `seed:${seed.id}`;
    sfx('click');
    return true;
  }
  const tool = toolAt(px, py);
  if (tool) {
    state.selectedTool = tool;
    sfx('click');
    return true;
  }

  // Garden plots.
  const hit = plotAt(px, py);
  if (hit) {
    const plot = state.beds[hit.bed].plots[hit.plot];
    const r = plotRect(hit.bed, hit.plot);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    if (plot.weed) {
      if (pullWeedAt(state, hit.bed, hit.plot, cx, cy)) sfx('pull');
      return true;
    }
    if (plot.crop && plot.growth >= plot.crop.days) {
      if (harvestAt(state, hit.bed, hit.plot, cx, cy)) sfx('harvest');
      return true;
    }
    if (state.selectedTool === 'can') {
      if (waterAt(state, hit.bed, hit.plot, cx, cy)) sfx('water');
      return true;
    }
    if (state.selectedTool === 'compost') {
      if (compostAt(state, hit.bed, hit.plot, cx, cy)) sfx('click');
      return true;
    }
    if (state.selectedTool === 'harvest') {
      if (plot.crop) state.toast = { text: 'Not ripe yet — water it and end the day', life: 2 };
      return true;
    }
    if (state.selectedTool.startsWith('seed:')) {
      const cropId = state.selectedTool.slice(5);
      if (plantAt(state, hit.bed, hit.plot, cropId, cx, cy)) sfx('plant');
      return true;
    }
    return true;
  }
  return false;
}

/** Handle a key press. Returns true when it did something. */
export function handleKey(state, rand, key, sfx) {
  if (state.seasonSummary) {
    if (key === ' ' || key === 'Enter') {
      dismissSummary(state);
      sfx('click');
      return true;
    }
    return false;
  }
  if (key === 'Escape') {
    state.showHelp = false;
    state.selectedTool = 'can';
    return true;
  }
  if (key === '?') {
    state.showHelp = !state.showHelp;
    return true;
  }
  if (state.showHelp) {
    state.showHelp = false;
    return true;
  }
  const digit = parseInt(key, 10);
  if (digit >= 1 && digit <= CROPS.length) {
    state.selectedTool = `seed:${CROPS[digit - 1].id}`;
    sfx('click');
    return true;
  }
  const lower = key.toLowerCase();
  if (lower === 'w') { state.selectedTool = 'can'; sfx('click'); return true; }
  if (lower === 'h') { state.selectedTool = 'harvest'; sfx('click'); return true; }
  if (lower === 'c') { state.selectedTool = 'compost'; sfx('click'); return true; }
  if (lower === 'm') { state.muted = !state.muted; return true; }
  if (key === ' ') {
    endDay(state, rand);
    sfx('day');
    return true;
  }
  return false;
}
