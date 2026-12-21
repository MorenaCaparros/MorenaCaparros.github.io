// Cómo se arma cada muñeco articulado ("estilo con volumen").
// Todas las medidas están en píxeles del dibujo original del nene (ver parts.js, que genera tools/make_parts.py).
//
// dims   : largos de piernas (arriba/abajo), torso (cadera→base del cuello), cuello, hombro (bajo la base del cuello),
//          brazo [arriba, abajo], ancho del torso [cadera, hombros], grosor de brazo/pierna, mano, pie [largo, alto]
// parts  : pivot = punto del dibujo donde se "agarra" esa parte (cuello de la cabeza, mano, etc.)
// colors : ropa (suposiciones: confirmar con el nene)
// idle   : posición de reposo de los brazos (grados; 0 = colgando, + = hacia adelante)
export const PART_PAD = 6; // borde blanco "calcomanía" que Boot le agrega a cada parte

export const RIGS = {
  juan: {
    outfit: 'armor',
    dims: { legUp: 95, legLow: 90, torso: 150, neck: 14, shoulder: 24, arm: [84, 80], torsoW: [96, 124], armW: 46, legW: 54, hand: 22, foot: [70, 32] },
    scales: { head: 1.25 },
    parts: { head: { pivot: [113, 176] } },
    colors: { torso: 0x64748B, detail: 0xCBD5E1, arm: 0x94A3B8, leg: 0x334155, hand: 0xFFF1E0, shoe: 0x1F2937 },
    idle: { aN: 14, bN: 18, aF: -6, bF: 10 },
    shield: { idleW: 96, blockW: 170 },
  },
  isabela: {
    outfit: 'dress',
    dims: { legUp: 72, legLow: 68, torso: 118, neck: 16, shoulder: 14, arm: [70, 66], torsoW: [66, 80], armW: 36, legW: 40, hand: 18, foot: [58, 27] },
    scales: { head: 1.15, hair: 1.15, sling: 0.9, bag: 0.9 },
    parts: { head: { pivot: [262, 238] }, hair: { pivot: [346, 124], offset: [-84, -114] }, sling: { pivot: [62, 335] }, bag: { pivot: [312, 480] } },
    colors: { torso: 0x38BDF8, detail: 0xFFFFFF, arm: 0xFFE0C2, leg: 0xFFE0C2, hand: 0xFFF1E0, shoe: 0x334155 },
    idle: { aN: 64, bN: 16, aF: 10, bF: 12 },
  },
  edric: {
    outfit: 'tunic',
    dims: { legUp: 84, legLow: 80, torso: 160, neck: 16, shoulder: 26, arm: [82, 78], torsoW: [82, 104], armW: 42, legW: 48, hand: 20, foot: [64, 29] },
    scales: { head: 1.2, cape: 0.85, sword: 0.8 },
    parts: { head: { pivot: [200, 160] }, cape: { pivot: [165, 222] }, sword: { pivot: [262, 478] } },
    colors: { torso: 0x1F2937, detail: 0xFBBF24, arm: 0x374151, leg: 0x111827, hand: 0xFFF1E0, shoe: 0x0F172A },
    idle: { aN: 8, bN: 10, aF: -6, bF: 8 },
  },
  endowork: {
    outfit: 'monster',
    dims: { legUp: 105, legLow: 100, torso: 190, neck: 64, shoulder: 28, arm: [118, 116], torsoW: [36, 44], armW: 24, legW: 28, hand: 13, foot: [46, 22] },
    scales: { head: 1, clawF: 0.9, clawN: 0.9 },
    parts: { head: { pivot: [125, 222] }, clawF: { pivot: [28, 96], rot: 180 }, clawN: { pivot: [245, 516], rot: 0 } },
    colors: { torso: 0xBBF7D0, detail: 0xFFFFFF, arm: 0xBBF7D0, leg: 0xBBF7D0, hand: 0xBBF7D0, shoe: 0x15803D },
    idle: { aN: 8, bN: 14, aF: 150, bF: 8 },
  },
  pedro: {
    outfit: 'shirt',
    dims: { legUp: 66, legLow: 62, torso: 112, neck: 14, shoulder: 14, arm: [66, 62], torsoW: [64, 78], armW: 34, legW: 38, hand: 17, foot: [54, 25] },
    scales: { head: 1.25, ball: 0.85 },
    parts: { head: { pivot: [100, 176] }, ball: { pivot: [147, 255] } },
    colors: { torso: 0xFDE68A, detail: 0xFFFFFF, arm: 0xFEF3C7, leg: 0x475569, hand: 0xFFF1E0, shoe: 0x1F2937 },
    idle: { aN: 8, bN: 12, aF: -8, bF: 10 },
  },
};

