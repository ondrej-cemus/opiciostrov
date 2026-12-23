// 4.4.5 – detailní prostředí 5/6: vozidla.
// Popis dílů karoserie a interiéru v místních souřadnicích vozidla (střed dole uprostřed, +z = předek).
// Kolize vozidel (šířka 2 × 1,15 m, střecha 2 m, délka d) se nemění.
export const WHEEL_R = 0.49,
  TRACK = 1.04;
export const CAR_COLORS = [0x42c8b3, 0xf9ae23, 0xe8503a, 0x4f9fe0, 0xf2efe6];
const DARK = 0x2b2730,
  RUBBER = 0x26202a,
  STEEL = 0xbfc4c9,
  GLASSFRAME = 0xffc435;

// osy kol: z předku a zadku
export const axles = (d) => ({ front: d * 0.31, rear: -d * 0.31, base: d * 0.62 });
// Natočení předních kol z rychlosti zatáčení (jednostopý model): steer = atan(rozvor · úhlová rychlost / rychlost).
export function steerAngle(base, yawRate, speed) {
  if (speed < 0.05) return 0;
  return Math.max(-0.45, Math.min(0.45, Math.atan((base * yawRate) / speed)));
}

// Turista za oknem (stejný styl jako turisté ve vesnici): hlava, slamák nebo čepice řidiče, tričko.
const SKIN = [0xf2c29b, 0xd9a273, 0xb97d4f, 0xf5d0b0],
  SHIRT = [0xe83321, 0xffc435, 0x4f9fe0, 0x3fae62, 0xf2efe6];
function person(out, x, y, z, k, driver) {
  out.push({ kind: "box", color: driver ? 0x2f4f8a : SHIRT[k % SHIRT.length], x, y: y - 0.26, z, w: 0.4, h: 0.3, d: 0.26 });
  out.push({ kind: "ball", color: SKIN[k % SKIN.length], x, y, z, w: 0.17, h: 0.17, d: 0.16 });
  if (driver) {
    out.push({ kind: "rod", color: 0x2f4f8a, x, y: y + 0.14, z, w: 0.17, h: 0.08, d: 0.17 });
    out.push({ kind: "box", color: 0x1f2f4a, x, y: y + 0.115, z: z + 0.17, w: 0.26, h: 0.03, d: 0.16 });
  } else {
    out.push({ kind: "rod", color: 0xe8c06a, x, y: y + 0.13, z, w: 0.3, h: 0.025, d: 0.3 });
    out.push({ kind: "rod", color: 0xd9ad55, x, y: y + 0.18, z, w: 0.16, h: 0.1, d: 0.16 });
  }
}

