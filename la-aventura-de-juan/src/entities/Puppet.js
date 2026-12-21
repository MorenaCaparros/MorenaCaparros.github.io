// Muñeco articulado: la cabeza y los objetos son del dibujo del nene; el cuerpo (torso, brazos, piernas)
// se arma con tubos y articulaciones (imágenes pre-horneadas con borde, sombra y brillo) y se anima con
// cinemática hacia adelante. Mira siempre hacia +x; el giro se hace escalando el contenedor.
// Todo son imágenes (no hay dibujo vectorial por cuadro) para que ande rápido en celulares.
import { PARTS } from '../config/parts.js';
import { RIGS, PART_PAD, OUTFITS } from '../config/rigs.js';
import { settings } from '../settings.js';
import { CHARACTERS } from '../config/characters.js';

const D = Math.PI / 180;
const INK = '#1E293B';
const JOINTS = ['lean', 'bob', 'tilt', 'aN', 'bN', 'aF', 'bF', 'lN', 'kN', 'lF', 'kF', 'cape'];
const lerp = (a, b, k) => a + (b - a) * k;
const add = (p, q) => ({ x: p.x + q.x, y: p.y + q.y });
const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return { x: x * c - y * s, y: x * s + y * c }; };
const css = (c) => '#' + c.toString(16).padStart(6, '0');

function shade(c, k) {
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}

// ángulo 0 = hacia abajo, + = hacia adelante (+x). Devuelve codo/rodilla (m) y mano/pie (e).
function fk(ox, oy, a, bend, L1, L2) {
  const a1 = a * D, a2 = (a + bend) * D;
  const m = { x: ox + Math.sin(a1) * L1, y: oy + Math.cos(a1) * L1 };
  return { m, e: { x: m.x + Math.sin(a2) * L2, y: m.y + Math.cos(a2) * L2 }, a2: a + bend };
}

// ---------------------------------------------------------------- texturas horneadas
// Cada pieza se arma con tres imágenes: BORDE BLANCO, TRAZO OSCURO y RELLENO (degradé por color).
// El grosor del contorno es fijo (TI + TW) sin importar lo ancha que sea la pieza.
const TI = 7, TW = 6;
const SIZE = { tube: [48, 32], disk: [64, 64], foot: [88, 44] };

function solidKey(scene, kind, color) {
  const key = `pp_s_${kind}_${color.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const [W, H] = SIZE[kind];
  const t = scene.textures.createCanvas(key, W, H), x = t.getContext();
  x.fillStyle = css(color);
  if (kind === 'tube') x.fillRect(0, 0, W, H);
  else { x.beginPath(); x.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, Math.PI * 2); x.fill(); }
  t.refresh();
  return key;
}

function fillKey(scene, kind, color) {
  const key = `pp_f_${kind}_${color.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const [W, H] = SIZE[kind];
  const t = scene.textures.createCanvas(key, W, H), x = t.getContext();
  if (kind === 'tube') {
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, css(shade(color, 1.25))); g.addColorStop(0.4, css(color)); g.addColorStop(1, css(shade(color, 0.62)));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(W * 0.14, 0, W * 0.1, H);
  } else if (kind === 'disk') {
    const g = x.createRadialGradient(W * 0.38, H * 0.34, 3, W / 2, H / 2, W * 0.52);
    g.addColorStop(0, css(shade(color, 1.3))); g.addColorStop(0.5, css(color)); g.addColorStop(1, css(shade(color, 0.66)));
    x.beginPath(); x.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); x.fillStyle = g; x.fill();
  } else {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, css(shade(color, 1.4))); g.addColorStop(1, css(shade(color, 0.68)));
    x.beginPath(); x.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, Math.PI * 2); x.fillStyle = g; x.fill();
  }
  t.refresh();
  return key;
}

// vestido: trapecio 200×260 (parte alta angosta, falda ancha) con trazo y ribete
function dressKey(scene, color, trim) {
  const key = 'pp_dress_' + color.toString(16);
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, 200, 260), x = t.getContext();
  const poly = () => { x.beginPath(); x.moveTo(72, 14); x.lineTo(128, 14); x.lineTo(188, 244); x.lineTo(12, 244); x.closePath(); };
  x.lineJoin = 'round';
  poly(); x.lineWidth = 22; x.strokeStyle = '#FFFFFF'; x.stroke();
  poly(); x.lineWidth = 9; x.strokeStyle = INK; x.stroke();
  poly();
  const g = x.createLinearGradient(12, 0, 188, 0);
  g.addColorStop(0, css(shade(color, 1.2))); g.addColorStop(0.5, css(color)); g.addColorStop(1, css(shade(color, 0.66)));
  x.fillStyle = g; x.fill();
  x.save(); poly(); x.clip(); x.fillStyle = css(trim); x.fillRect(0, 222, 200, 22); x.restore();
  t.refresh();
  return key;
}

