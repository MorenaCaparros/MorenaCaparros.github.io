import { C, FONT, skyBackground, makeButton, title, sketchRect, sketchCircle } from '../util/sketch.js';
import { OUTFITS } from '../config/rigs.js';
import { CHARACTERS, portrait } from '../config/characters.js';
import { makeActor } from '../util/actors.js';
import { settings, saveSettings } from '../settings.js';
import { startMusic } from '../util/music.js';
import { sfx } from '../util/audio.js';

const IDS = ['juan', 'isabela', 'edric', 'pedro'];
const POSES = ['idle', 'walk', 'block', 'attack', 'call'];

// Vestuario: se elige la ropa de cada personaje (se guarda y se usa en todo el juego).
export default class Wardrobe extends Phaser.Scene {
  constructor() { super('Wardrobe'); }

  init(data) { this.back = (data && data.back) || 'Menu'; }

  create() {
    startMusic('menu');
    skyBackground(this, ['#2B1B6B', '#7C3AED', '#F472B6'], null, 'wardrobe');
    const g = this.add.graphics().setDepth(-90);
    g.fillStyle(0xFFFFFF, 0.1).fillEllipse(380, 650, 520, 90);                  // foco de luz en el piso
    g.fillStyle(0xFFFFFF, 0.06).fillTriangle(380, 40, 120, 650, 640, 650);

    title(this, 640, 52, 'Vestuario', 62);
    makeButton(this, 120, 56, 200, 58, '← Volver', () => this.scene.start(this.back), { size: 28, fill: 0x64748B });

    this.cur = 0;
    this.pose = 0;
    this.tabG = this.add.graphics();
    this.tabs = IDS.map((id, i) => {
      const x = 860 + i * 110, y = 160;
      const hit = this.add.zone(x, y, 100, 100).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => this.select(i));
      const face = portrait(this, id, x, y, 74);
      return { id, x, y, face };
    });

    this.nameTxt = this.add.text(640, 100, '', { fontFamily: FONT, fontSize: '30px', color: '#FDE68A', stroke: '#1B2540', strokeThickness: 6 }).setOrigin(0.5);
    this.nameTxt.setPosition(860 + 165, 240);
    this.outfitTxt = this.add.text(1025, 300, '', { fontFamily: FONT, fontSize: '44px', color: '#FFFFFF', stroke: '#1B2540', strokeThickness: 8 }).setOrigin(0.5);

    this.chipG = this.add.graphics();
    this.chipZones = [];
    for (let i = 0; i < 6; i++) {
      const x = 905 + (i % 3) * 120, y = 410 + Math.floor(i / 3) * 120;
      const z = this.add.zone(x, y, 100, 100).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => this.pick(i));
      this.chipZones.push({ x, y });
    }

    makeButton(this, 905, 640, 220, 60, '◀', () => this.step(-1), { size: 34, fill: 0x8B5CF6 });
    makeButton(this, 1145, 640, 220, 60, '▶', () => this.step(1), { size: 34, fill: 0x8B5CF6 });
    makeButton(this, 380, 688, 240, 50, 'Cambiar pose', () => { this.pose = (this.pose + 1) % POSES.length; this.spawn(); }, { size: 26, fill: 0xF59E0B });

    this.select(0);
  }

  get id() { return IDS[this.cur]; }
  get list() { return OUTFITS[this.id]; }
  get idx() { return (settings.outfits || {})[this.id] || 0; }

  select(i) {
    this.cur = i;
    this.spawn();
    this.refresh();
    sfx.click();
  }

  spawn() {
    if (this.actor) this.actor.destroy();
    this.actor = makeActor(this, this.id, 380, 640, 470, { force: true, pose: POSES[this.pose], depth: 5 });
    this.tweens.killTweensOf(this.actor);
    this.actor.facing = 1;
  }

  pick(i) {
    settings.outfits = settings.outfits || {};
    settings.outfits[this.id] = i;
    saveSettings();
    sfx.call();
    this.spawn();
    this.refresh();
  }

  step(d) { this.pick((this.idx + d + this.list.length) % this.list.length); }

  refresh() {
    this.tabG.clear();
    this.tabs.forEach((t, i) => {
      const on = i === this.cur;
      this.tabG.fillStyle(on ? 0xFDE68A : 0xFFFFFF, on ? 1 : 0.55).fillCircle(t.x, t.y, 48);
      this.tabG.lineStyle(on ? 6 : 4, on ? 0xF59E0B : C.ink, 1).strokeCircle(t.x, t.y, 48);
      t.face.setDepth(2);
    });
    this.nameTxt.setText(CHARACTERS[this.id].name);
    this.outfitTxt.setText(this.list[this.idx].name);
    this.chipG.clear();
    this.list.forEach((o, i) => {
      const { x, y } = this.chipZones[i], on = i === this.idx;
      sketchRect(this.chipG, x - 48, y - 48, 96, 96, { fill: o.torso, lw: on ? 8 : 4, stroke: on ? 0xFDE68A : C.ink, radius: 20 });
      this.chipG.fillStyle(o.leg, 1).fillRoundedRect(x - 36, y + 14, 72, 24, 10);     // pantalón
      this.chipG.fillStyle(o.detail, 1).fillRoundedRect(x - 36, y - 6, 72, 12, 6);    // detalle
    });
  }
}
