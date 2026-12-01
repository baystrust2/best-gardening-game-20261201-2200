// Boot and game loop for Sunpatch Garden (game/src/main.js).
// Wires the canvas, the seeded random generator, input and the staged
// screenshot scenes (?shot=cover|plant|harvest|winter&seed=N) together.

import { mulberry32 } from './rng.js';
import { newGame } from './state.js';
import { render, updateFx } from './render.js';
import { handleClick, handleKey } from './input.js';
import { stageShot } from './shots.js';
import { playSound } from './audio.js';
import { VIEW_H, VIEW_W } from './layout.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const rand = mulberry32(seed);

const state = newGame();
state.showHelp = false;
const shot = params.get('shot');
if (shot) stageShot(shot, state, rand);

let mouse = null;

function toView(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  mouse = toView(event.clientX, event.clientY);
});
canvas.addEventListener('pointerleave', () => {
  mouse = null;
});
canvas.addEventListener('pointerdown', (event) => {
  const pos = toView(event.clientX, event.clientY);
  mouse = pos;
  handleClick(state, rand, pos.x, pos.y, (name) => playSound(state, name));
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  if (event.key.toLowerCase() === 'r' && !state.seasonSummary) {
    const fresh = newGame();
    Object.assign(state, fresh);
    state.showHelp = false;
    return;
  }
  handleKey(state, rand, event.key, (name) => playSound(state, name));
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  updateFx(state, dt);
  render(ctx, state, mouse, state.showHelp);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for play-testing and screenshots: the driver can read and
// drive the live game (click plots, end days, read the state).
window.__sunpatch = { state, handleClick, handleKey, rand };
