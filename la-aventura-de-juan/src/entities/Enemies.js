import Fighter from './Fighter.js';
import { CHARACTERS } from '../config/characters.js';
import { sfx } from '../util/audio.js';
import { GROUND_Y } from '../util/doodles.js';
import { alertMark } from '../util/fx.js';
import { diff, settings } from '../settings.js';
import Puppet from './Puppet.js';
import { RIGS } from '../config/rigs.js';

const hit = (a, b) => Phaser.Geom.Intersects.RectangleToRectangle(a, b);

// ---------------------------------------------------------------- base
class Monster extends Fighter {
  constructor(scene, x, y, id, hp, dropChance, { scale = 1 } = {}) {
    super(scene, x, y, id, { ...CHARACTERS[id], h: CHARACTERS[id].h * scale, hp: Math.round(hp * diff().enemyHp) });
    this.alive = true;
    this.stun = 0;
    this.stunTint = false;
    this.dropChance = dropChance;
    this.aggro = false;
    this.nameId = id;
    this.biteT = 0;
    this.puppet = null;
  }

  // Estilo "con volumen": una marioneta dibuja al monstruo; el sprite queda como caja de choque invisible.
  makePuppet(id, bodyColor) {
    if (settings.style !== 'volume' || !RIGS[id]) return;
    this.puppet = new Puppet(this.scene, id, { h: this.displayHeight, depth: 10, bodyColor });
    this.autoSync = true;
    this.setVisible(false);
  }

  syncPuppet(dt) {
    const p = this.puppet;
    if (!p) return;
    const cam = this.scene.cameras.main.worldView;
    const vis = this.x > cam.x - 280 && this.x < cam.right + 280;
    p.setVisible(vis);
    if (!vis) return;
    p.update(dt, {
      x: this.x, y: this.y, facing: this.facing, vx: this.body.velocity.x, vy: this.body.velocity.y, grounded: true,
      pose: this.state === 'windup' ? 'windup' : undefined, attackP: this.biteT > 0 ? 1 - this.biteT / 0.3 : -1,
      hurt: this.stun > 0 && !this.stunTint, dead: !this.alive, alpha: this.alpha,
      sx: this.scaleX / this.s0, sy: this.scaleY / this.s0, angle: this.alive && !this.launched ? 0 : this.angle,
    });
  }

  flash(color = 0xDC2626, ms = 90) {
    super.flash(color, ms);
    if (this.puppet) this.puppet.flash(color, ms);
  }

  untint() {
    super.untint();
    if (this.puppet) this.puppet.flashT = 0;
  }

  // parpadeo de aviso (naranja/blanco) también sobre la marioneta
  blink(color) {
    this.setTint(color);
    if (this.puppet) { if (color === 0xFFFFFF) this.puppet.flashT = 0; else { this.puppet.flashC = color; this.puppet.flashT = 0.07; } }
  }

  gapTo(tgt) {
    return Math.abs(tgt.x - this.x) - this.body.halfWidth - (tgt.body ? tgt.body.halfWidth : 20);
  }

  step(dt, game) {
    if (!this.alive) return;
    this.biteT = Math.max(0, this.biteT - dt);
    if (this.stun > 0) {
      this.stun -= dt;
      if (this.stun <= 0 && this.stunTint) { this.untint(); this.stunTint = false; }
      if (this.launched) {                                    // despedido por un bloqueo perfecto: gira en el aire
        if (!this.grounded()) this.angle += this.spinDir * dt * 780;
        else { this.launched = false; this.angle = 0; this.setVelocityX(0); this.squash(1.3, 0.7, 120); game.burst(this.x, GROUND_Y - 10, 0x64748B); }
      } else this.animate(dt, false);
      return;
    }
    if (!game.started) { this.setVelocityX(0); this.animate(dt, false); return; }
    this.ai(dt, game);
  }

