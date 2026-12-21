import { C, FONT, skyBackground, makeButton, title } from '../util/sketch.js';
import { STORY } from '../config/story.js';
import { IDS } from '../config/characters.js';
import { startMusic } from '../util/music.js';
import { makeActor, hasRig } from '../util/actors.js';

// Portada e índice del cuento: se elige desde qué capítulo leer.
export default class StoryIndex extends Phaser.Scene {
  constructor() { super('StoryIndex'); }

  create() {
    startMusic('menu');
    skyBackground(this, '#C4B5FD', '#FDE68A', 'index');
    title(this, 640, 66, 'El cuento de Juan', 66);
    this.add.text(640, 128, 'Elegí desde dónde querés leer', {
      fontFamily: FONT, fontSize: '28px', color: '#475569', stroke: '#FDFBF7', strokeThickness: 5,
    }).setOrigin(0.5);

    const fills = [0xFDE68A, 0x4ADE80, 0xF9A8D4, 0x93C5FD, 0xC4B5FD, 0xFCA5A5, 0xCBD5E1];
    STORY.forEach((ch, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = col ? 950 : 330, y = 205 + row * 86;
      const label = ch.ep === 0 ? 'Prólogo · Había una vez…' : ch.title;
      makeButton(this, x, y, 580, 68, label, () => this.scene.start('Story', { ep: ch.ep, from: 'menu' }), {
        size: 27, seed: 400 + i, fill: fills[i % fills.length],
      });
    });

    // todos los personajes, en fila
    IDS.forEach((id, i) => {
      if (hasRig(id)) { makeActor(this, id, 90 + i * 158, 712, 150); return; }
      const img = this.add.image(90 + i * 158, 712, id).setOrigin(0.5, 1);
      img.setScale(Math.min(150 / img.height, 120 / img.width));
      const tint = { endowork: 0xBBF7D0 }[id];
      if (tint) img.setTint(tint);
      this.tweens.add({ targets: img, angle: { from: -2, to: 2 }, yoyo: true, repeat: -1, duration: 1000 + i * 90, ease: 'Sine.easeInOut', delay: i * 80 });
    });

    makeButton(this, 120, 56, 190, 52, '← Menú', () => this.scene.start('Menu'), { size: 26, seed: 410, fill: 0xE2E8F0 });
  }
}