export default class Puppet {
  constructor(scene, id, { h, depth = 10, bodyColor = null } = {}) {
    this.scene = scene; this.id = id;
    const R = this.rig = RIGS[id];
    const d = R.dims;
    const wear = (OUTFITS[id] || [])[(settings.outfits || {})[id] || 0] || {};
    const col = { ...R.colors, ...wear };
    if (bodyColor !== null) { col.torso = col.arm = col.leg = col.hand = bodyColor; col.shoe = shade(bodyColor, 0.5); }
    this.headTint = bodyColor !== null ? 1 : null;
    this.bodyColor0 = bodyColor;
    const pv = R.parts.head.pivot, headMeta = PARTS[id].parts.head;
    this.sc = R.scales || {};
    this.hs = this.sc.head || 1;
    this.total = d.legUp + d.legLow + d.torso + d.neck + (pv[1] - headMeta.box[1]) * this.hs;
    this.s = (h ?? CHARACTERS[id].h) / this.total;
    this.time = Math.random() * 10;
    this.ph = 0;
    this.flashT = 0; this.flashC = 0xFFFFFF; this._fl = null;
    const I = R.idle;
    this.j = { lean: 0, bob: 0, tilt: 0, aN: I.aN, bN: I.bN, aF: I.aF, bF: I.bF, lN: 3, kN: -2, lF: -3, kF: -2, cape: 8 };

    const c = this.c = scene.add.container(0, 0).setDepth(depth).setScale(this.s);
    this.all = [];
    const put = (img) => { c.add(img); this.all.push(img); return img; };
    const mk = (key) => scene.make.image({ key, add: false });
    // grupo = lista de piezas {kind, color}: primero todos los bordes, después todos los rellenos
    const group = (specs) => {
      const org = (sp) => (sp.kind === 'tube' ? [0.5, 0] : [0.5, 0.5]);
      const mkAll = (keyOf) => specs.map((sp) => put(mk(keyOf(sp)).setOrigin(...org(sp))));
      const wh = mkAll((sp) => solidKey(scene, sp.kind, 0xFFFFFF));
      const ik = mkAll((sp) => solidKey(scene, sp.kind, 0x1B2540));
      const fl = mkAll((sp) => fillKey(scene, sp.kind, sp.color));
      return specs.map((sp, i) => ({ w: wh[i], o: ik[i], f: fl[i] }));
    };
    const limbGroup = (cA, cL, cH, cS, f) => {
      const T = (c0) => ({ kind: 'tube', color: shade(c0, f) }), Dk = (c0) => ({ kind: 'disk', color: shade(c0, f) });
      const r = group([T(cL), T(cL), Dk(cL), Dk(cL), { kind: 'foot', color: shade(cS, f) }, T(cA), T(cA), Dk(cA), Dk(cA), Dk(cH)]);
      return { legT: [r[0], r[1]], legD: [r[2], r[3]], foot: r[4], armT: [r[5], r[6]], armD: [r[7], r[8]], hand: r[9] };
    };

    const P = R.parts;
    this.cape = P.cape ? put(this.mkPart('cape')) : null;
    this.hair = P.hair ? put(this.mkPart('hair')) : null;
    if (this.hair) this.hair.setFlipX(true);
    this.far = limbGroup(col.arm, col.leg, col.hand, col.shoe, 0.7);
    this.farProp = P.bag ? put(this.mkPart('bag')) : null;
    this.clawF = P.clawF ? put(this.mkPart('clawF')) : null;
    // torso y ropa
    const specs = [{ kind: 'tube', color: col.torso }, { kind: 'disk', color: col.torso }, { kind: 'disk', color: col.torso }];
    if (R.outfit === 'armor') specs.push({ kind: 'tube', color: col.detail }, { kind: 'tube', color: 0x1F2937 }, { kind: 'disk', color: col.arm }, { kind: 'disk', color: 0x1E293B }, { kind: 'disk', color: 0x1E293B });
    else if (R.outfit === 'tunic') specs.push({ kind: 'tube', color: col.detail }, { kind: 'tube', color: 0x374151 });
    else if (R.outfit === 'shirt') specs.push({ kind: 'tube', color: 0xF59E0B }, { kind: 'tube', color: col.detail });
    const tg = group(specs);
    this.torso = { t: tg[0], dP: tg[1], dN: tg[2] };
    this.fit = {};
    if (R.outfit === 'armor') Object.assign(this.fit, { plate: tg[3], belt: tg[4], pad: tg[5], r1: tg[6], r2: tg[7] });
    else if (R.outfit === 'tunic') Object.assign(this.fit, { belt: tg[3], collar: tg[4] });
    else if (R.outfit === 'shirt') Object.assign(this.fit, { stripe: tg[3], collar: tg[4] });
    else if (R.outfit === 'dress') this.fit.dress = put(mk(dressKey(scene, col.torso, col.detail)).setOrigin(0.5, 14 / 260));
    this.head = put(this.mkPart('head'));
    this.ball = P.ball ? put(this.mkPart('ball')) : null;
    this.near = limbGroup(col.arm, col.leg, col.hand, col.shoe, 1);
    this.clawN = P.clawN ? put(this.mkPart('clawN')) : null;
    this.sword = P.sword ? put(this.mkPart('sword')) : null;
    this.sling = P.sling ? put(this.mkPart('sling')) : null;
    this.shield = R.shield ? put(mk('shield')) : null;
    this.props = [this.cape, this.hair, this.farProp, this.head, this.ball, this.sword, this.sling, this.shield, this.clawF, this.clawN].filter(Boolean);
    if (this.headTint !== null) this.head.setTint(this.mixWhite(bodyColor, 0.65));
  }

