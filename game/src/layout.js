// Layout geometry for Sunpatch Garden (game/src/layout.js).
// One source of truth for where everything sits, so the renderer and
// the input hit-tests can never disagree about a plot's position.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 60 };

// Garden: 2 x 2 beds.
export const BED_W = 440;
export const BED_H = 270;
export const BED_ORIGINS = [
  { x: 16, y: 72 },
  { x: 476, y: 72 },
  { x: 16, y: 362 },
  { x: 476, y: 362 },
];
export const BED_NAMES = ['North Bed', 'East Bed', 'South Bed', 'West Bed'];

// Plots inside a bed: 3 columns x 2 rows.
export const PLOT_W = 128;
export const PLOT_H = 104;
export const PLOT_GAP_X = 16;
export const PLOT_GAP_Y = 16;
export const PLOT_OFFSET_X = 12;
export const PLOT_OFFSET_Y = 34;

export function plotRect(bedIndex, plotIndex) {
  const origin = BED_ORIGINS[bedIndex];
  const col = plotIndex % 3;
  const row = Math.floor(plotIndex / 3);
  return {
    x: origin.x + PLOT_OFFSET_X + col * (PLOT_W + PLOT_GAP_X),
    y: origin.y + PLOT_OFFSET_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** Which plot (if any) a view point falls in: { bed, plot } or null. */
export function plotAt(px, py) {
  for (let bed = 0; bed < 4; bed += 1) {
    for (let plot = 0; plot < 6; plot += 1) {
      const r = plotRect(bed, plot);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return { bed, plot };
    }
  }
  return null;
}

// Right panel: seeds, tools, basket, buttons.
export const PANEL = { x: 932, y: 72, w: 332, h: 560 };
export const SEED_ROW_H = 44;
export const SEED_ROWS_Y = 100;
export const TOOL_BUTTONS = [
  { id: 'can', label: 'Watering Can', key: 'W' },
  { id: 'harvest', label: 'Harvest Hand', key: 'H' },
  { id: 'compost', label: 'Compost', key: 'C' },
];
export const TOOL_ROW = { x: 944, y: 398, w: 104, h: 50, gap: 4 };
export const SELL_BUTTON = { x: 944, y: 546, w: 308, h: 38 };
export const END_DAY_BUTTON = { x: 944, y: 590, w: 308, h: 42 };
export const BUY_COMPOST_BUTTON = { x: 944, y: 506, w: 308, h: 32 };

// Season calendar strip along the bottom.
export const CALENDAR = { x: 16, y: 644, w: 1248, h: 144 };
export const CAL_CELL_W = CALENDAR.w / 28;
export const CAL_CELL_H = 56;
export const CAL_CELLS_Y = 700;

// Season summary modal.
export const MODAL = { x: 390, y: 220, w: 500, h: 300 };
export const MODAL_BUTTON = { x: 540, y: 440, w: 200, h: 44 };

// Help overlay.
export const HELP_MODAL = { x: 290, y: 140, w: 700, h: 480 };

export function inRect(rect, px, py) {
  return px >= rect.x && px < rect.x + rect.w && py >= rect.y && py < rect.y + rect.h;
}
