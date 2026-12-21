import { C, FONT, sketchRect, sketchCircle, drawStar } from '../util/sketch.js';
import { portrait } from '../config/characters.js';
import { touch } from '../controls.js';
import { sfx } from '../util/audio.js';

const ALLY = [
  { id: 'isabela', key: 'Q', name: 'ally1' },
  { id: 'edric', key: 'E', name: 'ally2' },
];

export default class UI extends Phaser.Scene {
  constructor() { super('UI'); }

  create() {
    this.G = this.scene.get('Game');
    this.input.addPointer(3);
    // panel de la esquina: papel blanco con borde naranja
    const panel = this.add.graphics();
    panel.fillStyle(0x000000, 0.12).fillRoundedRect(18, 18, 456, 132, 20);
    panel.fillStyle(0xFFFFFF, 0.82).fillRoundedRect(12, 10, 456, 132, 20);
    panel.lineStyle(5, C.orange, 1).strokeRoundedRect(12, 10, 456, 132, 20);
    this.g = this.add.graphics();
    this.warn = this.add.graphics();
    const txt = (x, y, s, size, color = '#334155', o = 0) =>
      this.add.text(x, y, s, { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#FDFBF7', strokeThickness: 4 }).setOrigin(o, 0.5);

    // retrato de Juan
    const pg = this.add.graphics();
    sketchCircle(pg, 70, 70, 52, { fill: C.paper, seed: 4 });
    portrait(this, 'juan', 70, 72, 84);
    sketchCircle(pg, 70, 70, 52, { seed: 5, lw: 4 });

    this.lblLife = txt(138, 32, 'VIDA', 20, '#334155', 0);
    this.lblArmor = txt(138, 84, 'ARMADURA', 17, '#334155', 0);
    this.title = this.add.text(640, 22, '', { fontFamily: FONT, fontSize: '26px', color: '#FFFFFF', stroke: '#1B2540', strokeThickness: 6 }).setOrigin(0.5);
    this.starTxt = this.add.text(664, 60, '', { fontFamily: FONT, fontSize: '30px', color: '#FDE68A', stroke: '#1B2540', strokeThickness: 6 }).setOrigin(0, 0.5);
    this.hint = this.add.text(640, 690, '', { fontFamily: FONT, fontSize: '26px', color: '#FFFFFF', stroke: '#1B2540', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
    this.bannerTxt = this.add.text(640, 250, '', { fontFamily: FONT, fontSize: '78px', color: '#FFD23F', stroke: '#1B2540', strokeThickness: 14 }).setOrigin(0.5).setAlpha(0).setDepth(20);
    this.bannerTxt.setShadow(0, 6, '#7C2D12', 0, true, true);
    this.comboTxt = this.add.text(372, 150, '', { fontFamily: FONT, fontSize: '22px', color: '#FFFFFF', stroke: '#1B2540', strokeThickness: 5 }).setOrigin(0.5);
    this.bossName = txt(640, 62, '', 32, '#334155', 0.5);
    this.bossName.setVisible(false);

    // botones de aliados (se reubican si hay controles táctiles)
    this.allyUI = ALLY.map((a, i) => {
      const img = portrait(this, a.id, 0, 0, 56);
      const key = txt(0, 0, a.key, 20, '#334155', 0.5);
      const zone = this.add.zone(0, 0, 76, 76).setInteractive();
      zone.on('pointerdown', () => touch.press(a.name));
      zone.on('pointerup', () => touch.release(a.name));
      zone.on('pointerout', () => touch.release(a.name));
      return { a, img, key, zone, x: 0, y: 0 };
    });

    // segundos de recarga sobre cada aliado
    this.cdTxt = ALLY.map(() => this.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: '34px', color: '#FFFFFF', stroke: '#1e293b', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(5));

    // botón de pausa
    const pz = this.add.zone(1226, 52, 70, 70).setInteractive();
    pz.on('pointerdown', () => touch.press('pause'));
    pz.on('pointerup', () => touch.release('pause'));
    this.pauseG = this.add.graphics();
    sketchCircle(this.pauseG, 1226, 52, 30, { fill: C.paper, seed: 9, lw: 3.5 });
    this.pauseG.fillStyle(C.ink, 1).fillRect(1216, 40, 7, 24).fillRect(1230, 40, 7, 24);

    this.buildTouch();
    this.touchOn = false;
    const dev = this.sys.game.device;
    this.setTouch(!!(dev.input.touch && !dev.os.desktop));
    this.input.on('pointerdown', (p) => { if (p.wasTouch && !this.touchOn) this.setTouch(true); });
    this.input.keyboard.on('keydown', () => { if (this.touchOn) this.setTouch(false); });

    this.lastBanner = 0;
    this.lastHint = 0;
  }

  // ------------------------------------------------------------ táctil
  buildTouch() {
    this.touchObjs = [];
    const add = (o) => { this.touchObjs.push(o); return o; };

    // joystick
    this.joyBase = add(this.add.graphics());
    sketchCircle(this.joyBase, 0, 0, 90, { fill: C.paper, alpha: 0.5, seed: 31, lw: 3.5 });
    this.joyBase.setPosition(170, 560);
    this.joyThumb = add(this.add.graphics());
    sketchCircle(this.joyThumb, 0, 0, 40, { fill: C.orange, alpha: 0.9, seed: 32, lw: 3.5 });
    this.joyThumb.setPosition(170, 560);
    this.joyHome = new Phaser.Math.Vector2(170, 560);
    this.joyZone = add(this.add.zone(180, 480, 560, 480).setInteractive());
    this.joyId = null;
    this.joyZone.on('pointerdown', (p) => {
      this.joyId = p.id;
      this.joyHome.set(Phaser.Math.Clamp(p.x, 130, 420), Phaser.Math.Clamp(p.y, 440, 640));
      this.joyBase.setPosition(this.joyHome.x, this.joyHome.y);
      this.moveJoy(p);
    });
    this.input.on('pointermove', (p) => { if (p.id === this.joyId) this.moveJoy(p); });
    const endJoy = (p) => { if (p.id === this.joyId) { this.joyId = null; this.resetJoy(); } };
    this.input.on('pointerup', endJoy);
    this.input.on('pointerupoutside', endJoy);

    // botones de acción
    const btn = (x, y, r, label, name, color) => {
      const g = add(this.add.graphics());
      sketchCircle(g, 0, 0, r, { fill: color, alpha: 0.85, seed: x, lw: 3.5 });
      g.setPosition(x, y);
      const t = add(this.add.text(x, y, label, { fontFamily: FONT, fontSize: '26px', color: '#1f2937' }).setOrigin(0.5));
      const z = add(this.add.zone(x, y, r * 2, r * 2).setInteractive());
      z.on('pointerdown', () => { touch.press(name); g.setScale(0.92); });
      z.on('pointerup', () => { touch.release(name); g.setScale(1); });
      z.on('pointerout', () => { touch.release(name); g.setScale(1); });
    };
    btn(1190, 610, 62, 'Saltar', 'jump', C.orange);
    btn(1060, 630, 62, 'Golpe', 'attack', 0xFCA5A5);
    btn(1190, 480, 56, 'Escudo', 'block', 0x93C5FD);
    btn(930, 640, 50, 'Carga', 'dash', 0xFDBA74);
  }

  moveJoy(p) {
    const dx = Phaser.Math.Clamp(p.x - this.joyHome.x, -85, 85);
    const dy = Phaser.Math.Clamp(p.y - this.joyHome.y, -85, 85);
    this.joyThumb.setPosition(this.joyHome.x + dx, this.joyHome.y + dy);
    touch.held.left = dx < -24;
    touch.held.right = dx > 24;
    const dn = dy > 55;
    if (dn && !touch.held.down) touch.press('down'); else if (!dn) touch.release('down');
    const up = dy < -55;
    if (up && !touch.held.jump) touch.press('jump');
    else if (!up) touch.release('jump');
  }

  resetJoy() {
    this.joyThumb.setPosition(this.joyHome.x, this.joyHome.y);
    touch.held.left = touch.held.right = false;
    touch.release('jump'); touch.release('down');
  }

  setTouch(on) {
    this.touchOn = on;
    for (const o of this.touchObjs) o.setVisible(on);
    // zonas invisibles no reciben toques, pero las ocultamos igual
    if (!on) { this.joyId = null; touch.held.left = touch.held.right = false; }
    // aliados: arriba a la izquierda con teclado, a la derecha con táctil
    const pos = on ? [[1060, 360], [1190, 360]] : [[110, 168], [200, 168]];
    this.allyUI.forEach((u, i) => {
      u.x = pos[i][0]; u.y = pos[i][1];
      u.zone.setPosition(u.x, u.y);
      u.key.setVisible(!on).setPosition(u.x, u.y + 48);
      const hd = u.img;
      // reubicar retrato: recrear la posición con el recorte
      u.img.destroy();
      u.img = portrait(this, u.a.id, u.x, u.y, 56);
    });
  }

  // el aliado terminó de recargar: destello, salto del retrato y "ting"
  readyFx(u) {
    sfx.ready();
    u.glow = 1; u.pop = 1.5;
    this.tweens.add({ targets: u, glow: 0, duration: 520, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: u, pop: 1, duration: 420, ease: 'Back.easeOut' });
  }

  // ------------------------------------------------------------ dibujo por cuadro
  update(time) {
    const G = this.G, h = G && G.hud;
    if (!h) return;
    const g = this.g;
    g.clear();
    this.warn.clear();
    if (h.hp > 0 && h.hp < h.maxHp * 0.3) {
      this.warn.lineStyle(7, 0xEF4444, 0.45 + 0.4 * Math.sin(time * 0.012)).strokeRoundedRect(12, 10, 456, 132, 20);
    }

    // barra de vida
    const bar = (x, y, w, hgt, ratio, color, seed) => {
      g.fillStyle(0xE2E8F0, 1).fillRect(x, y, w, hgt);
      g.fillStyle(color, 1).fillRect(x + 2, y + 2, Math.max(0, (w - 4) * ratio), hgt - 4);
      g.fillStyle(0xFFFFFF, 0.38).fillRect(x + 4, y + 4, Math.max(0, (w - 8) * ratio), (hgt - 4) * 0.35);
      sketchRect(g, x, y, w, hgt, { seed, lw: 3 });
    };
    bar(138, 46, 300, 26, h.hp / h.maxHp, 0xEF4444, 21);
    bar(138, 92, 300, 20, h.armor / h.maxArmor, 0x60A5FA, 23);

    this.title.setText(h.title);
    if (h.starsTotal) { drawStar(g, 640, 60, 15, { fill: 0xFACC15, stroke: C.ink, lw: 3 }); this.starTxt.setText(`${h.stars}/${h.starsTotal}`); }

    // medidor de combo (10 golpes seguidos sin daño = modo Imparable)
    const un = h.unstop || 0, st = h.streak || 0;
    if (un > 0 || st > 0) {
      const k = un > 0 ? un / 5 : st / 10;
      g.fillStyle(0xE2E8F0, 1).fillRoundedRect(272, 160, 200, 16, 8);
      g.fillStyle(un > 0 ? 0xEF4444 : 0xFB923C, 1).fillRoundedRect(272, 160, Math.max(10, 200 * k), 16, 8);
      g.fillStyle(0xFFFFFF, 0.35).fillRoundedRect(276, 163, Math.max(6, 192 * k), 5, 3);
      g.lineStyle(3, C.ink, 1).strokeRoundedRect(272, 160, 200, 16, 8);
      this.comboTxt.setText(un > 0 ? '¡IMPARABLE!' : `COMBO ${st}/10`).setColor(un > 0 ? '#FCA5A5' : '#FFFFFF')
        .setScale(un > 0 ? 1 + 0.06 * Math.sin(time * 0.02) : 1);
    } else this.comboTxt.setText('');

    // aliados: se oscurecen al usarlos y brillan/parpadean cuando vuelven a estar listos
    this.allyUI.forEach((u, i) => {
      const unlocked = h.unlocked[i];
      const cd = h.cd[i], ready = unlocked && cd <= 0, cooling = unlocked && cd > 0;
      const x = u.x - 38, y = u.y - 38;
      if (u.imgRef !== u.img) { u.imgRef = u.img; u.base = u.img.scale; }
      if (u.wasReady === false && ready) this.readyFx(u);
      u.wasReady = unlocked ? ready : undefined;

      // fondo y barrido de recarga (se va "vaciando" hacia arriba)
      g.fillStyle(unlocked ? C.paper : C.grey, 1).fillRoundedRect(x, y, 76, 76, 16);
      if (cooling) {
        g.fillStyle(0x0F172A, 0.62).fillRoundedRect(x + 3, y + 3, 70, 70, 13);
        const fill = 70 * (1 - cd / h.cdMax[i]);          // lo ya recargado se ve más claro
        g.fillStyle(0xFDE68A, 0.35).fillRoundedRect(x + 3, y + 73 - fill, 70, Math.max(0, fill), 8);
      }
      // aviso de "listo": aro que late
      if (ready) {
        const k = 0.5 + 0.5 * Math.sin(time * 0.008 + i);
        g.lineStyle(7, 0xFDE047, 0.25 + 0.4 * k).strokeRoundedRect(x - 5, y - 5, 86, 86, 21);
      }
      sketchRect(g, x, y, 76, 76, { seed: 40 + i, lw: ready ? 5 : 3, stroke: ready ? C.orange : C.ink });
      // destello blanco y aro que se expande al volver a estar listo
      if (u.glow > 0.01) {
        g.fillStyle(0xFFFFFF, 0.8 * u.glow).fillRoundedRect(x, y, 76, 76, 16);
        const e = 1 - u.glow;
        g.lineStyle(6, 0xFDE047, u.glow).strokeRoundedRect(x - 6 - e * 26, y - 6 - e * 26, 88 + e * 52, 88 + e * 52, 20 + e * 20);
      }
      u.img.setVisible(unlocked).setAlpha(cooling ? 0.7 : 1);
      if (cooling) u.img.setTint(0x64748B); else u.img.clearTint();
      u.img.setScale(u.base * (u.pop || 1));
      this.cdTxt[i].setPosition(u.x, u.y).setText(cooling ? String(Math.ceil(cd)) : '');
      if (!unlocked) { /* candado simple */ g.lineStyle(4, C.ink, 1).strokeRect(u.x - 12, u.y - 4, 24, 20).strokeCircle(u.x, u.y - 8, 9); }
    });

    // jefe
    const b = h.boss;
    if (b) {
      this.bossName.setVisible(true).setText(b.name);
      bar(380, 90, 520, 24, b.hp / b.maxHp, 0x8B5CF6, 51);
      g.fillStyle(0xE2E8F0, 1).fillRect(380, 120, 520, 14);
      g.fillStyle(C.red, 1).fillRect(382, 122, 516 * (b.fury / 100), 10);
      sketchRect(g, 380, 120, 520, 14, { seed: 52, lw: 2.5 });
      this.furyLbl = this.furyLbl || this.add.text(380, 142, 'FURIA', { fontFamily: FONT, fontSize: '18px', color: '#DC2626', stroke: '#FDFBF7', strokeThickness: 3 });
      this.furyLbl.setVisible(true);
    } else {
      this.bossName.setVisible(false);
      if (this.furyLbl) this.furyLbl.setVisible(false);
    }

    // cartel grande (¡NYKUS ESTÁ FURIOSO!, ¡Camino libre!)
    if (h.bannerId !== this.lastBanner) {
      this.lastBanner = h.bannerId;
      this.bannerTxt.setText(h.banner).setAlpha(1).setScale(0.3).setRotation(-0.04);
      this.tweens.killTweensOf(this.bannerTxt);
      this.tweens.add({ targets: this.bannerTxt, scale: h.banner.length > 24 ? 0.62 : 1, duration: 260, ease: 'Back.easeOut' });
      this.tweens.add({ targets: this.bannerTxt, alpha: 0, delay: 2200, duration: 500 });
    }

    // pista de controles
    if (h.hintId !== this.lastHint) {
      this.lastHint = h.hintId;
      this.hintShown = time;
    }
    const age = (time - (this.hintShown || 0)) / 1000;
    const text = this.touchOn ? h.hintTouch : h.hint;
    this.hint.setText(text || '').setAlpha(age < 9 ? Math.min(1, (9 - age)) : 0);
  }
}
