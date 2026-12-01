// Staged screenshot scenes for Sunpatch Garden (game/src/shots.js).
// Each scene plays the real rules forward from a fresh garden for a
// fixed number of days, steered by a simple gardener policy (pull weeds,
// harvest what is ripe, replant the empty plots, keep everything
// watered), so the frame is what a real game looks like and the same
// seed always gives the same frame. ?shot=cover|plant|harvest|winter

import { CROPS } from './crops.js';
import { newGame } from './state.js';
import {
  buyCompost, buySeed, compostAt, dismissSummary, endDay, harvestAt,
  plantAt, pullWeedAt, sellBasket, waterAt,
} from './simulation.js';
import { COMPOST_PRICE } from './state.js';
import { plotRect } from './layout.js';

// A planting plan that shows every crop at once: the beds read as a
// mixed garden, not a monoculture.
const PLAN = [
  'sunpea', 'ember', 'moon', 'star',
  'gold', 'frost', 'sunpea', 'ember',
  'moon', 'star', 'gold', 'frost',
  'sunpea', 'ember', 'moon', 'star',
  'gold', 'frost', 'sunpea', 'ember',
  'moon', 'star', 'gold', 'frost',
];

/** One day of tending: sell yesterday's basket, weed, harvest, replant, water, then end the day. */
function tendDay(state, rand, planIndex, leaveMature) {
  // Selling each morning keeps the economy turning: harvests pay for
  // tomorrow's seeds, so the beds stay full. The last day of a scene
  // skips the sale so the basket is still full for the screenshot.
  if (!leaveMature) sellBasket(state);
  // Keep compost in stock: harvests spend the soil, and a plot with
  // spent soil cannot be replanted until it is composted.
  while (state.compost < 3 && state.coins >= COMPOST_PRICE) buyCompost(state);
  let slot = 0;
  for (let bed = 0; bed < 4; bed += 1) {
    for (let plot = 0; plot < 6; plot += 1) {
      const p = state.beds[bed].plots[plot];
      const r = plotRect(bed, plot);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      if (p.weed) pullWeedAt(state, bed, plot, cx, cy);
      if (p.crop && p.growth >= p.crop.days && !leaveMature) {
        harvestAt(state, bed, plot, cx, cy);
      }
      if (!p.crop && !p.weed) {
        if (p.fertility < 1) compostAt(state, bed, plot, cx, cy);
        const cropId = PLAN[(planIndex + slot) % PLAN.length];
        if (state.seeds[cropId] < 1) buySeed(state, cropId);
        plantAt(state, bed, plot, cropId, cx, cy);
      }
      if (p.crop && p.moisture < 2) waterAt(state, bed, plot, cx, cy);
      slot += 1;
    }
  }
  endDay(state, rand);
}

/** Clear transient effects so the shot is clean. */
function tidy(state) {
  if (state.seasonSummary) dismissSummary(state);
  state.floaters = [];
  state.particles = [];
  state.toast = null;
  state.time = 2.5;
  state.endDayFlash = 0;
  state.seasonBanner = 0;
  // Make sure the seed pouch reads as stocked: buy what the purse allows.
  for (const crop of CROPS) {
    while (state.seeds[crop.id] < 2 && state.coins >= crop.seedPrice) buySeed(state, crop.id);
  }
}

/**
 * Set `state` to the named scene and return the screen to draw.
 * Any unknown name is the cover scene.
 */
export function stageShot(name, state, rand) {
  const fresh = newGame();
  Object.assign(state, fresh);
  state.coins = 300;
  state.selectedTool = 'can';

  if (name === 'plant') {
    // Spring day 1: plant a dozen seeds, grow one day so sprouts show,
    // then plant a few more fresh seeds for stage contrast.
    tendDay(state, rand, 0, false);
    for (let i = 0; i < 6; i += 1) {
      const bed = Math.floor(i / 3);
      const plot = (i % 3) * 2;
      const p = state.beds[bed].plots[plot];
      if (!p.crop && !p.weed) {
        const cropId = PLAN[i];
        if (state.seeds[cropId] < 1) buySeed(state, cropId);
        const r = plotRect(bed, plot);
        plantAt(state, bed, plot, cropId, r.x + r.w / 2, r.y + r.h / 2);
      }
    }
    state.selectedTool = 'seed:sunpea';
    tidy(state);
    return;
  }

  if (name === 'harvest') {
    // Twelve summer days of tending, then one morning where the ripe
    // crops are left standing: a garden full of ★ READY ★ plants.
    for (let d = 0; d < 11; d += 1) tendDay(state, rand, d * 3, false);
    tendDay(state, rand, 33, true);
    state.selectedTool = 'harvest';
    tidy(state);
    return;
  }

  if (name === 'winter') {
    // Play through spring, summer and autumn, then two winter days with
    // Frostmint in the ground: pale grass, mint sprigs, a full basket.
    for (let d = 0; d < 21; d += 1) tendDay(state, rand, d * 3, false);
    for (let d = 0; d < 2; d += 1) tendDay(state, rand, 63 + d * 3, false);
    state.selectedTool = 'can';
    tidy(state);
    return;
  }

  // Cover: nine days into summer, beds dense with crops at every stage.
  for (let d = 0; d < 8; d += 1) tendDay(state, rand, d * 3, false);
  tendDay(state, rand, 24, true);
  // A few fresh seeds for stage-0 contrast among the mature plants.
  for (let i = 0; i < 3; i += 1) {
    const bed = i;
    const plot = 5;
    const p = state.beds[bed].plots[plot];
    if (!p.crop && !p.weed) {
      const cropId = PLAN[i + 2];
      if (state.seeds[cropId] < 1) buySeed(state, cropId);
      const r = plotRect(bed, plot);
      plantAt(state, bed, plot, cropId, r.x + r.w / 2, r.y + r.h / 2);
      waterAt(state, bed, plot, r.x + r.w / 2, r.y + r.h / 2);
    }
  }
  state.selectedTool = 'can';
  tidy(state);
}

/** The shot names the game supports, in dossier order. */
export const SHOT_NAMES = ['cover', 'plant', 'harvest', 'winter'];
