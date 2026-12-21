import { C, FONT, FONT_TEXT, skyBackground, sketchRect, makeButton, title } from '../util/sketch.js';
import { settings, saveSettings, DIFFICULTY } from '../settings.js';
import { resetProgress } from '../progress.js';
import { refreshMusic } from '../util/music.js';
import { sfx } from '../util/audio.js';

// Opciones: sonido, música, dificultad, pantalla completa y borrar progreso.
// from = 'menu' (pantalla propia) o 'pause' (se abre encima de la pausa)
export default class Options extends Phaser.Scene {
  constructor() { super('Options'); }

  init(data) { this.from = (data && data.from) || 'menu'; this.armed = false; }

  create() {
    if (this.from === 'menu') skyBackground(this, '#38BDF8', '#FEF08A', 'menu');
    else this.add.rectangle(640, 360, 1280, 720, 0x1e293b, 0.6).setInteractive();

    const g = this.add.graphics();
    sketchRect(g, 340, 60, 600, 628, { fill: C.paper, stroke: C.orange, seed: 301, lw: 4.5, j: 4 });
    title(this, 640, 112, 'Opciones', 56);

    const label = (key) => {
      if (key === 'sound') return 'Efectos: ' + (settings.sound ? 'sí' : 'no');
      if (key === 'music') return 'Música: ' + (settings.music ? 'sí' : 'no');
      if (key === 'style') return 'Estilo: ' + (settings.style === 'volume' ? 'con volumen' : 'dibujo original');
      return 'Dificultad: ' + DIFFICULTY[settings.difficulty].label;
    };

    const b1 = makeButton(this, 640, 190, 440, 58, label('sound'), () => {
      settings.sound = !settings.sound; saveSettings(); b1.label.setText(label('sound')); sfx.click();
    }, { size: 32, seed: 302, fill: 0x4ADE80 });
    const b2 = makeButton(this, 640, 258, 440, 58, label('music'), () => {
      settings.music = !settings.music; saveSettings(); refreshMusic(); b2.label.setText(label('music'));
    }, { size: 32, seed: 303, fill: 0xA78BFA });
    const b3 = makeButton(this, 640, 326, 440, 58, label('diff'), () => {
      settings.difficulty = settings.difficulty === 'easy' ? 'normal' : 'easy';
      saveSettings(); b3.label.setText(label('diff'));
    }, { size: 32, seed: 304, fill: 0xFB923C });
    const b6 = makeButton(this, 640, 424, 440, 62, label('style'), () => {
      settings.style = settings.style === 'volume' ? 'original' : 'volume'; saveSettings(); b6.label.setText(label('style'));
    }, { size: 30, seed: 308, fill: 0xF9A8D4 });
    this.add.text(640, 368, 'Fácil: monstruos más flojos y armadura más fuerte', {
      fontFamily: FONT_TEXT, fontStyle: '600', fontSize: '19px', color: '#64748B', align: 'center',
    }).setOrigin(0.5);

    let y = 490;
    if (this.sys.game.device.fullscreen.available) {
      const b4 = makeButton(this, 640, y, 440, 50, 'Pantalla completa', () => {
        if (this.scale.isFullscreen) this.scale.stopFullscreen(); else this.scale.startFullscreen();
      }, { size: 28, seed: 305, fill: 0x60A5FA });
      y += 56;
    }
    const b5 = makeButton(this, 640, y, 440, 50, 'Borrar progreso', () => {
      if (!this.armed) {
        this.armed = true; b5.label.setText('¿Seguro? Tocá de nuevo');
        this.time.delayedCall(3000, () => { this.armed = false; if (b5.label.active) b5.label.setText('Borrar progreso'); });
      } else {
        resetProgress(); this.armed = false; b5.label.setText('Progreso borrado'); sfx.hurt();
      }
    }, { size: 26, seed: 306, fill: 0xFCA5A5 });

    makeButton(this, 640, 618, 260, 50, 'Listo', () => this.close(), { size: 32, seed: 307 });
    this.input.keyboard.on('keydown-ESC', () => this.close());
  }

  close() {
    if (this.from === 'pause') this.scene.stop();
    else this.scene.start('Menu');
  }
}
