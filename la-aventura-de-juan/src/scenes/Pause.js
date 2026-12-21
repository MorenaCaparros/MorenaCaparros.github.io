import { C, FONT, sketchRect, makeButton, title } from '../util/sketch.js';

export default class Pause extends Phaser.Scene {
  constructor() { super('Pause'); }

  init(data) { this.ep = data.episode; }

  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x1e293b, 0.5).setInteractive();
    const g = this.add.graphics();
    sketchRect(g, 400, 100, 480, 520, { fill: C.paper, stroke: C.orange, seed: 81, lw: 4.5, j: 4 });
    title(this, 640, 165, 'JUEGO EN PAUSA', 52);

    makeButton(this, 640, 255, 360, 66, 'Reanudar', () => this.resume(), { seed: 82 });
    makeButton(this, 640, 337, 360, 66, 'Reiniciar nivel', () => {
      this.scene.stop('UI'); this.scene.stop();
      this.scene.start('Game', { episode: this.ep });
    }, { seed: 83, fill: 0xFDE68A });
    makeButton(this, 640, 419, 360, 66, 'Opciones', () => this.scene.launch('Options', { from: 'pause' }), { seed: 85, fill: 0xA78BFA });
    makeButton(this, 640, 501, 360, 66, 'Volver al mapa', () => {
      this.scene.stop('Game'); this.scene.stop('UI'); this.scene.start('Map');
    }, { seed: 84, fill: 0xE2E8F0 });

    // con las Opciones abiertas, Esc/P las cierran a ellas y no reanudan el juego
    const key = () => { if (!this.scene.isActive('Options')) this.resume(); };
    this.input.keyboard.on('keydown-ESC', key);
    this.input.keyboard.on('keydown-P', key);
  }

  resume() {
    this.scene.resume('Game');
    this.scene.resume('UI');
    this.scene.stop();
  }
}
