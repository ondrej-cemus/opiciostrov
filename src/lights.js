// 5.5.0: druhá kapitola „Sklopená světla“ – majáky a úlomky čoček. Čistá logika bez Three.js a DOM.
// Do korunovace majáky svítí vzhůru (příčina příběhu). Po korunovaci jsou vyhaslé: na každém ostrově se sbírají
// tři úlomky čočky a maják se rozsvítí k moři. Rozmístění je pevné (SITES) a hlídá ho test.

export const ISLES = [1, 2, 3, 4, 5, 6, 7, 8]; // index majáku = ostrov − 1
export const SHARDS = 3;
// Odměny v banánech: návrh, nikdo je zatím nehrál (viz docs/KNOWN-ISSUES.md).
export const REWARD = { shard: 5, light: 40, xpShard: 10, xpLight: 60 };
export const TOWER = { radius: 1.7, height: 10.5, reach: 4.2 }; // kolize, výška lampy, dosah klávesy E
export const SHARD_REACH = 1.9;
// 5.5.1: oheň do majáku se nosí v lucerně od ohniště. limit = změřený čas robota × factor (stejně jako bronz u časovek).
export const LANTERN = { factor: 1.9, reach: 2.6, finale: 100, finaleXp: 150 };
// Ohniště [x, z] pro každý ostrov; vybrala je funkce planPit (25. 12. 2026), test hlídá schůdnost.
export const PITS = {
  1: [87, -204], 2: [181, -233], 3: [214, -73], 4: [282, 219], 5: [-37, 217], 6: [-215, 129], 7: [-194, -80], 8: [-204, -235],
};
// Změřený čas robota od ohniště k majáku (sekundy, běh, úroveň 0). Test hlídá, že odpovídá skutečnosti.
export const LANTERN_PAR = { 1: 15.5, 2: 13.7, 3: 13.5, 4: 14.6, 5: 11.4, 6: 11.6, 7: 12.1, 8: 15.1 }; // změřeno 25. 12. 2026
export const lanternLimit = (id) => Math.ceil((LANTERN_PAR[id] || 30) * LANTERN.factor);

// Rozmístění: tower = [x, z] majáku, shards = tři místa úlomků. Vygenerováno funkcí planSite (25. 12. 2026)
// a zapsáno napevno, aby se s úpravami světa neposouvalo. Test ověřuje schůdnost a volné místo.
export const SITES = {
  1: { tower: [-11, -121], shards: [[46, -143], [-45, -152], [27, -172]] },
  2: { tower: [153, -138], shards: [[131, -196], [208, -170], [194, -129]] },
  3: { tower: [129, 22], shards: [[143, -46], [182, 24], [183, -22]] },
  4: { tower: [194, 124], shards: [[129, 194], [208, 170], [155, 206]] },
  5: { tower: [-16, 124], shards: [[45, 134], [-39, 167], [24, 182]] },
  6: { tower: [-123, 188], shards: [[-194, 129], [-198, 192], [-160, 202]] },
  7: { tower: [-117, -15], shards: [[-152, -45], [-188, 9], [-178, -22]] },
  8: { tower: [-119, -186], shards: [[-196, -131], [-174, -207], [-206, -176]] },
};

export const LIGHT_NAMES = {
  1: "Maják pod Křiklounem", 2: "Ledový maják", 3: "Maják v háji", 4: "Maják nad kaňonem",
  5: "Perlový maják", 6: "Houbový maják", 7: "Maják v dunách", 8: "Křišťálový maják",
};

// ---- stav v uložené hře ----
export const freshLights = () => ({ shards: Array(ISLES.length).fill(0), lit: Array(ISLES.length).fill(false), told: false, done: false });

export function readLights(raw, crowned, bad = () => { throw Error("majáky"); }) {
  const s = freshLights();
  if (raw === undefined) return s; // starší uložená hra
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) bad("majáky");
  const full = (1 << SHARDS) - 1;
  if (!Array.isArray(raw.shards) || raw.shards.length !== ISLES.length || raw.shards.some((v) => !Number.isInteger(v) || v < 0 || v > full)) bad("úlomky");
  if (!Array.isArray(raw.lit) || raw.lit.length !== ISLES.length || raw.lit.some((v) => typeof v !== "boolean")) bad("světla");
  if (raw.told !== undefined && typeof raw.told !== "boolean") bad("majáky");
  if (raw.lit.some((v, i) => v && raw.shards[i] !== full)) bad("světla"); // rozsvítit jde jen se všemi úlomky
  if (!crowned && (raw.shards.some(Boolean) || raw.lit.some(Boolean))) bad("majáky"); // kapitola začíná až po korunovaci
  if (raw.done !== undefined && typeof raw.done !== "boolean") bad("majáky");
  if (raw.done && !raw.lit.every(Boolean)) bad("finále"); // finále až po osmi majácích
  s.shards = raw.shards.slice(); s.lit = raw.lit.slice(); s.told = raw.told === true; s.done = raw.done === true;
  return s;
}

