// 5.3.0: Vesnice roste – stavby za banány a materiál, jejich výhody a průvodce.
// Čistý modul bez Three.js a bez DOM. Banány se neodečítají (určují evoluci): rozpočet = nasbírané − utracené.
// Všechny ceny a výhody jsou v téhle jedné tabulce, aby šly snadno přeladit.

export const MATERIALS = { stones: 1, coconuts: 3 }; // index v batohu (p.bag)

// pořadí staveb je součást uložené pozice – nové přidávat jen na konec
// Parcely leží na louce jihovýchodně od vesnice: jediné místo ostrova, kde čtyři stavby nestojí na cestě,
// okruhu aut, sbíraných věcech ani v revíru šelem (ověřeno prohledáním ostrova).
export const BUILDINGS = [
  {
    id: "workshop", name: "Dílna", plot: [42.4, 43.9],
    levels: [
      { bananas: 40, stones: 10, coconuts: 0, perk: "Rána pěstí je o 15 % silnější. Ze země sebereš o kamínek víc." },
      { bananas: 120, stones: 25, coconuts: 0, perk: "Rána pěstí je o 30 % silnější. Ze země sebereš o dva kamínky víc." },
    ],
  },
  {
    id: "kitchen", name: "Kuchyně", plot: [42.4, 51.1],
    levels: [
      { bananas: 40, stones: 0, coconuts: 2, perk: "Zdraví je o 10 % vyšší. Každý banán léčí víc." },
      { bananas: 120, stones: 0, coconuts: 5, perk: "Zdraví je o 20 % vyšší. Každý banán léčí ještě víc." },
    ],
  },
  {
    id: "tower", name: "Rozhledna", plot: [49.6, 43.9],
    levels: [{ bananas: 80, stones: 15, coconuts: 3, perk: "Mapa a minimapa ukazují nevykopané poklady." }],
  },
  {
    id: "nest", name: "Pelíšek průvodce", plot: [49.6, 51.1],
    levels: [
      { bananas: 100, stones: 0, coconuts: 4, perk: "Papoušek Pírko létá s tebou. Když tě napadne šelma, klovne ji a na chvíli omráčí." },
      { bananas: 250, stones: 0, coconuts: 8, perk: "Pírko klove častěji a šelmu omráčí na delší dobu." },
    ],
  },
];
export const BUILDER = { name: "Stavitel Bambus", spot: [38.5, 47] };

// výhody podle stupně stavby (index = stupeň 0, 1, 2)
export const PERKS = {
  fist: [1, 1.15, 1.3],
  stones: [0, 1, 2],
  health: [1, 1.1, 1.2],
  heal: [0, 1, 2], // navíc ke 3 bodům zdraví za banán
  guide: [null, { every: 12, stun: 0.8, reach: 9 }, { every: 7, stun: 1.2, reach: 11 }],
};

export const freshTown = () => ({ spent: 0, built: BUILDINGS.map(() => 0) });

// Přečte část uložené pozice. Chybějící = prázdná vesnice (starší pozice). Neplatná hodnota volá bad().
export function readTown(raw, bananas, bad = () => { throw Error("vesnice"); }) {
  if (raw === undefined) return freshTown();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return bad("vesnice"), freshTown();
  const out = freshTown();
  const list = raw.built ?? [];
  if (!Array.isArray(list) || list.length > BUILDINGS.length) return bad("stavby"), freshTown();
  for (let i = 0; i < BUILDINGS.length; i++) {
    const v = list[i] ?? 0;
    if (!Number.isInteger(v) || v < 0 || v > BUILDINGS[i].levels.length) return bad("stavba " + i), freshTown();
    out.built[i] = v;
  }
  const spent = raw.spent ?? 0;
  // utraceno musí přesně odpovídat postaveným stupňům a nesmí přesáhnout nasbírané banány
  if (!Number.isInteger(spent) || spent !== spentFor(out.built) || spent > bananas) return bad("utracené banány"), freshTown();
  out.spent = spent;
  return out;
}