  hurt(dmg, fromX, opts = {}) {
    if (!this.alive) return;
    this.hp -= dmg;
    this.flash(0xFFFFFF, 70);
    sfx.hit();
    this.aggro = true;
    const dir = Math.sign(this.x - fromX) || 1;
    if (!opts.noKnock) { this.stun = opts.stun ?? 0.22; this.setVelocityX(dir * (opts.knock ?? 230)); }
    this.scene.floatText(this.x, this.y - this.displayHeight - 10, '-' + Math.round(dmg), { size: 30 });
    if (this.hp <= 0) this.die();
  }

  // Aturdido por un bloqueo perfecto de Juan: cancela su ataque y queda indefenso un rato.
  stunFor(sec) {
    if (!this.alive) return;
    this.resetAttack();
    this.stun = sec;
    this.stunTint = true;
    this.setTint(0xFDE047);
    this.setVelocityX(0);
    if (this.puppet) { this.puppet.flashC = 0xFDE047; this.puppet.flashT = sec; }
  }

  // Bloqueo perfecto: sale volando por el aire dando vueltas
  launch(dir) {
    if (!this.alive || this.isBoss) return;
    this.stunFor(1.6);
    this.launched = true; this.spinDir = dir;
    this.setVelocity(dir * 360, -640);
  }

  resetAttack() {}

  // Zona que va a golpear en este momento (para dibujar el aviso), o null
  dangerRect() { return null; }

  die() {
    if (!this.alive) return;
    this.alive = false;
    this.scene.removeEnemy(this);
    if (Math.random() < this.dropChance) this.scene.dropHeart(this.x);
    this.body.enable = false;
    this.scene.tweens.add({
      targets: this, angle: this.facing > 0 ? -80 : 80, alpha: 0, y: this.y + 10, duration: 650,
      onComplete: () => this.destroy(),
    });
  }

  // Muerde a Juan o a la barricada que esté en el medio.
  strike(game, tgt, dmg, opts) {
    if (tgt === game.juan) game.damageJuan(dmg, this.x, { ...opts, src: this });
    else tgt.hurt(dmg);
  }
}

// ---------------------------------------------------------------- Endowork (tres variantes por color)
const VARIANTS = {
  normal: { hp: 30, spd: [60, 90], windup: 0.5, dmg: 10, scale: 1, cool: 1.1, kb: 1, st: 1, tints: [0xBBF7D0, 0xFBCFE8, 0xFDE68A, 0xA5F3FC] },
  fast: { hp: 18, spd: [125, 150], windup: 0.38, dmg: 8, scale: 0.88, cool: 0.9, kb: 0.8, st: 0.6, tints: [0xFFB36B] },
  helmet: { hp: 22, spd: [58, 82], windup: 0.5, dmg: 10, scale: 1, cool: 1.1, kb: 1, st: 1, tints: [0xBBF7D0, 0xFBCFE8, 0xFDE68A, 0xA5F3FC] },
  pup: { hp: 9, spd: [135, 170], windup: 0.3, dmg: 4, scale: 0.6, cool: 0.9, kb: 0.6, st: 0.5, tints: [0xFECACA, 0xDDD6FE, 0xBAE6FD, 0xFDE68A] },
  tank: { hp: 70, spd: [42, 55], windup: 0.7, dmg: 15, scale: 1.22, cool: 1.5, kb: 0.3, st: 0.3, tints: [0x93A8FF] },
};

export class Endowork extends Monster {
  constructor(scene, x, y, variant = 'normal') {
    const V = VARIANTS[variant] || VARIANTS.normal;
    super(scene, x, y, 'endowork', V.hp, variant === 'tank' ? 0.5 : variant === 'pup' ? 0.12 : 0.3, { scale: V.scale });
    this.V = V;
    this.variant = variant;
    this.baseTint = Phaser.Utils.Array.GetRandom(V.tints);
    this.untint();
    this.makePuppet('endowork', this.baseTint);
    this.speed = Phaser.Math.Between(V.spd[0], V.spd[1]);
    this.state = 'walk';
    this.timer = 0;
    this.cool = Math.random() * 0.6;
    this.face(-1);
    if (variant === 'helmet') this.helmet = scene.add.graphics().setDepth(11);
  }