// Karoserie a interiér. d = délka (3,9 auto, 6,4 autobus), color = barva laku.
export function bodyParts(d, color) {
  const bus = d > 5,
    out = [],
    box = (c, x, y, z, w, h, dd, extra) => out.push({ kind: "box", color: c, x, y, z, w, h, d: dd, ...extra }),
    cz = -0.3, // střed kabiny
    cabin = d - 0.91,
    front = cz + cabin / 2,
    back = cz - cabin / 2,
    seat = bus ? 0x2f6f8a : 0x7a4a36;
  // spodek karoserie a střecha (původní rozměry)
  box(color, 0, 0.8, 0, 2.12, 1, d);
  box(0xffe6a8, 0, 2.1, cz, 2.24, 0.19, d - 0.72);
  // boční pruh, lemy podběhů, prahy
  for (const s of [-1, 1]) {
    box(0xfff4d0, s * 1.062, 1.06, 0, 0.02, 0.1, d - 0.5);
    box(DARK, s * 1.062, 0.38, 0, 0.03, 0.14, d * 0.62 - 1.15);
    for (const j of [-1, 1]) {
      box(DARK, s * 1.066, 0.99, j * d * 0.31, 0.04, 0.14, 1.16);
      for (const e of [-1, 1]) box(DARK, s * 1.066, 0.72, j * d * 0.31 + e * 0.6, 0.04, 0.42, 0.1);
    }
  }
  // nárazníky, maska, světla, značky
  for (const e of [1, -1]) {
    box(DARK, 0, 0.44, e * (d / 2 + 0.05), 2.2, 0.24, 0.18);
    box(0xf4f4ee, 0, 0.47, e * (d / 2 + 0.15), 0.52, 0.15, 0.02);
  }
  box(DARK, 0, 0.9, d / 2 + 0.01, 0.9, 0.28, 0.04);
  for (let k = -1; k <= 1; k++) box(STEEL, k * 0.24, 0.9, d / 2 + 0.035, 0.04, 0.22, 0.02);
  for (const s of [-1, 1]) {
    out.push({ kind: "ball", color: 0xfffbab, x: s * 0.72, y: 0.94, z: d / 2, w: 0.22, h: 0.19, d: 0.09 });
    box(STEEL, s * 0.72, 0.94, d / 2 - 0.02, 0.5, 0.44, 0.04);
    box(0xe02a1c, s * 0.78, 0.95, -d / 2 - 0.01, 0.34, 0.2, 0.04);
    box(0xffa21c, s * 0.78, 0.76, -d / 2 - 0.01, 0.34, 0.1, 0.04);
  }
  // kabina: parapet, sloupky, rámy oken – okna jsou otevřená, je vidět dovnitř
  box(DARK, 0, 1.325, cz, 1.9, 0.05, cabin - 0.1); // podlaha interiéru
  for (const s of [-1, 1]) {
    box(color, s * 1.0, 1.37, cz, 0.12, 0.16, cabin);
    const n = bus ? 5 : 2;
    for (let j = 0; j <= n; j++) box(GLASSFRAME, s, 1.72, back + 0.06 + (j * (cabin - 0.12)) / n, 0.1, 0.62, 0.12);
    box(GLASSFRAME, s, 1.97, cz, 0.1, 0.08, cabin);
  }
  for (const zz of [front - 0.05, back + 0.05]) {
    box(color, 0, 1.37, zz, 2.0, 0.16, 0.1);
    box(GLASSFRAME, 0, 1.97, zz, 2.0, 0.08, 0.1);
  }
  // zrcátka a kliky
  for (const s of [-1, 1]) {
    box(DARK, s * 1.2, 1.5, front - 0.12, 0.2, 0.16, 0.06);
    box(DARK, s * 1.1, 1.46, front - 0.12, 0.12, 0.04, 0.04);
  }
  // dveře: spáry a kliky (auto 2 na každé straně, autobus jedny vpředu vpravo a nouzové vzadu)
  const doors = bus ? [[1, front - 1.25, 1.1], [1, back + 0.9, 0.9]] : [[-1, front - 0.75, 1.05], [1, front - 0.75, 1.05], [-1, back + 0.75, 0.95], [1, back + 0.75, 0.95]];
  for (const [s, z0, w] of doors) {
    for (const e of [-1, 1]) box(DARK, s * 1.063, 0.86, z0 + (e * w) / 2, 0.02, 0.82, 0.035);
    box(DARK, s * 1.063, 0.46, z0, 0.02, 0.03, w);
    box(STEEL, s * 1.07, 1.12, z0 - w / 2 + 0.2, 0.03, 0.05, 0.18);
  }
  if (bus) {
    box(DARK, 1.09, 0.28, front - 1.25, 0.16, 0.08, 0.95); // schůdek
    // cedule linky na čele střechy (ne nahoře – po střeše se chodí)
    box(DARK, 0, 2.1, cz + (d - 0.72) / 2 + 0.03, 1.5, 0.17, 0.05);
    box(0xffd23e, 0, 2.1, cz + (d - 0.72) / 2 + 0.06, 1.3, 0.09, 0.02);
    out.push({ kind: "stick", color: STEEL, from: [0, 1.93, back + 0.4], to: [0, 1.93, front - 0.9], r: 0.025 }); // madlo
  } else {
    // zahrádka na střeše auta (nižší než 8 cm, na střeše se dá dál stát)
    for (const s of [-1, 1]) out.push({ kind: "stick", color: STEEL, from: [s * 0.9, 2.235, back + 0.5], to: [s * 0.9, 2.235, front - 0.7], r: 0.03 });
    for (const zz of [back + 0.7, front - 0.9]) out.push({ kind: "stick", color: STEEL, from: [-0.9, 2.235, zz], to: [0.9, 2.235, zz], r: 0.03 });
  }
  // palubní deska, volant, sedadla
  box(DARK, 0, 1.44, front - 0.3, 1.86, 0.2, 0.42);
  out.push({ kind: "rod", color: RUBBER, x: -0.48, y: 1.62, z: front - 0.52, w: 0.15, h: 0.03, d: 0.15, rotX: 1.15 });
  const rows = bus ? [front - 1.0, front - 2.0, front - 2.9, front - 3.8, back + 0.55] : [front - 0.95, back + 0.5];
  rows.forEach((z0, r) => {
    for (const s of bus ? [-0.55, 0.55] : r ? [0] : [-0.48, 0.48]) {
      const w = !bus && r ? 1.7 : bus ? 0.66 : 0.6;
      if (bus && r === 0 && s > 0) return; // u dveří není sedadlo
      box(seat, s, 1.42, z0, w, 0.16, 0.5);
      box(seat, s, 1.66, z0 - 0.24, w, 0.5, 0.1);
    }
  });
  // řidič vlevo vpředu a cestující (autobus)
  person(out, -0.48, 1.8, rows[0] - 0.02, bus ? 0 : Math.round(d * 10 + (color % 5)), true);
  if (bus) [[0.6, 1], [-0.6, 2], [0.6, 3], [-0.55, 4]].forEach(([x, r], k) => person(out, x, 1.8, rows[r] - 0.02, k + 1, false));
  else if (color % 3 === 0) person(out, 0.45, 1.8, rows[1] + 0.02, 3, false);
  return out;
}
// Kolo v místních souřadnicích kola (osa otáčení = x): pneumatika, disk, pět paprsků, střed.
export function wheelParts() {
  const out = [
    { kind: "rod", color: RUBBER, x: 0, y: 0, z: 0, w: WHEEL_R, h: 0.35, d: WHEEL_R, rotZ: Math.PI / 2 },
    { kind: "rod", color: STEEL, x: 0, y: 0, z: 0, w: 0.3, h: 0.37, d: 0.3, rotZ: Math.PI / 2 },
    { kind: "rod", color: DARK, x: 0, y: 0, z: 0, w: 0.09, h: 0.4, d: 0.09, rotZ: Math.PI / 2 },
  ];
  for (let k = 0; k < 5; k++) out.push({ kind: "box", color: DARK, x: 0, y: 0, z: 0, w: 0.385, h: 0.5, d: 0.06, rotX: (k / 5) * Math.PI });
  return out;
}
