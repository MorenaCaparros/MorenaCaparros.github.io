// Fondos garabateados a lápiz y pintados con colores vivos.
// Se dibujan UNA vez en una textura que se repite (rápido en celulares).
import { C, rng, wobbleLine, sketchCircle } from './sketch.js';

const TW = 1280, TH = 720;
export const GROUND_Y = 640;

// Colores del cielo de cada tema: [arriba, abajo]
export const SKY = {
  forest: ['#38BDF8', '#D9F99D'],
  hills: ['#FB923C', '#FBCFE8'],
  mountain: ['#6366F1', '#BAE6FD'],
  cave: ['#6D28D9', '#E9D5FF'],
  lair: ['#B91C1C', '#FDBA74'],
};

const GROUND = {
  forest: { top: 0x4ADE80, tuft: 0x15803D, dirt: 0xD6A15E, dirt2: 0xB9803F },
  hills: { top: 0xA3E635, tuft: 0x4D7C0F, dirt: 0xF0B27A, dirt2: 0xD98E4F },
  mountain: { top: 0xF8FAFC, tuft: 0x7DD3FC, dirt: 0xA8B5C8, dirt2: 0x7C8BA3 },
  cave: { top: 0xC4B5FD, tuft: 0x6D28D9, dirt: 0x7C5CC4, dirt2: 0x5B3FA0 },
  lair: { top: 0xFB923C, tuft: 0xB91C1C, dirt: 0x6B4A3A, dirt2: 0x3F2A22 },
};

// Dibuja el mismo garabato en x-1280, x y x+1280 para que la textura se repita sin cortes.
function each(seed, fn) {
  for (const o of [-TW, 0, TW]) fn(o, rng(seed));
}

