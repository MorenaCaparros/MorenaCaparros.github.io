import { C, FONT, sketchRect, sketchCircle, makeButton, title, drawStar } from '../util/sketch.js';
import { CHARACTERS, portrait } from '../config/characters.js';
import { EPISODES } from '../config/episodes.js';
import { sfx } from '../util/audio.js';

const TIPS = [
  'Levantá el escudo justo cuando el monstruo se pone naranja o rojo: ¡bloqueo perfecto!',
  'Llamá a Isabela para curarte y a Edric para barrer a varios juntos.',
  'Los Endowork azules aguantan mucho: dejalos para cuando Edric esté listo.',
  'Si te sacan mucha vida, buscá los corazones que sueltan al caer.',
];

export default class Result extends Phaser.Scene {
  constructor() { super('Result'); }

  init(data) {
    this.win = data.win; this.ep = data.episode;
    this.stars = data.stars || 0; this.perfects = data.perfects || 0;
    this.coins = data.coins || 0; this.coinsTotal = data.coinsTotal || 0;
  }

  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x1e293b, 0.55).setInteractive();
    const g = this.add.graphics();
    sketchRect(g, 340, 100, 600, 540, { fill: C.paper, stroke: C.orange, seed: 91, lw: 4.5, j: 4 });

    const last = this.ep >= 5;
    const outro = EPISODES[this.ep - 1] && EPISODES[this.ep - 1].outro;
    if (this.win) {
      title(this, 640, 172, last ? '¡Fin de la Temporada 1!' : '¡Episodio completado!', last ? 48 : 52, '#16A34A');
      this.drawStars(250);
      const bits = [];
      if (this.coinsTotal) bits.push(`Estrellitas ${this.coins}/${this.coinsTotal}`);
      if (this.perfects > 0) bits.push(`Bloqueos perfectos ${this.perfects}`);
      if (bits.length) {
        this.add.text(640, 304, bits.join('  ·  '), {
          fontFamily: FONT, fontSize: '25px', color: '#B45309', stroke: '#FFFFFF', strokeThickness: 5,
        }).setOrigin(0.5);
      }
      if (outro) this.speech(outro, 372);
    } else {
      title(this, 640, 180, 'Juan fue derrotado', 52, '#DC2626');
      this.add.text(640, 300, Phaser.Utils.Array.GetRandom(TIPS), {
        fontFamily: FONT, fontSize: '30px', color: '#334155', align: 'center', wordWrap: { width: 500 },
      }).setOrigin(0.5);
    }

    let y = 455;
    const step = 72, bh = 58;
    if (this.win && !last) {
      makeButton(this, 640, y, 400, bh, 'Siguiente episodio', () => this.go('Game', { episode: this.ep + 1 }), { seed: 92 });
      y += step;
    } else if (!this.win) {
      makeButton(this, 640, y, 400, bh, 'Reintentar', () => this.go('Game', { episode: this.ep }), { seed: 93 });
      y += step;
    }
    if (this.win) {
      makeButton(this, 640, y, 400, bh, 'Leer lo que pasó', () => this.go('Story', { ep: this.ep, from: 'result' }), { seed: 95, fill: 0x60A5FA });
      y += step;
      if (last) {
        makeButton(this, 640, y, 400, bh, 'Ver el adelanto', () => this.go('Story', { ep: 6, from: 'result' }), { seed: 96, fill: 0xA78BFA });
        y += step;
      }
    }
    makeButton(this, 640, y, 400, bh, 'Volver al mapa', () => this.go('Map'), { seed: 94, fill: 0xE2E8F0 });
  }

  // tres estrellas que se encienden de a una
  drawStars(y) {
    for (let k = 0; k < 3; k++) {
      const x = 540 + k * 100, on = k < this.stars;
      const gs = this.add.graphics({ x, y });
      drawStar(gs, 0, 0, 40, { fill: on ? 0xFACC15 : 0xE2E8F0, stroke: on ? 0xB45309 : 0x94A3B8, lw: 4 });
      gs.setScale(0);
      this.tweens.add({
        targets: gs, scale: 1, duration: 280, delay: 300 + k * 260, ease: 'Back.easeOut',
        onStart: () => { if (on) sfx.star(); },
      });
    }
  }

  // un personaje dice una frase de cierre
  speech(line, y) {
    const g = this.add.graphics();
    sketchCircle(g, 420, y, 50, { fill: 0xF8FAFC, seed: 97, lw: 4 });
    portrait(this, line.who, 420, y + 2, 78);
    this.add.text(485, y, `${CHARACTERS[line.who].name}: ${line.text}`, {
      fontFamily: FONT, fontSize: '27px', color: '#334155', wordWrap: { width: 410 },
    }).setOrigin(0, 0.5);
  }

  go(scene, data) {
    this.scene.stop('Game');
    this.scene.stop('UI');
    this.scene.start(scene, data);
  }
}
