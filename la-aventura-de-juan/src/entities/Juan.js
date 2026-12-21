import Fighter from './Fighter.js';
import { CHARACTERS } from '../config/characters.js';
import { sfx } from '../util/audio.js';
import { dust } from '../util/fx.js';
import { GROUND_Y } from '../util/doodles.js';
import Puppet from './Puppet.js';
import { settings } from '../settings.js';

const ATTACK_TIME = 0.24;
const FALL_GRAVITY = 1100;   // gravedad extra al caer: la armadura es de metal pesado

export default class Juan extends Fighter {
  constructor(scene, x, y) {
    super(scene, x, y, 'juan', { ...CHARACTERS.juan, hp: 100 });
    this.armor = this.maxArmor = 100;
    this.blocking = false;
    this.blockBroken = 0;   // segundos sin poder bloquear (armadura rota)
    this.lastBlock = 0;
    this.attackCd = 0;
    this.attackT = 0;       // animación del golpe (igual con o sin escudo en alto)
    this.invuln = 0;
    this.stun = 0;
    this.pullVx = 0;        // arrastre del remolino de Nykus
    this.dead = false;
    this.speed = 270;
    this.jumpV = 650;
    this.jumpCut = 360;   // velocidad máxima de subida si soltás el botón (salto corto)
    this.combo = 0;
    this.comboT = 0;
    this.blockAge = 0;      // segundos desde que levantó el escudo (para el bloqueo perfecto)
    this.wasGrounded = true;
    this.dustT = 0;
    this.fallV = 0; this.prevVx = 0; this.state = 'idle';
    this.dashT = 0; this.dashCd = 0; this.slamming = false; this.dashHit = new Set();
    this.streak = 0; this.unstop = 0; this.armorStage = 0; this.rageT = 0;
    this.aura = scene.add.ellipse(x, y, 170, 250, 0xEF4444, 0).setDepth(9).setVisible(false);
    // El escudo de la armadura se ve siempre: abajo cuando camina, arriba cuando bloquea.
    this.shield = scene.add.image(x, y, 'shield').setOrigin(0.5).setDepth(12);
    // Estilo "con volumen": la marioneta dibuja a Juan; este sprite queda como caja de choque invisible.
    this.puppet = null;
    if (settings.style === 'volume') {
      this.puppet = new Puppet(scene, 'juan', { h: CHARACTERS.juan.h, depth: 10 });
      this.setVisible(false);
      this.shield.setVisible(false);
    }
  }

  flash(color = 0xDC2626, ms = 90) {
    super.flash(color, ms);
    if (this.puppet) this.puppet.flash(color, ms);
  }

  destroy(fromScene) {
    if (this.puppet) { this.puppet.destroy(); this.puppet = null; }
    if (this.aura) this.aura.destroy();
    super.destroy(fromScene);
  }

  syncPuppet(dt) {
    if (!this.puppet) return;
    this.puppet.update(dt, {
      x: this.x, y: this.y, facing: this.facing, vx: this.body.velocity.x, vy: this.body.velocity.y,
      grounded: this.grounded(), blocking: this.blocking || this.dashT > 0, attackP: this.attackT > 0 ? 1 - this.attackT / ATTACK_TIME : -1,
      hurt: this.stun > 0, dead: this.dead, alpha: this.alpha, armorBroken: this.blockBroken > 0,
      sx: this.scaleX / this.s0, sy: this.scaleY / this.s0, angle: this.dead ? this.angle : 0,
    });
  }