  resetAttack() { this.state = 'walk'; this.cool = 0.6; }

  // Casco gris con trazo negro, sobre la cabeza (la cabeza ocupa ~80% del ancho, arriba de todo)
  drawHelmet() {
    const g = this.helmet;
    if (!g) return;
    const r = this.displayWidth * 0.34;
    g.clear();
    g.fillStyle(0x94A3B8, 1).lineStyle(4, 0x111827, 1);
    g.beginPath(); g.arc(0, 0, r, Math.PI, 0, false); g.closePath(); g.fillPath(); g.strokePath();
    g.fillStyle(0x64748B, 1).fillRect(-r - 5, -2, r * 2 + 10, 9).strokeRect(-r - 5, -2, r * 2 + 10, 9);
    g.lineStyle(3, 0x111827, 1).lineBetween(0, -r, 0, -2);
    g.setPosition(this.x, this.y - this.displayHeight * 0.9);
    g.setAngle(this.angle);
    g.setAlpha(this.alpha);
  }

  preUpdate(t, d) {
    super.preUpdate(t, d);
    if (this.helmet) this.drawHelmet();
  }

  // El casco sale volando y se pierde
  dropHelmet() {
    const g = this.helmet;
    if (!g) return;
    this.helmet = null;
    const d = -this.facing;
    this.scene.tweens.add({
      targets: g, x: g.x + d * 70, y: GROUND_Y - 6, angle: d * 220, duration: 420, ease: 'Quad.easeIn',
      onComplete: () => this.scene.tweens.add({ targets: g, alpha: 0, delay: 500, duration: 400, onComplete: () => g.destroy() }),
    });
  }

  die() {
    if (this.helmet) this.dropHelmet();
    super.die();
  }

  // Los naranjas y sobre todo los azules se dejan empujar menos: si no, Juan los mantiene siempre aturdidos.
  hurt(dmg, fromX, opts = {}) {
    if (this.helmet) {
      // El casco aguanta el primer golpe común; la embestida, el golpe sísmico y Edric lo sacan y pegan igual.
      if (!(opts.charge || opts.slam || opts.edric || opts.breakHelmet)) {
        sfx.clang();
        this.aggro = true;
        this.scene.burst(this.x, this.y - this.displayHeight * 0.9, 0xFDE047);
        this.scene.floatText(this.x, this.y - this.displayHeight - 10, '¡CLANG!', { size: 30, color: '#64748B' });
        this.dropHelmet();
        this.setVelocityX((Math.sign(this.x - fromX) || 1) * 120);
        return;
      }
      this.dropHelmet();
    }
    super.hurt(dmg, fromX, { ...opts, knock: (opts.knock ?? 230) * this.V.kb, stun: (opts.stun ?? 0.22) * this.V.st });
  }

  dangerRect() {
    if (this.state !== 'windup') return null;
    const k = this.V.scale < 0.7 ? 0.6 : 1;
    return new Phaser.Geom.Rectangle(this.facing > 0 ? this.x : this.x - 120 * k, GROUND_Y - 150 * k, 120 * k, 150 * k);
  }