const D = {
  cloud(g, x, y, s, seed) {
    each(seed, (o) => {
      for (let i = 0; i < 3; i++) {
        sketchCircle(g, x + o + (i - 1) * 34 * s, y + (i === 1 ? -14 * s : 0), (i === 1 ? 30 : 24) * s,
          { lw: 2.5, stroke: 0x7DD3FC, fill: 0xFFFFFF, alpha: 0.95, seed: seed + i, passes: 1 });
      }
    });
  },
  tree(g, x, base, h, seed, tint = 0x4ADE80) {
    each(seed, (o, r) => {
      const X = x + o;
      g.lineStyle(9, 0x92400E, 1);
      wobbleLine(g, X, base, X + (r() - 0.5) * 8, base - h * 0.55, r, 2);
      g.lineStyle(3, C.ink, 0.9);
      wobbleLine(g, X + 5, base, X + 5, base - h * 0.5, r, 2);
      sketchCircle(g, X, base - h * 0.72, h * 0.31, { fill: tint, alpha: 1, seed, lw: 3 });
      sketchCircle(g, X - h * 0.1, base - h * 0.78, h * 0.12, { fill: 0xFFFFFF, alpha: 0.28, stroke: 0xFFFFFF, lw: 1, passes: 1, seed: seed + 1 });
      if (seed % 2) { g.fillStyle(0xEF4444, 1).fillCircle(X + h * 0.12, base - h * 0.68, 6).fillCircle(X - h * 0.08, base - h * 0.6, 6); }
    });
  },
  pine(g, x, base, h, seed) {
    each(seed, (o, r) => {
      const X = x + o, greens = [0x15803D, 0x16A34A, 0x22C55E];
      g.lineStyle(8, 0x92400E, 1).lineBetween(X, base, X, base - h * 0.2);
      for (let i = 0; i < 3; i++) {
        const y0 = base - h * (0.15 + i * 0.25), w = h * (0.34 - i * 0.07);
        g.fillStyle(greens[i], 1).fillTriangle(X - w, y0, X + w, y0, X, y0 - h * 0.34);
        g.fillStyle(0xFFFFFF, 0.9).fillTriangle(X - w * 0.35, y0 - h * 0.22, X + w * 0.35, y0 - h * 0.22, X, y0 - h * 0.34);
        g.lineStyle(3, C.ink, 1);
        wobbleLine(g, X - w, y0, X, y0 - h * 0.34, r, 2); wobbleLine(g, X, y0 - h * 0.34, X + w, y0, r, 2);
        wobbleLine(g, X - w, y0, X + w, y0, r, 2);
      }
    });
  },
  mountain(g, x, base, w, h, seed, col = 0x818CF8, dark = 0x6366F1) {
    each(seed, (o, r) => {
      const X = x + o;
      g.fillStyle(col, 1).fillTriangle(X - w / 2, base, X + w / 2, base, X, base - h);
      g.fillStyle(dark, 1).fillTriangle(X, base - h, X + w / 2, base, X + w * 0.08, base);
      g.fillStyle(0xFFFFFF, 1).fillTriangle(X - w * 0.13, base - h * 0.74, X + w * 0.13, base - h * 0.74, X, base - h);
      g.lineStyle(3, C.ink, 0.9);
      wobbleLine(g, X - w / 2, base, X, base - h, r, 3); wobbleLine(g, X, base - h, X + w / 2, base, r, 3);
    });
  },
  hill(g, x, base, w, h, seed, col = 0x86EFAC) {
    each(seed, (o, r) => {
      const X = x + o;
      g.fillStyle(col, 1);
      g.beginPath(); g.moveTo(X - w / 2, base);
      for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; g.lineTo(X - Math.cos(a) * w / 2, base - Math.sin(a) * h); }
      g.closePath(); g.fillPath();
      g.lineStyle(3, C.ink, 0.8); g.beginPath(); g.moveTo(X - w / 2, base);
      for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; g.lineTo(X - Math.cos(a) * w / 2 + (r() - 0.5) * 2, base - Math.sin(a) * h); }
      g.strokePath();
    });
  },
  rainbow(g, cx, cy) {
    const cols = [0xEF4444, 0xF97316, 0xFACC15, 0x4ADE80, 0x38BDF8, 0xA78BFA];
    cols.forEach((c, i) => {
      g.lineStyle(20, c, 0.55).beginPath().arc(cx, cy, 470 - i * 19, Math.PI, 0, false).strokePath();
    });
  },
  sun(g, x, y, seed) {
    each(seed, (o, r) => {
      g.fillStyle(0xFEF08A, 0.55).fillCircle(x + o, y, 82);
      sketchCircle(g, x + o, y, 48, { fill: 0xFDE047, alpha: 1, seed, lw: 3 });
      g.lineStyle(5, 0xFB923C, 1);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; wobbleLine(g, x + o + Math.cos(a) * 64, y + Math.sin(a) * 64, x + o + Math.cos(a) * 92, y + Math.sin(a) * 92, r, 2); }
    });
  },
  flower(g, x, y, col, s = 1) {
    g.lineStyle(3, 0x15803D, 1).lineBetween(x, y, x, y - 22 * s);
    g.fillStyle(col, 1);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; g.fillCircle(x + Math.cos(a) * 7 * s, y - 24 * s + Math.sin(a) * 7 * s, 5.5 * s); }
    g.fillStyle(0xFDE047, 1).fillCircle(x, y - 24 * s, 4.5 * s);
  },
  stalactite(g, x, w, h, seed, col = 0xC084FC) {
    each(seed, (o, r) => {
      const X = x + o;
      g.fillStyle(col, 1).fillTriangle(X - w / 2, 0, X + w / 2, 0, X, h);
      g.fillStyle(0xFFFFFF, 0.25).fillTriangle(X - w / 2, 0, X, 0, X - w * 0.1, h * 0.6);
      g.lineStyle(3, C.ink, 0.9); wobbleLine(g, X - w / 2, 0, X, h, r, 2); wobbleLine(g, X, h, X + w / 2, 0, r, 2);
    });
  },
  crystal(g, x, base, h, seed, col) {
    each(seed, (o) => {
      const X = x + o;
      g.fillStyle(col, 0.2).fillCircle(X, base - h * 0.5, h * 0.95);
      for (const [dx, s, a] of [[-26, 0.65, -0.25], [0, 1, 0], [28, 0.75, 0.3]]) {
        const hh = h * s, w = 24;
        g.fillStyle(col, 1).fillTriangle(X + dx - w + a * 20, base, X + dx + w + a * 20, base, X + dx + a * hh * 0.6, base - hh);
        g.fillStyle(0xFFFFFF, 0.5).fillTriangle(X + dx - w + a * 20, base, X + dx + a * 20, base, X + dx + a * hh * 0.6, base - hh);
        g.lineStyle(3, C.ink, 0.9).strokeTriangle(X + dx - w + a * 20, base, X + dx + w + a * 20, base, X + dx + a * hh * 0.6, base - hh);
      }
    });
  },
  eyes(g, x, y, seed) {
    each(seed, (o) => {
      for (const dx of [-14, 14]) {
        g.fillStyle(0xFDE047, 0.95).fillCircle(x + o + dx, y, 9);
        g.fillStyle(0x111827, 1).fillCircle(x + o + dx + 1, y, 4);
        g.lineStyle(2, 0x7F1D1D, 1).strokeCircle(x + o + dx, y, 9);
      }
    });
  },
  rock(g, x, base, s, seed, col = 0x94A3B8) {
    each(seed, (o, r) => {
      const X = x + o;
      g.fillStyle(col, 1).fillTriangle(X - s, base, X + s, base, X - s * 0.2, base - s * 1.1);
      g.fillStyle(0xFFFFFF, 0.28).fillTriangle(X - s, base, X - s * 0.2, base, X - s * 0.2, base - s * 1.1);
      g.lineStyle(3, C.ink, 0.9);
      wobbleLine(g, X - s, base, X - s * 0.2, base - s * 1.1, r, 2); wobbleLine(g, X - s * 0.2, base - s * 1.1, X + s, base, r, 2);
    });
  },
  scribble(g, x, y, w, h, seed, color = C.red) {
    each(seed, (o, r) => {
      g.lineStyle(4, color, 0.6);
      g.beginPath(); g.moveTo(x + o, y);
      for (let i = 0; i < 12; i++) g.lineTo(x + o + r() * w, y + r() * h);
      g.strokePath();
    });
  },
  spike(g, x, base, h, seed) {
    each(seed, (o, r) => {
      const X = x + o, tip = X + (r() - 0.5) * 12;
      g.fillStyle(0x450A0A, 1).fillTriangle(X - 16, base, X + 16, base, tip, base - h);
      g.fillStyle(0xF97316, 1).fillTriangle(X - 7, base, X + 7, base, tip, base - h * 0.55);
      g.lineStyle(3, C.ink, 1).strokeTriangle(X - 16, base, X + 16, base, tip, base - h);
    });
  },
  drip(g, x, y, len, seed) {
    each(seed, (o) => {
      g.lineStyle(8, 0xF97316, 0.9).lineBetween(x + o, y, x + o, y + len);
      g.lineStyle(3, 0xFDE047, 1).lineBetween(x + o, y, x + o, y + len);
      g.fillStyle(0xF97316, 1).fillCircle(x + o, y + len + 4, 8);
      g.fillStyle(0xFDE047, 1).fillCircle(x + o, y + len + 4, 4);
    });
  },
};