export function spentFor(built) {
  let sum = 0;
  BUILDINGS.forEach((b, i) => { for (let k = 0; k < (built[i] || 0); k++) sum += b.levels[k].bananas; });
  return sum;
}
export const budget = (bananas, town) => Math.max(0, Math.floor(bananas) - (town?.spent || 0));
export const levelOf = (town, id) => town?.built?.[BUILDINGS.findIndex((b) => b.id === id)] || 0;
export const builtCount = (town) => (town?.built || []).reduce((a, b) => a + b, 0);
export const totalLevels = BUILDINGS.reduce((a, b) => a + b.levels.length, 0);

// další stupeň stavby i, nebo null, když je hotová
export function nextLevel(town, i) {
  const b = BUILDINGS[i];
  return b ? b.levels[town.built[i]] ?? null : null;
}
// co chybí na další stupeň: { bananas, stones, coconuts } (0 = dost), nebo null, když je stavba hotová
export function missing(town, i, bananas, bag) {
  const next = nextLevel(town, i);
  if (!next) return null;
  return {
    bananas: Math.max(0, next.bananas - budget(bananas, town)),
    stones: Math.max(0, next.stones - (bag?.[MATERIALS.stones] || 0)),
    coconuts: Math.max(0, next.coconuts - (bag?.[MATERIALS.coconuts] || 0)),
  };
}
export function canBuild(town, i, bananas, bag) {
  const m = missing(town, i, bananas, bag);
  return !!m && !m.bananas && !m.stones && !m.coconuts;
}
// Postaví další stupeň: vrací nový stav vesnice a nový batoh, nebo null, když to nejde. Vstupy nemění.
export function build(town, i, bananas, bag) {
  if (!canBuild(town, i, bananas, bag)) return null;
  const next = nextLevel(town, i), built = [...town.built], pack = [...bag];
  built[i]++;
  pack[MATERIALS.stones] -= next.stones;
  pack[MATERIALS.coconuts] -= next.coconuts;
  return { town: { spent: town.spent + next.bananas, built }, bag: pack };
}

// výhody
export const fistBoost = (town) => PERKS.fist[levelOf(town, "workshop")];
export const stoneBonus = (town) => PERKS.stones[levelOf(town, "workshop")];
export const healthBoost = (town) => PERKS.health[levelOf(town, "kitchen")];
export const bananaHeal = (town) => 3 + PERKS.heal[levelOf(town, "kitchen")];
export const showsTreasures = (town) => levelOf(town, "tower") > 0;
export const guideOf = (town) => PERKS.guide[levelOf(town, "nest")];

// cena jako text: „40 banánů · 10 kamínků“
const plural = (n, one, few, many) => n + " " + (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
export function priceText(level) {
  const out = [plural(level.bananas, "banán", "banány", "banánů")];
  if (level.stones) out.push(plural(level.stones, "kamínek", "kamínky", "kamínků"));
  if (level.coconuts) out.push(plural(level.coconuts, "kokos", "kokosy", "kokosů"));
  return out.join(" · ");
}
export function missingText(m) {
  if (!m) return "";
  const out = [];
  if (m.bananas) out.push(plural(m.bananas, "banán", "banány", "banánů"));
  if (m.stones) out.push(plural(m.stones, "kamínek", "kamínky", "kamínků"));
  if (m.coconuts) out.push(plural(m.coconuts, "kokos", "kokosy", "kokosů"));
  return out.length ? "Chybí " + out.join(", ") : "";
}

// Průvodce: kam má letět a kdy klovnout. Čistý výpočet nad jednoduchými čísly.
// guide = { every, stun, reach }, state = { cool }, beasts = [{ d (vzdálenost od hráče), hunting, dead, stunned }]
// Vrací index šelmy ke klovnutí, nebo -1.
export function peckTarget(guide, cool, beasts) {
  if (!guide || cool > 0) return -1;
  let best = -1, bestD = guide.reach;
  beasts.forEach((a, i) => {
    if (a.dead || a.stunned || !a.hunting || a.d > bestD) return;
    best = i; bestD = a.d;
  });
  return best;
}
// místo vedle hráče, kde průvodce krouží (v metrech vůči hráči), podle času
export function hoverSpot(time, scale) {
  return { x: Math.cos(time * 0.9) * 1.1 * scale, y: (2.2 + Math.sin(time * 2.1) * 0.18) * scale, z: Math.sin(time * 0.9) * 1.1 * scale - 0.4 * scale };
}
