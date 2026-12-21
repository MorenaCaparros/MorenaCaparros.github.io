import { C, FONT, skyTexture, sketchRect, makeButton } from '../util/sketch.js';
import { makeTheme, SKY } from '../util/doodles.js';
import { CHARACTERS } from '../config/characters.js';
import { STORY } from '../config/story.js';
import { EPISODES } from '../config/episodes.js';
import { sfx } from '../util/audio.js';
import { startMusic } from '../util/music.js';
import { makeActor, hasRig } from '../util/actors.js';

const FEET = 468;        // altura del piso de la ilustración
const BIG = { nykus: 0.85 }; // personajes enormes se achican un poco para que entren en la escena
const ENDO_TINTS = [0xB8F5B0, 0xFFD6A5, 0xC7D2FE, 0xFBCFE8, 0xFDE68A, 0xA5F3FC];

// Cuento ilustrado: una escena por página, con el texto abajo. Se lee sin jugar.
export default class Story extends Phaser.Scene {
  constructor() { super('Story'); }

  init(data) {
    this.from = data.from || 'menu';
    const i = STORY.findIndex((c) => c.ep === (data.ep ?? 0));
    this.ci = i < 0 ? 0 : i;
    this.pi = 0;
    this.busy = false;
    this.pageC = null;
    this.navBtns = [];
    this.typing = false;
  }

  create() {
    this.add.rectangle(640, 360, 1280, 720, 0xFDFBF7);

    // toda la ilustración responde al toque: izquierda = atrás, resto = siguiente, deslizar = cambiar página
    this.zone = this.add.zone(640, 240, 1280, 480).setInteractive();
    this.zone.on('pointerdown', (p) => { this.sx = p.x; });
    this.zone.on('pointerup', (p) => {
      const dx = p.x - (this.sx ?? p.x);
      if (Math.abs(dx) > 90) { if (dx < 0) this.next(); else this.prev(); }
      else if (p.x < 260) this.prev();
      else this.next();
    });

    // tarjeta de texto
    const card = this.add.graphics().setDepth(10);
    card.fillStyle(0x000000, 0.12).fillRoundedRect(66, 498, 1160, 208, 16);
    sketchRect(card, 60, 490, 1160, 212, { fill: C.paper, stroke: C.orange, seed: 201, lw: 4.5, j: 3 });
    this.txt = this.add.text(110, 510, '', {
      fontFamily: FONT, fontSize: '34px', color: '#334155', wordWrap: { width: 1090 }, lineSpacing: 5,
    }).setDepth(11);

    // barra de arriba
    this.head = this.add.text(640, 38, '', {
      fontFamily: FONT, fontSize: '32px', color: '#334155', stroke: '#FDFBF7', strokeThickness: 7,
    }).setOrigin(0.5).setDepth(20);
    this.count = this.add.text(1210, 94, '', {
      fontFamily: FONT, fontSize: '24px', color: '#334155', stroke: '#FDFBF7', strokeThickness: 6,
    }).setOrigin(1, 0.5).setDepth(20);
    const exitLabel = this.from === 'menu' ? '← Índice' : '← Mapa';
    this.exitBtn = makeButton(this, 120, 44, 190, 52, exitLabel, () => this.exit(), { size: 26, seed: 210, fill: 0xE2E8F0 });
    this.exitBtn.setDepth(20);

    const kb = this.input.keyboard;
    kb.on('keydown-RIGHT', () => this.next(true));
    kb.on('keydown-SPACE', () => this.next());
    kb.on('keydown-ENTER', () => this.next());
    kb.on('keydown-LEFT', () => this.prev());
    kb.on('keydown-ESC', () => this.exit());

    this.show(0);
  }

  get chapter() { return STORY[this.ci]; }
  get page() { return this.chapter.pages[this.pi]; }
  get isLast() { return this.pi === this.chapter.pages.length - 1; }

  // ------------------------------------------------------------ navegación
  // force = true (botón Siguiente): avanza aunque el texto se esté escribiendo.
  // Tocar la ilustración: el primer toque termina de escribir y el segundo pasa de página.
  next(force = false) {
    if (this.busy) return;
    if (this.typing) { this.finishTyping(); if (!force) return; }
    if (this.isLast) return;
    this.pi++;
    this.show(1);
  }

  prev() {
    if (this.busy) return;
    if (this.pi > 0) this.pi--;
    else if (this.ci > 0) { this.ci--; this.pi = this.chapter.pages.length - 1; }
    else return;
    this.show(-1);
  }

  nextChapter() {
    if (this.busy || this.ci >= STORY.length - 1) return;
    this.ci++;
    this.pi = 0;
    this.show(1);
  }