  mkPart(name) {
    const key = `part_${this.id}_${name}`;
    const img = this.scene.make.image({ key, add: false });
    const meta = PARTS[this.id].parts[name], pv = this.rig.parts[name].pivot;
    img.setOrigin((pv[0] - meta.box[0] + PART_PAD) / img.width, (pv[1] - meta.box[1] + PART_PAD) / img.height);
    img.setScale(this.sc[name] || 1);
    return img;
  }

  mixWhite(c, k) {
    const f = (v) => Math.round(v + (255 - v) * k);
    return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
  }

  flash(color = 0xDC2626, ms = 90) { this.flashT = ms / 1000; this.flashC = color; }

  setVisible(v) { this.c.setVisible(v); }

  destroy() { this.c.destroy(); }

  // ------------------------------------------------------------ poses
  target(st, sp) {
    const R = this.rig, t = this.time, ph = this.ph, id = this.id, I = R.idle;
    const T = { lean: 0, bob: 0, tilt: 0, aN: I.aN, bN: I.bN, aF: I.aF, bF: I.bF, lN: 3, kN: -2, lF: -3, kF: -2, cape: 8, k: 12 };
    const br = Math.sin(t * 2.6);
    T.aN += br * 3; T.aF -= br * 3; T.bob = br * 2.2; T.tilt = br * 1.2;
    const pose = st.pose;
    const airborne = st.grounded === false;

    if (st.dead || pose === 'dead') {
      Object.assign(T, { lean: -6, aN: -35, bN: 20, aF: -25, bF: 18, lN: 6, kN: -4, lF: -6, kF: -4, k: 8 });
    } else if (st.hurt || pose === 'hurt') {
      Object.assign(T, { lean: -16, aN: -55, bN: 30, aF: -38, bF: 40, lN: 12, kN: -10, lF: -16, kF: -6, tilt: -12, k: 26 });
    } else if (pose === 'windup') {                          // se echa hacia atrás antes de morder
      Object.assign(T, { lean: -18, aN: -70, bN: 24, aF: 120, bF: 20, lN: 12, kN: -10, lF: -14, kF: -6, k: 20 });
    } else if (pose === 'fly') {
      Object.assign(T, { lean: 8, aN: 172, bN: -4, aF: 158, bF: 6, lN: -12, kN: -26, lF: -34, kF: -18, cape: 70, k: 14 });
    } else if (st.attackP >= 0 || pose === 'attack') {
      const p = pose === 'attack' ? (t * 1.8) % 1 : st.attackP;
      T.k = 30;
      if (id === 'endowork') {                                 // mordida: se lanza hacia adelante
        if (p < 0.3) Object.assign(T, { lean: -14, aN: -50, bN: 20, aF: 100, bF: 20 });
        else if (p < 0.7) Object.assign(T, { lean: 24, aN: 85, bN: -8, aF: 70, bF: 10, lN: 22, kN: -14, lF: -18, kF: -6 });
        else Object.assign(T, { lean: 8, aN: 30, bN: 10 });
      } else if (id === 'edric') {                             // tajo de espada
        if (p < 0.26) Object.assign(T, { lean: -12, aN: -150, bN: -10, aF: 20, bF: 40 });
        else if (p < 0.62) Object.assign(T, { lean: 18, aN: 112, bN: -14, aF: -30, bF: 30, lN: 26, kN: -18, lF: -22, kF: -8 });
        else Object.assign(T, { lean: 6, aN: 60, bN: 0 });
      } else if (id === 'isabela') {                           // disparo de honda
        if (p < 0.3) Object.assign(T, { lean: -6, aN: 40, bN: 78, aF: 20, bF: 20 });
        else if (p < 0.65) Object.assign(T, { lean: 8, aN: 98, bN: -10, aF: 20, bF: 20 });
        else Object.assign(T, { aN: 80, bN: 10 });
      } else {                                                 // golpe de puño / escudo (Juan, Pedro)
        if (p < 0.28) Object.assign(T, { lean: -8, aN: -52, bN: 62, aF: 30, bF: 50, lN: -8, lF: 10 });
        else if (p < 0.64) Object.assign(T, { lean: 16, aN: 98, bN: -8, aF: -24, bF: 26, lN: 28, kN: -22, lF: -20, kF: -6 });
        else Object.assign(T, { lean: 5, aN: 50, bN: 10 });
      }
    } else if (st.blocking || pose === 'block') {
      Object.assign(T, { lean: 7, aN: 78, bN: 66, aF: 38, bF: 62, lN: 20, kN: -14, lF: -18, kF: -10, bob: 4 + br, k: 24 });
    } else if (pose === 'call') {
      Object.assign(T, { aN: 168, bN: 6, aF: 14, bF: 12, lean: -2 });
    } else if (airborne || pose === 'jump') {
      const up = pose === 'jump' ? true : (st.vy || 0) < 0;
      if (up) Object.assign(T, { lean: -4, aN: 150, bN: 10, aF: 138, bF: 14, lN: 42, kN: -72, lF: -16, kF: -56, k: 16 });
      else Object.assign(T, { lean: 4, aN: 96, bN: 6, aF: 74, bF: 10, lN: 22, kN: -26, lF: -16, kF: -22, k: 12 });
    } else if (sp > 0.05 || pose === 'walk') {
      const s = pose === 'walk' && sp <= 0.05 ? 1 : sp;
      const a = 38 * s, sw = Math.sin(ph), cw = Math.cos(ph);
      T.lean = 7 * s; T.k = 18;
      T.lN = a * sw; T.kN = -52 * Math.max(0, cw) * s - 4;
      T.lF = -a * sw; T.kF = -52 * Math.max(0, -cw) * s - 4;
      T.aN = I.aN * (1 - s) - 36 * sw * s; T.bN = 20 + 14 * Math.max(0, -sw) * s;
      T.aF = I.aF * (1 - s) + 36 * sw * s; T.bF = 20 + 14 * Math.max(0, sw) * s;
      T.bob = -Math.abs(sw) * 7 * s; T.tilt = sw * 3 * s;
      T.cape = 8 + 24 * s;
    }
    return T;
  }

