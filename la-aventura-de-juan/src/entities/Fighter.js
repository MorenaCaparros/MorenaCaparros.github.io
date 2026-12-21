import { GROUND_Y } from '../util/doodles.js';

// Base de todos los personajes: un dibujo con cuerpo físico, origen en los pies.
export default class Fighter extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, id, { h, bw = 0.4, bh = 0.95, hp = 100, tint = 0xFFFFFF }) {
    super(scene, x, y, id);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    const img = scene.textures.get(id).getSourceImage();
    this.fw = img.width;
    this.fh = img.height;
    this.s0 = h / this.fh;
    this.setScale(this.s0);
    // La caja de choque es más chica que el dibujo (los brazos y espadas no cuentan).
    this.body.setSize(this.fw * bw, this.fh * bh, false);
    this.body.setOffset(this.fw * (1 - bw) / 2, this.fh * (1 - bh));
    this.setCollideWorldBounds(true);
    this.setDepth(10);
    this.hp = this.maxHp = hp;
    this.facing = 1;
    this.t = Math.random() * 1000;
    this.baseTint = tint;
    this.untint();
    // sombra en el piso
    this.shadow = scene.add.ellipse(x, GROUND_Y + 4, 10, 16, 0x1e293b, 0.28).setDepth(2);
    this.shadowW = this.displayWidth * 0.55;
  }

  untint() { this.setTint(this.baseTint); }

  // Aplastar / estirar (saltos y aterrizajes con más vida)
  squash(kx = 1.14, ky = 0.86, ms = 90) {
    this.scene.tweens.add({
      targets: this, scaleX: this.s0 * kx, scaleY: this.s0 * ky, duration: ms, yoyo: true, ease: 'Quad.easeOut',
      onComplete: () => { if (this.active) this.setScale(this.s0); },
    });
  }

  preUpdate(t, d) {
    super.preUpdate(t, d);
    if (this.autoSync && this.puppet) this.syncPuppet(Math.min(d / 1000, 0.05));
    if (!this.shadow) return;
    const lift = Phaser.Math.Clamp((GROUND_Y - this.y) / 260, 0, 1);
    this.shadow.setPosition(this.x, GROUND_Y + 4)
      .setSize(this.shadowW * (1 - lift * 0.45), 16)
      .setAlpha(0.28 * (1 - lift * 0.6) * this.alpha);
    this.shadow.setDisplaySize(this.shadowW * (1 - lift * 0.45), 16);
  }

  destroy(fromScene) {
    if (this.puppet) { this.puppet.destroy(); this.puppet = null; }
    if (this.shadow) { this.shadow.destroy(); this.shadow = null; }
    super.destroy(fromScene);
  }

  face(d) {
    if (d) { this.facing = d; this.setFlipX(d < 0); }
  }

  grounded() { return this.body.blocked.down || this.body.touching.down; }

  bodyRect() {
    const b = this.body;
    return new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height);
  }

  flash(color = 0xDC2626, ms = 90) {
    this.setTintFill(color);
    this.scene.time.delayedCall(ms, () => { if (this.active) this.untint(); });
  }

  // Los dibujos no tienen cuadros de animación: se balancean por código.
  animate(dt, moving) {
    this.t += dt * 1000;
    if (!this.grounded()) {
      const lean = Phaser.Math.Clamp(this.body.velocity.y * 0.012, -10, 10) * this.facing;
      this.angle = Phaser.Math.Linear(this.angle, lean, 0.2);
    } else if (moving) {
      this.angle = Math.sin(this.t * 0.015) * 5;
    } else {
      this.angle = Math.sin(this.t * 0.003) * 1.2;
    }
  }
}