// ---- pravidla ----
export const hasShard = (s, i, k) => !!((s.shards[i] >> k) & 1);
export const shardCount = (s, i) => { let n = 0; for (let k = 0; k < SHARDS; k++) n += (s.shards[i] >> k) & 1; return n; };
export const canLight = (s, i) => !s.lit[i] && shardCount(s, i) === SHARDS;
export const litCount = (s) => s.lit.filter(Boolean).length;
export const allLit = (s) => s.lit.every(Boolean);

// Sebere úlomek k na ostrově i. Vrací nový stav, nebo null (už ho má, maják svítí, špatný index).
export function takeShard(s, i, k) {
  if (!(i >= 0 && i < ISLES.length && k >= 0 && k < SHARDS) || s.lit[i] || hasShard(s, i, k)) return null;
  const shards = s.shards.slice(); shards[i] |= 1 << k;
  return { ...s, shards };
}

export function light(s, i) {
  if (!(i >= 0 && i < ISLES.length) || !canLight(s, i)) return null;
  const lit = s.lit.slice(); lit[i] = true;
  return { ...s, lit };
}

// Finále: smí se spustit jednou, až svítí všech osm.
export const finaleDue = (s) => allLit(s) && !s.done;
export const finish = (s) => (finaleDue(s) ? { ...s, done: true } : null);

// Lucerna zhasne ve vodě: hráč surfuje, plave, nebo stojí pod hladinou.
export const lanternWet = (groundHeight, y, surfing) => !!surfing || (groundHeight < -0.05 && y < 0.45);

// Co maják právě dělá: "up" svítí vzhůru (před korunovací), "dark" vyhaslý, "sea" svítí k moři.
export const beamOf = (s, i, crowned) => (!crowned ? "up" : s.lit[i] ? "sea" : "dark");

// Jeden řádek do přehledu kapitoly.
export function lightStatus(s, i) {
  if (s.lit[i]) return "✓ svítí k moři";
  const n = shardCount(s, i);
  return n === SHARDS ? "Čočka je celá · rozsviť maják" : "Úlomky čočky " + n + " / " + SHARDS;
}

// Směr paprsku k moři v čase t: pomalé kývání kolem směru od středu ostrova ven.
export function beamYaw(tower, center, t, i = 0) {
  return Math.atan2(tower[0] - center.x, tower[1] - center.z) + 0.6 * Math.sin(t * 0.35 + i * 1.7);
}

// ---- hledání míst (používá generátor a test, hra čte hotové SITES) ----
export const SITE = { half: 60, climb: 0.7, towerClear: 3.2, shardClear: 1.3, flat: 0.9, minH: 1.6, maxH: 9, near: 16, far: 52, apart: 13, shardNear: 12, shardFar: 46, shardMaxH: 12, walk: 110 };

// Prohledá schůdnou pevninu od místa start po metrové mřížce. world = { height(x,z), blocked(x,z,r) }.
// Vrací { cells: [{ x, z, h, d }], dist(x, z), path(x, z) } – d je délka cesty v krocích mřížky, dist vrací −1 pro nedosažitelné.
export function survey(start, world, o = SITE) {
  const N = o.half * 2 + 1, x0 = Math.round(start.x) - o.half, z0 = Math.round(start.z) - o.half;
  const H = new Float32Array(N * N), open = new Uint8Array(N * N), dist = new Int32Array(N * N).fill(-1);
  const prev = new Int32Array(N * N).fill(-1);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i;
    H[k] = world.height(x0 + i, z0 + j);
    open[k] = H[k] > 0.75 && !world.blocked(x0 + i, z0 + j, 1.1) ? 1 : 0;
  }
  const s = o.half * N + o.half, queue = [];
  if (open[s]) { dist[s] = 0; queue.push(s); }
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q], i = k % N, j = Math.floor(k / N);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const n = b * N + a;
      if (dist[n] >= 0 || !open[n]) continue;
      if (di && dj && (!open[j * N + a] || !open[b * N + i])) continue; // neřezat rohy překážek
      if (Math.abs(H[n] - H[k]) > o.climb) continue; // schůdné tam i zpět
      dist[n] = dist[k] + 1; prev[n] = k; queue.push(n);
    }
  }
  const cells = queue.map((k) => ({ x: x0 + (k % N), z: z0 + Math.floor(k / N), h: H[k], d: dist[k] }));
  return {
    cells,
    dist: (x, z) => { const i = Math.round(x) - x0, j = Math.round(z) - z0; return i < 0 || j < 0 || i >= N || j >= N ? -1 : dist[j * N + i]; },
    // schůdná cesta od startu do místa (pro testovacího robota); prázdné pole = nedosažitelné
    path: (x, z) => {
      const i = Math.round(x) - x0, j = Math.round(z) - z0, out = [];
      if (i < 0 || j < 0 || i >= N || j >= N || dist[j * N + i] < 0) return out;
      for (let k = j * N + i; k >= 0; k = prev[k]) out.push([x0 + (k % N), z0 + Math.floor(k / N)]);
      return out.reverse();
    },
  };
}