  // ------------------------------------------------------------ cuadro a cuadro
  update(dt, st) {
    this.time += dt;
    const face = st.facing || 1;
    if (this.fs === undefined) this.fs = face;
    this.fs += (face - this.fs) * Math.min(1, dt * 15);
    if (Math.abs(face - this.fs) < 0.03) this.fs = face;
    const vx = st.vx || 0, sp = Math.min(1, Math.abs(vx) / 270);
    this.ph += Math.abs(vx) * 0.034 * dt;
    const T = this.target(st, sp);
    const k = 1 - Math.exp(-T.k * dt);
    for (const key of JOINTS) this.j[key] = lerp(this.j[key], T[key], k);
    if (this.flashT > 0) this.flashT -= dt;
    this.render(st, sp);
  }

  // coloca un tubo (borde blanco + trazo + relleno) entre a y b
  tube(pair, a, b, wa, wb) {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 0.01;
    const r = Math.atan2(-dx, dy), w = (wa + wb) / 2, sy = len / 32;
    pair.w.setPosition(a.x, a.y).setRotation(r).setScale((w + 2 * (TI + TW)) / 48, sy);
    pair.o.setPosition(a.x, a.y).setRotation(r).setScale((w + 2 * TI) / 48, sy);
    pair.f.setPosition(a.x, a.y).setRotation(r).setScale(w / 48, sy);
  }

