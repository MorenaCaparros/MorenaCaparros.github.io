// Sonidos sencillos con WebAudio (no hacen falta archivos).
import { settings } from '../settings.js';

let ctx = null;

export function getCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Algunos navegadores bloquean el sonido hasta el primer toque.
export function unlockAudio() { getCtx(); }

function tone(freq, dur, type = 'square', vol = 0.07, slide = 0, delay = 0) {
  if (!settings.sound) return;
  const a = getCtx(); if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.1, delay = 0) {
  if (!settings.sound) return;
  const a = getCtx(); if (!a) return;
  const t0 = a.currentTime + delay;
  const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), g = a.createGain();
  s.buffer = buf; g.gain.value = vol;
  s.connect(g).connect(a.destination);
  s.start(t0);
}

// ruido filtrado que barre de una frecuencia a otra (viento, soplido)
function sweep(dur, vol, f0, f1, delay = 0) {
  if (!settings.sound) return;
  const a = getCtx(); if (!a) return;
  const t0 = a.currentTime + delay;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.Q.value = 2.2;
  f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f).connect(g).connect(a.destination);
  s.start(t0);
}

export const sfx = {
  click() { tone(620, 0.05, 'square', 0.05); },
  jump() { tone(340, 0.14, 'triangle', 0.08, 260); },
  swoosh() { noise(0.12, 0.06); },
  hit() { noise(0.08, 0.1); tone(170, 0.09, 'square', 0.06, -90); },
  block() { tone(760, 0.07, 'square', 0.06); tone(520, 0.09, 'square', 0.05, 0, 0.05); },
  perfect() { tone(880, 0.08, 'triangle', 0.08); tone(1320, 0.1, 'triangle', 0.08, 0, 0.06); tone(1760, 0.18, 'triangle', 0.07, 0, 0.12); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.08, -140); noise(0.1, 0.06); },
  call() { tone(520, 0.1, 'triangle', 0.07); tone(780, 0.16, 'triangle', 0.07, 0, 0.09); },
  heal() { tone(660, 0.08, 'triangle', 0.06); tone(990, 0.12, 'triangle', 0.06, 0, 0.07); },
  roar() { tone(95, 0.7, 'sawtooth', 0.1, -35); noise(0.55, 0.09); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, 0, i * 0.13)); },
  lose() { [330, 262, 196].forEach((f, i) => tone(f, 0.26, 'sawtooth', 0.06, 0, i * 0.2)); },
  blip() { tone(900 + Math.random() * 200, 0.025, 'square', 0.025); },
  star() { tone(1040, 0.12, 'triangle', 0.07); },
  land() { noise(0.05, 0.04); tone(110, 0.08, 'square', 0.05, -40); },
  // paso de armadura: golpe grave + "clank" metálico (cada paso un poco distinto)
  step() {
    const k = Math.random();
    tone(95 + k * 20, 0.07, 'square', 0.06, -35);
    tone(1500 + k * 500, 0.05, 'triangle', 0.035, -700, 0.01);
    noise(0.04, 0.05);
  },
  // choque contra la armadura: metal grave y brillante
  clang() { tone(210, 0.16, 'square', 0.07, -60); tone(1250, 0.2, 'triangle', 0.07, -300); tone(1890, 0.12, 'triangle', 0.045, -500, 0.02); noise(0.06, 0.08); },
  // Edric cruzando la pantalla: sube y baja como el viento
  wind() { sweep(1.1, 0.16, 350, 1700); sweep(0.9, 0.09, 1900, 450, 0.45); },
  dash() { sweep(0.3, 0.12, 300, 900); tone(80, 0.18, 'sawtooth', 0.07, -30); },
  slam() { tone(70, 0.45, 'sawtooth', 0.12, -40); tone(130, 0.3, 'square', 0.08, -80); noise(0.4, 0.14); tone(1400, 0.1, 'triangle', 0.05, -900, 0.02); },
  rage() { [330, 440, 587, 880].forEach((f, i) => tone(f, 0.16, 'sawtooth', 0.06, 0, i * 0.07)); },
  // un aliado vuelve a estar listo
  ready() { tone(784, 0.09, 'triangle', 0.07); tone(1175, 0.16, 'triangle', 0.07, 0, 0.08); },
};