// Kolik z 16 směrů ve vzdálenosti 18 m míří na moře (čím víc, tím je maják blíž pobřeží a líp vidět z vody).
export function seaView(x, z, world) {
  let n = 0;
  for (let a = 0; a < 16; a++) if (world.height(x + Math.sin((a * Math.PI) / 8) * 18, z + Math.cos((a * Math.PI) / 8) * 18) < 0) n++;
  return n;
}

// Navrhne maják a tři úlomky. avoid(x, z, r) = true, když je místo do vzdálenosti r obsazené něčím jiným.
export function planSite(start, world, avoid = () => false, o = SITE) {
  const map = survey(start, world, o), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let tower = null, best = -Infinity;
  for (const c of map.cells) {
    const d = far(c, start);
    if (d < o.near || d > o.far || c.h < o.minH || c.h > o.maxH) continue;
    let flat = true;
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (Math.abs(world.height(c.x + dx, c.z + dz) - c.h) > o.flat) flat = false;
    if (!flat || world.blocked(c.x, c.z, o.towerClear) || avoid(c.x, c.z, 8)) continue;
    const score = seaView(c.x, c.z, world) * 3 - Math.abs(d - 30) * 0.15;
    if (score > best) { best = score; tower = c; }
  }
  if (!tower) return null;
  const pool = map.cells.filter((c) => c.h > 1.2 && c.h < o.shardMaxH && c.d <= o.walk && far(c, start) > o.shardNear && far(c, start) < o.shardFar && far(c, tower) > o.apart && !world.blocked(c.x, c.z, o.shardClear) && !avoid(c.x, c.z, 5));
  const picked = [];
  while (picked.length < SHARDS) { // nejvzdálenější od všeho už vybraného: úlomky se rozprostřou po ostrově
    let pick = null, gap = -1;
    for (const c of pool) {
      const g = Math.min(far(c, start), far(c, tower), ...picked.map((q) => far(c, q)));
      if (g > gap) { gap = g; pick = c; }
    }
    if (!pick || gap < o.apart) return null;
    picked.push(pick);
  }
  return { tower: [tower.x, tower.z], shards: picked.map((c) => [c.x, c.z]) };
}

// Ohniště se hledá ve větším okolí majáku, aby cesta s lucernou vedla přes kus ostrova.
export const PIT_SITE = { ...SITE, half: 95 };

// Navrhne ohniště: schůdné místo co nejblíž `walk` krokům chůze od majáku (na malém ostrově nejdál, kam to jde). Vrací { pit: [x, z], path } nebo null.
// path vede od ohniště k majáku (pro testovacího robota).
export function planPit(site, world, avoid = () => false, o = PIT_SITE, walk = 120) {
  let from = null;
  for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) {
    const x = site.tower[0] + dx, z = site.tower[1] + dz;
    if (world.height(x, z) > 0.75 && !world.blocked(x, z, 1.1)) { from = { x, z }; break; }
  }
  if (!from) return null;
  const map = survey(from, world, o);
  let pick = null, best = Infinity;
  for (const c of map.cells) {
    if (c.h < 1.3 || c.h > 10 || c.d < 45 || c.d > walk + 15 || world.blocked(c.x, c.z, 2) || avoid(c.x, c.z, 6)) continue;
    if (site.shards.some(([x, z]) => Math.hypot(x - c.x, z - c.z) < 6)) continue;
    const score = Math.abs(c.d - walk);
    if (score < best) { best = score; pick = c; }
  }
  return pick && { pit: [pick.x, pick.z], path: map.path(pick.x, pick.z).reverse() };
}

// Cesta od ohniště k majáku pro hotové rozmístění (prázdné pole = nedosažitelné).
export function pitPath(pit, tower, world, o = PIT_SITE) {
  for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) {
    const x = tower[0] + dx, z = tower[1] + dz;
    if (!(world.height(x, z) > 0.75) || world.blocked(x, z, 1.1)) continue;
    const path = survey({ x, z }, world, o).path(pit[0], pit[1]);
    if (path.length) return path.reverse();
  }
  return [];
}

// Ověří hotové rozmístění: vše je na schůdné pevnině dosažitelné od místa přistání. Vrací seznam závad (prázdný = v pořádku).
export function checkSite(site, start, world, o = SITE) {
  const map = survey(start, world, o), bad = [];
  const next = (x, z) => { // maják je překážka, stačí schůdné místo vedle něj
    for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) if (map.dist(x + dx, z + dz) >= 0) return true;
    return false;
  };
  if (!next(site.tower[0], site.tower[1])) bad.push("maják není dosažitelný");
  site.shards.forEach(([x, z], k) => { if (map.dist(x, z) < 0) bad.push("úlomek " + (k + 1) + " není dosažitelný"); });
  return bad;
}