  disk(pair, p, w) {
    pair.w.setPosition(p.x, p.y).setScale((w + 2 * (TI + TW)) / 64);
    pair.o.setPosition(p.x, p.y).setScale((w + 2 * TI) / 64);
    pair.f.setPosition(p.x, p.y).setScale(w / 64);
  }

  footAt(pair, x, y, d) {
    const fw = d.foot[0], fh = d.foot[1];
    pair.w.setPosition(x, y).setScale((fw + 2 * (TI + TW)) / 88, (fh + 2 * (TI + TW)) / 44);
    pair.o.setPosition(x, y).setScale((fw + 2 * TI) / 88, (fh + 2 * TI) / 44);
    pair.f.setPosition(x, y).setScale(fw / 88, fh / 44);
  }

  place(L, pelvis, shoulder, leg, arm, d) {
    const lw = d.legW, aw = d.armW;
    this.disk(L.legD[0], pelvis, lw * 1.05); this.tube(L.legT[0], pelvis, leg.m, lw, lw * 0.92);
    this.disk(L.legD[1], leg.m, lw * 0.95); this.tube(L.legT[1], leg.m, leg.e, lw * 0.92, lw * 0.8);
    this.footAt(L.foot, leg.e.x + d.foot[0] * 0.25, leg.e.y - 3, d);
    this.disk(L.armD[0], shoulder, aw * 1.1); this.tube(L.armT[0], shoulder, arm.m, aw, aw * 0.92);
    this.disk(L.armD[1], arm.m, aw * 0.95); this.tube(L.armT[1], arm.m, arm.e, aw * 0.92, aw * 0.8);
    this.disk(L.hand, arm.e, d.hand * 2);
  }

  render(st, sp) {
    const j = this.j, R = this.rig, d = R.dims, c = this.c, t = this.time;
    c.setPosition(st.x, st.y).setAlpha(st.alpha ?? 1).setAngle(st.angle || 0);
    c.setScale(this.s * this.fs * (st.sx ?? 1), this.s * (st.sy ?? 1));

    // piernas desde la cadera para saber a qué altura va la pelvis (el pie más bajo toca el piso)
    const l0N = fk(0, 0, j.lN, j.kN, d.legUp, d.legLow), l0F = fk(0, 0, j.lF, j.kF, d.legUp, d.legLow);
    const py = -Math.max(l0N.e.y, l0F.e.y, 0) + j.bob;
    const Pv = { x: 0, y: py };
    const legN = fk(0, py, j.lN, j.kN, d.legUp, d.legLow), legF = fk(0, py, j.lF, j.kF, d.legUp, d.legLow);

    const lean = j.lean * D;
    const NB = add(Pv, rot(0, -d.torso, lean));
    const HP = add(Pv, rot(0, -d.torso - d.neck, lean));
    const S = add(NB, rot(0, d.shoulder, lean));
    const sN = add(S, rot(6, 0, lean)), sF = add(S, rot(-8, -2, lean));
    const armN = fk(sN.x, sN.y, j.aN + j.lean * 0.8, j.bN, d.arm[0], d.arm[1]);
    const armF = fk(sF.x, sF.y, j.aF + j.lean * 0.8, j.bF, d.arm[0], d.arm[1]);

    // cuerpo
    this.place(this.far, Pv, sF, legF, armF, d);
    this.place(this.near, Pv, sN, legN, armN, d);
    this.tube(this.torso.t, Pv, NB, d.torsoW[0], d.torsoW[1]);
    this.disk(this.torso.dP, Pv, d.torsoW[0] * 0.98); this.disk(this.torso.dN, NB, d.torsoW[1] * 0.98);
    this.outfit(Pv, NB, lean);

    // cabeza y partes del dibujo
    const headRot = (j.lean * 0.55 + j.tilt) * D;
    this.head.setPosition(HP.x, HP.y).setRotation(headRot);
    if (this.hair) {
      const o = rot(R.parts.hair.offset[0] * this.hs, R.parts.hair.offset[1] * this.hs, headRot);
      this.hair.setPosition(HP.x + o.x, HP.y + o.y).setRotation(headRot + (Math.sin(t * 3 + this.ph) * 4 + sp * 20 + 6) * D);
    }
    if (this.cape) {
      const o = rot(-8, d.shoulder * 0.7, lean);
      this.cape.setPosition(NB.x + o.x, NB.y + o.y).setRotation((j.lean * 0.4 + j.cape + Math.sin(t * 5 + this.ph) * 3) * D);
    }
    if (this.sword) this.sword.setPosition(armN.e.x, armN.e.y).setRotation((-armN.a2 + 21) * D);
    if (this.sling) this.sling.setPosition(armN.e.x + 4, armN.e.y + 2).setRotation(Math.sin(t * 2.2) * 0.04 + (j.lean * 0.3) * D);
    if (this.clawF) this.clawF.setPosition(armF.e.x, armF.e.y).setRotation((-armF.a2 + R.parts.clawF.rot) * D);
    if (this.clawN) this.clawN.setPosition(armN.e.x, armN.e.y).setRotation((-armN.a2 + R.parts.clawN.rot) * D);
    if (this.farProp) this.farProp.setPosition(armF.e.x, armF.e.y - 2).setRotation(Math.sin(t * 3 + this.ph) * 0.1 + sp * 0.12);
    if (this.ball) {
      const m = add(Pv, rot(14, -d.torso * 0.55 + Math.sin(t * 4) * 2, lean));
      this.ball.setPosition(m.x, m.y).setRotation(Math.sin(t * 2) * 0.05);
    }
    if (this.shield) {
      const blocking = st.blocking || st.pose === 'block';
      const w = blocking ? R.shield.blockW : R.shield.idleW;
      const bash = st.attackP >= 0 ? Math.sin(Math.min(1, st.attackP) * Math.PI) * 38 : 0;
      this.shield.setScale(w / 100);
      this.shield.setPosition(armN.e.x + (blocking ? 46 : 24) + bash, armN.e.y + (blocking ? -14 : 8));
      this.shield.setRotation(blocking ? 0 : -0.1);
      this.shield.setAlpha(st.armorBroken ? 0.45 : 1);
    }

    // destello rojo/blanco al recibir daño (solo se toca el color cuando cambia)
    const fl = this.flashT > 0 ? this.flashC : null;
    if (fl !== this._fl) {
      this._fl = fl;
      for (const im of this.all) { if (fl !== null) im.setTintFill(fl); else im.clearTint(); }
      if (fl === null && this.headTint !== null) this.head.setTint(this.mixWhite(this.bodyColor0, 0.65));
    }
  }

