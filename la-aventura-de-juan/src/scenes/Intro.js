import { C, FONT, FONT_TEXT, title } from '../util/sketch.js';
import { sfx } from '../util/audio.js';

// Tarjeta de contexto al empezar cada episodio (antes de la charla). El juego queda en pausa debajo.
export default class Intro extends Phaser.Scene {
  constructor() { super('Intro'); }

  init(data) { this.ep = data.episode; this.done = false; }

  create() {
    const ep = this.ep;
    const veil = this.add.rectangle(640, 360, 1280, 720, 0x0F172A, 0).setInteractive();
    this.tweens.add({ targets: veil, fillAlpha: 0.82, duration: 350 });

    const items = [];
    const add = (o) => { o.setAlpha(0); items.push(o); return o; };
    const bar = add(this.add.rectangle(640, 232, 120, 6, 0xF59E0B));
    const tag = add(this.add.text(640, 190, `EPISODIO ${ep.id}`, {
      fontFamily: FONT, fontSize: '34px', color: '#FDBA74', stroke: '#0F172A', strokeThickness: 6,
    }).setOrigin(0.5));
    const name = add(title(this, 640, 292, ep.title, 62, '#FFFFFF'));
    const body = add(this.add.text(640, 430, ep.intro || '', {
      fontFamily: FONT_TEXT, fontStyle: '600', fontSize: '34px', color: '#E2E8F0', align: 'center',
      wordWrap: { width: 860 }, lineSpacing: 10,
    }).setOrigin(0.5));
    const more = this.add.text(640, 650, 'tocá para seguir ▶', { fontFamily: FONT, fontSize: '24px', color: '#94A3B8' })
      .setOrigin(0.5).setAlpha(0);

    // van apareciendo de a una
    [tag, bar, name, body].forEach((o, i) => {
      const y0 = o.y; o.y = y0 + 18;
      this.tweens.add({ targets: o, alpha: 1, y: y0, duration: 420, delay: 250 + i * 330, ease: 'Cubic.easeOut', onStart: () => sfx.blip() });
    });
    this.tweens.add({ targets: more, alpha: 0.9, delay: 1700, duration: 300, yoyo: false, onComplete: () => {
      this.tweens.add({ targets: more, alpha: 0.35, yoyo: true, repeat: -1, duration: 500 });
    } });

    const go = () => this.finish();
    veil.on('pointerup', go);
    this.input.keyboard.on('keydown-SPACE', go);
    this.input.keyboard.on('keydown-ENTER', go);
    this.input.keyboard.on('keydown-Z', go);
    this.time.delayedCall(7000, go);       // sigue sola si nadie toca
  }

  finish() {
    if (this.done) return;
    this.done = true;
    this.cameras.main.fadeOut(220, 15, 23, 42);
    this.time.delayedCall(230, () => {
      this.scene.get('Game').events.emit('intro-done');
      this.scene.stop();
    });
  }
}
