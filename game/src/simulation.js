// Rules of Sunpatch Garden (game/src/simulation.js).
// Every action a player or the screenshot autopilot takes goes through
// here, so the staged screenshots play the real game, not a mock-up.

import { cropById, growthPerDay, sellPrice } from './crops.js';
import {
  COMPOST_PRICE, MAX_FERTILITY, MAX_MOISTURE, DAYS_PER_SEASON,
  seasonOf,
} from './state.js';

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1 });
}

function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 90;
    state.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      color, life: 0.7 + Math.random() * 0.4, size: 3 + Math.random() * 4,
    });
  }
}

function toast(state, text) {
  state.toast = { text, life: 2.2 };
}

/** Plant a seed in a plot. Returns true when it worked. */
export function plantAt(state, bedIndex, plotIndex, cropId, x, y) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  const crop = cropById(cropId);
  if (!crop || !plot || plot.crop || plot.weed) return false;
  if (plot.fertility < 1) { toast(state, 'Soil is spent — compost it first'); return false; }
  if (state.seeds[cropId] < 1) { toast(state, `No ${crop.name} seeds — buy some`); return false; }
  state.seeds[cropId] -= 1;
  plot.crop = crop;
  plot.growth = 0;
  plot.thirsty = false;
  burst(state, x, y, '#8a5a33', 8);
  addFloater(state, x, y - 10, crop.name, '#ffffff');
  return true;
}

/** Water a plot with the can. Returns true when it worked. */
export function waterAt(state, bedIndex, plotIndex, x, y) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  if (!plot) return false;
  if (plot.moisture >= MAX_MOISTURE) { toast(state, 'Already soaked'); return false; }
  plot.moisture = MAX_MOISTURE;
  plot.thirsty = false;
  burst(state, x, y, '#4db2ff', 10);
  addFloater(state, x, y - 10, '+water', '#7fd4ff');
  return true;
}

/** Harvest a mature crop into the basket. Returns true when it worked. */
export function harvestAt(state, bedIndex, plotIndex, x, y) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  if (!plot || !plot.crop || plot.growth < plot.crop.days) return false;
  const crop = plot.crop;
  state.basket[crop.id] += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.fertility = Math.max(0, plot.fertility - 1);
  burst(state, x, y, crop.fruit, 14);
  addFloater(state, x, y - 10, `+1 ${crop.name}`, '#ffe066');
  return true;
}

/** Pull a weed out of a plot. Returns true when it worked. */
export function pullWeedAt(state, bedIndex, plotIndex, x, y) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  burst(state, x, y, '#6aa84f', 8);
  addFloater(state, x, y - 10, 'Weed pulled', '#c8f7a5');
  return true;
}

/** Spread compost on a plot: restores fertility. Returns true when it worked. */
export function compostAt(state, bedIndex, plotIndex, x, y) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  if (!plot) return false;
  if (state.compost < 1) { toast(state, 'No compost — buy some (4 coins)'); return false; }
  if (plot.fertility >= MAX_FERTILITY) { toast(state, 'Soil is already rich'); return false; }
  state.compost -= 1;
  plot.fertility = Math.min(MAX_FERTILITY, plot.fertility + 2);
  burst(state, x, y, '#a9713f', 10);
  addFloater(state, x, y - 10, '+soil', '#e8c39a');
  return true;
}

/** Buy one seed of a crop. Returns true when it worked. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedPrice) { toast(state, `Need ${crop.seedPrice} coins for ${crop.name}`); return false; }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  return true;
}

/** Buy one bag of compost. Returns true when it worked. */
export function buyCompost(state) {
  if (state.coins < COMPOST_PRICE) { toast(state, `Need ${COMPOST_PRICE} coins for compost`); return false; }
  state.coins -= COMPOST_PRICE;
  state.compost += 1;
  return true;
}

/** Sell everything in the harvest basket at today's prices. */
export function sellBasket(state) {
  const season = seasonOf(state);
  let earned = 0;
  let count = 0;
  for (const id of Object.keys(state.basket)) {
    const crop = cropById(id);
    const n = state.basket[id];
    if (n > 0) {
      earned += n * sellPrice(crop, season.id);
      count += n;
      state.basket[id] = 0;
    }
  }
  if (count === 0) { toast(state, 'Basket is empty — harvest something first'); return 0; }
  state.coins += earned;
  state.score += earned;
  state.earnedThisSeason += earned;
  toast(state, `Sold ${count} crops for ${earned} coins`);
  return earned;
}

/**
 * End the day: watered crops grow (winter halves all but Frostmint),
 * moisture dries by one, weeds may sprout, and day 7 rolls the season.
 * `rand` is the seeded generator so replays are identical.
 */
export function endDay(state, rand) {
  const season = seasonOf(state);
  for (const bed of state.beds) {
    for (const plot of bed.plots) {
      if (plot.crop) {
        if (plot.moisture >= 1) {
          plot.growth = Math.min(plot.crop.days, plot.growth + growthPerDay(plot.crop, season.id));
          plot.moisture -= 1;
          plot.thirsty = false;
        } else {
          plot.thirsty = true;
        }
      } else if (!plot.weed && rand() < 0.06) {
        plot.weed = true;
      }
    }
  }
  state.endDayFlash = 1;
  state.day += 1;
  state.absoluteDay += 1;
  if (state.day > DAYS_PER_SEASON) {
    const met = state.earnedThisSeason >= season.goal;
    const bonus = met ? 25 : 0;
    state.coins += bonus;
    state.score += bonus + (met ? 50 : 0);
    if (met) state.seasonsCompleted += 1;
    state.seasonSummary = { met, earned: state.earnedThisSeason, goal: season.goal, bonus, season: season.name };
    state.seasonIndex = (state.seasonIndex + 1) % 4;
    state.day = 1;
    state.earnedThisSeason = 0;
    state.seasonBanner = 1;
  }
  // Expire floaters a little faster overnight.
  state.floaters = state.floaters.filter((f) => f.life > 0.2);
  return state.seasonSummary;
}

/** Dismiss the season summary overlay and start the new season. */
export function dismissSummary(state) {
  state.seasonSummary = null;
}