  ai(dt, game) {
    const j = game.juan;
    if (j.dead) { this.setVelocityX(0); this.animate(dt, false); return; }
    const tgt = game.pickTarget(this);
    const dx = tgt.x - this.x, dir = Math.sign(dx) || 1;
    // burbuja lenta de Isabela: todo va a cámara lenta mientras dura
    let slowK = 1;
    if (this.slowT > 0) { this.slowT -= dt; slowK = 0.35; dt *= slowK; this.setTint(0x93C5FD); if (this.slowT <= 0) this.untint(); }
    this.cool -= dt;
    let moving = false, skip = false;

    if (!this.aggro) {
      if (Math.abs(j.x - this.x) < 800) this.aggro = true;
      this.setVelocityX(0);
    } else if (this.state === 'walk') {
      this.face(dir);
      if (this.gapTo(tgt) > 38) { this.setVelocityX(dir * this.speed * slowK); moving = true; }
      else {
        this.setVelocityX(0);
        if (this.cool <= 0) { this.state = 'windup'; this.timer = this.V.windup; alertMark(game, this); }
      }
    } else if (this.state === 'windup') {
      this.setVelocityX(0);
      this.timer -= dt;
      this.blink(Math.floor(this.timer * 14) % 2 ? 0xFDBA74 : 0xFFFFFF);
      skip = true;                                             // anticipación: se echa hacia atrás
      this.angle = -this.facing * 14 * (1 - Math.max(0, this.timer) / this.V.windup);
      if (this.timer <= 0) {
        this.untint();
        this.squash(1.22, 0.82, 110); this.setVelocityX(this.facing * 240); this.biteT = 0.3;   // y se lanza a morder
        this.angle = this.facing * 12;
        if (this.gapTo(tgt) < 60) this.strike(game, tgt, this.V.dmg);
        this.state = 'walk';
        this.cool = this.V.cool;
      }
    }
    if (!skip) this.animate(dt, moving);
  }
}

// ---------------------------------------------------------------- Vaxto (mini-jefe)
export class Vaxto extends Monster {
  constructor(scene, x, y) {
    super(scene, x, y, 'vaxto', CHARACTERS.vaxto.hp ?? 260, 1);
    this.state = 'chase';
    this.timer = 0;
    this.cool = 2;
    this.hitDone = false;
    this.dashDir = 1;
    this.face(-1);
  }

  hurt(dmg, fromX, opts = {}) {
    // Cansado después de embestir: recibe más daño.
    super.hurt(this.state === 'recover' ? dmg * 1.5 : dmg, fromX, { ...opts, knock: 60, stun: 0.05 });
  }

  // Aturdido: queda "cansado" (recibe más daño) en vez de seguir embistiendo.
  resetAttack() { this.state = 'recover'; this.timer = 0.4; this.untint(); }

  dangerRect() {
    if (this.state === 'telegraph') {
      return new Phaser.Geom.Rectangle(this.dashDir > 0 ? this.x : this.x - 430, GROUND_Y - 190, 430, 190);
    }
    if (this.state === 'slap') return new Phaser.Geom.Rectangle(this.facing > 0 ? this.x : this.x - 130, GROUND_Y - 170, 130, 170);
    return null;
  }

  ai(dt, game) {
    const j = game.juan;
    if (j.dead) { this.setVelocityX(0); this.animate(dt, false); return; }
    const tgt = game.pickTarget(this);
    const dx = tgt.x - this.x, dir = Math.sign(dx) || 1;
    this.cool -= dt;
    let moving = false, skip = false;

    if (!this.aggro) {
      if (Math.abs(j.x - this.x) < 900) { this.aggro = true; game.onVaxtoAggro && game.onVaxtoAggro(); }
      this.setVelocityX(0);
    } else if (this.state === 'chase') {
      this.face(dir);
      this.setVelocityX(dir * 95); moving = true;
      if (this.cool <= 0 && Math.abs(dx) < 620) {
        this.state = 'telegraph'; this.timer = 0.8; this.dashDir = dir; sfx.roar(); alertMark(game, this);
      } else if (this.gapTo(tgt) < 30) { this.state = 'slap'; this.timer = 0.4; alertMark(game, this); }
    } else if (this.state === 'slap') {
      this.setVelocityX(0); this.timer -= dt;
      this.setTint(Math.floor(this.timer * 14) % 2 ? 0xFDBA74 : 0xFFFFFF);
      if (this.timer <= 0) {
        this.untint();
        if (this.gapTo(tgt) < 60) this.strike(game, tgt, 14);
        this.state = 'chase'; this.cool = Math.max(this.cool, 0.8);
      }
    } else if (this.state === 'telegraph') {
      this.setVelocityX(0); this.face(this.dashDir); this.timer -= dt;
      this.setTint(Math.floor(this.timer * 16) % 2 ? 0xEF4444 : 0xFFFFFF);
      this.x += (Math.random() - 0.5) * 4; // temblor
      skip = true; this.angle = -this.dashDir * Math.min(12, (0.8 - this.timer) * 22);   // se agacha para embestir
      if (this.timer <= 0) { this.untint(); this.state = 'dash'; this.timer = 0.55; this.hitDone = false; }
    } else if (this.state === 'dash') {
      this.setVelocityX(this.dashDir * 640); moving = true; this.timer -= dt;
      const r = this.bodyRect();
      if (!this.hitDone && hit(r, j.bodyRect())) {
        this.hitDone = true;
        game.damageJuan(20, this.x, { knock: 450, armorMul: 1.6, src: this });
      }
      for (const b of game.barricadeList) {
        if (b.active && hit(new Phaser.Geom.Rectangle(r.x - 20, r.y, r.width + 40, r.height), b.bodyRect())) {
          b.hurt(60); this.timer = 0; this.setVelocityX(0); break;
        }
      }
      if (this.timer <= 0) { this.state = 'recover'; this.timer = 1.3; this.setVelocityX(0); }
    } else if (this.state === 'recover') {
      this.setVelocityX(0); this.timer -= dt;
      this.angle = Math.sin(this.t * 0.02) * 4; // jadeando
      if (this.timer <= 0) { this.state = 'chase'; this.cool = 2.2; }
      return;
    }
    if (!skip) this.animate(dt, moving);
  }
}

