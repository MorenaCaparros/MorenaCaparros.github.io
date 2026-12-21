import { C, FONT, sketchRect, sketchCircle, makeButton } from '../util/sketch.js';
import { CHARACTERS, portrait } from '../config/characters.js';
import { sfx } from '../util/audio.js';

// Conversación al empezar un episodio. El juego queda en pausa debajo.
export default class Dialogue extends Phaser.Scene {
  constructor() { super('Dialogue'); }

  init(data) { this.lines = data.lines || []; this.i = 0; }

  create() {
    // bloquea los toques hacia el juego
    this.add.zone(640, 360, 1280, 720).setInteractive().on('pointerup', () => this.next());

    const g = this.add.graphics();
    sketchRect(g, 70, 470, 1140, 210, { fill: C.paper, stroke: C.orange, seed: 71, lw: 4 });
    this.portG = this.add.graphics();
    this.name = this.add.text(300, 498, '', { fontFamily: FONT, fontSize: '36px', color: '#D97706' });
    this.body = this.add.text(300, 546, '', { fontFamily: FONT, fontSize: '34px', color: '#334155', wordWrap: { width: 860 }, lineSpacing: 6 });
    this.more = this.add.text(1170, 648, 'tocá para seguir ▶', { fontFamily: FONT, fontSize: '22px', color: '#64748B' }).setOrigin(1, 0.5);
    this.tweens.add({ targets: this.more, alpha: 0.3, yoyo: true, repeat: -1, duration: 500 });
    makeButton(this, 1130, 440, 170, 50, 'Saltar', () => this.finish(), { size: 26, seed: 72, fill: 0xE2E8F0 });
    makeButton(this, 840, 440, 330, 50, 'Solo ver la historia', () => this.readStory(), { size: 26, seed: 73, fill: 0x60A5FA });

    this.input.keyboard.on('keydown-SPACE', () => this.next());
    this.input.keyboard.on('keydown-ENTER', () => this.next());
    this.input.keyboard.on('keydown-Z', () => this.next());
    this.show();
  }

  show() {
    const l = this.lines[this.i];
    if (this.pic) this.pic.destroy();
    this.portG.clear();
    sketchCircle(this.portG, 175, 575, 82, { fill: 0xF8FAFC, seed: 73 + this.i, lw: 4 });
    this.pic = portrait(this, l.who, 175, 578, 130);
    this.name.setText(CHARACTERS[l.who].name);
    this.full = l.text;
    this.shown = 0;
    this.typing = true;
    this.body.setText('');
    if (this.timer) this.timer.remove();
    this.timer = this.time.addEvent({
      delay: 22, loop: true, callback: () => {
        this.shown++;
        this.body.setText(this.full.slice(0, this.shown));
        if (this.shown % 3 === 0) sfx.blip();
        if (this.shown >= this.full.length) { this.typing = false; this.timer.remove(); }
      },
    });
  }

  next() {
    if (this.typing) {
      this.timer.remove(); this.typing = false; this.body.setText(this.full);
      return;
    }
    this.i++;
    if (this.i >= this.lines.length) this.finish(); else this.show();
  }

  // Salta el juego de este episodio y pasa al cuento ilustrado.
  readStory() {
    const game = this.scene.get('Game');
    const ep = game.epNum;
    this.scene.stop('Game');
    this.scene.stop('UI');
    this.scene.start('Story', { ep, from: 'dialogue' });
  }

  finish() {
    const game = this.scene.get('Game');
    game.events.emit('dialogue-done');
    this.scene.resume('Game');
    this.scene.stop();
  }
}
