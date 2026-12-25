// 5.4.0: Výzvy – časovky na každém ostrově, medaile, denní výzva a těžší svět.
// Čistý modul bez Three.js a bez DOM. Terén a překážky dostává hledání trati jako funkce.

export const MEDALS = ["", "Bronz", "Stříbro", "Zlato"];
export const MEDAL_ICONS = ["", "🥉", "🥈", "🥇"];
export const MEDAL_REWARD = [0, 10, 20, 40]; // banány, každá medaile na každé trati jednou

// Hranice medailí. Nové tratě: násobky času, za který trať projede testovací robot (par).
// Limit trati je par × limit. Bronz = dojet v limitu.
export const TIMING = { limit: 1.9, silver: 1.45, gold: 1.2 };
// Dvě původní ručně postavené tratě nemají změřený par (robot neumí skok a klouzání): hranice jsou podíly limitu.
export const OLD_TIMING = { silver: 0.85, gold: 0.72 };

// medaile za čas: 0 nic, 1 bronz, 2 stříbro, 3 zlato
export function medalFor(time, track) {
  if (!(time > 0) || time > track.limit) return 0;
  if (time <= track.gold) return 3;
  if (time <= track.silver) return 2;
  return 1;
}
export function timesFromPar(par) {
  const r = (v) => Math.round(v * 10) / 10;
  return { par, limit: Math.ceil(par * TIMING.limit), silver: r(par * TIMING.silver), gold: r(par * TIMING.gold) };
}
export function timesFromLimit(limit) {
  const r = (v) => Math.round(v * 10) / 10;
  return { limit, silver: r(limit * OLD_TIMING.silver), gold: r(limit * OLD_TIMING.gold) };
}
// kolik banánů přinese zlepšení z medaile `had` na `got` (součet všech nově získaných stupňů)
export function medalGain(had, got) {
  let sum = 0;
  for (let m = had + 1; m <= got; m++) sum += MEDAL_REWARD[m];
  return sum;
}

// ---- hledání trati ----
// Změřený čas robota na každé nové trati (sekundy), index = ostrov. Test hlídá, že odpovídá skutečnosti.
// Doplňuje se z měření v tests/hra/vyzvy-540.spec.js; ostrovy 0 a 5 mají původní ruční tratě.
export const PAR = { 1: 18.7, 2: 20.7, 3: 16.8, 4: 19.4, 6: 17.2, 7: 25.5, 8: 19.7 }; // změřeno 25. 12. 2026, robot s během, úroveň 1
export const TRACK_NAMES = {
  1: "Sopečný okruh", 2: "Ledová stopa", 3: "Mezi květy", 4: "Kaňonem k moři", 6: "Houbový běh", 7: "Přes duny", 8: "Křišťálová stezka",
};
export const ROUTE = { gates: 5, radius: 22, inset: 20, half: 48, reach: 2.8, clear: 1.6, snap: 8, climb: 0.7, deep: 9 };

