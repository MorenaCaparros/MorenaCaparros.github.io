import { C, FONT, drawStar, skyBackground, makeButton, title, sketchCircle, rng, wobbleLine } from '../util/sketch.js';
import { EPISODES } from '../config/episodes.js';
import { getProgress } from '../progress.js';
import { sfx } from '../util/audio.js';
import { startMusic } from '../util/music.js';
import { makeActor } from '../util/actors.js';

const NODE_COL = [0x4ADE80, 0xF472B6, 0x818CF8, 0xA78BFA, 0xF87171, 0x94A3B8];
const NODES = [[190, 520], [400, 360], [620, 520], [850, 370], [1050, 520], [1130, 235]];

export default class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }

  create() {
    skyBackground(this, '#38BDF8', '#BBF7D0', 'map');
    const hills = this.add.graphics().setDepth(-90);
    hills.fillStyle(0x86EFAC, 1).fillEllipse(260, 760, 900, 300).fillEllipse(900, 780, 1000, 340);
    hills.fillStyle(0x4ADE80, 1).fillEllipse(640, 820, 1500, 300);
    startMusic('menu');
    const prog = getProgress();
    title(this, 640, 60, 'Elegí un episodio', 62);

    // camino punteado
    const g = this.add.graphics().setDepth(-5);
    const curve = new Phaser.Curves.Spline(NODES.map(([x, y]) => new Phaser.Math.Vector2(x, y)));
    const pts = curve.getPoints(160);
    g.lineStyle(7, C.ink, 0.8);
    for (let i = 0; i < pts.length - 1; i += 3) g.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);

    // árboles de adorno
    const r = rng(5);
    for (let i = 0; i < 7; i++) {
      const x = 90 + i * 180 + r() * 60, y = 722 + r() * 10;
      g.lineStyle(4, C.ink, 0.7); wobbleLine(g, x, y, x, y - 40, r, 2);
      sketchCircle(g, x, y - 52, 22, { fill: 0x86C79A, alpha: 0.5, seed: i + 20, lw: 3 });
    }

    EPISODES.forEach((ep, i) => {
      const [x, y] = NODES[i];
      const open = !ep.locked && ep.id <= prog.unlocked;
      const done = prog.done.includes(ep.id);
      const ng = this.add.graphics();
      sketchCircle(ng, x, y, 52, { fill: open ? NODE_COL[i] : C.grey, seed: 60 + i, lw: 4 });
      this.add.text(x, y - 2, String(ep.id), { fontFamily: FONT, fontSize: '56px', color: open ? '#1f2937' : '#64748B' }).setOrigin(0.5);
      if (done) { ng.lineStyle(8, 0x16A34A, 1).beginPath().moveTo(x + 18, y - 60).lineTo(x + 34, y - 42).lineTo(x + 62, y - 80).strokePath(); }
      const got = prog.stars[ep.id] || 0;
      if (!ep.locked && open) {
        for (let k = 0; k < 3; k++) {
          drawStar(ng, x - 26 + k * 26, y - 72, 11, { fill: k < got ? 0xFACC15 : 0xE2E8F0, stroke: k < got ? 0xB45309 : 0x94A3B8, lw: 2.5 });
        }
      }
      const label = this.add.text(x, y + 76, ep.locked ? 'Enar\n(próximamente)' : ep.title, {
        fontFamily: FONT, fontSize: '25px', color: open ? '#334155' : '#64748B', align: 'center',
        wordWrap: { width: 190 }, stroke: '#FDFBF7', strokeThickness: 5,
      }).setOrigin(0.5, 0);
      if (ep.locked) {
        const en = this.add.image(x + 6, y - 58, 'enar').setOrigin(0.5, 1).setTintFill(0x64748B).setAlpha(0.45);
        en.setScale(120 / en.height);
      }
      const hit = this.add.zone(x, y, 120, 120).setInteractive({ useHandCursor: open });
      hit.on('pointerup', () => {
        if (open) { sfx.click(); this.scene.start('Game', { episode: ep.id }); }
        else { sfx.hurt(); this.tweens.add({ targets: [ng, label], x: '+=8', yoyo: true, repeat: 3, duration: 40 }); }
      });
    });

    // Juan parado en el episodio actual
    const cur = Math.min(prog.unlocked, 5) - 1;
    const juan = makeActor(this, 'juan', NODES[cur][0] - 70, NODES[cur][1] - 30, 135, { depth: 5 });
    this.tweens.add({ targets: juan, offY: -10, yoyo: true, repeat: -1, duration: 500 });

    makeButton(this, 130, 60, 200, 64, 'Volver', () => this.scene.start('Menu'), { size: 30, seed: 3 });
  }
}
