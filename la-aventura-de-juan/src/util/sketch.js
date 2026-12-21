// Herramientas de interfaz con estilo "juego casual": contornos firmes, botones brillantes con relieve,
// paneles redondeados. (Se llama sketch por historia: antes era estilo cuaderno.)
import { sfx } from './audio.js';

export const C = {
  paper: 0xFFF8EC, ink: 0x1B2540, orange: 0xFF9F1C, grey: 0x94A3B8,
  red: 0xEF4444, blue: 0x3B82F6, green: 0x22C55E, tan: 0xEFE7D6,
};
// FONT: títulos y botones · FONT_TEXT: párrafos largos (más legible)
export const FONT = '"Lilita One", "Fredoka", sans-serif';
export const FONT_TEXT = '"Fredoka", "Lilita One", sans-serif';
export const STYLE = { jitter: 0.12 };                // cuánto "tiemblan" los garabatos del fondo (0 = rectos)

export function shade(c, k) {
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}

// Generador pseudoaleatorio con semilla: mismo dibujo siempre, sin parpadeo.
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function wobbleLine(g, x1, y1, x2, y2, r, j = 2.2) {
  j *= STYLE.jitter;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const n = Math.max(2, Math.ceil(len / 36));
  const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  g.beginPath();
  g.moveTo(x1 + nx * (r() - 0.5) * j, y1 + ny * (r() - 0.5) * j);
  for (let i = 1; i <= n; i++) {
    const t = i / n, o = (r() - 0.5) * j * 2;
    g.lineTo(x1 + (x2 - x1) * t + nx * o, y1 + (y2 - y1) * t + ny * o);
  }
  g.strokePath();
}

// Panel / marco redondeado (con brillo arriba si tiene relleno)
export function sketchRect(g, x, y, w, h, { fill = null, stroke = C.ink, lw = 4, alpha = 1, radius } = {}) {
  const rad = radius ?? Math.min(18, h / 3, w / 3);
  if (fill !== null) {
    g.fillStyle(fill, alpha).fillRoundedRect(x, y, w, h, rad);
    if (w > 50 && h > 24) g.fillStyle(0xFFFFFF, 0.14 * alpha).fillRoundedRect(x + 4, y + 4, w - 8, Math.max(6, h * 0.34), Math.max(3, rad - 3));
  }
  g.lineStyle(lw, stroke, 1).strokeRoundedRect(x, y, w, h, rad);
}

export function sketchCircle(g, cx, cy, rad, { fill = null, stroke = C.ink, lw = 4, alpha = 1 } = {}) {
  if (fill !== null) g.fillStyle(fill, alpha).fillCircle(cx, cy, rad);
  g.lineStyle(lw, stroke, 1).strokeCircle(cx, cy, rad);
}

// (compatibilidad) fondo liso con un degradé suave
export function paperBackground(scene) {
  const g = scene.add.graphics().setDepth(-100).setScrollFactor(0);
  g.fillStyle(C.paper, 1).fillRect(0, 0, 1280, 720);
  return g;
}

// Botón con relieve: cara de color + base más oscura + brillo; se hunde al apretarlo.
export function makeButton(scene, x, y, w, h, label, onClick, { size = 34, fill = C.orange, disabled = false } = {}) {
  const c = scene.add.container(x, y);
  const vis = scene.add.container(0, 0);
  const g = scene.add.graphics();
  const col = disabled ? 0x94A3B8 : fill;
  const rad = Math.min(20, h * 0.34), edge = Math.max(6, Math.round(h * 0.11)), fh = h - edge;
  g.fillStyle(0x000000, 0.3).fillRoundedRect(-w / 2 + 2, -h / 2 + edge + 6, w, fh, rad);          // sombra
  g.fillStyle(shade(col, 0.6), 1).fillRoundedRect(-w / 2, -h / 2 + edge, w, fh, rad);               // base
  g.lineStyle(4, C.ink, 1).strokeRoundedRect(-w / 2, -h / 2 + edge, w, fh, rad);
  g.fillStyle(col, 1).fillRoundedRect(-w / 2, -h / 2, w, fh, rad);                                  // cara
  g.fillStyle(0xFFFFFF, disabled ? 0.12 : 0.3).fillRoundedRect(-w / 2 + 7, -h / 2 + 5, w - 14, fh * 0.4, rad * 0.7);
  g.lineStyle(4, C.ink, 1).strokeRoundedRect(-w / 2, -h / 2, w, fh, rad);
  const t = scene.add.text(0, -edge / 2, label, {
    fontFamily: FONT, fontSize: size + 'px', color: disabled ? '#CBD5E1' : '#FFFFFF',
    stroke: '#1B2540', strokeThickness: Math.max(4, Math.round(size * 0.16)),
  }).setOrigin(0.5);
  vis.add([g, t]);
  c.add(vis);
  c.label = t;
  c.setSize(w, h);
  if (!disabled) {
    // Zona de clic propia, centrada y de tamaño fijo (no cambia con la animación del botón).
    const hit = scene.add.rectangle(0, 0, w + 12, h + 12, 0xFFFFFF, 0.001);
    c.add(hit);
    hit.setInteractive({ useHandCursor: true });
    let down = false, fired = false;
    hit.on('pointerover', () => scene.tweens.add({ targets: vis, scale: 1.05, duration: 80 }));
    hit.on('pointerout', () => { down = false; vis.y = 0; scene.tweens.add({ targets: vis, scale: 1, duration: 80 }); });
    hit.on('pointerdown', () => { down = true; vis.y = 5; sfx.click(); });
    hit.on('pointerup', () => {
      vis.y = 0;
      if (!down || fired) return;
      fired = true;                                  // evita el doble clic accidental...
      scene.time.delayedCall(220, () => { fired = false; });   // ...pero solo un instante
      if (onClick) onClick();
    });
  }
  return c;
}

// Textura de degradé vertical para el cielo (se crea una sola vez por tema).
export function skyTexture(scene, top, bottom, key) {
  const k = 'sky_' + key;
  if (!scene.textures.exists(k)) {
    const tex = scene.textures.createCanvas(k, 4, 720);
    const ctx = tex.getContext();
    const gr = ctx.createLinearGradient(0, 0, 0, 720);
    const stops = Array.isArray(top) ? top : [top, bottom];
    stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 4, 720);
    tex.refresh();
  }
  return k;
}

// Fondo de cielo con degradé
export function skyBackground(scene, top, bottom, key) {
  const k = skyTexture(scene, top, bottom, key);
  return scene.add.image(0, 0, k).setOrigin(0).setDisplaySize(1280, 720).setScrollFactor(0).setDepth(-100);
}

// Estrella de 5 puntas (para los puntajes)
export function drawStar(g, cx, cy, R, { fill = 0xFACC15, stroke = C.ink, lw = 4 } = {}) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.45 : R;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  g.fillStyle(fill, 1).fillPoints(pts, true);
  g.lineStyle(lw, stroke, 1).strokePoints(pts, true);
}

// Título: letras con contorno oscuro grueso y sombra
export function title(scene, x, y, text, size = 64, color = '#FFFFFF') {
  const t = scene.add.text(x, y, text, {
    fontFamily: FONT, fontSize: size + 'px', color, stroke: '#1B2540', strokeThickness: Math.max(6, Math.round(size * 0.16)),
  }).setOrigin(0.5);
  t.setShadow(0, Math.round(size * 0.07), '#0B1224', 0, true, true);
  return t;
}
