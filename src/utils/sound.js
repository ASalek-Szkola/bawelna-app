// Small synthesized sound effects. No audio files: each sound is a couple of
// oscillator notes, so it costs nothing to download.

let ctx = null;
let master = null;
let enabled = true;

function audio() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
  }
  // Browsers start the context suspended until the page has had a click or key press.
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, { start = 0, duration = 0.08, type = 'sine', volume = 0.5, slideTo = null } = {}) {
  const ac = audio();
  if (!ac || ac.state !== 'running') return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

const SOUNDS = {
  shot: () => tone(880, { duration: 0.04, type: 'triangle', volume: 0.12, slideTo: 600 }),
  kill: () => tone(1250, { duration: 0.07, type: 'square', volume: 0.08 }),
  escape: () => tone(160, { duration: 0.25, type: 'sawtooth', volume: 0.25, slideTo: 80 }),
  place: () => tone(420, { duration: 0.09, type: 'triangle', volume: 0.35, slideTo: 300 }),
  waveStart: () => {
    tone(392, { duration: 0.12, type: 'triangle', volume: 0.3 });
    tone(523, { start: 0.12, duration: 0.18, type: 'triangle', volume: 0.3 });
  },
  waveClear: () => {
    tone(523, { duration: 0.12, type: 'triangle', volume: 0.3 });
    tone(659, { start: 0.1, duration: 0.12, type: 'triangle', volume: 0.3 });
    tone(784, { start: 0.2, duration: 0.25, type: 'triangle', volume: 0.3 });
  },
  correct: () => {
    tone(660, { duration: 0.1, volume: 0.35 });
    tone(990, { start: 0.1, duration: 0.2, volume: 0.35 });
  },
  wrong: () => tone(220, { duration: 0.3, type: 'square', volume: 0.15, slideTo: 150 }),
  gameOver: () => {
    tone(392, { duration: 0.2, type: 'triangle', volume: 0.3 });
    tone(311, { start: 0.2, duration: 0.2, type: 'triangle', volume: 0.3 });
    tone(262, { start: 0.4, duration: 0.45, type: 'triangle', volume: 0.3 });
  },
};

export function setSoundEnabled(value) {
  enabled = !!value;
}

/** Plays a named sound unless sound is off. Unknown names are ignored. */
export function playSound(name) {
  if (enabled) SOUNDS[name]?.();
}

/** Wakes the audio context; call from a click so later sounds are allowed to play. */
export function unlockAudio() {
  if (enabled) audio();
}
