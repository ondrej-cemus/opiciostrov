// 4.8.1: vzhled opice – volby hráče. Čistá data a výpočty bez Three.js a bez DOM, aby šly testovat samostatně.
// Jen kosmetika: nic odtud nesmí ovlivnit kolize, rychlost ani souboj.

export const LOOK_KEY = "opiceVzhled";

// společná paleta doplňků
export const PALETTE = [
  ["Červená", 0xe83321], ["Oranžová", 0xf08a1c], ["Žlutá", 0xffd332], ["Zelená", 0x4caf50], ["Tyrkysová", 0x1fb5a8],
  ["Modrá", 0x2f7fe0], ["Fialová", 0x8a55d6], ["Růžová", 0xff6fa5], ["Bílá", 0xf4f1e8], ["Černá", 0x2a2a33],
];

// kožich: odstín se mění, ale tmavnutí podle evoluce zůstává (světlost se bere z původní barvy stupně)
export const FURS = [
  { name: "Původní" },
  { name: "Zrzavá", h: 18, s: 0.82, mul: 1.18 },
  { name: "Zlatá", h: 40, s: 0.78, mul: 1.3, add: 0.06 },
  { name: "Čokoládová", h: 22, s: 0.5, mul: 0.72 },
  { name: "Šedá", h: 220, s: 0.07, mul: 1.15, add: 0.04 },
  { name: "Černá", h: 250, s: 0.12, mul: 0.42 },
  { name: "Bílá", h: 40, s: 0.16, mul: 0.3, add: 0.7 },
  { name: "Růžová", h: 335, s: 0.62, mul: 1.1, add: 0.22 },
  { name: "Modrá", h: 212, s: 0.52, mul: 1.1, add: 0.1 },
];
export const SKINS = [
  { name: "Krémová" }, { name: "Růžová", color: 0xf6b8a8 }, { name: "Broskvová", color: 0xf2c08a },
  { name: "Hnědá", color: 0xb98562 }, { name: "Šedá", color: 0xcfc9c2 },
];
export const HATS = ["Žádná", "Kšiltovka", "Slamák", "Kulich"];
export const GLASSES = ["Žádné", "Sluneční", "Kulaté"];
export const EARS = ["Nic", "Květina", "Mašle"];
export const PACKS = ["Žádný", "Batůžek"];

// pořadí polí je součást kódování akcí (pole × 100 + hodnota) – nová pole přidávat jen na konec
export const FIELDS = [
  { id: "fur", title: "Kožich", options: FURS.map((a) => a.name), kind: "fur" },
  { id: "skin", title: "Obličej a břicho", options: SKINS.map((a) => a.name), kind: "skin" },
  { id: "scarf", title: "Šála", options: ["Bez šály", "Se šálou"] },
  { id: "scarfColor", title: "Barva šály", options: PALETTE.map((a) => a[0]), kind: "color", needs: "scarf" },
  { id: "hat", title: "Čepice", options: HATS },
  { id: "hatColor", title: "Barva čepice", options: PALETTE.map((a) => a[0]), kind: "color", needs: "hat" },
  { id: "glasses", title: "Brýle", options: GLASSES },
  { id: "glassesColor", title: "Barva obrouček", options: PALETTE.map((a) => a[0]), kind: "color", needs: "glasses" },
  { id: "ear", title: "Ozdoba u ucha", options: EARS },
  { id: "earColor", title: "Barva ozdoby", options: PALETTE.map((a) => a[0]), kind: "color", needs: "ear" },
  { id: "pack", title: "Batůžek", options: PACKS },
  { id: "packColor", title: "Barva batůžku", options: PALETTE.map((a) => a[0]), kind: "color", needs: "pack" },
];

// výchozí vzhled = přesně dosavadní opice (hnědá, červená šála, bez doplňků)
export const DEFAULT_LOOK = Object.freeze({
  fur: 0, skin: 0, scarf: 1, scarfColor: 0, hat: 0, hatColor: 5, glasses: 0, glassesColor: 9, ear: 0, earColor: 7, pack: 0, packColor: 3,
});

