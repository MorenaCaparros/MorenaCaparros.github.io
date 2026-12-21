// Música generada por código: una canción distinta por mundo (melodía, acordes, bajo, batería y tempo propios).
// Cada canción dura 8 compases: 4 de frase A y 4 de frase B, con 4 acordes que se repiten.
import { getCtx } from './audio.js';
import { settings } from '../settings.js';

const PENT_MAJ = [0, 2, 4, 7, 9];
const PENT_MIN = [0, 3, 5, 7, 10];
const CHORD = { M: [0, 4, 7], m: [0, 3, 7] };

// Melodías: cada carácter es una semicorchea. Dígito = nota de la escala pentatónica (0 = tónica, 5 = una octava arriba),
// "." = silencio, "-" = alarga la nota anterior. 4 compases de 16 caracteres por frase.
const bars = (...b) => b.join('');

const SONGS = {
  // Portada / mapa: heroica y alegre
  menu: {
    bpm: 112, root: 60, scale: PENT_MAJ, lead: 'square', leadVol: 0.045, pad: 'triangle',
    prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']],
    bass: 'x.x.o.x.x.x.o.x.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
    A: bars('5.3.4.3.2.3.1.0.', '1.2.3.2.1.0.1.2.', '3.4.5.4.3.2.3.4.', '4.3.2.3.4.-.-.-.'),
    B: bars('5.5.7.5.4.3.4.5.', '3.3.5.3.2.1.2.3.', '4.4.6.4.3.2.3.4.', '5.4.3.2.1.-.0.-.'),
  },
  // Ep. 1 Bosque: saltarina
  forest: {
    bpm: 124, root: 55, scale: PENT_MAJ, lead: 'triangle', leadVol: 0.06, pad: 'sine',
    prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']],
    bass: 'x...o...x...o.x.', kick: 'x.....x.x.......', snare: '....x.......x...', hat: '..x...x...x...x.',
    A: bars('3.3.5.3.2.3.0.2.', '4.4.5.4.2.4.1.2.', '5.4.3.4.5.4.3.2.', '3.2.1.2.3.-.2.-.'),
    B: bars('5.5.7.5.4.5.3.4.', '6.6.7.6.4.6.3.4.', '7.6.5.6.7.6.5.4.', '5.4.3.4.5.-.3.-.'),
  },
  // Ep. 2 Colinas: soleada y rápida
  hills: {
    bpm: 136, root: 62, scale: PENT_MAJ, lead: 'square', leadVol: 0.04, pad: 'triangle',
    prog: [[0, 'M'], [7, 'M'], [11, 'm'], [5, 'M']],
    bass: 'x.o.x.o.x.o.x.o.', kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'xxx.xxx.xxx.xxx.',
    A: bars('5.5.3.5.7.5.3.5.', '4.4.2.4.6.4.2.4.', '3.3.1.3.5.3.1.3.', '2.2.0.2.4.2.0.-.'),
    B: bars('7.7.5.7.8.7.5.7.', '6.6.4.6.7.6.4.6.', '5.5.3.5.6.5.3.5.', '4.2.3.4.5.-.3.-.'),
  },
  // Ep. 3 Montañas: épica y lenta
  mountain: {
    bpm: 92, root: 52, scale: PENT_MIN, lead: 'sawtooth', leadVol: 0.028, pad: 'triangle',
    prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']],
    bass: 'x.......x.o.....', kick: 'x.......x.x.....', snare: '........x.......', hat: 'x.x.x.x.x.x.x.x.',
    A: bars('5---4---3---4---', '3---2---1---2---', '5---4-------3---', '2---1---0-------'),
    B: bars('7---6---5---6---', '5---4---3---4---', '7---6-------5---', '4---3---2-------'),
  },
  // Ep. 4 Cueva: misteriosa, con campanitas
  cave: {
    bpm: 84, root: 50, scale: PENT_MIN, lead: 'sine', leadVol: 0.07, leadOct: 12, pad: 'sine',
    prog: [[0, 'm'], [8, 'M'], [5, 'm'], [7, 'm']],
    bass: 'x.......o.......', kick: 'x.......x.......', snare: '................', hat: '....x.......x...',
    A: bars('5.......3...4...', '2.......1.......', '4.......3...5...', '3.......0.......'),
    B: bars('7.......5...6...', '4.......3.......', '6.......5...7...', '5.......2.......'),
  },
  // Ep. 5 Guarida de Nykus (jefe): intensa
  lair: {
    bpm: 142, root: 57, scale: PENT_MIN, lead: 'sawtooth', leadVol: 0.036, pad: 'sawtooth',
    prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']],
    bass: 'xxoxxxoxxxoxxxox', kick: 'x..xx..xx..xx..x', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx',
    A: bars('5.5.5.7.5.4.3.4.', '5.5.5.8.5.4.3.4.', '7.7.7.5.4.3.4.5.', '4.4.3.4.5.-.4.-.'),
    B: bars('5.575.4.3.575.4.', '5.578.7.5.578.7.', '7.797.5.4.575.4.', '4.434.5.4.3.4.-.'),
  },
};