const GREENS = [0x4ADE80, 0x22C55E, 0x86EFAC, 0xA3E635];

const THEMES = {
  forest: {
    far(g, r) {
      for (let i = 0; i < 5; i++) D.cloud(g, 120 + i * 260 + r() * 80, 110 + r() * 90, 1 + r() * 0.5, 10 + i);
      for (let i = 0; i < 9; i++) D.tree(g, 60 + i * 150 + r() * 40, GROUND_Y - 20, 170 + r() * 60, 40 + i, 0x86EFAC);
    },
    mid(g, r) { for (let i = 0; i < 5; i++) D.tree(g, 100 + i * 270 + r() * 90, GROUND_Y + 10, 300 + r() * 80, 81 + i, GREENS[i % 4]); },
  },
  hills: {
    far(g, r) {
      D.rainbow(g, 640, 560);
      D.sun(g, 1060, 120, 5);
      for (let i = 0; i < 4; i++) D.cloud(g, 150 + i * 330 + r() * 80, 130 + r() * 90, 1.1, 10 + i);
      for (let i = 0; i < 4; i++) D.hill(g, 160 + i * 340, GROUND_Y - 10, 520, 170 + r() * 70, 60 + i, i % 2 ? 0xBEF264 : 0x86EFAC);
    },
    mid(g, r) {
      for (let i = 0; i < 4; i++) D.tree(g, 130 + i * 330 + r() * 80, GROUND_Y + 10, 260 + r() * 60, 90 + i, i % 2 ? 0xF9A8D4 : 0xFDBA74);
      for (let i = 0; i < 22; i++) D.flower(g, 40 + i * 58 + r() * 30, GROUND_Y + 14, [0xF472B6, 0xFACC15, 0xFFFFFF, 0xFB7185][i % 4], 1.1);
    },
  },
  mountain: {
    far(g, r) {
      const cols = [[0x818CF8, 0x6366F1], [0xC084FC, 0xA855F7], [0x60A5FA, 0x3B82F6], [0xF0ABFC, 0xD946EF]];
      for (let i = 0; i < 4; i++) D.mountain(g, 180 + i * 330, GROUND_Y - 10, 520 + r() * 120, 330 + r() * 120, 20 + i, ...cols[i]);
      for (let i = 0; i < 3; i++) D.cloud(g, 200 + i * 420, 110 + r() * 60, 1, 12 + i);
    },
    mid(g, r) { for (let i = 0; i < 6; i++) D.pine(g, 90 + i * 215 + r() * 60, GROUND_Y + 10, 260 + r() * 70, 100 + i); },
  },
  cave: {
    far(g, r) {
      for (let i = 0; i < 9; i++) D.stalactite(g, 50 + i * 150 + r() * 60, 70 + r() * 50, 140 + r() * 140, 30 + i, i % 2 ? 0xF0ABFC : 0xC084FC);
      for (let i = 0; i < 3; i++) D.crystal(g, 150 + i * 420 + r() * 80, GROUND_Y - 40, 120 + r() * 60, 150 + i, [0x22D3EE, 0xF472B6, 0x4ADE80][i]);
    },
    mid(g, r) {
      for (let i = 0; i < 6; i++) D.stalactite(g, 100 + i * 220 + r() * 60, 110, 230 + r() * 120, 140 + i, i % 2 ? 0xA78BFA : 0xE879F9);
      for (let i = 0; i < 6; i++) D.crystal(g, 80 + i * 220 + r() * 90, GROUND_Y + 10, 70 + r() * 50, 170 + i, [0x22D3EE, 0xFDE047, 0xF472B6][i % 3]);
    },
  },
  lair: {
    far(g, r) {
      for (let i = 0; i < 6; i++) D.scribble(g, r() * TW, 40 + r() * 220, 220, 220, 50 + i, i % 2 ? 0xFDE047 : 0x7F1D1D);
      for (let i = 0; i < 8; i++) D.drip(g, 60 + i * 160 + r() * 60, 0, 60 + r() * 140, 70 + i);
      for (let i = 0; i < 5; i++) D.eyes(g, 100 + i * 250 + r() * 100, 130 + r() * 260, 300 + i);
    },
    mid(g, r) { for (let i = 0; i < 9; i++) D.spike(g, 60 + i * 140 + r() * 60, GROUND_Y + 10, 90 + r() * 120, 200 + i); },
  },
};

