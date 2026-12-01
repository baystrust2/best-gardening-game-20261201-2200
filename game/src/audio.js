// Tiny sound effects for Sunpatch Garden (game/src/audio.js).
// Short WebAudio blips, generated at run time — no sound files, no
// network. Created lazily on the first user gesture, as browsers require.

let audioCtx = null;

function ctx() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  return audioCtx;
}

function blip(freq, dur, type, gain) {
  const ac = ctx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain || 0.08, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

/** Play the named effect unless the game is muted. */
export function playSound(state, name) {
  if (state.muted) return;
  if (name === 'plant') { blip(520, 0.09, 'triangle', 0.07); }
  else if (name === 'water') { blip(880, 0.12, 'sine', 0.06); setTimeout(() => blip(660, 0.1, 'sine', 0.05), 70); }
  else if (name === 'harvest') { blip(660, 0.08, 'triangle', 0.08); setTimeout(() => blip(990, 0.12, 'triangle', 0.08), 80); }
  else if (name === 'coin') { blip(1320, 0.1, 'square', 0.04); setTimeout(() => blip(1760, 0.14, 'square', 0.04), 90); }
  else if (name === 'pull') { blip(300, 0.08, 'sawtooth', 0.05); }
  else if (name === 'day') { blip(440, 0.12, 'sine', 0.06); setTimeout(() => blip(587, 0.12, 'sine', 0.06), 110); setTimeout(() => blip(880, 0.16, 'sine', 0.06), 220); }
  else if (name === 'click') { blip(700, 0.05, 'sine', 0.05); }
}
