// 4.4.2 – detailní prostředí 3/6: kameny.
// Jen ozdoba: kolizní poloměr a výška kamene se nemění, generátor náhody (rand) se nečerpá.
import * as T from "three";
import { hash } from "./vegetation.js";

const c = new T.Color(),
  WHITE = new T.Color(0xffffff),
  DARK = new T.Color(0x2a2622);
const shade = (hex, k, toward, t = 0) => {
  c.setHex(hex).multiplyScalar(k);
  if (t) c.lerp(toward, t);
  return c.getHex();
};
// Co roste nebo leží na kamenech podle ostrova: mech, sníh, písek, nic.
// 0 domov, 1 sopka, 2 mrazivé štíty, 3 kvetoucí háj, 4 kaňony, 5 laguna, 6 houbový les, 7 duny, 8 křišťály
export const ROCK_TOP = [
  { kind: "moss", color: 0x4f9a3a, chance: 0.55 },
  { kind: "ash", color: 0x2b2326, chance: 0.4 },
  { kind: "snow", color: 0xf4fbff, chance: 0.8 },
  { kind: "moss", color: 0x7fbf4a, chance: 0.5 },
  { kind: "sand", color: 0xe9b27a, chance: 0.45 },
  { kind: "moss", color: 0x2fae7a, chance: 0.6 },
  { kind: "moss", color: 0x7a5fc0, chance: 0.55 },
  { kind: "sand", color: 0xf4cf86, chance: 0.6 },
  { kind: "frost", color: 0xcfd6ff, chance: 0.4 },
];
// Barva a natočení hlavního kamene (stejný tvar a rozměry jako dřív, jen jiný odstín a otočení).
export function rockLook(x, z, base) {
  const k = [0.86, 0.94, 1, 1.07][Math.floor(hash(x, z, 301) * 4)],
    warm = hash(x, z, 302) > 0.5;
  c.setHex(base).multiplyScalar(k);
  c.r *= warm ? 1.04 : 0.97;
  c.b *= warm ? 0.95 : 1.05;
  return { color: c.getHex(), rotY: hash(x, z, 303) * 6.283, tilt: (hash(x, z, 304) - 0.5) * 0.5 };
}
// Doplňky kamene: tmavý spodek, přilehlé úlomky (nepravidelná silueta), světlá hrana, mech/sníh/písek.
// rock: {x,y,z,r,h}; big = kámen ostatních ostrovů (větší tvar). Vše se drží do r + 0,2 m od středu.
export function rockExtras(rock, base, realm, big) {
  const { x, y, z, r, h } = rock,
    out = [],
    geo = big ? "rock" : "small",
    fine = big ? false : undefined,
    turn = hash(x, z, 310) * 6.283;
  // tmavší spodní část = kontakt se zemí
  out.push({ kind: "stone", geo, fine, color: shade(base, 0.5, DARK, 0.25), x, y: y - h * 0.18, z, w: r * 1.16, h: h * 0.42, d: r * 1.12, rotY: turn });
  // jeden až dva přilehlé úlomky
  const n = 1 + (hash(x, z, 311) > 0.45 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const f = turn + 1.3 + i * 2.7 + (hash(x, z, 320 + i) - 0.5),
      s = (0.34 + 0.2 * hash(x, z, 330 + i)) * r,
      d = r * 1.18 - s; // úlomek nepřesáhne r + 0,18·r
    out.push({ kind: "stone", geo, fine, color: shade(base, 0.82 + 0.2 * hash(x, z, 340 + i), DARK, 0), x: x + Math.cos(f) * d, y: y + s * 0.35, z: z + Math.sin(f) * d, w: s, h: s * (0.7 + 0.4 * hash(x, z, 350 + i)), d: s * 0.9, rotY: f * 2 });
  }
  // světlejší horní hrana na straně ke slunci
  out.push({ kind: "stone", geo, fine, color: shade(base, 1.12, WHITE, 0.16), x: x + r * 0.2, y: y + h * 0.5, z: z - r * 0.16, w: r * 0.62, h: h * 0.34, d: r * 0.58, rotY: turn + 0.8 });
  // mech, sníh, písek nebo popel
  const top = ROCK_TOP[realm];
  if (hash(x, z, 360) < top.chance) {
    const low = top.kind === "sand" || top.kind === "ash",
      f = turn + 3.6;
    out.push(
      low
        ? { kind: "stone", geo, fine, color: top.color, x: x + Math.cos(f) * r * 0.36, y: y - h * 0.05, z: z + Math.sin(f) * r * 0.36, w: r * 0.8, h: h * 0.22, d: r * 0.7, rotY: f }
        : { kind: "stone", geo, fine, color: top.color, x: x - r * 0.22 + Math.cos(f) * r * 0.1, y: y + h * 0.62, z: z + r * 0.14, w: r * 0.66, h: h * 0.2, d: r * 0.6, rotY: f },
    );
  }
  return out;
}
