// Game state for Sunpatch Garden (game/src/state.js).
// One plain object holds the whole garden: beds of plots, inventories,
// the day/season clock, coins and the season goal. Nothing here draws;
// simulation.js changes it, render.js reads it.

import { CROPS, SEASONS } from './crops.js';

export const BED_COUNT = 4;
export const PLOTS_PER_BED = 6;
export const DAYS_PER_SEASON = 7;
export const COMPOST_PRICE = 4;
export const MAX_MOISTURE = 2;
export const MAX_FERTILITY = 3;

/** One plot: what grows in it, how wet and how rich its soil is. */
export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 1, fertility: MAX_FERTILITY, weed: false, thirsty: false };
}

/** A fresh game: 4 beds, a starter purse and a few seeds. */
export function newGame() {
  const beds = [];
  for (let b = 0; b < BED_COUNT; b += 1) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p += 1) plots.push(emptyPlot());
    beds.push({ name: ['North Bed', 'East Bed', 'South Bed', 'West Bed'][b], plots });
  }
  return {
    day: 1, // day inside the season, 1..7
    seasonIndex: 0, // index into SEASONS
    absoluteDay: 1,
    coins: 30,
    score: 0,
    seeds: { sunpea: 2, ember: 1, moon: 1, frost: 0, star: 0, gold: 0 },
    basket: { sunpea: 0, ember: 0, moon: 0, frost: 0, star: 0, gold: 0 },
    compost: 2,
    earnedThisSeason: 0,
    seasonsCompleted: 0,
    seasonSummary: null, // { met, earned, goal, bonus } shown at season end
    selectedTool: 'can', // 'can' | 'harvest' | 'compost' | 'seed:<id>'
    beds,
    floaters: [], // { x, y, text, color, life }
    particles: [], // { x, y, vx, vy, color, life, size }
    toast: null, // { text, life }
    muted: false,
    time: 0, // seconds since boot, drives idle animation
    endDayFlash: 0, // 0..1 day-change overlay
    seasonBanner: 0, // 0..1 season-change banner
  };
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex];
}

/** How many plots currently hold a crop. */
export function plantedCount(state) {
  let n = 0;
  for (const bed of state.beds) {
    for (const plot of bed.plots) if (plot.crop) n += 1;
  }
  return n;
}

/** How many crops are fully grown and ready to pick. */
export function matureCount(state) {
  let n = 0;
  for (const bed of state.beds) {
    for (const plot of bed.plots) {
      if (plot.crop && plot.growth >= plot.crop.days) n += 1;
    }
  }
  return n;
}

/** Total seeds held across all kinds. */
export function seedTotal(state) {
  return Object.values(state.seeds).reduce((sum, n) => sum + n, 0);
}

/** Total harvested crops waiting in the basket. */
export function basketTotal(state) {
  return Object.values(state.basket).reduce((sum, n) => sum + n, 0);
}

/** Coins the basket would bring if sold now. */
export function basketValue(state) {
  const season = seasonOf(state);
  let value = 0;
  for (const crop of CROPS) {
    value += state.basket[crop.id] * (crop.sellPrice * (crop.starSeason === season.id ? 2 : 1));
  }
  return value;
}