  // Detalles de la ropa según el personaje
  outfit(P, NB, lean) {
    const R = this.rig, d = R.dims, F = this.fit, tw = d.torsoW;
    const at = (f, dx = 0) => { const q = rot(dx, -d.torso * f, lean); return { x: P.x + q.x, y: P.y + q.y }; };
    if (R.outfit === 'armor') {                                // placa del pecho, cinturón y hombrera
      this.tube(F.plate, at(0.42), at(0.86), tw[0] * 0.8, tw[1] * 0.85);
      this.tube(F.belt, at(0.12, -tw[0] * 0.5), at(0.12, tw[0] * 0.5), 20, 20);
      this.disk(F.pad, at(0.9, 8), 44);
      this.disk(F.r1, at(0.7, -12), 8); this.disk(F.r2, at(0.7, 12), 8);
    } else if (R.outfit === 'dress') {                         // vestido que se ensancha
      const top = at(0.95);
      const len = d.torso * 0.95 + d.legUp * 0.85, sx = (d.torsoW[1] * 2.5) / 176, sy = len / 230;
      F.dress.setPosition(top.x, top.y).setRotation(lean + (this.j.lN + this.j.lF) * 0.25 * D + Math.sin(this.time * 2.4) * 0.015).setScale(sx, sy - Math.abs(this.j.lN - this.j.lF) * 0.0006);
    } else if (R.outfit === 'tunic') {                         // cinturón dorado y cuello
      this.tube(F.belt, at(0.18, -tw[0] * 0.5), at(0.18, tw[0] * 0.5), 20, 20);
      this.tube(F.collar, at(0.95, -14), at(0.95, 14), 14, 14);
    } else if (R.outfit === 'shirt') {                         // franja y cuello
      this.tube(F.stripe, at(0.45, -tw[0] * 0.45), at(0.45, tw[0] * 0.45), 14, 14);
      this.tube(F.collar, at(0.95, -12), at(0.95, 12), 12, 12);
    }
  }
}