let master = null, noiseBuf = null, timer = null, nextT = 0, step = 0, song = null, name = null, intensity = 0;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function ctx() {
  const a = getCtx();
  if (!a) return null;
  if (!master) { master = a.createGain(); master.connect(a.destination); }
  master.gain.value = settings.music ? 0.9 : 0;
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return a;
}

function note(a, freq, t, dur, type, vol, attack = 0.012) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.03));
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.06);
}

function kick(a, t, v = 0.2) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.2);
}

function noiseHit(a, t, dur, vol, hp, bp) {
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  s.buffer = noiseBuf; s.loop = true;
  f.type = bp ? 'bandpass' : 'highpass'; f.frequency.value = bp || hp || 6000;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

function tick() {
  const a = ctx();
  if (!a || !song) return;
  if (!settings.music) { nextT = a.currentTime + 0.1; return; }
  const S = song, stepLen = 60 / (S.bpm * (1 + intensity * 0.1)) / 4;
  if (nextT < a.currentTime) nextT = a.currentTime + 0.05;
  while (nextT < a.currentTime + 0.35) {
    const bar = Math.floor(step / 16) % 8, s = step % 16, inProg = bar % 4;
    const [off, q] = S.prog[inProg];
    const phrase = bar < 4 ? S.A : S.B;
    const t = nextT;
    // acorde largo de fondo (al empezar cada compás)
    if (s === 0) for (const c of CHORD[q]) note(a, midi(S.root + off - 12 + c), t, stepLen * 15, S.pad, 0.016, 0.08);
    // bajo
    const b = S.bass[s];
    if (b !== '.') note(a, midi(S.root + off - 24 + (b === 'o' ? 7 : 0)), t, stepLen * 1.8, 'triangle', 0.1, 0.006);
    // batería
    if (S.kick[s] === 'x') kick(a, t);
    if (S.snare[s] === 'x') { noiseHit(a, t, 0.14, 0.09, 0, 1800); note(a, 190, t, 0.06, 'triangle', 0.05, 0.003); }
    if (S.hat[s] === 'x') noiseHit(a, t, 0.04, 0.035, 7500);
    if (intensity > 0.5 && s % 2 === 1) noiseHit(a, t, 0.03, 0.02, 8500);
    // melodía
    const ch = phrase[inProg * 16 + s];
    if (ch && ch !== '.' && ch !== '-') {
      let len = 1;
      while (phrase[inProg * 16 + s + len] === '-' && s + len < 16) len++;
      const n = parseInt(ch, 10);
      const semi = S.scale[n % 5] + 12 * Math.floor(n / 5);
      note(a, midi(S.root + 12 + (S.leadOct || 0) + semi), t, stepLen * len * 0.95, S.lead, S.leadVol);
      if (intensity > 0.5) note(a, midi(S.root + 12 + (S.leadOct || 0) + semi + 7), t, stepLen * len * 0.7, 'square', S.leadVol * 0.35);
    }
    nextT += stepLen;
    step++;
  }
}

export function startMusic(which) {
  if (name === which && timer) return;
  stopMusic();
  name = which;
  song = SONGS[which] || SONGS.menu;
  step = 0; intensity = 0;
  const a = ctx();
  if (!a) return;
  nextT = a.currentTime + 0.1;
  timer = setInterval(tick, 100);
  tick();
}

export function stopMusic() {
  if (timer) { clearInterval(timer); timer = null; }
  name = null; song = null;
}

// 0 = tranquilo, 1 = jefe furioso
export function setIntensity(v) { intensity = v; }

export function refreshMusic() { if (master) master.gain.value = settings.music ? 0.9 : 0; }