// Najde trať: okruh kolem bodu ve vnitrozemí u místa přistání a závěr na vodě.
// world = { height(x,z), blocked(x,z,r) }. Vrací { gates: [x, z, druh], path: [[x, z], …] } nebo null.
// druh: 0 proběhni, 4 surfuj. path je schůdná cesta po metrové mřížce přes všechny brány (pro testovacího robota).
export function findTrack(start, center, world, o = ROUTE) {
  const len = Math.hypot(center.x - start.x, center.z - start.z) || 1;
  const cx = start.x + ((center.x - start.x) / len) * o.inset, cz = start.z + ((center.z - start.z) / len) * o.inset;
  const N = o.half * 2 + 1, x0 = Math.round(cx) - o.half, z0 = Math.round(cz) - o.half;
  const H = new Float32Array(N * N), open = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i;
    H[k] = world.height(x0 + i, z0 + j);
    open[k] = world.blocked(x0 + i, z0 + j, 1.1) ? 0 : 1;
  }
  const cell = (x, z) => { const i = Math.round(x) - x0, j = Math.round(z) - z0; return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  const pos = (k) => [x0 + (k % N), z0 + Math.floor(k / N)];
  const land = (k) => H[k] > 0.75;
  // prohledání do šířky; water = smí i do vody. Vrací pole předchůdců a pole vzdáleností.
  const flood = (from, water) => {
    const prev = new Int32Array(N * N).fill(-2), dist = new Int32Array(N * N).fill(-1), queue = [from];
    prev[from] = -1; dist[from] = 0;
    for (let q = 0; q < queue.length; q++) {
      const k = queue[q], i = k % N, j = Math.floor(k / N);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const n = b * N + a;
        if (prev[n] !== -2 || !open[n]) continue;
        if (di && dj && (!open[j * N + a] || !open[b * N + i])) continue; // neřezat rohy překážek
        if (!land(n) && !water) continue;
        if (land(n) && H[n] - H[k] > o.climb) continue;
        prev[n] = k; dist[n] = dist[k] + 1; queue.push(n);
      }
    }
    return { prev, dist };
  };
  const trace = (prev, to) => { const out = []; for (let k = to; k >= 0; k = prev[k]) out.push(pos(k)); return out.reverse(); };
  const s = cell(start.x, start.z);
  if (s < 0 || !open[s] || !land(s)) return null;
  const reach = flood(s, false);
  const clear = (k) => { const [x, z] = pos(k); return !world.blocked(x, z, o.clear); };
  const a0 = Math.atan2(start.x - cx, start.z - cz);
  for (const radius of [o.radius, o.radius * 0.75, o.radius * 0.55]) for (const dir of [1, -1]) {
    const picks = [];
    for (let g = 1; g <= o.gates; g++) {
      const a = a0 + (dir * g * Math.PI * 2) / (o.gates + 1), tx = cx + Math.sin(a) * radius, tz = cz + Math.cos(a) * radius;
      let best = -1, bestD = o.snap;
      for (let dz = -o.snap; dz <= o.snap; dz++) for (let dx = -o.snap; dx <= o.snap; dx++) {
        const k = cell(tx + dx, tz + dz), d = Math.hypot(dx, dz);
        if (k < 0 || d >= bestD || reach.dist[k] < 0 || !land(k) || H[k] < 1 || !clear(k)) continue;
        if (picks.some((q) => Math.hypot(pos(q)[0] - pos(k)[0], pos(q)[1] - pos(k)[1]) < 9) || Math.hypot(pos(k)[0] - start.x, pos(k)[1] - start.z) < 9) continue;
        best = k; bestD = d;
      }
      if (best < 0) break;
      picks.push(best);
    }
    if (picks.length < o.gates) continue;
    // cesta přes brány
    const path = [];
    let from = s, fine = true;
    for (const k of picks) {
      const f = flood(from, false);
      if (f.dist[k] < 0) { fine = false; break; }
      path.push(...trace(f.prev, k).slice(path.length ? 1 : 0));
      from = k;
    }
    if (!fine) continue;
    // závěr na vodě: nejbližší místo, kam se dá z poslední brány dojít a které je aspoň `deep` kroků od břehu
    const f = flood(from, true), depth = new Int32Array(N * N).fill(0);
    let surf = -1;
    {
      const order = [];
      for (let k = 0; k < N * N; k++) if (f.dist[k] >= 0) order.push(k);
      order.sort((a, b) => f.dist[a] - f.dist[b]);
      for (const k of order) {
        const pk = f.prev[k];
        depth[k] = land(k) || H[k] > -0.9 ? 0 : (pk >= 0 ? depth[pk] : 0) + 1;
        if (depth[k] >= o.deep) { surf = k; break; }
      }
    }
    if (surf < 0) continue;
    path.push(...trace(f.prev, surf).slice(1));
    const r1 = (v) => Math.round(v * 10) / 10;
    return { gates: [...picks.map((k) => [...pos(k).map(r1), 0]), [...pos(surf).map(r1), 4]], path };
  }
  return null;
}
export const pathLength = (path) => path.reduce((sum, q, i) => sum + (i ? Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0), 0);

