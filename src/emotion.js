// 4.9.1 (etapa plánu 4.5.0): emoce hráčovy opice – úlek, bolest, radost, soustředění. Čistá logika bez Three.js a DOM.
// Jen vzhled: výraz obličeje a drobný pohyb těla. Nic odtud nemění pohyb po světě, kolize ani souboj.

export const EMOTIONS = {
  hurt: { time: 0.45, priority: 4 },
  startle: { time: 0.9, priority: 3 },
  joy: { time: 1.8, priority: 2 },
  focus: { time: 0.35, priority: 1 }, // obnovuje se, dokud trvá souboj
};
export const NEUTRAL = Object.freeze({ brow: 0, tilt: 0, eye: 1, mouthW: 0.151, mouthH: null });

// stav nálady: silnější emoce přebije slabší, slabší nepřeruší silnější, dokud nedozní
export function createMood() {
  let kind = null, from = -99, until = -99;
  return {
    set(next, time) {
      const e = EMOTIONS[next];
      if (!e) return false;
      if (kind && time < until && EMOTIONS[kind].priority > e.priority) return false;
      if (kind === next && time < until) { until = time + e.time; return true; } // prodloužení bez restartu animace
      kind = next; from = time; until = time + e.time;
      return true;
    },
    current(time) {
      if (!kind || time >= until) { kind = null; return null; }
      return { kind, age: time - from, left: until - time, f: (time - from) / EMOTIONS[kind].time };
    },
    reset() { kind = null; from = until = -99; },
  };
}

const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// síla výrazu 0..1: rychlý náběh (0,08 s) a plynulé doznění v poslední čtvrtině
export function strength(m) {
  if (!m) return 0;
  return Math.min(smooth(m.age / 0.08), smooth(m.left / (EMOTIONS[m.kind].time * 0.25)));
}

// cílový výraz: brow = zdvih obočí, tilt = sklopení vnitřních konců (kladné = zamračení), eye = otevření očí,
// mouthW/mouthH = šířka a výška úst
const FACES = {
  startle: { brow: 0.07, tilt: -0.25, eye: 1.28, mouthW: 0.1, mouthH: 0.13 },
  hurt: { brow: -0.03, tilt: 0.45, eye: 0.22, mouthW: 0.17, mouthH: 0.03 },
  joy: { brow: 0.045, tilt: -0.12, eye: 0.5, mouthW: 0.21, mouthH: 0.1 },
  focus: { brow: -0.035, tilt: 0.34, eye: 0.86, mouthW: 0.12, mouthH: 0.035 },
};
export function faceFor(m) {
  const k = strength(m), f = m && FACES[m.kind];
  if (!f || !k) return NEUTRAL;
  return { brow: f.brow * k, tilt: f.tilt * k, eye: 1 + (f.eye - 1) * k, mouthW: 0.151 + (f.mouthW - 0.151) * k, mouthH: f.mouthH, mouthK: k };
}
// pohyb těla: hop = nadskočení těla (v jednotkách modelu), arms = zdvih paží 0..1, back = záklon
export function bodyFor(m) {
  if (!m) return { hop: 0, arms: 0, back: 0 };
  const k = strength(m);
  if (m.kind === "startle") return { hop: 0.16 * Math.sin(Math.min(1, m.age / 0.28) * Math.PI), arms: k * 0.75, back: -0.16 * k };
  if (m.kind === "joy") return { hop: 0.2 * Math.abs(Math.sin(m.age * 8.5)) * k, arms: 0, back: -0.06 * k };
  if (m.kind === "hurt") return { hop: 0, arms: 0, back: 0.14 * k };
  return { hop: 0, arms: 0, back: 0.05 * k };
}
