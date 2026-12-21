import { FONT, skyBackground } from '../util/sketch.js';
import { CHARACTERS } from '../config/characters.js';
import Puppet from '../entities/Puppet.js';

const IDS = ['juan', 'isabela', 'edric', 'pedro'];
const POSES = ['idle', 'walk', 'jump', 'block', 'attack', 'hurt', 'call', 'fly'];

// Galería de poses (solo para desarrollo): abrir el juego con ?rig al final de la dirección.
export default class RigGallery extends Phaser.Scene {
  constructor() { super('RigGallery'); }

  create() {
    skyBackground(this, '#BAE6FD', '#FEF9C3', 'rig');
    this.items = [];
    const cw = 1280 / POSES.length, ch = 670 / IDS.length;
    POSES.forEach((p, c) => this.add.text(cw * (c + 0.5), 14, p, { fontFamily: FONT, fontSize: '26px', color: '#334155' }).setOrigin(0.5, 0));
    IDS.forEach((id, r) => {
      POSES.forEach((pose, c) => {
        const x = cw * (c + 0.5), y = 50 + ch * (r + 1) - 14;
        const pu = new Puppet(this, id, { h: Math.min(CHARACTERS[id].h * 0.78, 135) });
        this.items.push({ pu, x, y, pose, fly: pose === 'fly' });
      });
      this.add.text(8, 50 + ch * r + 8, id, { fontFamily: FONT, fontSize: '20px', color: '#64748B' });
    });
    this.flip = 1;
    this.time.addEvent({ delay: 2500, loop: true, callback: () => { this.flip *= -1; } });
  }

  update(t, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    for (const it of this.items) {
      const walking = it.pose === 'walk';
      it.pu.update(dt, {
        x: it.x, y: it.fly ? it.y - 60 : it.y, facing: this.flip, vx: walking ? 270 : 0, vy: it.pose === 'jump' ? -300 : 0,
        grounded: it.pose !== 'jump' && it.pose !== 'fly', pose: it.pose, angle: it.fly ? 78 * this.flip : 0,
      });
    }
  }
}