// ---------------------------------------------------------------- Nykus (jefe del Episodio 5)
export class Nykus extends Monster {
  constructor(scene, x, y) {
    super(scene, x, y, 'nykus', CHARACTERS.nykus.hp ?? 1000, 0);
    this.state = 'walk';
    this.timer = 0;
    this.cool = 2;
    this.fury = 0;
    this.aggro = true;
    this.isBoss = true;
    this.vortexT = 0;
  }

  get mouthX() { return this.x; }
  get mouthY() { return this.y - this.displayHeight * 0.45; }

  hurt(dmg, fromX, opts = {}) {
    let d = dmg;
    if (this.state === 'tired') d *= 1.5;
    // Edric golpea doble mientras Nykus está absorbiendo.
    if (this.state === 'vortex' && opts.edric) d *= 2;
    if (this.state !== 'vortex' && this.state !== 'fury_intro') this.fury = Math.min(100, this.fury + d * 0.22);
    super.hurt(d, fromX, { noKnock: true });
  }

  setState(s, t = 0) { this.state = s; this.timer = t; }

  // Un bloqueo perfecto lo deja agotado (recibe más daño): es la mejor ventana para atacarlo.
  stunFor(sec) {
    if (!this.alive || this.state === 'vortex' || this.state === 'fury_intro') return;
    this.untint();
    this.setVelocityX(0);
    this.setState('tired', sec + 0.8);
  }

  dangerRect() {
    if (this.state === 'claw_tele') return this.attackRect('claw');
    if (this.state === 'hand_tele') return this.attackRect('hand');
    return null;
  }

  // Zona de cada ataque (el mismo rectángulo se usa para avisar y para pegar)
  attackRect(kind) {
    const j = this.scene.juan;
    const dir = (this.aimDir = j ? (Math.sign(j.x - this.x) || 1) : 1);
    const reach = kind === 'claw' ? 360 : 300;
    const x0 = dir > 0 ? this.x : this.x - reach;
    return kind === 'claw'
      ? new Phaser.Geom.Rectangle(x0, GROUND_Y - 110, reach, 110)
      : new Phaser.Geom.Rectangle(x0, GROUND_Y - 320, reach, 200);
  }