  handle(c, dt, game) {
    if (this.dead) { this.shield.setVisible(false); this.syncPuppet(dt); return; }
    this.invuln = Math.max(0, this.invuln - dt);
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.attackT = Math.max(0, this.attackT - dt);
    this.stun = Math.max(0, this.stun - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    if (this.comboT <= 0) this.combo = 0;
    this.dashT = Math.max(0, this.dashT - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.unstop = Math.max(0, this.unstop - dt);
    this.updateWear(dt, game);

    if (this.blockBroken > 0) {
      this.blockBroken -= dt;
      if (this.blockBroken <= 0) this.armor = Math.max(this.armor, 30);
    }

    const grounded = this.grounded();
    this.setGravityY(this.body.velocity.y > 0 && !this.slamming ? FALL_GRAVITY : 0);
    if (!grounded) this.fallV = Math.max(this.fallV, this.body.velocity.y);
    const s = c.s, p = c.p, live = game.started;
    this.blocking = live && s.block && this.blockBroken <= 0 && this.armor > 0 && grounded;
    this.blockAge = this.blocking ? this.blockAge + dt : 0;
    if (grounded && !this.wasGrounded && live) {
      const hard = this.fallV > 750;                          // caída larga: nube más grande y escombros
      this.squash(hard ? 1.3 : 1.18, hard ? 0.7 : 0.82, hard ? 120 : 80); dust(game, this.x, GROUND_Y, hard ? 9 : 5); sfx.land();
      if (hard) { game.debris(this.x, GROUND_Y, 7); game.cameras.main.shake(90, 0.003); }
    }
    if (grounded) this.fallV = 0;
    if (this.slamming && grounded) { this.slamming = false; game.groundSlam(); }
    this.wasGrounded = grounded;
    this.state = this.dead ? 'dead' : this.stun > 0 ? 'stunned' : this.slamming ? 'slamming' : this.dashT > 0 ? 'dashing'
      : !grounded ? 'jumping' : this.blocking ? 'blocking' : Math.abs(this.body.velocity.x) > 20 ? 'running' : 'idle';

    if (this.stun > 0) { this.slamming = false; this.dashT = 0; this.animate(dt, false); this.drawShield(); this.syncPuppet(dt); return; }

    let dir = live ? (s.right ? 1 : 0) - (s.left ? 1 : 0) : 0;
    if (this.blocking) dir = 0; // el escudo te ancla al piso

    let pull = this.pullVx;
    if (this.blocking && pull) {
      pull *= 0.15;                              // resistiendo el remolino
      this.armor = Math.max(0, this.armor - 14 * dt);
      this.lastBlock = game.time.now;
      if (this.armor <= 0) { this.blockBroken = 3; game.floatText(this.x, this.y - 250, '¡Armadura rota!', { color: '#DC2626' }); }
    }
    // pequeño impulso hacia adelante al pegar (si no está anclado por el escudo)
    const lunge = this.attackT > 0 && !this.blocking ? this.facing * 170 : 0;
    this.setVelocityX(dir * this.speed + pull + lunge);

    // Embestida de hombro: poco daño, pero empuja lejos a los monstruos
    if (live && p.dash && this.dashCd <= 0 && grounded && !this.blocking) {
      this.dashT = 0.32; this.dashCd = 1.3; this.dashHit = new Set();
      sfx.dash(); this.squash(1.25, 0.85, 120);
    }
    if (this.dashT > 0) {
      this.setVelocityX(this.facing * 640);
      this.dustT -= dt;
      if (this.dustT <= 0) { this.dustT = 0.05; dust(game, this.x - this.facing * 26, GROUND_Y, 2, this.facing); }
      game.juanCharge();
    }
    // Golpe sísmico: en el aire + abajo, cae como un yunque
    if (live && p.down && !grounded && !this.slamming && !this.blocking) {
      this.slamming = true; this.jumping = false;
      this.setVelocityY(1500); sfx.dash();
    }
    if (this.slamming) this.setVelocityX(dir * this.speed * 0.3);
    if (dir && !this.blocking) this.face(dir);

    if (live && p.jump && grounded && !this.blocking) { this.setVelocityY(-this.jumpV); this.jumping = true; sfx.jump(); this.squash(0.86, 1.16, 110); dust(game, this.x, GROUND_Y, 3); }
    // salto variable: si soltás el botón mientras subís, el salto se corta (mantenerlo = salto más alto)
    if (this.body.velocity.y >= 0) this.jumping = false;
    if (this.jumping && !(live && s.jump) && this.body.velocity.y < -this.jumpCut) { this.setVelocityY(-this.jumpCut); this.jumping = false; }
    if (!dir && grounded && Math.abs(this.prevVx) > 230 && live) dust(game, this.x - Math.sign(this.prevVx) * 14, GROUND_Y, 5, Math.sign(this.prevVx));   // frenada
    this.prevVx = this.body.velocity.x;
    if (dir && grounded && !this.blocking) {
      this.dustT -= dt;
      if (this.dustT <= 0) { this.dustT = 0.22; dust(game, this.x - this.facing * 22, GROUND_Y, 1, this.facing); sfx.step(); }
    }
    // Se puede pegar también con el escudo en alto (golpe de escudo): la animación es la misma.
    if (live && p.attack && this.attackCd <= 0) {
      this.attackCd = 0.38;
      this.attackT = ATTACK_TIME;
      this.combo += 1; this.comboT = 1.1;
      game.juanAttack(this.combo >= 3);
      if (this.combo >= 3) this.combo = 0;
    }

    if (!this.blocking && this.blockBroken <= 0 && game.time.now - this.lastBlock > 1500) {
      this.armor = Math.min(this.maxArmor, this.armor + 9 * dt);
    }
    this.animate(dt, dir !== 0);
    if (this.attackT > 0) {
      // se inclina hacia adelante al golpear
      this.angle = this.facing * Math.sin((1 - this.attackT / ATTACK_TIME) * Math.PI) * 15;
    }
    this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 20) % 2 ? 0.55 : 1);
    this.drawShield();
    this.syncPuppet(dt);
  }

