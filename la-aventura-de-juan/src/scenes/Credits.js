import { C, FONT, skyBackground, makeButton, title } from '../util/sketch.js';
import { CHARACTERS, IDS } from '../config/characters.js';
import { startMusic } from '../util/music.js';
import { makeActor, hasRig } from '../util/actors.js';

export default class Credits extends Phaser.Scene {
  constructor() { super('Credits'); }

  create() {
    startMusic('menu');
    skyBackground(this, '#C4B5FD', '#FDE68A', 'credits');
    title(this, 640, 56, 'Créditos', 62);
    this.add.text(640, 120, 'Historia, personajes y dibujos: un pequeño creador.\nJuego armado con mucho cariño en familia.', {
      fontFamily: FONT, fontSize: '28px', color: '#475569', align: 'center',
    }).setOrigin(0.5);

    IDS.forEach((id, i) => {
      const x = 170 + (i % 4) * 315, y = i < 4 ? 400 : 640;
      if (hasRig(id)) { makeActor(this, id, x, y, 210); this.add.text(x, y + 6, CHARACTERS[id].name, { fontFamily: FONT, fontSize: '30px', color: '#334155', stroke: '#FDFBF7', strokeThickness: 5 }).setOrigin(0.5, 0); return; }
      const img = this.add.image(x, y, id).setOrigin(0.5, 1);
      img.setScale(Math.min(210 / img.height, 190 / img.width));
      this.add.text(x, y + 6, CHARACTERS[id].name, { fontFamily: FONT, fontSize: '30px', color: '#334155', stroke: '#FDFBF7', strokeThickness: 5 }).setOrigin(0.5, 0);
    });
    makeButton(this, 130, 56, 200, 64, 'Volver', () => this.scene.start('Menu'), { size: 30, seed: 3 });
  }
}
