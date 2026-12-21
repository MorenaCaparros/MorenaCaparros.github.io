// Efectos de "jugo": onomatopeyas dibujadas, polvo y avisos.
import { FONT } from './sketch.js';

const WORDS = ['¡PAF!', '¡ZAS!', '¡PUM!', '¡POW!', '¡TAC!'];
const STRONG = ['¡BOOM!', '¡CRASH!', '¡KAPOW!'];

// Palabra que salta y se desvanece (onomatopeya)
export function pop(scene, x, y, text, { size = 54, color = '#F97316', stroke = '#7C2D12', depth = 60 } = {}) {
  const t = scene.add.text(x, y, text, {
    fontFamily: FONT, fontSize: size + 'px', color, stroke, strokeThickness: Math.max(4, Math.round(size / 6)),
  }).setOrigin(0.5).setDepth(depth).setRotation(Phaser.Math.FloatBetween(-0.28, 0.28)).setScale(0.3);
  scene.tweens.add({ targets: t, scale: 1, duration: 130, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: y - 56, alpha: 0, delay: 280, duration: 380, onComplete: () => t.destroy() });
  return t;
}

export function hitWord(scene, x, y, strong = false) {
  const list = strong ? STRONG : WORDS;
  pop(scene, x, y, Phaser.Utils.Array.GetRandom(list), strong
    ? { size: 78, color: '#FDE047', stroke: '#B91C1C' }
    : { size: 52, color: '#F97316', stroke: '#7C2D12' });
}

// Nubecitas de polvo (aterrizar, correr, morir)
export function dust(scene, x, y, n = 4, dir = 0, depth = 9) {
  for (let i = 0; i < n; i++) {
    const c = scene.add.circle(x + Phaser.Math.Between(-14, 14), y - 4, Phaser.Math.Between(5, 11), 0xFFFFFF, 0.85).setDepth(depth);
    c.setStrokeStyle(2, 0xCBD5E1, 1);
    scene.tweens.add({
      targets: c, x: c.x - dir * 24 + Phaser.Math.Between(-18, 18), y: c.y - Phaser.Math.Between(10, 34),
      alpha: 0, scale: 1.9, duration: 420, ease: 'Sine.easeOut', onComplete: () => c.destroy(),
    });
  }
}

// Signo "!" que avisa que un enemigo va a atacar
export function alertMark(scene, target, color = '#DC2626') {
  const t = scene.add.text(target.x, target.y - target.displayHeight - 22, '!', {
    fontFamily: FONT, fontSize: '64px', color, stroke: '#FFFFFF', strokeThickness: 9,
  }).setOrigin(0.5).setDepth(55).setScale(0.4);
  scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, alpha: 0, delay: 380, duration: 200, onComplete: () => t.destroy() });
  return t;
}
