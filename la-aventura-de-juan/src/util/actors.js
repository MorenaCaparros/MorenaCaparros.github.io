// Personajes para las pantallas que no son el combate (menú, mapa, cuento, créditos, aliados en el juego).
// Según el estilo elegido en Opciones, un "actor" es una marioneta con volumen o el dibujo original del nene.
// Se mueve con a.x / a.y (pies) / a.offY, y se actualiza solo con el "update" de la escena.
import Puppet from '../entities/Puppet.js';
import { RIGS } from '../config/rigs.js';
import { settings } from '../settings.js';

export class Actor {
  constructor(scene, id, x, y, h, { flip = false, pose = 'idle', depth = 5, angle = 0, tint = null, force = false } = {}) {
    this.scene = scene; this.id = id;
    this.x = x; this.y = y; this.h = h; this.offY = 0;
    this.facing = flip ? -1 : 1;
    this.pose = pose; this.angle = angle; this.alpha = 1; this.vx = 0;
    this.attackT = 0; this.attackDur = 0.3;
    this.t = Math.random() * 10;
    this.pu = null; this.img = null;
    if ((force || settings.style === 'volume') && RIGS[id]) {
      this.pu = new Puppet(scene, id, { h, depth, bodyColor: id === 'endowork' ? (tint ?? 0xBBF7D0) : null });
      this.display = this.pu.c;
    } else {
      this.img = scene.add.image(x, y, id).setOrigin(0.5, 1).setDepth(depth);
      this.img.setScale(h / this.img.height);
      if (tint) this.img.setTint(tint);
      this.display = this.img;
    }
    this.listener = (time, delta) => this.tick(Math.min(delta / 1000, 0.05));
    scene.events.on('update', this.listener);
    this.tick(0.016);
  }

  get flipX() { return this.facing < 0; }

  get top() { return this.y + this.offY - this.h; }

  // golpe corto (Isabela disparando la honda, etc.)
  attack(dur = 0.35) { this.attackT = this.attackDur = dur; }

  tick(dt) {
    if (!this.display || !this.display.active) { this.destroy(); return; }
    this.t += dt;
    this.attackT = Math.max(0, this.attackT - dt);
    const y = this.y + this.offY;
    if (this.pu) {
      const flying = this.pose === 'fly';
      this.pu.update(dt, {
        x: this.x, y, facing: this.facing, vx: this.vx, vy: 0, grounded: !flying && this.pose !== 'jump',
        pose: this.attackT > 0 ? undefined : this.pose, attackP: this.attackT > 0 ? 1 - this.attackT / this.attackDur : -1,
        angle: this.angle, alpha: this.alpha,
      });
    } else {
      this.img.setPosition(this.x, y).setFlipX(this.facing < 0).setAlpha(this.alpha)
        .setAngle(this.angle + Math.sin(this.t * 2.4) * 2.5);
    }
  }

  destroy() {
    if (this.listener) { this.scene.events.off('update', this.listener); this.listener = null; }
    if (this.display && this.display.active) this.display.destroy();
  }
}

export const makeActor = (scene, id, x, y, h, opts) => new Actor(scene, id, x, y, h, opts);
export const hasRig = (id) => settings.style === 'volume' && !!RIGS[id];