export function sanitizeLook(raw) {
  const out = { ...DEFAULT_LOOK };
  let data = raw;
  if (typeof raw === "string") {
    try { data = JSON.parse(raw); } catch { data = null; }
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return out;
  for (const f of FIELDS) {
    const v = data[f.id];
    if (Number.isInteger(v) && v >= 0 && v < f.options.length) out[f.id] = v;
  }
  return out;
}
export const isDefaultLook = (look) => FIELDS.every((f) => look[f.id] === DEFAULT_LOOK[f.id]);

// akce z tlačítka: číslo pole × 100 + hodnota; vrací nový vzhled, nebo null při neplatném kódu
export function applyChoice(look, code) {
  const f = FIELDS[Math.floor(code / 100)], v = code % 100;
  if (!f || !Number.isInteger(code) || code < 0 || v >= f.options.length) return null;
  return { ...look, [f.id]: v };
}
export const choiceCode = (fieldIndex, value) => fieldIndex * 100 + value;

export function randomLook(rnd = Math.random) {
  const out = {};
  for (const f of FIELDS) out[f.id] = Math.min(f.options.length - 1, Math.floor(rnd() * f.options.length));
  return out;
}

// ---------- barvy ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function toHsl(hex) {
  const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return [h, s, l];
}
function fromHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const q = (v) => Math.round(clamp(v + m, 0, 1) * 255);
  return (q(r) << 16) | (q(g) << 8) | q(b);
}
export function shade(hex, k) {
  const q = (v) => Math.round(clamp(v * k, 0, 255));
  return (q((hex >> 16) & 255) << 16) | (q((hex >> 8) & 255) << 8) | q(hex & 255);
}
export function lightness(hex) { return toHsl(hex)[2]; }

// barva kožichu pro daný stupeň: odstín a sytost z volby, světlost odvozená z původní barvy stupně
export function furColor(baseHex, furIndex) {
  const f = FURS[furIndex];
  if (!f || f.h === undefined) return baseHex;
  const l = toHsl(baseHex)[2];
  return fromHsl(f.h, f.s, clamp(l * f.mul + (f.add || 0), 0.05, 0.92));
}
// obličej a břicho: u dospělých forem (tmavší kůže) se zvolená barva ztmaví stejně, jako tmavne původní
export function skinColor(baseHex, skinIndex, adult) {
  const s = SKINS[skinIndex];
  if (!s || s.color === undefined) return baseHex;
  return adult ? shade(s.color, 0.82) : s.color;
}
// barvy šály: [límec, cípy světlý, cípy tmavý]; výchozí červená vrací přesně původní odstíny
export function scarfColors(index) {
  if (!index) return [0xe83321, 0xf33825, 0xd71816];
  const c = PALETTE[index][1];
  return [c, shade(c, 1.06), shade(c, 0.86)];
}