function build(scene, key, w, h, draw) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

// Crea las texturas del tema (si no existen): 'far_x' (lejos), 'mid_x' (cerca) y 'ground_x' (piso).
export function makeTheme(scene, theme) {
  const T = THEMES[theme], P = GROUND[theme];
  if (!scene.textures.exists('far_' + theme)) {
    build(scene, 'far_' + theme, TW, TH, (g) => T.far(g, rng(1000 + theme.length)));
    build(scene, 'mid_' + theme, TW, TH, (g) => T.mid(g, rng(2000 + theme.length)));
    // plataforma flotante del mundo (se repite a lo ancho)
    build(scene, 'plat_' + theme, 64, 34, (g) => {
      g.fillStyle(0xE8A94F, 1).fillRect(0, 10, 64, 24);
      g.fillStyle(0xB9783A, 1).fillRect(0, 22, 64, 8).fillEllipse(18, 16, 14, 7).fillEllipse(46, 17, 12, 6);
      g.fillStyle(P.top, 1).fillRect(0, 0, 64, 13);
      g.lineStyle(3, P.tuft, 1);
      for (const x of [10, 30, 52]) { g.lineBetween(x, 2, x - 3, 8); g.lineBetween(x, 2, x + 3, 8); }
      g.fillStyle(0x000000, 0.25).fillRect(0, 24, 64, 10);          // la panza queda en sombra
      g.fillStyle(0xFFFFFF, 0.4).fillRect(0, 3, 64, 3);              // borde de luz arriba
      g.lineStyle(5, C.ink, 1).lineBetween(0, 2, 64, 2).lineBetween(0, 32, 64, 32).lineBetween(2, 0, 2, 34).lineBetween(62, 0, 62, 34);
    });
    build(scene, 'ground_' + theme, 256, 150, (g) => {
      const r = rng(5);
      g.fillStyle(P.dirt, 1).fillRect(0, 14, 256, 136);
      g.fillStyle(P.dirt2, 1).fillRect(0, 62, 256, 22).fillRect(0, 112, 256, 38);
      for (let i = 0; i < 12; i++) g.fillStyle(P.dirt2, 1).fillEllipse(r() * 256, 30 + r() * 110, 16 + r() * 14, 9);
      g.fillStyle(P.top, 1).fillRect(0, 8, 256, 22);
      g.lineStyle(4, C.ink, 1);
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) {
        const y = 30 + Math.sin((x / 256) * Math.PI * 2) * 2.5;
        if (x) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokePath();
      g.lineStyle(4, C.ink, 1).lineBetween(0, 8, 256, 8);
      g.lineStyle(3, P.tuft, 1);
      for (const x of [20, 70, 130, 190, 235]) {
        g.lineBetween(x, 8, x - 6, 0); g.lineBetween(x, 8, x, 0); g.lineBetween(x, 8, x + 6, 0);
      }
    });
  }
}