// Conjuntos de ropa que se pueden elegir en el Vestuario (torso, detalle, brazos/mangas, piernas, zapatos).
// El primero de cada lista es el que traen por defecto.
const O = (name, torso, detail, arm, leg, shoe) => ({ name, torso, detail, arm, leg, shoe });
export const OUTFITS = {
  juan: [
    O('Armadura', 0x64748B, 0xCBD5E1, 0x94A3B8, 0x334155, 0x1F2937),
    O('Oro', 0xD4A017, 0xFDE68A, 0xF59E0B, 0x7C2D12, 0x422006),
    O('Héroe rojo', 0xDC2626, 0xFCA5A5, 0xEF4444, 0x1E3A8A, 0xF8FAFC),
    O('Ninja', 0x166534, 0x86EFAC, 0x22C55E, 0x14532D, 0x052E16),
    O('Mago', 0x6D28D9, 0xC4B5FD, 0x8B5CF6, 0x312E81, 0x1E1B4B),
    O('Hielo', 0x0EA5E9, 0xBAE6FD, 0x38BDF8, 0x1D4ED8, 0xF8FAFC),
  ],
  isabela: [
    O('Reina azul', 0x38BDF8, 0xFFFFFF, 0xFFE0C2, 0xFFE0C2, 0x334155),
    O('Rosa', 0xF472B6, 0xFFFFFF, 0xFFE0C2, 0xFFE0C2, 0x9D174D),
    O('Violeta', 0xA78BFA, 0xFDE68A, 0xFFE0C2, 0xFFE0C2, 0x4C1D95),
    O('Bosque', 0x4ADE80, 0xFEF08A, 0xFFE0C2, 0xFFE0C2, 0x14532D),
    O('Fuego', 0xFB923C, 0xFEF3C7, 0xFFE0C2, 0xFFE0C2, 0x7C2D12),
    O('Rubí', 0xEF4444, 0xFFFFFF, 0xFFE0C2, 0xFFE0C2, 0x450A0A),
  ],
  edric: [
    O('Noche', 0x1F2937, 0xFBBF24, 0x374151, 0x111827, 0x0F172A),
    O('Marino', 0x1E3A8A, 0xFDE68A, 0x3B82F6, 0x172554, 0x0F172A),
    O('Bosque', 0x14532D, 0xFDE68A, 0x16A34A, 0x052E16, 0x1C1917),
    O('Púrpura', 0x581C87, 0xF0ABFC, 0x9333EA, 0x3B0764, 0x1E1B4B),
    O('Carbón', 0x374151, 0xEF4444, 0x6B7280, 0x1F2937, 0x111827),
    O('Nieve', 0xE2E8F0, 0xFBBF24, 0xF8FAFC, 0x94A3B8, 0x475569),
  ],
  pedro: [
    O('Amarillo', 0xFDE68A, 0xFFFFFF, 0xFEF3C7, 0x475569, 0x1F2937),
    O('Rojo', 0xF87171, 0xFFFFFF, 0xFCA5A5, 0x1E3A8A, 0xF8FAFC),
    O('Azul', 0x60A5FA, 0xFFFFFF, 0xBFDBFE, 0x334155, 0x1F2937),
    O('Verde', 0x4ADE80, 0xFFFFFF, 0xBBF7D0, 0x14532D, 0xF8FAFC),
    O('Rosa', 0xF9A8D4, 0xFFFFFF, 0xFBCFE8, 0x6B21A8, 0x1F2937),
    O('Gris', 0xCBD5E1, 0xF59E0B, 0xE2E8F0, 0x1F2937, 0x0F172A),
  ],
};