  // Armadura gastada = más veloz pero más frágil; al cruzar cada cuarto saltan piezas.
  updateWear(dt, game) {
    const wear = 1 - this.armor / this.maxArmor;
    this.speed = 270 * (1 + 0.22 * wear);
    this.jumpV = 650 * (1 + 0.06 * wear);
    const stage = Math.min(3, Math.floor(wear * 4));
    if (stage > this.armorStage && game.started) game.armorPieces(this.x, this.y - 110, this.facing, 3 + stage);
    this.armorStage = stage;
    // brillo rojo en modo Imparable
    const on = this.unstop > 0 && !this.dead;
    this.aura.setVisible(on).setPosition(this.x, this.y - 105);
    if (on) {
      this.aura.setFillStyle(0xEF4444, 0.2 + 0.13 * Math.sin(game.time.now * 0.02));
      this.rageT -= dt;
      if (this.rageT <= 0) { this.rageT = 0.12; game.sparks[1].explode(1, this.x + Phaser.Math.Between(-35, 35), this.y - Phaser.Math.Between(40, 190)); }
    }
    game.hud.streak = this.streak; game.hud.unstop = this.unstop;
  }

  drawShield() {
    if (this.puppet) { this.shield.setVisible(false); return; }
    const s = this.shield, f = this.facing;
    const blocking = this.blocking, bash = this.attackT > 0;
    const broken = this.blockBroken > 0;
    const k = 1 - this.attackT / ATTACK_TIME;
    const thrust = bash ? Math.sin(k * Math.PI) * 42 : 0;
    s.setVisible(true);
    s.setPosition(this.x + f * ((blocking ? 66 : 40) + thrust), this.y - (blocking ? 118 : 86) + (blocking ? 0 : Math.sin(this.t * 0.012) * 2));
    s.setScale(blocking ? 0.66 : 0.4);
    s.setFlipX(f < 0);
    s.setAngle(f * (bash ? 18 : 0));
    s.setDepth(this.depth + 1);
    s.setAlpha(broken ? 0.45 : 1);
    if (broken) s.setTint(0x6B7280); else s.clearTint();
  }
}
