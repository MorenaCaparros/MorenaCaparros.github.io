// Todo lo editable de los personajes está acá: nombres, tamaños y zona de la cara (retrato).
// h = altura en pantalla (px) · bw/bh = tamaño de la caja de choque (fracción del dibujo)
// head = recorte de la cara para retratos (fracciones x, y, w, h del dibujo)
export const CHARACTERS = {
  juan:     { name: 'Juan',     h: 200, bw: 0.42, bh: 0.97, head: { x: 0.02, y: 0.0,  w: 0.96, h: 0.26 } },
  isabela:  { name: 'Isabela',  h: 195, bw: 0.40, bh: 0.97, head: { x: 0.25, y: 0.0,  w: 0.75, h: 0.33 } },
  edric:    { name: 'Edric',    h: 200, bw: 0.40, bh: 0.97, head: { x: 0.15, y: 0.0,  w: 0.70, h: 0.27 } },
  pedro:    { name: 'Pedro',    h: 185, bw: 0.40, bh: 0.97, head: { x: 0.05, y: 0.0,  w: 0.90, h: 0.26 } },
  endowork: { name: 'Endowork', tint: 0xB8F5B0, h: 215, bw: 0.38, bh: 0.96, head: { x: 0.10, y: 0.04, w: 0.80, h: 0.28 } },
  vaxto:    { name: 'Vaxto',    h: 270, bw: 0.45, bh: 0.95, head: { x: 0.25, y: 0.0,  w: 0.75, h: 0.42 } },
  nykus:    { name: 'Nykus',    tint: 0xE0CCFF, h: 470, bw: 0.55, bh: 0.97, head: { x: 0.0,  y: 0.0,  w: 1.0,  h: 0.55 } },
  enar:     { name: 'Enar',     tint: 0xC7E3FF, h: 220, bw: 0.40, bh: 0.97, head: { x: 0.0,  y: 0.03, w: 0.60, h: 0.22 } },
};
export const IDS = Object.keys(CHARACTERS);

// Retrato (solo la cara) centrado en (x, y) y ajustado a un cuadrado de `size` px.
export function portrait(scene, id, x, y, size) {
  // Si hay una cabeza ya recortada (humanos), se usa entera: sale más nítida que recortar el dibujo completo.
  const partKey = `part_${id}_head`;
  if (scene.textures.exists(partKey)) {
    const im = scene.add.image(x, y, partKey);
    return im.setScale(size / Math.max(im.width, im.height));
  }
  const hd = CHARACTERS[id].head;
  const img = scene.add.image(0, 0, id).setOrigin(0, 0);
  const fw = img.width, fh = img.height;
  const cx = fw * hd.x, cy = fh * hd.y, cw = fw * hd.w, ch = fh * hd.h;
  img.setCrop(cx, cy, cw, ch);
  const s = size / Math.max(cw, ch);
  img.setScale(s).setPosition(x - (cx + cw / 2) * s, y - (cy + ch / 2) * s);
  return img;
}
