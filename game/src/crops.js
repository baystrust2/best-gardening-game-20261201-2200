// Crop and season tables for Sunpatch Garden (game/src/crops.js).
// The whole economy lives here: every crop pays off on its own schedule,
// and every season rewards different crops, so planting now is always a
// real choice against what the season will pay for later.

// A crop: id, display name, days to mature, seed price, base sell price,
// the season that doubles its sell price, whether it keeps growing in
// winter, and the colours its plant is drawn with.
export const CROPS = [
  {
    id: 'sunpea', name: 'Sunpea', days: 2, seedPrice: 3, sellPrice: 8,
    starSeason: 'spring', winterHardy: false,
    leaf: '#4da53a', fruit: '#8fd14f', flower: '#ffe066',
  },
  {
    id: 'ember', name: 'Ember Tomato', days: 3, seedPrice: 6, sellPrice: 16,
    starSeason: 'summer', winterHardy: false,
    leaf: '#3e8f33', fruit: '#e8442e', flower: '#ffd23e',
  },
  {
    id: 'frost', name: 'Frostmint', days: 3, seedPrice: 7, sellPrice: 18,
    starSeason: 'winter', winterHardy: true,
    leaf: '#2e9e8a', fruit: '#7fe3d0', flower: '#dff7f1',
  },
  {
    id: 'moon', name: 'Mooncarrot', days: 4, seedPrice: 8, sellPrice: 22,
    starSeason: 'autumn', winterHardy: false,
    leaf: '#4a9e3f', fruit: '#ff8c2e', flower: '#fff3c4',
  },
  {
    id: 'star', name: 'Starberry', days: 5, seedPrice: 12, sellPrice: 34,
    starSeason: 'summer', winterHardy: false,
    leaf: '#5a3fa0', fruit: '#7b5cff', flower: '#ffb3e6',
  },
  {
    id: 'gold', name: 'Goldpumpkin', days: 6, seedPrice: 18, sellPrice: 55,
    starSeason: 'autumn', winterHardy: false,
    leaf: '#3f8f2f', fruit: '#ffb020', flower: '#ffe9a8',
  },
];

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) || null;
}

// Seasons in order: 7 days each, a star crop or two, a goal in coins
// earned from selling during the season, and the palette the garden
// wears while it lasts.
export const SEASONS = [
  {
    id: 'spring', name: 'Spring', days: 7, goal: 60,
    grass: '#7ec850', soil: '#8a5a33', sky: '#bfe8a8',
    starCrops: ['sunpea'], blurb: 'Sunpeas pay double',
  },
  {
    id: 'summer', name: 'Summer', days: 7, goal: 130,
    grass: '#5fb53e', soil: '#7d4f2a', sky: '#ffe9a8',
    starCrops: ['ember', 'star'], blurb: 'Tomatoes & Starberries pay double',
  },
  {
    id: 'autumn', name: 'Autumn', days: 7, goal: 220,
    grass: '#c98a3d', soil: '#6e4526', sky: '#f7c98b',
    starCrops: ['moon', 'gold'], blurb: 'Carrots & Pumpkins pay double',
  },
  {
    id: 'winter', name: 'Winter', days: 7, goal: 160,
    grass: '#cfe3e8', soil: '#5d4630', sky: '#dfeef5',
    starCrops: ['frost'], blurb: 'Frostmint pays double; other crops grow half speed',
  },
];

export function seasonById(id) {
  return SEASONS.find((season) => season.id === id) || SEASONS[0];
}

/** Sell price of a crop in a season (star crops pay double). */
export function sellPrice(crop, seasonId) {
  return crop.sellPrice * (crop.starSeason === seasonId ? 2 : 1);
}

/** Growth per watered day: winter halves every crop that is not hardy. */
export function growthPerDay(crop, seasonId) {
  if (seasonId === 'winter' && !crop.winterHardy) return 0.5;
  return 1;
}
