// 4.9.1 (etapa plánu 4.5.0): čitelný souboj – příprava útoku šelmy, kritický zásah, reakce podle druhu, odměna.
// Čistá logika bez Three.js a DOM. Čísla, která mění hru (ne jen vzhled), jsou vypsaná v docs/GAME-DESIGN.md.

export const FIGHT = {
  windup: 0.38,     // příprava útoku šelmy: během ní stojí a hráč může uhnout
  cycle: 1.23,      // odstup útoků – stejný jako před 4.9.1 (příprava je jeho součástí)
  reach: 1.85,      // odkud šelma útok zahájí (beze změny)
  lunge: 2.3,       // kam až výpad na konci přípravy dosáhne
  critEvery: 3,     // každý třetí zásah v sérii je kritický
  critBoost: 1.5,   // násobek poškození kritického zásahu
  critStun: 0.9,    // omráčení po kritickém zásahu (s)
  flash: 0.26,
};

// pořadí zásahu v sérii, pokud přijde v čase time (count/last = stav počítadla série)
export const nextSeries = (count, last, time, window) => (time - last <= window ? count + 1 : 1);
export const isCritical = (series) => series > 0 && series % FIGHT.critEvery === 0;
export const hitDamage = (base, critical) => base * (critical ? FIGHT.critBoost : 1);
// výpad zasáhne jen hráče, který zůstal v dosahu a na podobné výšce
export const lungeHits = (distance, heightGap) => distance < FIGHT.lunge && Math.abs(heightGap) < 2.2;

// postoj šelmy při přípravě (f 0..1): nejdřív se přikrčí a stáhne, v poslední čtvrtině se vymrští vpřed
export function windupPose(f) {
  f = Math.max(0, Math.min(1, f));
  if (f < 0.75) { const k = Math.sin((f / 0.75) * Math.PI / 2); return { y: 1 - 0.2 * k, xz: 1 + 0.1 * k, z: 1 - 0.08 * k }; }
  const k = (f - 0.75) / 0.25;
  return { y: 0.8 + 0.36 * k, xz: 1.1 - 0.14 * k, z: 0.92 + 0.3 * k };
}

// reakce na zásah podle druhu (index = druh zvířete: Lev, Tygr, Leopard, Hyena, Krokodýl, Had, Divoké prase, Gorila)
export const REACTIONS = ["flinch", "flinch", "hop", "shake", "squash", "coil", "bump", "stagger"];
// age = doba od zásahu; vrací náklon do strany a měřítka (1 = beze změny)
export function hitReaction(kind, age) {
  const f = age / FIGHT.flash;
  if (!(f >= 0 && f < 1)) return { roll: 0, y: 1, xz: 1, z: 1 };
  const s = Math.sin(f * Math.PI);
  switch (REACTIONS[kind] ?? "flinch") {
    case "hop": return { roll: 0.12 * s, y: 1 + 0.2 * s, xz: 1 - 0.06 * s, z: 1 };
    case "shake": return { roll: 0.2 * Math.sin(f * Math.PI * 5) * (1 - f), y: 1, xz: 1, z: 1 };
    case "squash": return { roll: 0, y: 1 - 0.2 * s, xz: 1 + 0.12 * s, z: 1 };
    case "coil": return { roll: 0.1 * s, y: 1 + 0.26 * s, xz: 1 - 0.14 * s, z: 1 };
    case "bump": return { roll: 0.1 * s, y: 1, xz: 1, z: 1 - 0.16 * s };
    case "stagger": return { roll: 0.4 * s, y: 1 + 0.05 * s, xz: 1 + 0.05 * s, z: 1 };
    default: return { roll: 0.28 * s, y: 1, xz: 1, z: 1 };
  }
}

// stupeň série pro vzhled počítadla: 0 nic, 1 série, 2 rozjetá, 3 ohnivá
export const comboTier = (n) => (n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0);

// odměna za vítězství jako samostatné štítky (pořadí = pořadí, v jakém naskakují)
export function rewardChips({ bananas, xp, stones, coconuts }) {
  const plural = (n, one, few, many) => n + " " + (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
  const out = [];
  if (bananas) out.push("+" + plural(bananas, "banán", "banány", "banánů"));
  if (xp) out.push("+" + xp + " XP");
  if (stones) out.push("+" + plural(stones, "kamínek", "kamínky", "kamínků"));
  if (coconuts) out.push("+" + plural(coconuts, "kokos", "kokosy", "kokosů"));
  return out;
}