// ---------- díly doplňků (souřadnice v prostoru hlavy / těla opice) ----------
const STRAW = 0xe9c46a, LENS = 0x1c1c26;
// tall: nejvyšší formy mají na hlavě zlatý hřeben – čepice je o kousek vyšší, aby ho schovala
export function hatParts(style, colorIndex, tall = false) {
  const up = tall ? 0.09 : 0, c = PALETTE[colorIndex][1], dark = shade(c, 0.74), light = c === 0xf4f1e8 ? 0xd9d3c4 : 0xf4f1e8;
  if (style === 1) return [
    { kind: "ball", color: c, x: 0, y: 0.4, z: -0.02, w: 0.62, h: 0.42 + up, d: 0.6 },
    { kind: "ball", color: dark, x: 0, y: 0.37, z: 0.56, w: 0.42, h: 0.045, d: 0.4 },
    { kind: "ball", color: dark, x: 0, y: 0.82 + up, z: -0.02, w: 0.07, h: 0.04, d: 0.07 },
  ];
  if (style === 2) return [
    { kind: "rod", color: STRAW, x: 0, y: 0.5, z: 0, w: 0.98, h: 0.05, d: 0.98 },
    { kind: "rod", color: STRAW, x: 0, y: 0.67 + up / 2, z: 0, w: 0.5, h: 0.3 + up, d: 0.5 },
    { kind: "rod", color: c, x: 0, y: 0.57, z: 0, w: 0.515, h: 0.09, d: 0.515 },
  ];
  if (style === 3) return [
    { kind: "ball", color: c, x: 0, y: 0.4, z: -0.02, w: 0.63, h: 0.44 + up, d: 0.6 },
    { kind: "ball", color: light, x: 0, y: 0.36, z: -0.02, w: 0.69, h: 0.085, d: 0.66 },
    { kind: "ball", color: light, x: 0, y: 0.92 + up, z: -0.02, w: 0.14, h: 0.14, d: 0.14 },
  ];
  return [];
}
export function glassesParts(style, colorIndex) {
  if (!style) return [];
  const c = PALETTE[colorIndex][1], out = [];
  for (const s of [-1, 1]) {
    if (style === 1) out.push({ kind: "ball", color: LENS, x: s * 0.226, y: 0.09, z: 0.6, w: 0.17, h: 0.14, d: 0.05 },
      { kind: "ring", color: c, x: s * 0.226, y: 0.09, z: 0.625, w: 0.165, h: 0.135, d: 0.165 });
    else out.push({ kind: "ring", color: c, x: s * 0.226, y: 0.09, z: 0.635, w: 0.15, h: 0.15, d: 0.15 });
    out.push({ kind: "stick", color: c, from: [s * 0.39, 0.11, 0.6], to: [s * 0.66, 0.1, 0.1], r: 0.02 });
  }
  out.push({ kind: "box", color: c, x: 0, y: 0.12, z: 0.645, w: 0.13, h: 0.035, d: 0.03 });
  return out;
}
export function earParts(style, colorIndex) {
  if (!style) return [];
  const c = PALETTE[colorIndex][1], out = [];
  if (style === 1) {
    const x = 0.5, y = 0.36, z = 0.3;
    out.push({ kind: "ball", color: c === 0xffd332 ? 0xf08a1c : 0xffd332, x, y, z: z + 0.035, w: 0.06, h: 0.06, d: 0.04 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      out.push({ kind: "ball", color: c, x: x + Math.cos(a) * 0.085, y: y + Math.sin(a) * 0.085, z, w: 0.07, h: 0.07, d: 0.03 });
    }
  } else {
    const x = -0.5, y = 0.38, z = 0.3;
    for (const s of [-1, 1]) out.push({ kind: "ball", color: c, x: x + s * 0.11, y, z, w: 0.12, h: 0.09, d: 0.05, rotZ: s * 0.35 });
    out.push({ kind: "ball", color: shade(c, 0.78), x, y, z: z + 0.02, w: 0.05, h: 0.055, d: 0.05 });
  }
  return out;
}
// hloubka zad těla podle stupně (stejný vzorec jako tělo opice; stříbrohřbetý má hrb)
export const backDepth = (level) => (level === 7 ? 0.54 : 0.35 + level * 0.02);
export function packParts(style, colorIndex, level) {
  if (!style) return [];
  const c = PALETTE[colorIndex][1], dark = shade(c, 0.72), zb = backDepth(level), w = 0.39 + level * 0.035;
  return [
    { kind: "box", color: c, x: 0, y: 0.03, z: -(zb + 0.09), w: 0.44, h: 0.46, d: 0.26 },
    { kind: "box", color: dark, x: 0, y: 0.19, z: -(zb + 0.1), w: 0.46, h: 0.15, d: 0.27 },
    { kind: "box", color: dark, x: 0, y: -0.08, z: -(zb + 0.23), w: 0.26, h: 0.17, d: 0.05 },
    ...[-1, 1].map((s) => ({ kind: "stick", color: dark, from: [s * 0.2, 0.3, -zb], to: [s * w * 0.62, 0.3, zb * 0.55], r: 0.035 })),
  ];
}
// klíče sloučené geometrie: stejná volba = stejná geometrie (sdílí ji hráč, titulní opice i náhled)
export const partKeys = (look, level) => ({
  hat: look.hat ? "lookHat" + look.hat + "-" + look.hatColor + (level > 7 ? "t" : "") : "",
  glasses: look.glasses ? "lookGlasses" + look.glasses + "-" + look.glassesColor : "",
  ear: look.ear ? "lookEar" + look.ear + "-" + look.earColor : "",
  pack: look.pack ? "lookPack" + look.pack + "-" + look.packColor + "-" + level : "",
});
