import { C, FONT, FONT_TEXT, skyBackground, makeButton } from '../util/sketch.js';
import { getProgress } from '../progress.js';
import { startMusic } from '../util/music.js';
import { makeActor } from '../util/actors.js';

// Portada: atardecer de aventura, héroes en acción y el jefe acechando de fondo.
export default class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    startMusic('menu');
    skyBackground(this, ['#2B1B6B', '#9D2B8F', '#FF7A59', '#FFC77A'], null, 'menu2');
    this.scenery();
    this.heroes();

    // título
    const t1 = this.add.text(330, 98, 'LA AVENTURA', {
      fontFamily: FONT, fontSize: '70px', color: '#FFFFFF', stroke: '#1B2540', strokeThickness: 12,
    }).setOrigin(0.5).setRotation(-0.04);
    t1.setShadow(0, 7, '#0B1224', 0, true, true);
    const t2 = this.add.text(330, 190, 'DE JUAN', {
      fontFamily: FONT, fontSize: '136px', color: '#FFD23F', stroke: '#1B2540', strokeThickness: 18,
    }).setOrigin(0.5).setRotation(-0.04);
    t2.setShadow(0, 10, '#7C2D12', 0, true, true);
    this.tweens.add({ targets: [t1, t2], y: '+=7', yoyo: true, repeat: -1, duration: 1700, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: t2, scale: { from: 0.4, to: 1 }, duration: 520, ease: 'Back.easeOut' });

    const rb = this.add.graphics();
    rb.fillStyle(0x1B2540, 0.72).fillRoundedRect(110, 268, 440, 40, 20);
    rb.lineStyle(3, 0xFFD23F, 1).strokeRoundedRect(110, 268, 440, 40, 20);
    this.add.text(330, 288, 'Dibujos y personajes de un pequeño creador', {
      fontFamily: FONT_TEXT, fontStyle: '600', fontSize: '20px', color: '#FDE68A',
    }).setOrigin(0.5);

    // botones
    const p = getProgress();
    const play = makeButton(this, 330, 372, 400, 96, p.done.length ? 'CONTINUAR' : 'JUGAR', () => {
      this.scene.start('Game', { episode: Math.min(p.unlocked, 5) });
    }, { size: 58, fill: 0x22C55E });
    this.tweens.add({ targets: play, scale: 1.04, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' });
    makeButton(this, 228, 470, 196, 66, 'Historia', () => this.scene.start('StoryIndex'), { size: 30, fill: 0x3B82F6 });
    makeButton(this, 432, 470, 196, 66, 'Episodios', () => this.scene.start('Map'), { size: 30, fill: 0x8B5CF6 });
    makeButton(this, 228, 548, 196, 66, 'Vestuario', () => this.scene.start('Wardrobe', { back: 'Menu' }), { size: 30, fill: 0xEC4899 });
    makeButton(this, 432, 548, 196, 66, 'Opciones', () => this.scene.start('Options', { from: 'menu' }), { size: 30, fill: 0xF59E0B });
    makeButton(this, 330, 626, 190, 54, 'Créditos', () => this.scene.start('Credits'), { size: 24, fill: 0x64748B });
  }

  // Héroes en pose de combate (Juan con el escudo en alto, Isabela con la honda, Pedro mirando) y Edric volando.
  heroes() {
    makeActor(this, 'pedro', 700, 700, 230, { depth: 6 });
    this.juan = makeActor(this, 'juan', 880, 705, 470, { depth: 7, pose: 'block' });
    this.isa = makeActor(this, 'isabela', 1110, 700, 320, { depth: 6 });
    this.time.addEvent({ delay: 1900, loop: true, callback: () => this.isa.attack(0.45) });
    this.time.addEvent({ delay: 3300, loop: true, callback: () => this.juan.attack(0.3) });

    // Edric cruza el cielo cada tanto
    const e = makeActor(this, 'edric', -200, 250, 250, { depth: -45, pose: 'fly', angle: 78 });
    const fly = () => {
      e.x = -200; e.y = 150 + Math.random() * 120;
      this.tweens.add({ targets: e, x: 1500, duration: 2600, ease: 'Sine.easeInOut' });
    };
    this.time.addEvent({ delay: 7000, loop: true, callback: fly });
    this.time.delayedCall(1500, fly);
  }

  scenery() {
    const g = this.add.graphics().setDepth(-90);
    // sol grande bajando entre las montañas
    g.fillStyle(0xFFE08A, 0.18).fillCircle(930, 470, 250);
    g.fillStyle(0xFFE08A, 0.3).fillCircle(930, 470, 175);
    g.fillStyle(0xFFF3B0, 1).fillCircle(930, 470, 118);
    // montañas en tres capas
    const range = (col, base, pts) => {
      g.fillStyle(col, 1).beginPath().moveTo(0, 720).lineTo(0, base);
      for (const [x, y] of pts) g.lineTo(x, y);
      g.lineTo(1280, base).lineTo(1280, 720).closePath().fillPath();
    };
    range(0x7A2D86, 470, [[120, 400], [260, 470], [420, 360], [580, 460], [760, 380], [940, 470], [1120, 370], [1280, 440]]);
    range(0x4B2078, 520, [[80, 470], [230, 540], [380, 430], [560, 520], [720, 450], [900, 540], [1080, 440], [1280, 520]]);
    range(0x2A1355, 580, [[140, 540], [300, 600], [470, 520], [650, 590], [840, 530], [1020, 600], [1200, 540], [1280, 570]]);
    // nubes que se mueven despacio
    for (const [x, y, s, d] of [[200, 110, 1.1, 60000], [700, 70, 0.8, 80000], [1100, 150, 1, 70000]]) {
      const cg = this.add.graphics().setDepth(-80);
      cg.fillStyle(0xFFD6E8, 0.55);
      for (const [dx, dy, r] of [[0, 0, 34], [38, -14, 42], [86, 0, 32], [44, 10, 40]]) cg.fillCircle(dx * s, dy * s, r * s);
      cg.setPosition(x, y);
      this.tweens.add({ targets: cg, x: x + 160, duration: d / 5, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    // rayos de luz girando detrás de los héroes
    const rays = this.add.graphics({ x: 900, y: 560 }).setDepth(-60);
    rays.fillStyle(0xFFF3B0, 0.1);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      rays.fillTriangle(0, 0, Math.cos(a) * 900, Math.sin(a) * 900, Math.cos(a + 0.12) * 900, Math.sin(a + 0.12) * 900);
    }
    this.tweens.add({ targets: rays, angle: 360, duration: 90000, repeat: -1 });
    // Nykus acechando como silueta
    const ny = this.add.image(1200, 700, 'nykus').setOrigin(0.5, 1).setDepth(-50).setTint(0x1B0B3A).setAlpha(0.6);
    ny.setScale(640 / ny.height);
    this.tweens.add({ targets: ny, y: 712, angle: 1.5, yoyo: true, repeat: -1, duration: 3200, ease: 'Sine.easeInOut' });
    // piso con pasto
    const f = this.add.graphics().setDepth(-40);
    f.fillStyle(0x1E8E55, 1).fillEllipse(300, 790, 1100, 250).fillEllipse(1000, 800, 1200, 240);
    f.fillStyle(0x2FB36B, 1).fillRect(0, 686, 1280, 40);
    f.lineStyle(5, C.ink, 1).lineBetween(0, 686, 1280, 686);
    f.fillStyle(0x145C37, 1).fillRect(0, 700, 1280, 30);
    // chispitas que suben
    this.add.particles(0, 0, 'spark_y', {
      x: { min: 0, max: 1280 }, y: 740, lifespan: 5200, speedY: { min: -50, max: -110 }, speedX: { min: -14, max: 14 },
      scale: { start: 0.42, end: 0 }, alpha: { start: 0.9, end: 0 }, frequency: 240, rotate: { min: 0, max: 360 },
    }).setDepth(2);
  }
}