  exit() { this.scene.start(this.from === 'menu' ? 'StoryIndex' : 'Map'); }

  play() { this.scene.start('Game', { episode: this.chapter.ep }); }

  // ------------------------------------------------------------ páginas
  show(dir) {
    const old = this.pageC;
    const nc = this.buildPage();
    this.pageC = nc;
    if (old && dir) {
      this.busy = true;
      sfx.swoosh();
      nc.x = dir * 1280;
      this.tweens.add({ targets: nc, x: 0, duration: 340, ease: 'Cubic.easeOut', onComplete: () => { this.busy = false; } });
      this.tweens.add({ targets: old, x: -dir * 1280, duration: 340, ease: 'Cubic.easeOut', onComplete: () => this.destroyPage(old) });
    } else if (old) this.destroyPage(old);

    const ch = this.chapter;
    startMusic(ch.theme);
    this.head.setText(ch.title);
    this.count.setText(`Página ${this.pi + 1} de ${ch.pages.length}`);
    this.typeText(this.page.text);
    this.buildNav();
  }

  destroyPage(c) {
    for (const t of c.tws || []) t.stop();
    c.destroy();
  }

  buildPage() {
    const ch = this.chapter, pg = this.page;
    const c = this.add.container(0, 0).setDepth(0);
    c.tws = [];
    makeTheme(this, ch.theme);
    const [top, bottom] = SKY[ch.theme];
    const sky = this.add.image(0, 0, skyTexture(this, top, bottom, ch.theme)).setOrigin(0).setDisplaySize(1280, 500);
    const mkTile = (key, w, h, y) => this.add.tileSprite(0, y, w, h, key).setOrigin(0);
    const far = mkTile('far_' + ch.theme, 1280, 497, 0).setTileScale(0.69);
    const mid = mkTile('mid_' + ch.theme, 1280, 497, 0).setTileScale(0.69);
    const off = (this.ci * 7 + this.pi) * 150;
    far.tilePositionX = off * 0.7; mid.tilePositionX = off;
    const ground = mkTile('ground_' + ch.theme, 1280, 70, 436).setTileScale(0.7);
    c.add([sky, far, mid, ground]);

    const made = [];
    pg.chars.forEach((def, i) => {
      const key = def.id;
      if (!this.textures.exists(key)) return;
      const base = CHARACTERS[key] ? CHARACTERS[key].h : 150;
      const h = (def.h ?? base) * (def.s ?? 1) * (def.h ? 1 : (BIG[key] ?? 1));
      const y = FEET + (def.y || 0);
      if (hasRig(key)) {                                       // muñeco articulado (estilo con volumen)
        const a = makeActor(this, key, def.x, y, h, { flip: !!def.flip, angle: def.angle || 0, pose: def.pose || ((def.angle || 0) > 45 ? 'fly' : 'idle') });
        const shp = this.add.ellipse(def.x, FEET + 4, Math.min(h * 0.3, 160), 14, 0x1e293b, def.y ? 0.18 : 0.28);
        c.add([shp, a.display]);
        made.push({ id: key, x: def.x, top: a.top, a });
        if (def.y && def.y < -20) c.tws.push(this.tweens.add({ targets: a, offY: -10, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.easeInOut', delay: i * 90 }));
        return;
      }
      const sh = this.add.ellipse(def.x, FEET + 4, h * 0.3, 14, 0x1e293b, def.y ? 0.18 : 0.28);
      const img = this.add.image(def.x, y, key).setOrigin(0.5, 1);
      img.setScale(h / img.height).setFlipX(!!def.flip).setAngle(def.angle || 0);
      if (def.silhouette) img.setTintFill(0x1e293b);
      else if (def.tint) img.setTint(def.tint);
      else if (key === 'endowork') img.setTint(ENDO_TINTS[(this.ci + this.pi + i) % ENDO_TINTS.length]);
      sh.setDisplaySize(Math.min(img.displayWidth * 0.7, 160), 14);
      c.add([sh, img]);
      made.push({ id: key, x: def.x, top: img.y - img.displayHeight });
      // balanceo suave (los dibujos no tienen cuadros de animación)
      const a0 = def.angle || 0;
      c.tws.push(this.tweens.add({
        targets: img, angle: { from: a0 - 2.5, to: a0 + 2.5 }, yoyo: true, repeat: -1,
        duration: 900 + (i % 3) * 250, ease: 'Sine.easeInOut', delay: i * 120,
      }));
      if (def.y && def.y < -20) {
        c.tws.push(this.tweens.add({ targets: img, y: y - 10, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.easeInOut', delay: i * 90 }));
      }
    });

    if (pg.extra) {
      const e = pg.extra;
      c.add(this.add.text(e.x, e.y, e.text, {
        fontFamily: FONT, fontSize: (e.size || 120) + 'px', color: e.color || '#334155', stroke: '#FFFFFF', strokeThickness: 12,
      }).setOrigin(0.5).setRotation(-0.05));
    }

    // globo de diálogo
    let say = pg.say;
    if (typeof say === 'number') {
      const L = EPISODES[ch.ep - 1] && EPISODES[ch.ep - 1].dialogue && EPISODES[ch.ep - 1].dialogue[say];
      say = L ? { who: L.who, text: L.text } : null;
    }
    if (say) this.addBubble(c, say, made);
    return c;
  }

  addBubble(c, say, made) {
    const who = made.find((m) => m.id === say.who);
    const name = CHARACTERS[say.who] ? CHARACTERS[say.who].name : '';
    const t = this.add.text(0, 0, `${name}: ${say.text}`, {
      fontFamily: FONT, fontSize: '27px', color: '#1f2937', wordWrap: { width: 430 }, lineSpacing: 3,
    }).setOrigin(0.5);
    const w = t.width + 48, h = t.height + 32;
    const cx = who ? who.x : 640;
    const headY = who ? who.top : 260;
    const bx = Phaser.Math.Clamp(cx, w / 2 + 24, 1280 - w / 2 - 24);
    const by = Math.max(110 + h / 2, headY - 26 - h / 2);
    t.setPosition(bx, by);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.15).fillRoundedRect(bx - w / 2 + 5, by - h / 2 + 6, w, h, 20);
    g.fillStyle(0xFFFFFF, 0.98).fillRoundedRect(bx - w / 2, by - h / 2, w, h, 20);
    g.lineStyle(3.5, C.ink, 1).strokeRoundedRect(bx - w / 2, by - h / 2, w, h, 20);
    const tx = Phaser.Math.Clamp(cx, bx - w / 2 + 34, bx + w / 2 - 34);
    if (headY > by + h / 2 + 14) {
      g.fillStyle(0xFFFFFF, 1).fillTriangle(tx - 15, by + h / 2 - 1, tx + 15, by + h / 2 - 1, tx, by + h / 2 + 26);
      g.lineStyle(3.5, C.ink, 1).lineBetween(tx - 15, by + h / 2, tx, by + h / 2 + 26).lineBetween(tx + 15, by + h / 2, tx, by + h / 2 + 26);
    }
    c.add([g, t]);
  }

  // ------------------------------------------------------------ texto y botones
  typeText(str) {
    if (this.timer) this.timer.remove();
    this.full = str;
    this.shown = 0;
    this.typing = true;
    this.txt.setText('');
    this.timer = this.time.addEvent({
      delay: 18, loop: true, callback: () => {
        this.shown++;
        this.txt.setText(this.full.slice(0, this.shown));
        if (this.shown % 4 === 0) sfx.blip();
        if (this.shown >= this.full.length) this.finishTyping();
      },
    });
  }

  finishTyping() {
    if (this.timer) { this.timer.remove(); this.timer = null; }
    this.typing = false;
    this.txt.setText(this.full);
  }

  buildNav() {
    for (const b of this.navBtns) b.destroy();
    this.navBtns = [];
    const add = (b) => { b.setDepth(20); this.navBtns.push(b); };
    const Y = 662, ep = this.chapter.ep;
    const hasPrev = this.pi > 0 || this.ci > 0;
    if (hasPrev) add(makeButton(this, 160, Y, 210, 56, '◀ Anterior', () => this.prev(), { size: 26, seed: 220, fill: 0xE2E8F0 }));
    if (!this.isLast) {
      add(makeButton(this, 1120, Y, 230, 56, 'Siguiente ▶', () => this.next(true), { size: 28, seed: 221, fill: C.orange }));
      return;
    }
    // última página del capítulo
    const hasNext = this.ci < STORY.length - 1, canPlay = ep >= 1 && ep <= 5;
    add(makeButton(this, 440, Y, 200, 56, this.from === 'menu' ? 'Índice' : 'Mapa', () => this.exit(), { size: 26, seed: 222, fill: 0xE2E8F0 }));
    if (canPlay) add(makeButton(this, 720, Y, 300, 56, 'Jugar este episodio', () => this.play(), { size: 26, seed: 223, fill: 0x4ADE80 }));
    if (hasNext) add(makeButton(this, 1060, Y, 300, 56, 'Siguiente capítulo ▶', () => this.nextChapter(), { size: 26, seed: 224, fill: C.orange }));
  }
}