  ai(dt, game) {
    const j = game.juan;
    const dx = j.x - this.x, dir = Math.sign(dx) || 1;
    this.timer -= dt;
    this.cool -= dt;
    const calm = ['walk', 'rest'].includes(this.state);
    if (calm) this.fury = Math.min(100, this.fury + 3 * dt);
    let moving = false, skip = false;

    if (j.dead) { this.setVelocityX(0); this.animate(dt, false); return; }

    if (calm && this.fury >= 100) {
      this.setState('fury_intro', 1.5);
      sfx.roar();
      game.banner('¡NYKUS ESTÁ FURIOSO!');
      game.cameras.main.shake(1200, 0.006);
      game.onNykusFury && game.onNykusFury();
    }

    switch (this.state) {
      case 'walk':
        this.setVelocityX(Math.abs(dx) > 300 ? dir * 55 : 0); moving = Math.abs(dx) > 300;
        if (Math.abs(dx) < 340 && this.cool <= 0) { this.setState('claw_tele', 0.65); this.setVelocityX(0); alertMark(game, this); }
        break;
      case 'claw_tele':
        this.setVelocityX(0);
        skip = true; this.angle = -dir * 5 * (1 - Math.max(0, this.timer) / 0.65);
        this.setTint(Math.floor(this.timer * 14) % 2 ? 0xFCA5A5 : 0xFFFFFF);
        if (this.timer <= 0) {
          this.untint(); this.clawHit(game, 'claw'); this.setState('hand_tele', 0.5); alertMark(game, this, '#F97316');
        }
        break;
      case 'hand_tele':
        this.setVelocityX(0);
        skip = true; this.angle = -dir * 6 * (1 - Math.max(0, this.timer) / 0.5);
        this.setTint(Math.floor(this.timer * 18) % 2 ? 0xFDBA74 : 0xFFFFFF);
        if (this.timer <= 0) { this.untint(); this.clawHit(game, 'hand'); this.setState('rest', 1); }
        break;
      case 'rest':
        this.setVelocityX(0);
        if (this.timer <= 0) { this.setState('walk'); this.cool = 1.3; }
        break;
      case 'fury_intro':
        this.setVelocityX(0);
        this.x += (Math.random() - 0.5) * 5;
        if (this.timer <= 0) { this.setState('vortex', 6.5); }
        break;
      case 'vortex':
        this.setVelocityX(0);
        if (this.timer <= 0) { this.endVortex(game); }
        break;
      case 'tired':
        this.setVelocityX(0);
        this.angle = Math.sin(this.t * 0.012) * 3;
        if (this.timer <= 0) { this.setState('walk'); this.cool = 1; }
        return;
    }
    if (!skip) this.animate(dt, moving);
  }

  // Zarpazo bajo (se esquiva saltando) y manotazo alto (hay que bloquear).
  clawHit(game, kind) {
    const rect = this.attackRect(kind);
    const dir = this.aimDir;
    const reach = kind === 'claw' ? 360 : 300;
    sfx.swoosh();
    game.slashFx(this.x + dir * reach * 0.5, kind === 'claw' ? GROUND_Y - 55 : GROUND_Y - 220, dir, reach);
    if (hit(rect, game.juan.bodyRect())) {
      game.damageJuan(kind === 'claw' ? 16 : 12, this.x, { knock: 380, src: this });
    }
  }

  vortexBite(game) {
    game.damageJuan(30, this.x, { unblockable: true, knock: 750, src: this });
    sfx.roar();
    this.fury = 0;
    this.setState('tired', 2.6);
  }

  endVortex() {
    this.fury = 0;
    this.setState('tired', 2.6);
  }
}

// ---------------------------------------------------------------- Barricada de Isabela
export class Barricade extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'barricade');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setDepth(9);
    this.body.setImmovable(true);
    this.body.allowGravity = false;
    this.hp = 90;
    this.life = 8;
    this.isBarricade = true;
  }

  bodyRect() {
    const b = this.body;
    return new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height);
  }

  hurt(d) {
    this.hp -= d;
    this.setTintFill(0xFFFFFF);
    this.scene.time.delayedCall(70, () => { if (this.active) this.clearTint(); });
    if (this.hp <= 0) this.breakUp();
  }

  breakUp() {
    if (!this.active) return;
    this.scene.removeBarricade(this);
    this.body.enable = false;
    this.scene.tweens.add({ targets: this, alpha: 0, angle: 15, y: this.y + 10, duration: 300, onComplete: () => this.destroy() });
  }
}
