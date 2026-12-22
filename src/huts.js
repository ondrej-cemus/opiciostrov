// 4.4.4 – detailní prostředí 4/6: domky a altány.
// Ozdobné díly altánu (trámy, spoje, prkna, střecha, strop, lucerna) bez kolizí a vedle altánu
// lavička, bedny a sud s malými kolizemi. Původní data světa (walls, platforms) se nemění; nové kolize jdou do sideWalls.
const WOOD = 0x5e2f16,
  DARK = 0x4a2512,
  PLANK = 0x8f5527,
  SEAT = 0xc98a4a,
  ROOF_RIM = 0xb23a1c,
  ROOF_CAP = 0xf0602e,
  CEILING = 0x4a2414;

// hut: {x, z, y, deck} (deck = výška podlahy); index = pořadí altánu (střídá drobnosti).
export function hutParts(hut, index = 0) {
  const { x, z } = hut,
    Y = hut.deck,
    out = [];
  const box = (color, px, py, pz, w, h, d, rotY) => out.push({ kind: "box", fine: false, color, x: px, y: py, z: pz, w, h, d, rotY });
  const beam = (color, a, b, r) => out.push({ kind: "stick", color, from: a, to: b, r });
  // trámy po obvodu nad sloupy, spoje na hlavách a patách sloupů
  for (const s of [-2, 2]) {
    box(WOOD, x, Y + 3.42, z + s, 4.5, 0.2, 0.22);
    box(WOOD, x + s, Y + 3.42, z, 0.22, 0.2, 4.5);
  }
  for (const i of [-2, 2])
    for (const j of [-2, 2]) {
      box(DARK, x + i, Y + 3.42, z + j, 0.44, 0.3, 0.44);
      box(DARK, x + i, Y + 0.08, z + j, 0.46, 0.16, 0.46);
      // vzpěry ke dvěma trámům a krokev k vrcholu střechy
      beam(WOOD, [x + i, Y + 2.55, z + j], [x + i * 0.58, Y + 3.36, z + j], 0.07);
      beam(WOOD, [x + i, Y + 2.55, z + j], [x + i, Y + 3.36, z + j * 0.58], 0.07);
      beam(DARK, [x + i, Y + 3.6, z + j], [x, Y + 6.15, z], 0.08);
    }
  // střecha: tmavý okraj, světlejší vrchní stupeň, hřebeny po hranách, špička
  out.push({ kind: "cone", color: ROOF_RIM, x, y: Y + 3.82, z, w: 4.72, h: 0.5, d: 4.72, rotY: 0.35 });
  out.push({ kind: "cone", color: ROOF_CAP, x, y: Y + 6.02, z, w: 1.95, h: 1.3, d: 1.95, rotY: 0.35 });
  for (let k = 0; k < 7; k++) {
    const f = (k / 7) * Math.PI * 2 + 0.35;
    beam(ROOF_RIM, [x, Y + 6.38, z], [x + Math.sin(f) * 4.42, Y + 3.72, z + Math.cos(f) * 4.42], 0.075);
  }
  beam(DARK, [x, Y + 6.3, z], [x, Y + 7.15, z], 0.07);
  out.push({ kind: "small", color: 0xffd23e, x, y: Y + 7.2, z, w: 0.17, h: 0.17, d: 0.17 });
  // strop: zrcadlený kužel je vidět zevnitř (dřív byla střecha zespodu průhledná) → zastíněný interiér
  out.push({ kind: "cone", color: CEILING, x, y: Y + 5.03, z, w: -4.3, h: 2.62, d: 4.3, rotY: 0.35 });
  // prkna podlahy a čelní lišty
  for (let k = -2; k <= 1; k++) box(PLANK, x + k + 0.5, Y + 0.012, z, 0.05, 0.03, 4.96);
  for (const s of [-2.5, 2.5]) {
    box(WOOD, x, Y - 0.19, z + s, 5.12, 0.4, 0.12);
    box(WOOD, x + s, Y - 0.19, z, 0.12, 0.4, 5.12);
  }
  // lucerna pod vrcholem střechy (nad hlavou)
  beam(DARK, [x, Y + 5.7, z], [x, Y + 3.62, z], 0.025);
  box(DARK, x, Y + 3.62, z, 0.36, 0.07, 0.36);
  box(0xffd66b, x, Y + 3.42, z, 0.28, 0.34, 0.28);
  box(DARK, x, Y + 3.23, z, 0.32, 0.05, 0.32);
  return out;
}
// Místa předmětů vedle altánu stojícího na zemi. Obě leží mimo osy průchodu altánem (ty musí zůstat volné).
export function propSpots(hut, index) {
  const sx = index % 2 ? 1 : -1;
  return { sx, crate: [hut.x + sx * 3.25, hut.z - 3.1], bench: [hut.x - sx * 3.25, hut.z + 2.1] };
}
// Bedny a sud u zadního rohu. ground(x,z) = výška terénu.
export function hutCrates(hut, index, ground) {
  const out = [],
    { sx, crate } = propSpots(hut, index),
    [px, pz] = crate,
    g = ground(px, pz);
  out.push({ kind: "box", fine: false, color: 0xa8713a, x: px, y: g + 0.4, z: pz, w: 0.8, h: 0.8, d: 0.8, rotY: 0.2 });
  out.push({ kind: "box", fine: false, color: 0x8f5527, x: px, y: g + 0.82, z: pz, w: 0.86, h: 0.06, d: 0.86, rotY: 0.2 });
  out.push({ kind: "box", fine: false, color: 0xbb8244, x: px + 0.08, y: g + 1.12, z: pz - 0.05, w: 0.52, h: 0.52, d: 0.52, rotY: -0.5 });
  out.push({ kind: "rod", color: 0x7a4a26, x: px - sx * 0.85, y: g + 0.45, z: pz + 0.15, w: 0.36, h: 0.9, d: 0.36 });
  for (const k of [0.2, 0.7]) out.push({ kind: "rod", color: 0x3b3a40, x: px - sx * 0.85, y: g + k, z: pz + 0.15, w: 0.375, h: 0.06, d: 0.375, fine: false });
  return out;
}
// Lavička vedle altánu, opěradlem ven, s košíkem kokosů (ne banánů – ty by vypadaly jako sbíraný předmět).
export function hutBench(hut, index, ground) {
  const out = [],
    { sx, bench } = propSpots(hut, index),
    [bx, bz] = bench,
    g = ground(bx, bz);
  const box = (color, px, py, pz, w, h, d) => out.push({ kind: "box", fine: false, color, x: px, y: py, z: pz, w, h, d });
  box(SEAT, bx, g + 0.46, bz, 0.46, 0.1, 1.7);
  box(SEAT, bx - sx * 0.22, g + 0.86, bz, 0.08, 0.34, 1.7);
  for (const k of [-0.7, 0.7]) box(WOOD, bx, g + 0.23, bz + k, 0.4, 0.46, 0.12);
  box(0xb07a3a, bx, g + 0.6, bz + 0.5, 0.32, 0.18, 0.42);
  out.push({ kind: "small", color: 0x6a4a2a, x: bx, y: g + 0.74, z: bz + 0.42, w: 0.12, h: 0.12, d: 0.12 });
  out.push({ kind: "small", color: 0x4f8a3a, x: bx + 0.02, y: g + 0.73, z: bz + 0.6, w: 0.11, h: 0.11, d: 0.11 });
  return out;
}
// Kolize nových předmětů: lavička (kvádr), bedny a sud (válce).
export function hutColliders(hut, index, ground, withCrates, withBench) {
  const out = [],
    { sx, crate, bench } = propSpots(hut, index);
  if (withBench) out.push({ x: bench[0] - sx * 0.08, z: bench[1], y: ground(bench[0], bench[1]) - 1.5, h: 2.55, rx: 0.34, rz: 0.87, hutPart: "bench" });
  if (withCrates) {
    out.push({ x: crate[0], z: crate[1], y: ground(crate[0], crate[1]) - 1.5, h: 2.9, r: 0.58, hutPart: "crate" });
    out.push({ x: crate[0] - sx * 0.85, z: crate[1] + 0.15, y: ground(crate[0], crate[1]) - 1.5, h: 2.4, r: 0.38, hutPart: "barrel" });
  }
  return out;
}
