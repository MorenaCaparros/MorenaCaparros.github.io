// Teclado + táctil en un solo lugar. Los botones táctiles escriben en `touch`.
export const touch = {
  held: {}, edge: {},
  press(n) { this.held[n] = true; this.edge[n] = true; },
  release(n) { this.held[n] = false; },
  clear() { this.held = {}; this.edge = {}; },
};

export class Controls {
  constructor(scene) {
    this.k = scene.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S,SPACE,Z,J,X,K,C,SHIFT,Q,E,ONE,TWO,P,ESC');
    this.prev = {}; this.s = {}; this.p = {};
    touch.clear();
  }

  update() {
    const k = this.k, t = touch.held;
    const held = {
      left: k.LEFT.isDown || k.A.isDown || !!t.left,
      right: k.RIGHT.isDown || k.D.isDown || !!t.right,
      jump: k.UP.isDown || k.W.isDown || k.SPACE.isDown || !!t.jump,
      down: k.DOWN.isDown || k.S.isDown || !!t.down,
      dash: k.C.isDown || k.SHIFT.isDown || !!t.dash,
      attack: k.Z.isDown || k.J.isDown || !!t.attack,
      block: k.X.isDown || k.K.isDown || !!t.block,
      ally1: k.Q.isDown || k.ONE.isDown || !!t.ally1,
      ally2: k.E.isDown || k.TWO.isDown || !!t.ally2,
      pause: k.P.isDown || k.ESC.isDown || !!t.pause,
    };
    for (const n in held) {
      this.p[n] = (held[n] && !this.prev[n]) || !!touch.edge[n];
      this.prev[n] = held[n];
      touch.edge[n] = false;
    }
    this.s = held;
  }
}
