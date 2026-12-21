import { IDS } from '../config/characters.js';
import { PARTS } from '../config/parts.js';
import { PART_PAD } from '../config/rigs.js';
import { C, rng, wobbleLine, sketchRect } from '../util/sketch.js';

export default class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const label = this.add.text(640, 360, 'Cargando… 0%', { fontFamily: 'sans-serif', fontSize: '36px', color: '#334155' }).setOrigin(0.5);
    this.load.on('progress', (v) => label.setText(`Cargando… ${Math.round(v * 100)}%`));
    for (const id of IDS) this.load.image(id, `assets/characters/png/${id}.png`);
    for (const [id, m] of Object.entries(PARTS)) for (const name of Object.keys(m.parts)) this.load.image(`part_${id}_${name}`, `assets/characters/parts/${id}_${name}.png`);
  }

  // Todo lo que tiene que haberse descargado para poder jugar
  neededAssets() {
    const list = IDS.map((id) => ({ key: id, url: `assets/characters/png/${id}.png` }));
    for (const [id, m] of Object.entries(PARTS)) for (const name of Object.keys(m.parts)) list.push({ key: `part_${id}_${name}`, url: `assets/characters/parts/${id}_${name}.png` });
    return list;
  }

  create() {
    // Si alguna imagen no se descargó (mala conexión), se reintenta antes de seguir.
    const missing = this.neededAssets().filter((a) => !this.textures.exists(a.key));
    if (missing.length) {
      this.tries = (this.tries || 0) + 1;
      if (this.tries > 4) {
        this.add.text(640, 420, ['No se pudieron cargar los dibujos.', 'Recargá la página.'], { fontFamily: 'sans-serif', fontSize: '30px', color: '#B91C1C', align: 'center' }).setOrigin(0.5);
        return;
      }
      for (const a of missing) this.load.image(a.key, a.url);
      this.load.once('complete', () => this.create());
      this.time.delayedCall(400, () => this.load.start());
      return;
    }
    for (const id of IDS) this.bakeSticker(id);
    for (const [id, m] of Object.entries(PARTS)) for (const name of Object.keys(m.parts)) this.bakeSticker(`part_${id}_${name}`, PART_PAD);
    this.makeTextures();
    const go = () => this.scene.start(location.search.includes('rig') ? 'RigGallery' : 'Menu');
    // esperar la letra manuscrita (máximo 2,5 s para no trabarse sin internet)
    const fontReady = (document.fonts && document.fonts.load)
      ? Promise.all([document.fonts.load('32px "Lilita One"'), document.fonts.load('600 28px "Fredoka"')]).catch(() => {}) : Promise.resolve();
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 2500))]).then(go, go);
  }

  // Le pone a cada dibujo un borde blanco grueso, como una calcomanía: resalta sobre cualquier fondo.
  bakeSticker(id, P = 8) {
    const src = this.textures.get(id).getSourceImage();
    const w = src.width + P * 2, h = src.height + P;
    const sil = document.createElement('canvas');
    sil.width = w; sil.height = h;
    const sc = sil.getContext('2d');
    sc.drawImage(src, P, P);
    sc.globalCompositeOperation = 'source-in';
    sc.fillStyle = '#FFFFFF';
    sc.fillRect(0, 0, w, h);

    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const oc = out.getContext('2d');
    for (const r of [P * 0.45, P * 0.8, P]) {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        oc.drawImage(sil, Math.cos(a) * r, Math.sin(a) * r);
      }
    }
    oc.drawImage(src, P, P);

    this.textures.remove(id);
    const tex = this.textures.createCanvas(id, w, h);
    tex.getContext().drawImage(out, 0, 0);
    tex.refresh();
  }

  // Objetos del juego dibujados a lápiz (corazón, piedra de honda, barricada, bandera, escudo, chispas).
  makeTextures() {
    const mk = (key, w, h, draw) => {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      draw(g);
      g.generateTexture(key, w, h);
      g.destroy();
    };
    mk('heart', 44, 40, (g) => {
      g.fillStyle(0xEF4444, 1);
      g.fillCircle(14, 14, 11).fillCircle(30, 14, 11).fillTriangle(4, 19, 40, 19, 22, 38);
      g.fillStyle(0xFFFFFF, 0.55).fillCircle(11, 10, 4);
      g.lineStyle(3, C.ink, 1).strokeCircle(14, 14, 11).strokeCircle(30, 14, 11);
    });
    mk('pebble', 20, 20, (g) => {
      g.fillStyle(0xFACC15, 1).fillCircle(10, 10, 8);
      g.lineStyle(3, C.ink, 1).strokeCircle(10, 10, 8);
    });
    mk('barricade', 84, 140, (g) => {
      const r = rng(9);
      const cols = [0xF59E0B, 0xFB923C, 0xFBBF24];
      for (let i = 0; i < 3; i++) {
        sketchRect(g, 6 + i * 25, 6 + (i === 1 ? 0 : 10), 22, 128 - (i === 1 ? 0 : 10), { fill: cols[i], seed: 20 + i, lw: 3 });
      }
      g.lineStyle(5, 0xDC2626, 1);
      wobbleLine(g, 4, 44, 80, 40, r, 2); wobbleLine(g, 4, 96, 80, 92, r, 2);
    });
    mk('flag', 100, 180, (g) => {
      const r = rng(4);
      g.lineStyle(6, C.ink, 1);
      wobbleLine(g, 20, 176, 20, 8, r, 2);
      g.fillStyle(0xEF4444, 1).fillTriangle(22, 10, 92, 38, 22, 66);
      g.fillStyle(0xFDE047, 1).fillCircle(44, 38, 8);
      g.lineStyle(4, C.ink, 1);
      wobbleLine(g, 22, 10, 92, 38, r, 2); wobbleLine(g, 92, 38, 22, 66, r, 2);
    });
    // escudo de la armadura de Juan
    mk('shield', 100, 124, (g) => {
      const pts = [{ x: 8, y: 10 }, { x: 92, y: 10 }, { x: 92, y: 62 }, { x: 50, y: 118 }, { x: 8, y: 62 }];
      g.fillStyle(0x2563EB, 1).fillPoints(pts, true);
      g.fillStyle(0x60A5FA, 1).fillPoints([{ x: 18, y: 20 }, { x: 82, y: 20 }, { x: 82, y: 58 }, { x: 50, y: 100 }, { x: 18, y: 58 }], true);
      g.fillStyle(0xFFFFFF, 0.4).fillPoints([{ x: 18, y: 20 }, { x: 50, y: 20 }, { x: 50, y: 100 }, { x: 18, y: 58 }], true);
      g.lineStyle(7, 0xF59E0B, 1).strokePoints(pts, true);
      g.lineStyle(4, C.ink, 1).strokePoints(pts, true);
      g.fillStyle(0xFDE047, 1).fillRect(44, 30, 12, 46).fillRect(30, 44, 40, 12);
      g.lineStyle(3, C.ink, 1).strokeRect(44, 30, 12, 46).strokeRect(30, 44, 40, 12);
    });
    // chispas con forma de estrella para golpes y confeti
    const star = (key, fill) => mk(key, 36, 36, (g) => {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 7 : 16;
        pts.push({ x: 18 + Math.cos(a) * rr, y: 18 + Math.sin(a) * rr });
      }
      g.fillStyle(fill, 1).fillPoints(pts, true);
      g.lineStyle(2.5, C.ink, 1).strokePoints(pts, true);
    });
    star('spark_y', 0xFDE047);
    star('spark_r', 0xF43F5E);
    star('spark_b', 0x38BDF8);
    // hongo-resorte: te lanza muy alto
    mk('spring', 64, 58, (g) => {
      g.fillStyle(0xFEF3C7, 1).fillRoundedRect(22, 30, 20, 26, 6);
      g.lineStyle(4, C.ink, 1).strokeRoundedRect(22, 30, 20, 26, 6);
      g.fillStyle(0xEF4444, 1).fillEllipse(32, 26, 60, 40);
      g.fillStyle(0xFFFFFF, 0.9).fillCircle(18, 22, 6).fillCircle(34, 14, 5).fillCircle(46, 26, 6);
      g.lineStyle(4, C.ink, 1).strokeEllipse(32, 26, 60, 40);
    });
    // pinches del piso (se repiten a lo ancho)
    mk('spikes', 48, 36, (g) => {
      for (let i = 0; i < 3; i++) {
        const x0 = i * 16;
        g.fillStyle(0xE2E8F0, 1).fillTriangle(x0, 36, x0 + 16, 36, x0 + 8, 4);
        g.fillStyle(0x94A3B8, 1).fillTriangle(x0 + 8, 4, x0 + 16, 36, x0 + 8, 36);
        g.fillStyle(0xEF4444, 1).fillTriangle(x0 + 5, 14, x0 + 11, 14, x0 + 8, 4);
        g.lineStyle(3, C.ink, 1).strokeTriangle(x0, 36, x0 + 16, 36, x0 + 8, 4);
      }
    });
  }
}
