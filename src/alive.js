// 4.9.0 (etapa plánu 4.5.0, krok 1): živá opice – mrkání, pohled, dýchání, přenášení váhy, ocas a šála.
// Čisté výpočty bez Three.js a bez DOM. Jen vzhled: nic odtud nesmí ovlivnit pohyb, kolize ani souboj.

export const ALIVE = {
  blinkSlot: 3.4, blinkTime: 0.15, doubleBlink: 0.22,
  lookYaw: 0.95, lookPitch: 0.38, eyeX: 0.034, eyeY: 0.02,
  idleAfter: 1.6, shift: 0.035, roll: 0.045,
  breath: 0.016, breathHard: 0.034,
};

// deterministický šum 0..1 (stejný vstup = stejný výstup; hra nepoužívá Math.random pro vzhled)
export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// otevření očí 0 (zavřené) až 1: jedno mrknutí v každém úseku 3,4 s v náhodný okamžik, občas dvojité
export function blink(t, seed = 0) {
  const slot = Math.floor(t / ALIVE.blinkSlot), start = slot * ALIVE.blinkSlot + hash(slot + seed * 17) * (ALIVE.blinkSlot - 0.6);
  const one = (from) => {
    const x = (t - from) / ALIVE.blinkTime;
    return x < 0 || x > 1 ? 1 : Math.abs(x * 2 - 1); // zavřít a otevřít
  };
  const twice = hash(slot * 3.7 + seed) < ALIVE.doubleBlink;
  return Math.min(one(start), twice ? one(start + ALIVE.blinkTime + 0.09) : 1);
}

// výběr toho, na co se opice dívá: [{x, y, z, priority, range}] → nejvyšší priorita v dosahu, při shodě nejbližší
export function pickFocus(px, pz, list) {
  let best = null, bestScore = -1;
  for (const c of list) {
    const d = Math.hypot(c.x - px, c.z - pz);
    if (d > c.range || d < 0.4) continue;
    const score = c.priority * 1000 - d;
    if (score > bestScore) { bestScore = score; best = c; }
  }
  return best;
}

// natočení hlavy k cíli vůči tělu; tělo míří směrem (sin bodyYaw, cos bodyYaw). Mimo zorné pole (za zády) vrací null.
export function lookAngles(px, py, pz, bodyYaw, tx, ty, tz) {
  const yaw = wrap(Math.atan2(tx - px, tz - pz) - bodyYaw);
  if (Math.abs(yaw) > 2.2) return null;
  const pitch = -Math.atan2(ty - py, Math.max(0.5, Math.hypot(tx - px, tz - pz)));
  return { yaw: clamp(yaw, -ALIVE.lookYaw, ALIVE.lookYaw), pitch: clamp(pitch, -ALIVE.lookPitch, ALIVE.lookPitch) };
}

// bez cíle: oči občas těknou stranou (skokově, jako opravdové oči), hlava se jen lehce pohupuje
export function idleGlance(t, seed = 0) {
  const slot = Math.floor(t / 1.7), r = hash(slot * 5.3 + seed);
  if (r < 0.55) return { x: 0, y: 0 };
  return { x: (hash(slot * 9.1 + seed) * 2 - 1) * ALIVE.eyeX, y: (hash(slot * 2.3 + seed) * 2 - 1) * ALIVE.eyeY * 0.6 };
}
// posun očí při pohledu na cíl: oči jdou stejným směrem jako hlava
export const eyeOffset = (yaw, pitch) => ({ x: clamp(yaw / ALIVE.lookYaw, -1, 1) * ALIVE.eyeX, y: clamp(-pitch / ALIVE.lookPitch, -1, 1) * ALIVE.eyeY });

// přenášení váhy: po chvíli stání se opice pomalu přehupuje z nohy na nohu
export function weightShift(t, idleTime) {
  const k = clamp((idleTime - ALIVE.idleAfter) / 1.2, 0, 1), s = Math.sin(t * 0.9);
  return { x: s * ALIVE.shift * k, roll: -s * ALIVE.roll * k };
}

// dýchání: effort 0..1 (zadýchání po běhu) zrychluje a prohlubuje dech; vrací přírůstek fáze a měřítko hrudníku
export const breathRate = (effort) => 1.7 + 3.6 * clamp(effort, 0, 1);
export function breathScale(phase, effort) {
  const a = ALIVE.breath + (ALIVE.breathHard - ALIVE.breath) * clamp(effort, 0, 1), s = Math.sin(phase);
  return { x: 1 + a * 0.6 * s, y: 1 + a * 0.35 * s, z: 1 + a * s };
}
// zadýchání roste při běhu (nad 6 m/s) a v klidu pomalu odeznívá
export function nextEffort(effort, speed, dt) {
  const target = clamp((speed - 6) / 4, 0, 1);
  return clamp(effort + (target > effort ? 0.35 : -0.16) * dt, 0, 1);
}

// tlumená pružina (ocas, šála): cíl sleduje se zpožděním a lehkým překmitem; stabilní pro dt do 0,1 s
export function spring(state, target, dt, stiffness = 60, damping = 9) {
  const step = Math.min(dt, 0.1) / 2;
  let { x, v } = state;
  for (let i = 0; i < 2; i++) { v += (-(x - target) * stiffness - v * damping) * step; x += v * step; }
  return { x, v };
}
// ocas: při zatáčení zůstává pozadu (do strany), při běhu se pokládá dozadu, ve vzduchu se zvedá proti pohybu
export function tailTargets(turnRate, speed, vy) {
  return { side: clamp(-turnRate * 0.09, -0.75, 0.75), back: clamp(-speed * 0.045 + vy * 0.022, -0.6, 0.35), wag: 0.52 - 0.34 * clamp(speed / 8, 0, 1) };
}
// šála: cípy vlají tím víc, čím rychleji opice běží
export function scarfFlutter(t, speed, i) {
  const k = clamp(speed / 9, 0, 1);
  return { lift: -0.55 * k, wave: Math.sin(t * (9 + 5 * k) + i * 1.9) * (0.035 + 0.2 * k) };
}
