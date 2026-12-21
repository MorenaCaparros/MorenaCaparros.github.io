import { C, FONT, skyBackground } from '../util/sketch.js';
import { sfx } from '../util/audio.js';
import { EPISODES } from '../config/episodes.js';
import { makeTheme, GROUND_Y, SKY } from '../util/doodles.js';
import { Controls } from '../controls.js';
import { completeEpisode } from '../progress.js';
import { diff } from '../settings.js';
import { hitWord, pop, dust } from '../util/fx.js';
import { startMusic, setIntensity } from '../util/music.js';
import { CHARACTERS } from '../config/characters.js';
import { makeActor } from '../util/actors.js';
import Juan from '../entities/Juan.js';
import { Endowork, Vaxto, Nykus, Barricade } from '../entities/Enemies.js';

const SPAWN = { endowork: Endowork, vaxto: Vaxto, nykus: Nykus };
const ISABELA_CD = 12, EDRIC_CD = 15;

let lastEpisodeRun = 0;

export default class Game extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) { this.epNum = (data && data.episode) || 1; }

  create() {
    const ep = this.ep = EPISODES[this.epNum - 1];
    const W = this.W = ep.width;
    this.ending = false;
    this.started = false;
    this.boss = null;
    this.freezeT = 0;
    this.perfects = 0;
    this.barked = {};
    this.barkC = null;
    startMusic(ep.theme);

    this.physics.world.setBounds(0, 0, W, 720);
    this.cameras.main.setBounds(0, 0, W, 720);
    skyBackground(this, SKY[ep.theme][0], SKY[ep.theme][1], ep.theme);
    makeTheme(this, ep.theme);
    this.bgFar = this.add.tileSprite(0, 0, 1280, 720, 'far_' + ep.theme).setOrigin(0).setScrollFactor(0).setDepth(-60);
    this.bgMid = this.add.tileSprite(0, 0, 1280, 720, 'mid_' + ep.theme).setOrigin(0).setScrollFactor(0).setDepth(-55);
    this.add.tileSprite(0, GROUND_Y - 8, W, 150, 'ground_' + ep.theme).setOrigin(0).setDepth(1);
    this.ground = this.add.rectangle(W / 2, GROUND_Y + 40, W, 80, 0x000000, 0);
    this.physics.add.existing(this.ground, true);

    this.enemyList = [];
    this.barricadeList = [];
    this.hearts = [];
    this.pebbles = [];
    this.edrics = [];
    this.barG = this.add.graphics().setDepth(45);
    this.fxG = this.add.graphics().setDepth(20);
    // chispas de colores para golpes y confeti
    this.sparks = ['spark_y', 'spark_r', 'spark_b'].map((k) => this.add.particles(0, 0, k, {
      speed: { min: 140, max: 430 }, angle: { min: 0, max: 360 }, lifespan: { min: 320, max: 640 },
      scale: { start: 1.1, end: 0 }, rotate: { start: 0, end: 360 }, gravityY: 520, emitting: false,
    }).setDepth(41));

    // viñeta roja que aparece cuando Nykus crea el remolino
    this.vig = this.add.rectangle(640, 360, 1280, 720, 0x7F1D1D, 0).setScrollFactor(0).setDepth(30);

    // Pedro mira la aventura desde el principio del nivel.
    this.pedro = makeActor(this, 'pedro', 330, GROUND_Y, 185, { depth: 5 });
    this.flag = this.add.image(W - 170, GROUND_Y, 'flag').setOrigin(0.5, 1).setDepth(4);
    this.flag.setVisible(!ep.boss).setAlpha(0.35);

    this.juan = new Juan(this, 160, GROUND_Y - 4);
    this.physics.add.collider(this.juan, this.ground);
    this.physics.add.collider(this.enemyList, this.ground);
    this.physics.add.collider(this.enemyList, this.barricadeList);
    this.buildLevel(ep);
    for (const s of ep.enemies) this.spawn(s.type, s.x, s.variant);
    this.totalEnemies = this.enemyList.length;
    this.cleared = false;

    this.cameras.main.startFollow(this.juan, true, 0.07, 0.1);   // lerp suave: la cámara llega un poco después que Juan
    this.controls = new Controls(this);

    this.hud = {
      hp: 100, maxHp: 100, armor: 100, maxArmor: 100,
      cd: [0, 0], cdMax: [ISABELA_CD, EDRIC_CD], unlocked: ep.allies,
      boss: null, banner: '', bannerId: 0, hint: ep.hint, hintTouch: ep.hintTouch, hintId: 1,
      title: `Ep. ${ep.id} · ${ep.title}`, stars: 0, starsTotal: (ep.stars || []).length,
    };

    this.scene.stop('UI');
    this.scene.launch('UI');
    this.events.once('shutdown', () => this.scene.stop('UI'));

    if (ep.boss) {
      this.time.addEvent({
        delay: 20000, loop: true, callback: () => {
          if (!this.started || this.ending || this.enemyList.length > 3) return;
          for (const side of [-1, 1]) {
            const x = Phaser.Math.Clamp(this.juan.x + side * 760, 120, this.W - 120);
            this.spawn('endowork', x, Phaser.Utils.Array.GetRandom(['normal', 'normal', 'fast'])).aggro = true;
          }
        },
      });
    }

    const talk = () => {
      if (ep.dialogue) {
        this.scene.launch('Dialogue', { lines: ep.dialogue });
        this.events.once('dialogue-done', () => { this.started = true; this.showTip(); });
        this.scene.pause();
      } else {
        this.started = true;
        this.showTip();
      }
    };
    // tarjeta de contexto ("Episodio N") antes de la charla
    const retry = lastEpisodeRun === ep.id;      // al reintentar no se repite la tarjeta
    lastEpisodeRun = ep.id;
    if (ep.intro && !retry) {
      this.scene.launch('Intro', { episode: ep });
      this.events.once('intro-done', () => { this.scene.resume(); talk(); });
      this.scene.pause();
    } else talk();
  }

  showTip() { if (this.ep.tip) this.time.delayedCall(700, () => this.banner(this.ep.tip)); }

  // ------------------------------------------------------------ objetos del nivel
  // Plataformas (se puede subir saltando desde abajo), estrellitas, hongos-resorte, pinches y emboscadas.
  buildLevel(ep) {
    this.platforms = []; this.starList = []; this.springList = []; this.spikeList = [];
    this.ambushes = (ep.ambush || []).map((a) => ({ ...a, done: false }));
    for (const p of ep.platforms || []) {
      const ts = this.add.tileSprite(p.x, GROUND_Y - p.y, p.w, 34, 'plat_' + ep.theme).setOrigin(0.5, 0).setDepth(3);
      this.physics.add.existing(ts, true);
      this.platforms.push(ts);
      // sombras: proyectada en el piso, bajo la plataforma, y un borde de luz arriba
      this.add.ellipse(p.x, GROUND_Y + 5, p.w * 0.95, 22, 0x0B1224, 0.3).setDepth(2);
      this.add.rectangle(p.x, GROUND_Y - p.y + 34 + 9, p.w - 8, 12, 0x0B1224, 0.32).setDepth(2);
      this.add.rectangle(p.x, GROUND_Y - p.y + 3, p.w - 6, 5, 0xFFFFFF, 0.35).setDepth(4);
    }
    if (this.platforms.length) {
      this.physics.add.collider(this.juan, this.platforms, null, (j, pl) => j.body.velocity.y >= 0 && j.body.bottom <= pl.body.top + 18, this);
    }
    for (const s of ep.stars || []) {
      const y = GROUND_Y - s.y;
      const halo = this.add.circle(s.x, y, 28, 0xFFF3B0, 0.4).setDepth(7);
      const im = this.add.image(s.x, y, 'spark_y').setScale(1.4).setDepth(8);
      this.tweens.add({ targets: im, angle: { from: -12, to: 12 }, y: y - 8, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut', delay: Math.random() * 500 });
      this.tweens.add({ targets: halo, scale: 1.3, alpha: 0.15, yoyo: true, repeat: -1, duration: 700 });
      this.starList.push({ im, halo, x: s.x, y, got: false });
    }
    for (const x of ep.springs || []) {
      this.add.ellipse(x, GROUND_Y + 4, 84, 18, 0x0B1224, 0.34).setDepth(5);
      const ring = this.add.circle(x, GROUND_Y - 30, 44, 0xFDE047, 0.22).setDepth(5);
      this.tweens.add({ targets: ring, scale: 1.25, alpha: 0.08, yoyo: true, repeat: -1, duration: 650 });
      const im = this.add.image(x, GROUND_Y + 3, 'spring').setOrigin(0.5, 1).setDepth(6).setScale(1.15);
      this.tweens.add({ targets: im, scaleY: 1.04, yoyo: true, repeat: -1, duration: 520, ease: 'Sine.easeInOut' });
      this.springList.push({ x, im });
    }
    for (const sp of ep.spikes || []) {
      this.add.ellipse(sp.x + sp.w / 2, GROUND_Y + 5, sp.w + 36, 24, 0x0B1224, 0.4).setDepth(5);
      const warn = this.add.ellipse(sp.x + sp.w / 2, GROUND_Y - 16, sp.w + 50, 56, 0xEF4444, 0.26).setDepth(5);
      this.tweens.add({ targets: warn, alpha: 0.08, scaleX: 1.12, yoyo: true, repeat: -1, duration: 600 });
      this.add.tileSprite(sp.x, GROUND_Y + 3, sp.w, 36, 'spikes').setOrigin(0, 1).setDepth(6);
      this.spikeList.push({ x: sp.x, w: sp.w });
    }
  }

  updateLevel() {
    const j = this.juan;
    if (j.dead || !this.started) return;
    const cx = j.x, cy = j.y - 100;
    for (const s of this.starList) {
      if (s.got || Math.hypot(s.x - cx, s.y - cy) > 75) continue;
      s.got = true; this.hud.stars += 1;
      sfx.star(); this.burst(s.x, s.y, C.orange);
      this.floatText(s.x, s.y - 34, '+1', { color: '#F59E0B', size: 38 });
      this.tweens.add({ targets: [s.im, s.halo], alpha: 0, scale: 2.2, duration: 240, onComplete: () => { s.im.destroy(); s.halo.destroy(); } });
    }
    for (const sp of this.springList) {
      if (Math.abs(j.x - sp.x) < 48 && j.y >= GROUND_Y - 26 && j.body.velocity.y >= -40 && !j.blocking) {
        j.setVelocityY(-1060); sfx.jump(); j.squash(0.8, 1.25, 170);
        dust(this, sp.x, GROUND_Y, 4);
        this.tweens.add({ targets: sp.im, scaleY: { from: 0.55, to: 1 }, duration: 300, ease: 'Back.easeOut' });
      }
    }
    for (const sk of this.spikeList) {
      if (j.invuln > 0 || j.x < sk.x - 18 || j.x > sk.x + sk.w + 18 || j.y < GROUND_Y - 6 - 30) continue;
      if (j.y > GROUND_Y - 34) this.damageJuan(10, sk.x + sk.w / 2, { unblockable: true, knock: 380 });
    }
    // los pinches también lastiman a los monstruos (para empujarlos hacia las trampas)
    for (const e of this.enemyList) {
      e.spikeCd = Math.max(0, (e.spikeCd || 0) - 1 / 60);
      if (!e.alive || e.isBoss || e.spikeCd > 0) continue;
      for (const sk of this.spikeList) {
        if (e.x > sk.x - 10 && e.x < sk.x + sk.w + 10 && e.y >= GROUND_Y - 30) {
          e.spikeCd = 0.6; e.hurt(14, sk.x + sk.w / 2, { knock: 120, stun: 0.3 });
          this.burst(e.x, e.y - 30, C.red); break;
        }
      }
    }
    for (const a of this.ambushes) {
      if (a.done || j.x < a.x) continue;
      a.done = true;
      this.banner('¡EMBOSCADA!'); sfx.roar(); this.cameras.main.shake(300, 0.006);
      const v = this.cameras.main.worldView;
      for (let i = 0; i < a.count; i++) {
        const x = Phaser.Math.Clamp(i % 2 === 0 ? v.x - 110 - i * 55 : v.right + 110 + i * 55, 80, this.W - 80);
        this.spawn('endowork', x, a.kinds[i % a.kinds.length]).aggro = true;
      }
    }
  }

  // ------------------------------------------------------------ utilidades
  spawn(type, x, variant) {
    const e = new SPAWN[type](this, x, GROUND_Y - 4, variant);
    this.enemyList.push(e);
    if (type === 'nykus') this.boss = e;
    return e;
  }

  removeEnemy(e) {
    const i = this.enemyList.indexOf(e);
    if (i >= 0) this.enemyList.splice(i, 1);
    this.confetti(e.x, e.y - e.displayHeight * 0.5, e === this.boss ? 40 : 12);
    dust(this, e.x, GROUND_Y, e === this.boss ? 12 : 6);
    if (e === this.boss) {
      this.hud.boss = null;
      this.time.delayedCall(1600, () => this.endEpisode(true));
    }
  }

  removeBarricade(b) {
    const i = this.barricadeList.indexOf(b);
    if (i >= 0) this.barricadeList.splice(i, 1);
  }

  pickTarget(e) {
    let best = this.juan, bd = Infinity;
    const dj = this.juan.x - e.x;
    for (const b of this.barricadeList) {
      if (!b.active) continue;
      const dx = b.x - e.x;
      if (Math.sign(dx) === Math.sign(dj) && Math.abs(dx) < Math.abs(dj) && Math.abs(dx) < bd) { best = b; bd = Math.abs(dx); }
    }
    return best;
  }

  floatText(x, y, str, { color = '#334155', size = 34 } = {}) {
    const t = this.add.text(x, y, str, {
      fontFamily: FONT, fontSize: size + 'px', color, stroke: '#FDFBF7', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 850, onComplete: () => t.destroy() });
  }

  // Congela el juego un instante al pegar fuerte (se siente más contundente)
  hitStop(ms) {
    if (ms <= 0 || this.ending) return;
    this.freezeT = Math.max(this.freezeT, ms / 1000);
    this.physics.world.pause();
  }

  // Frase corta de un personaje en un globito (una por vez; `once` evita repetirla en el nivel)
  bark(who, text, x, y, once) {
    if (once) { if (this.barked[once]) return; this.barked[once] = true; }
    if (this.barkC) { this.barkC.destroy(); this.barkC = null; }
    const name = CHARACTERS[who] ? CHARACTERS[who].name : '';
    const t = this.add.text(0, 0, `${name}: ${text}`, {
      fontFamily: FONT, fontSize: '26px', color: '#1f2937', wordWrap: { width: 340 }, align: 'center',
    }).setOrigin(0.5);
    const w = t.width + 38, h = t.height + 24;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.15).fillRoundedRect(-w / 2 + 4, -h / 2 + 5, w, h, 16);
    g.fillStyle(0xFFFFFF, 0.98).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    g.lineStyle(3.5, C.ink, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    g.fillStyle(0xFFFFFF, 1).fillTriangle(-12, h / 2 - 1, 12, h / 2 - 1, 0, h / 2 + 18);
    g.lineStyle(3.5, C.ink, 1).lineBetween(-12, h / 2, 0, h / 2 + 18).lineBetween(12, h / 2, 0, h / 2 + 18);
    const c = this.add.container(x ?? this.juan.x, y ?? this.juan.y - 270, [g, t]).setDepth(60).setScale(0.4).setAlpha(0);
    this.barkC = c;
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 160, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: c, alpha: 0, delay: 2000, duration: 300,
      onComplete: () => { if (this.barkC === c) this.barkC = null; c.destroy(); },
    });
  }

  onVaxtoAggro() { this.bark('pedro', '¡Mirá cuando se pone rojo, Juan!', undefined, undefined, 'vaxto'); }

  onNykusFury() { this.time.delayedCall(900, () => this.bark('edric', '¡Aguantá, Juan! ¡Yo lo golpeo desde arriba!', undefined, undefined, 'fury')); }

  confetti(x, y, n = 15) {
    for (const em of this.sparks) em.explode(Math.ceil(n / 3), x, y);
  }

  burst(x, y, color = C.ink) {
    const key = color === C.red || color === C.orange ? 1 : color === C.blue ? 2 : 0;
    this.sparks[key].explode(9, x, y);
    const g = this.add.graphics().setDepth(40);
    g.lineStyle(4, color, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
      g.lineBetween(x + Math.cos(a) * 14, y + Math.sin(a) * 14, x + Math.cos(a) * 38, y + Math.sin(a) * 38);
    }
    this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
  }

  // Choque contra la armadura: destello blanco, chispas que saltan y temblor.
  clashFx(x, y, dir, big = false) {
    const g = this.add.graphics({ x, y }).setDepth(41);
    g.fillStyle(0xFFFFFF, 0.95).fillCircle(0, 0, big ? 46 : 32);
    g.lineStyle(6, 0xFDE047, 1);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.3, r0 = 30, r1 = (big ? 85 : 62) + Math.random() * 20;
      g.lineBetween(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1);
    }
    g.setScale(0.4);
    this.tweens.add({ targets: g, scale: 1.25, alpha: 0, duration: 230, ease: 'Cubic.easeOut', onComplete: () => g.destroy() });
    // chispitas que salen disparadas hacia el lado del monstruo
    for (let i = 0; i < (big ? 9 : 6); i++) {
      const sp = this.add.image(x, y, 'spark_y').setScale(0.5 + Math.random() * 0.4).setDepth(41);
      const a = Math.atan2(-0.5 - Math.random() * 1.2, dir) + (Math.random() - 0.5) * 1.1, v = 160 + Math.random() * 220;
      this.tweens.add({
        targets: sp, x: x + Math.cos(a) * v, y: y + Math.sin(a) * v + 90, alpha: 0, angle: 200,
        duration: 380 + Math.random() * 160, ease: 'Quad.easeOut', onComplete: () => sp.destroy(),
      });
    }
    this.cameras.main.shake(big ? 150 : 100, big ? 0.006 : 0.0035);
    this.juan.flash(0xFFFFFF, 70);
  }

  slashFx(x, y, dir, reach) {
    const g = this.add.graphics().setDepth(40);
    g.lineStyle(10, C.red, 0.9);
    for (let i = -1; i <= 1; i++) g.lineBetween(x - dir * reach * 0.4, y + i * 36 - 30, x + dir * reach * 0.4, y + i * 36 + 30);
    this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }

  banner(text) {
    this.hud.banner = text;
    this.hud.bannerId += 1;
  }

  dropHeart(x) {
    const img = this.add.image(x, GROUND_Y - 24, 'heart').setDepth(8);
    this.tweens.add({ targets: img, y: GROUND_Y - 36, yoyo: true, repeat: -1, duration: 500 });
    this.hearts.push({ img, life: 14 });
  }

  // ------------------------------------------------------------ combate
  // La cámara se adelanta hacia donde mira Juan y tarda en alcanzarlo (se siente su inercia)
  updateCamera() {
    const j = this.juan, cam = this.cameras.main;
    const lead = j.dead ? 0 : Math.sign(j.body.velocity.x || 0) * Math.min(150, Math.abs(j.body.velocity.x) * 0.3) + j.facing * 30;
    cam.followOffset.x = Phaser.Math.Linear(cam.followOffset.x, -lead, 0.04);
  }

  // Escombros que saltan del piso
  debris(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      const w = 6 + Math.random() * 8;
      const r = this.add.rectangle(x + Phaser.Math.Between(-30, 30), y - 6, w, w * 0.8, i % 2 ? 0x92400E : 0x78716C).setStrokeStyle(2, C.ink).setDepth(40);
      const dir = Math.random() < 0.5 ? -1 : 1, dx = dir * (30 + Math.random() * 110);
      this.tweens.add({ targets: r, x: r.x + dx, duration: 650, ease: 'Linear' });
      this.tweens.add({
        targets: r, y: y - 60 - Math.random() * 90, duration: 280, ease: 'Quad.easeOut', yoyo: true,
        onComplete: () => this.tweens.add({ targets: r, alpha: 0, duration: 200, onComplete: () => r.destroy() }),
      });
      this.tweens.add({ targets: r, angle: dir * 360, duration: 650 });
    }
  }

  // Embestida: empuja a los monstruos del frente (una vez cada uno por embestida)
  juanCharge() {
    const j = this.juan, d = j.facing;
    const r = new Phaser.Geom.Rectangle(d > 0 ? j.body.right - 10 : j.body.left - 60, j.body.top + 30, 70, j.body.height - 40);
    for (const e of [...this.enemyList]) {
      if (!e.alive || j.dashHit.has(e) || !Phaser.Geom.Intersects.RectangleToRectangle(r, e.bodyRect())) continue;
      j.dashHit.add(e);
      e.hurt(6, j.x, { knock: e.isBoss ? 120 : 760, stun: 0.55, charge: true });
      this.burst(e.x, e.y - 100, C.orange); hitWord(this, e.x, e.y - e.displayHeight * 0.75, true);
      this.hitStop(50); this.cameras.main.shake(100, 0.004); sfx.clang();
    }
  }

  // Golpe sísmico: onda expansiva que empuja y aturde a los monstruos cercanos
  groundSlam() {
    const j = this.juan;
    sfx.slam(); this.cameras.main.shake(260, 0.009); this.hitStop(60);
    dust(this, j.x, GROUND_Y, 10);
    for (let k = 0; k < 2; k++) {
      const g = this.add.graphics({ x: j.x, y: GROUND_Y - 6 }).setDepth(41).setScale(0.2, 0.12);
      g.lineStyle(14 - k * 6, k ? 0xFDE047 : 0xFFFFFF, 0.95).strokeEllipse(0, 0, 520, 150);
      this.tweens.add({ targets: g, scaleX: 1, scaleY: 1, alpha: 0, duration: 420 + k * 120, ease: 'Cubic.easeOut', delay: k * 70, onComplete: () => g.destroy() });
    }
    for (const e of [...this.enemyList]) {
      const dx = Math.abs(e.x - j.x);
      if (!e.alive || dx > 380) continue;
      e.hurt(16, j.x, { knock: 620 - dx * 0.8, stun: 0.9, slam: true });
      if (!e.isBoss) e.setVelocityY(-420);
      this.burst(e.x, e.y - 60, C.orange);
    }
  }

  // Piezas de armadura que saltan cuando se gasta
  armorPieces(x, y, dir, n) {
    sfx.clang();
    for (let i = 0; i < n; i++) {
      const w = 12 + Math.random() * 14;
      const r = this.add.rectangle(x, y, w, w * 0.7, i % 3 ? 0x94A3B8 : 0xCBD5E1).setStrokeStyle(3, C.ink).setDepth(42);
      const tx = x + (Math.random() - 0.5) * 360 - dir * 20, top = y - 120 - Math.random() * 140;
      this.tweens.add({ targets: r, x: tx, duration: 1100, ease: 'Linear' });
      this.tweens.add({ targets: r, y: top, duration: 420, ease: 'Quad.easeOut', yoyo: true, onComplete: () => {
        this.tweens.add({ targets: r, y: GROUND_Y + 4, alpha: 0, duration: 420, ease: 'Bounce.easeOut', onComplete: () => r.destroy() });
      } });
      this.tweens.add({ targets: r, angle: 540 * (Math.random() < 0.5 ? -1 : 1), duration: 1100 });
    }
  }

  juanAttack(strong) {
    const j = this.juan, d = j.facing;
    sfx.swoosh();
    const reach = 125;
    const rect = new Phaser.Geom.Rectangle(d > 0 ? j.body.right - 10 : j.body.left - reach + 10, j.body.top + 20, reach, j.body.height - 30);

    // Tajo de colores: igual con o sin el escudo en alto.
    const g = this.add.graphics({ x: j.x + d * 30, y: j.y - 105 }).setDepth(40);
    const arc = (r, w, col) => {
      g.lineStyle(w, col, 1).beginPath();
      if (d > 0) g.arc(0, 0, r, -1.0, 1.0); else g.arc(0, 0, r, Math.PI - 1.0, Math.PI + 1.0);
      g.strokePath();
    };
    arc(100, strong ? 28 : 20, 0xFFFFFF);
    arc(100, strong ? 19 : 12, strong ? 0xF97316 : 0x38BDF8);
    arc(100, strong ? 8 : 4, strong ? 0xFDE047 : 0xFFFFFF);
    g.setScale(0.7);
    this.tweens.add({ targets: g, alpha: 0, scale: 1.25, duration: 200, onComplete: () => g.destroy() });

    for (const e of [...this.enemyList]) {
      if (e.alive && Phaser.Geom.Intersects.RectangleToRectangle(rect, e.bodyRect())) {
        const rage = j.unstop > 0;      // Imparable: rompe la guardia al instante (doble daño y aturde)
        e.hurt((strong ? 22 : 12) * (rage ? 2 : 1), j.x, { knock: strong ? 480 : 230, stun: rage ? 0.7 : undefined });
        this.addStreak();
        this.burst(e.x, e.y - 100, strong ? C.orange : C.ink);
        hitWord(this, e.x, e.y - e.displayHeight * 0.75, strong);
        this.hitStop(strong ? 90 : 45);
        if (strong) this.cameras.main.shake(110, 0.004);
      }
    }
  }

  // 10 golpes seguidos sin recibir daño: Imparable durante 5 segundos
  addStreak() {
    const j = this.juan;
    if (j.unstop > 0) return;
    j.streak += 1;
    if (j.streak >= 10) {
      j.streak = 0; j.unstop = 5;
      this.banner('¡IMPARABLE!'); sfx.rage(); this.cameras.main.shake(220, 0.006);
      this.burst(j.x, j.y - 110, C.red);
    }
  }

  damageJuan(dmg, fromX, opts = {}) {
    const j = this.juan, D = diff();
    if (j.dead || j.invuln > 0) return false;
    const side = Math.sign(fromX - j.x) || j.facing;
    const blocked = j.blocking && j.facing === side && !opts.unblockable;
    if (blocked) {
      // Bloqueo perfecto: escudo levantado justo antes del golpe
      if (j.blockAge < 0.28 && opts.src) {
        j.invuln = 0.5;
        j.armor = Math.min(j.maxArmor, j.armor + 12);
        j.lastBlock = this.time.now;
        sfx.perfect();
        pop(this, j.x + side * 40, j.y - 215, '¡PERFECTO!', { size: 64, color: '#FDE047', stroke: '#15803D' });
        this.burst(j.x + side * 45, j.y - 105, C.blue);
        this.confetti(j.x + side * 50, j.y - 110, 9);
        this.hitStop(110);
        this.clashFx(j.x + side * 55, j.y - 105, side, true);
        sfx.clang();
        if (opts.src.stunFor) opts.src.stunFor(opts.src.isBoss ? 1.6 : 1.5);
        if (opts.src.launch) { opts.src.launch(-side); opts.src.hurt(8, j.x, { noKnock: true }); }
        this.bark('juan', '¡Justo a tiempo!', undefined, undefined, 'perfect');
        this.perfects = (this.perfects || 0) + 1;
        return 'perfect';
      }
      j.armor = Math.max(0, j.armor - dmg * (opts.armorMul || 1.1) * D.armor);
      j.lastBlock = this.time.now;
      j.hp = Math.max(1, j.hp - dmg * 0.08 * D.dmg);
      j.invuln = 0.25;
      j.setVelocityX(-side * 140);
      sfx.block(); sfx.clang();
      this.floatText(j.x, j.y - 220, '¡Bloqueado!', { color: '#3B82F6' });
      this.burst(j.x + side * 45, j.y - 105, C.blue);
      this.clashFx(j.x + side * 55, j.y - 105, side, false);
      this.hitStop(45);
      if (j.armor <= 0) {
        j.blockBroken = 3;
        this.floatText(j.x, j.y - 260, '¡Armadura rota!', { color: '#DC2626' });
        this.bark('juan', '¡Mi armadura!', undefined, undefined, 'broken');
        sfx.hurt();
      }
      return 'blocked';
    }
    const real = dmg * D.dmg * (1 + 0.35 * (1 - j.armor / j.maxArmor));   // sin armadura, más frágil
    j.streak = 0;
    j.hp -= real;
    j.invuln = 0.8;
    j.stun = 0.28;
    j.setVelocity(-side * (opts.knock || 300), -260);
    j.flash();
    sfx.hurt();
    this.cameras.main.shake(130, 0.005);
    this.floatText(j.x, j.y - 220, '-' + Math.round(real), { color: '#DC2626' });
    if (j.hp > 0 && j.hp < j.maxHp * 0.3) this.bark('pedro', '¡Cuidado, Juan! ¡Llamá a tus amigos!', undefined, undefined, 'low');
    if (j.hp <= 0) this.juanDie();
    return true;
  }

  juanDie() {
    const j = this.juan;
    if (j.dead) return;
    j.dead = true;
    j.hp = 0;
    sfx.lose();
    j.setVelocity(0, -300);
    this.tweens.add({ targets: j, angle: j.facing > 0 ? -90 : 90, duration: 500 });
    this.time.delayedCall(1100, () => this.endEpisode(false));
  }

  endEpisode(win) {
    if (this.ending) return;
    this.ending = true;
    let stars = 0;
    if (win) {
      const ratio = this.juan.hp / this.juan.maxHp;
      stars = ratio >= 0.7 ? 3 : ratio >= 0.35 ? 2 : 1;
      if (this.hud.starsTotal && this.hud.stars >= this.hud.starsTotal) stars = Math.min(3, stars + 1);   // todas las estrellitas = una más
      completeEpisode(this.epNum, stars); sfx.win(); lastEpisodeRun = 0;
      const v = this.cameras.main.worldView;
      for (let k = 0; k < 6; k++) this.confetti(v.x + 150 + k * 200, v.y + 120 + (k % 2) * 80, 18);
    }
    this.scene.pause();
    this.scene.pause('UI');
    this.scene.launch('Result', { win, episode: this.epNum, stars, perfects: this.perfects || 0, coins: this.hud.stars, coinsTotal: this.hud.starsTotal });
  }

  pauseGame() {
    this.scene.pause();
    this.scene.pause('UI');
    this.scene.launch('Pause', { episode: this.epNum });
  }

  // ------------------------------------------------------------ aliados
  callIsabela() {
    const h = this.hud;
    if (!this.ep.allies[0] || h.cd[0] > 0 || this.juan.dead || !this.started) return;
    h.cd[0] = ISABELA_CD;
    sfx.call();
    const j = this.juan, d = j.facing;

    const b = new Barricade(this, Phaser.Math.Clamp(j.x + d * 230, 90, this.W - 90), GROUND_Y);
    this.barricadeList.push(b);

    const isa = makeActor(this, 'isabela', Phaser.Math.Clamp(j.x + d * 120, 60, this.W - 60), GROUND_Y, 195, { depth: 11, flip: d < 0 });
    isa.alpha = 0; isa.offY = -40;
    this.tweens.add({ targets: isa, alpha: 1, offY: 0, duration: 260, ease: 'Back.easeOut' });

    // burbuja lenta: los monstruos de la pantalla van a cámara lenta unos segundos
    const v = this.cameras.main.worldView;
    for (const e of this.enemyList) if (e.alive && e.x > v.x - 100 && e.x < v.right + 100) e.slowT = 3.5;
    const ring = this.add.circle(isa.x, GROUND_Y - 90, 40, 0x93C5FD, 0.25).setStrokeStyle(5, 0x60A5FA).setDepth(36);
    this.tweens.add({ targets: ring, scale: 14, alpha: 0, duration: 650, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });

    const heal = Math.round(15 * diff().heal);
    j.hp = Math.min(j.maxHp, j.hp + heal);
    this.floatText(j.x, j.y - 230, '+' + heal, { color: '#16A34A' });
    this.bark('isabela', '¡Allá voy!', isa.x, GROUND_Y - 270);
    sfx.heal();

    const ev = this.time.addEvent({ delay: 650, repeat: 7, callback: () => this.fireSling(isa) });
    this.time.delayedCall(5600, () => {
      ev.remove();
      this.tweens.add({ targets: isa, alpha: 0, duration: 300, onComplete: () => isa.destroy() });
    });
  }

  fireSling(isa) {
    let best = null, bd = 950;
    for (const e of this.enemyList) {
      const dx = Math.abs(e.x - isa.x);
      if (e.alive && dx < bd) { best = e; bd = dx; }
    }
    const dir = best ? Math.sign(best.x - isa.x) : (isa.flipX ? -1 : 1);
    const sx = isa.x + dir * 50, sy = GROUND_Y - 130, speed = 760;
    const p = this.add.image(sx, sy, 'pebble').setDepth(30);
    p.vx = dir * speed;
    p.vy = best ? Phaser.Math.Clamp((best.y - best.displayHeight * 0.5 - sy) / (Math.abs(best.x - sx) / speed), -300, 300) : 0;
    p.life = 1.6;
    this.pebbles.push(p);
    if (isa.attack) isa.attack(0.4);
    sfx.swoosh();
  }

  callEdric() {
    const h = this.hud;
    if (!this.ep.allies[1] || h.cd[1] > 0 || this.juan.dead || !this.started) return;
    h.cd[1] = EDRIC_CD;
    sfx.call(); sfx.wind();
    this.bark('edric', '¡Yo me encargo!');
    // rescate: si Juan está al borde, Edric lo cura y le da un respiro
    const j = this.juan;
    if (j.hp < j.maxHp * 0.25) {
      j.hp = Math.min(j.maxHp, j.hp + 10);
      j.invuln = Math.max(j.invuln || 0, 1.5);
      this.floatText(j.x, j.y - 230, '¡Aguantá, Juan! +10', { color: '#16A34A' });
      sfx.heal();
    }
    const d = this.juan.facing, v = this.cameras.main.worldView;
    const startX = d > 0 ? v.x - 180 : v.right + 180;
    const endX = d > 0 ? v.right + 180 : v.x - 180;
    const th = this.textures.get('edric').getSourceImage().height;
    const ang = d > 0 ? 78 : -78;
    const a = makeActor(this, 'edric', startX, GROUND_Y - 100, 200, { depth: 35, flip: d < 0, pose: 'fly', angle: ang });
    const e = {
      x: startX, y: GROUND_Y - 120, vx: d * 1500, endX, dir: d, hitSet: new Set(), trailT: 0, a, ctl: 0.6, alt: 0, back: false, dmg: 90,
      scale: 200 / th, flipX: d < 0, angle: ang, destroy() { a.destroy(); },
    };
    this.edrics.push(e);
  }

  // ------------------------------------------------------------ bucle
  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    const c = this.controls;
    c.update();
    if (c.p.pause && !this.ending) { this.pauseGame(); return; }

    // congelado breve al pegar fuerte
    if (this.freezeT > 0) {
      this.freezeT -= dt;
      if (this.freezeT <= 0) this.physics.world.resume();
      return;
    }

    const cam = this.cameras.main;
    this.bgFar.tilePositionX = cam.scrollX * 0.25;
    this.bgMid.tilePositionX = cam.scrollX * 0.55;

    if (this.started && !this.ending) {
      if (c.p.ally1) this.callIsabela();
      if (c.p.ally2) this.callEdric();
    }
    const h = this.hud;
    h.cd[0] = Math.max(0, h.cd[0] - dt);
    h.cd[1] = Math.max(0, h.cd[1] - dt);

    // remolino de Nykus
    this.juan.pullVx = 0;
    const b = this.boss;
    if (b && b.alive && b.state === 'vortex' && !this.juan.dead) {
      const dist = Math.abs(b.mouthX - this.juan.x);
      this.juan.pullVx = (Math.sign(b.mouthX - this.juan.x) || 1) * 340;
      if (dist < 170) b.vortexBite(this);
    }

    this.juan.handle(c, dt, this);
    for (const e of [...this.enemyList]) e.step(dt, this);

    // viñeta roja + música más intensa mientras Nykus absorbe
    const furious = b && b.alive && (b.state === 'vortex' || b.state === 'fury_intro');
    this.vig.setAlpha(Phaser.Math.Linear(this.vig.alpha, furious ? 0.28 : 0, 0.08));
    setIntensity(furious ? 1 : b && b.alive ? 0.35 : 0);

    this.updateLevel();
    this.updateCamera();
    this.updateAllies(dt);
    this.updateHearts(dt);
    this.drawEffects(time);
    this.drawBars();

    h.hp = this.juan.hp; h.maxHp = this.juan.maxHp;
    h.armor = this.juan.armor; h.maxArmor = this.juan.maxArmor;
    if (b && b.alive) h.boss = { name: 'NYKUS', hp: b.hp, maxHp: b.maxHp, fury: b.fury, state: b.state };

    // fin del nivel (sin jefe): limpiar enemigos y llegar a la bandera
    if (!this.ep.boss && !this.cleared && this.enemyList.length === 0 && this.started && this.ambushes.every((a) => a.done)) {
      this.cleared = true;
      this.flag.setAlpha(1);
      this.banner('¡Camino libre! Seguí hasta la bandera →');
      sfx.win();
    }
    if (this.cleared && !this.ending && this.juan.x > this.W - 260) this.endEpisode(true);

    for (const br of [...this.barricadeList]) {
      br.life -= dt;
      if (br.life <= 0) br.breakUp();
    }
  }

  updateAllies(dt) {
    for (const p of [...this.pebbles]) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      let gone = p.life <= 0;
      for (const e of this.enemyList) {
        if (e.alive && e !== p.last && Phaser.Geom.Rectangle.Contains(e.bodyRect(), p.x, p.y)) {
          e.hurt(7, p.x, { knock: 60, stun: 0.1 }); p.last = e;
          // rebota hacia otro monstruo cercano (una sola vez)
          let nx = null, nd = 420;
          if (!p.bounced) for (const o of this.enemyList) {
            const d = Math.abs(o.x - p.x);
            if (o !== e && o.alive && d < nd) { nx = o; nd = d; }
          }
          if (nx) {
            p.bounced = true; p.life = 1;
            const sp = 760, dir = Math.sign(nx.x - p.x) || 1;
            p.vx = dir * sp; p.vy = Phaser.Math.Clamp((nx.y - nx.displayHeight * 0.5 - p.y) / (nd / sp), -300, 300);
            sfx.clang();
          } else gone = true;
          break;
        }
      }
      if (gone) { p.destroy(); this.pebbles.splice(this.pebbles.indexOf(p), 1); }
    }
    for (const e of [...this.edrics]) {
      e.x += e.vx * dt;
      // picada controlable: ↓ baja a ras de piso, saltar sube (solo en el primer tramo)
      if (e.ctl > 0) {
        e.ctl -= dt;
        const c = this.controls.s;
        e.alt = c.down ? -1 : c.jump ? 1 : 0;
      }
      const baseY = GROUND_Y - 120 - e.alt * 200;
      e.y = Phaser.Math.Linear(e.y, baseY, Math.min(1, dt * 12));
      e.a.x = e.x - e.dir * 98; e.a.y = e.y + 20;
      e.trailT -= dt;
      if (e.trailT <= 0) {
        e.trailT = 0.04;
        const t = this.add.image(e.x, e.y, 'edric').setOrigin(0.5).setScale(e.scale).setFlipX(e.flipX).setAngle(e.angle)
          .setTintFill(0xDC2626).setAlpha(0.35).setDepth(34);
        this.tweens.add({ targets: t, alpha: 0, duration: 260, onComplete: () => t.destroy() });
      }
      // la hitbox sigue la altura de Edric (a altura normal queda igual que siempre)
      const rect = new Phaser.Geom.Rectangle(e.x - 130, e.y - 180, 260, 300);
      for (const en of [...this.enemyList]) {
        if (en.alive && !e.hitSet.has(en) && Phaser.Geom.Intersects.RectangleToRectangle(rect, en.bodyRect())) {
          e.hitSet.add(en);
          en.hurt(e.dmg, e.x, { knock: e.back ? 260 : 420, edric: true });
          this.burst(en.x, en.y - 120, C.red);
          hitWord(this, en.x, en.y - en.displayHeight * 0.8, true);
          this.hitStop(70);
          this.cameras.main.shake(100, 0.004);
        }
      }
      if ((e.dir > 0 && e.x > e.endX) || (e.dir < 0 && e.x < e.endX)) {
        // ráfaga: con 4+ golpeados en el primer pase, vuelve un tramito corto
        if (!e.back && e.hitSet.size >= 4) {
          e.back = true; e.dir = -e.dir; e.vx = -e.vx; e.ctl = 0; e.alt = 0;
          e.endX = e.x + e.dir * 900; e.hitSet = new Set(); e.dmg = 45;
          e.flipX = e.dir < 0; e.angle = e.dir > 0 ? 78 : -78;
          e.a.destroy();
          e.a = makeActor(this, 'edric', e.x, e.y, 200, { depth: 35, flip: e.flipX, pose: 'fly', angle: e.angle });
          this.floatText(this.juan.x, this.juan.y - 230, '¡Ráfaga!', { color: '#DC2626' });
          sfx.call();
          continue;
        }
        e.destroy(); this.edrics.splice(this.edrics.indexOf(e), 1);
      }
    }
  }

  updateHearts(dt) {
    for (const hh of [...this.hearts]) {
      hh.life -= dt;
      const near = Math.abs(this.juan.x - hh.img.x) < 70 && this.juan.y > GROUND_Y - 130;
      if (near && this.juan.hp < this.juan.maxHp && !this.juan.dead) {
        const heal = Math.round(18 * diff().heal);
        this.juan.hp = Math.min(this.juan.maxHp, this.juan.hp + heal);
        this.floatText(this.juan.x, this.juan.y - 230, '+' + heal, { color: '#16A34A' });
        sfx.heal();
        hh.life = 0;
      }
      if (hh.life <= 0) { hh.img.destroy(); this.hearts.splice(this.hearts.indexOf(hh), 1); }
    }
  }

  drawEffects(time) {
    const g = this.fxG;
    g.clear();
    const j = this.juan;
    if (j.blocking) {
      const d = j.facing, cx = j.x + d * 55, cy = j.y - 105;
      g.fillStyle(C.blue, 0.14).fillCircle(cx, cy, 92);
      g.lineStyle(7, C.blue, 0.85).beginPath();
      if (d > 0) g.arc(cx, cy, 92, -1.1, 1.1); else g.arc(cx, cy, 92, Math.PI - 1.1, Math.PI + 1.1);
      g.strokePath();
    }
    // zonas de peligro: rojo translúcido donde va a pegar el enemigo
    for (const en of this.enemyList) {
      const r = en.alive && en.dangerRect && en.dangerRect();
      if (!r) continue;
      const pulse = 0.2 + 0.12 * Math.sin(time * 0.03);
      g.fillStyle(0xEF4444, pulse).fillRect(r.x, r.y, r.width, r.height);
      g.lineStyle(3, 0xDC2626, 0.8).strokeRect(r.x, r.y, r.width, r.height);
    }
    const b = this.boss;
    if (b && b.alive && (b.state === 'vortex' || b.state === 'fury_intro')) {
      const mx = b.mouthX, my = b.mouthY, t = time * 0.004;
      g.lineStyle(5, C.red, 0.55);
      for (let k = 0; k < 4; k++) {
        const r0 = 90 + k * 95;
        for (let s = 0; s < 3; s++) {
          const a0 = t * (k % 2 ? -1 : 1) * 2 + s * 2.1 + k;
          g.beginPath(); g.arc(mx, my, r0, a0, a0 + 1.1); g.strokePath();
        }
      }
      // rayitas de viento hacia la boca
      g.lineStyle(4, C.ink, 0.35);
      for (let i = 0; i < 10; i++) {
        const side = i % 2 ? 1 : -1, off = ((time * 0.45 + i * 130) % 760);
        const x = mx + side * (800 - off), y = GROUND_Y - 30 - (i * 53) % 330;
        g.lineBetween(x, y, x + side * 60, y);
      }
    }
  }

  drawBars() {
    const g = this.barG;
    g.clear();
    for (const e of this.enemyList) {
      if (!e.alive || e.isBoss || e.hp >= e.maxHp) continue;
      const w = 70, x = e.x - w / 2, y = e.y - e.displayHeight - 16;
      g.fillStyle(C.paper, 1).fillRect(x - 2, y - 2, w + 4, 12);
      g.fillStyle(C.red, 1).fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), 8);
      g.lineStyle(2, C.ink, 1).strokeRect(x - 2, y - 2, w + 4, 12);
    }
    for (const b of this.barricadeList) {
      if (!b.active) continue;
      g.fillStyle(C.orange, 1).fillRect(b.x - 30, b.y - 150, 60 * Math.max(0, b.hp / 90), 6);
    }
  }
}