// ---- denní výzva ----
export function dayKey(date) {
  const p = (n) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + p(date.getMonth() + 1) + "-" + p(date.getDate());
}
const hash = (text) => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const DAILY = { reward: 30, streakBonus: 5, streakMax: 5, beasts: 3, bananas: 40 };
// trackTitles = názvy všech tratí v pořadí. Vrací { type: "beasts" | "bananas" | "medal", target, track?, text }.
export function dailyFor(key, trackTitles) {
  const h = hash("opice" + key), kind = h % 3;
  if (kind === 0) return { type: "beasts", target: DAILY.beasts, text: "Poraž " + DAILY.beasts + " šelmy" };
  if (kind === 1) return { type: "bananas", target: DAILY.bananas, text: "Nasbírej " + DAILY.bananas + " banánů" };
  const track = (h >>> 8) % trackTitles.length;
  return { type: "medal", target: 1, track, text: "Získej medaili na trati „" + trackTitles[track] + "“" };
}
// je předchozí den? (pro počítání dní v řadě)
export function isNextDay(prevKey, key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(prevKey || "")) return false;
  const [y, m, d] = prevKey.split("-").map(Number), next = new Date(y, m - 1, d + 1);
  return dayKey(next) === key;
}
export const dailyReward = (streak) => DAILY.reward + DAILY.streakBonus * Math.min(DAILY.streakMax, Math.max(0, streak - 1));
// postup denní výzvy z čítačů: daily = { base }, now = aktuální hodnota čítače (šelmy / banány / 0–1 u medaile)
export const dailyProgress = (challenge, base, now) => Math.max(0, Math.min(challenge.target, Math.floor(now - base)));

// ---- těžší svět ----
export const HARD = { biteBoost: 1.5, toughness: 1.5, bonusBananas: 4, bonusXp: 10 };

// ---- uložená pozice ----
export const TRACK_COUNT = 9; // 2 původní + 7 nových
export const NEW_TRACKS = 7;
export const freshRuns = () => ({ best: Array(NEW_TRACKS).fill(0), medals: Array(TRACK_COUNT).fill(0), day: "", base: 0, done: false, streak: 0, lastDone: "", hard: false });
export function readRuns(raw, bad = () => { throw Error("výzvy"); }) {
  if (raw === undefined) return freshRuns();
  const out = freshRuns();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return bad("časovky"), out;
  const num = (v, lo, hi, whole) => Number.isFinite(v) && v >= lo && v <= hi && (!whole || Number.isInteger(v));
  const best = raw.best ?? [], medals = raw.medals ?? [];
  if (!Array.isArray(best) || best.length > NEW_TRACKS || best.some((v) => !num(v ?? 0, 0, 600))) return bad("časy tratí"), out;
  if (!Array.isArray(medals) || medals.length > TRACK_COUNT || medals.some((v) => !num(v ?? 0, 0, 3, true))) return bad("medaile"), out;
  best.forEach((v, i) => { out.best[i] = v ?? 0; });
  medals.forEach((v, i) => { out.medals[i] = v ?? 0; });
  const day = /^\d{4}-\d{2}-\d{2}$/;
  if ((raw.day ?? "") !== "" && !day.test(raw.day)) return bad("den výzvy"), freshRuns();
  if ((raw.lastDone ?? "") !== "" && !day.test(raw.lastDone)) return bad("den výzvy"), freshRuns();
  if (!num(raw.base ?? 0, 0, 1e9) || !num(raw.streak ?? 0, 0, 100000, true)) return bad("denní výzva"), freshRuns();
  if (raw.done !== undefined && typeof raw.done !== "boolean") return bad("denní výzva"), freshRuns();
  if (raw.hard !== undefined && typeof raw.hard !== "boolean") return bad("těžší svět"), freshRuns();
  out.day = raw.day ?? ""; out.lastDone = raw.lastDone ?? ""; out.base = raw.base ?? 0; out.streak = raw.streak ?? 0;
  out.done = raw.done === true; out.hard = raw.hard === true;
  return out;
}
