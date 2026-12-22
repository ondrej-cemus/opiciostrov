// 4.4.0 (část 1 – terén): barevná variabilita, přechody materiálů, vyšlapané cesty,
// tmavší zemina pod vegetací a vlhčí písek u vody.
// Mění jen BARVY vrcholů terénu. Výšky, kolize ani data světa se nemění a nečerpá se
// společný generátor náhody (rand), takže rozložení světa i uložené pozice zůstávají.
import * as T from "three";

const smooth = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// Deterministický šum bez stavu (stejný na každém stroji a při každém spuštění).
function hash(ix, iz) {
  let n = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
export function noise(x, z) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    u = x - ix,
    v = z - iz,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return (hash(ix, iz) * (1 - a) + hash(ix + 1, iz) * a) * (1 - b) + (hash(ix, iz + 1) * (1 - a) + hash(ix + 1, iz + 1) * a) * b;
}

// Prostorová mřížka bodů [x, z, hodnota] pro rychlé hledání nejbližšího.
function grid(cell) {
  const map = new Map(),
    key = (i, j) => i * 4096 + j;
  return {
    add(x, z, v) {
      const k = key(Math.floor(x / cell), Math.floor(z / cell));
      let a = map.get(k);
      if (!a) map.set(k, (a = []));
      a.push(x, z, v);
    },
    // nejmenší (vzdálenost − hodnota) v okolí; hodnota = poloměr objektu
    nearest(x, z) {
      const i = Math.floor(x / cell),
        j = Math.floor(z / cell);
      let best = 1e9;
      for (let di = -1; di <= 1; di++)
        for (let dj = -1; dj <= 1; dj++) {
          const a = map.get(key(i + di, j + dj));
          if (!a) continue;
          for (let n = 0; n < a.length; n += 3) best = Math.min(best, Math.hypot(a[n] - x, a[n + 1] - z) - a[n + 2]);
        }
      return best;
    },
  };
}

// Vyhlazená lomená čára (Catmull–Rom) navzorkovaná po ~1 m.
export function samplePath(points) {
  const out = [],
    P = (i) => points[Math.min(points.length - 1, Math.max(0, i))];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = P(i - 1),
      p1 = P(i),
      p2 = P(i + 1),
      p3 = P(i + 2),
      n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])));
    for (let s = 0; s < n; s++) {
      const t = s / n,
        t2 = t * t,
        t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(points[points.length - 1].slice());
  return out;
}

// Pěšiny domovského ostrova: z vesnice na pláž (trasa „Z vesnice na příboj“), na Gorilí horu,
// na západní a východní pahorek a k místu pokladu za západním domkem.
export const HOME_PATHS = [
  [[0, 17], [0, 25], [0, 34], [0, 44], [0, 56], [-3, 65], [-4, 76]],
  [[-6, 21], [-15, 21], [-26, 10], [-34, -8], [-36, -28], [-34, -41]],
  [[0, 17], [4, 2], [10, -14], [12, -30], [8, -44], [6, -51]],
  [[39, 26], [52, 18], [53, 0], [49, -16]],
];
// Pěšiny ostatních ostrovů: z místa přistání ke každé kamenné bráně a k altánům.
export function realmPaths(realm, huts) {
  const from = [realm.spawn.x, realm.spawn.z],
    goals = [...realm.stones.map((a) => [a.x, a.z]), ...huts.filter((a) => Math.hypot(a.x - realm.x, a.z - realm.z) < 100).map((a) => [a.x, a.z])];
  return goals
    .filter((g) => Math.hypot(g[0] - from[0], g[1] - from[1]) > 6)
    .map((g, i) => {
      // mírný oblouk, aby pěšina nebyla přímka; směr oblouku se střídá
      const mx = (from[0] + g[0]) / 2,
        mz = (from[1] + g[1]) / 2,
        dx = g[0] - from[0],
        dz = g[1] - from[1],
        bend = (i % 2 ? 1 : -1) * 0.12;
      return [from, [mx - dz * bend, mz + dx * bend], g];
    });
}

const SOIL = new T.Color(0x4b3a27),
  DIRT = new T.Color(0xcf9f63),
  WET = new T.Color(0x8a6646),
  WARM = new T.Color(1.1, 1.03, 0.8),
  COOL = new T.Color(0.86, 1.0, 1.02);

// meshes: [{ geometry, x, z }] (posun dlaždice ve světě); vrací souhrn pro testy a dokumentaci.
export function detailTerrain({ meshes, trees, rocks, height, paths }) {
  const plants = grid(8),
    trails = grid(4);
  for (const a of trees) plants.add(a.x, a.z, a.palm ? 0.2 : 0.5);
  for (const a of rocks) plants.add(a.x, a.z, a.r * 0.7);
  let trailLength = 0;
  const lines = paths.map(samplePath);
  for (const line of lines)
    for (let i = 0; i < line.length; i++) {
      trails.add(line[i][0], line[i][1], 0);
      if (i) trailLength += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    }
  const c = new T.Color(),
    tint = new T.Color(),
    stats = { vertices: 0, underPlants: 0, onTrail: 0, wet: 0, steep: 0, trailLength: Math.round(trailLength), trails: lines.length };
  for (const m of meshes) {
    const pos = m.geometry.attributes.position,
      col = m.geometry.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const x = m.x + pos.getX(i),
        z = m.z + pos.getZ(i),
        h = pos.getY(i);
      stats.vertices++;
      if (h < -1.2) continue; // dno moře se nemění
      c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
      if (c.r > 0.9 && c.g < 0.45 && c.b < 0.2) continue; // láva v kráteru zůstává
      // 1) barevná variabilita: velké skvrny teplejší a chladnější zeleně, drobnější světlost
      const big = noise(x * 0.043 + 11.3, z * 0.043 - 4.7),
        mid = noise(x * 0.13 - 2.1, z * 0.13 + 8.9),
        land = smooth(h, 1.2, 2.2);
      tint.copy(big > 0.5 ? WARM : COOL);
      c.lerp(tint.multiply(c), land * Math.abs(big - 0.5) * 0.9);
      c.multiplyScalar(1 + 0.11 * (mid - 0.5));
      // 2) přechody materiálů: na strmém svahu prosvítá hlína a skála
      const e = 0.8,
        sx = height(x + e, z) - height(x - e, z),
        sz = height(x, z + e) - height(x, z - e),
        steep = smooth(Math.hypot(sx, sz) / (2 * e), 0.55, 1.15) * land;
      if (steep > 0.01) {
        tint.copy(c).multiplyScalar(0.62).lerp(SOIL, 0.35);
        c.lerp(tint, steep * 0.7);
        stats.steep++;
      }
      // 3) vyšlapané pěšiny (okraj rozvlněný šumem; ne ve vodě a ne na strmém svahu)
      const dTrail = trails.nearest(x, z);
      if (dTrail < 2.6) {
        const w = (1 - smooth(dTrail + 0.7 * (noise(x * 0.6, z * 0.6) - 0.5), 0.55, 1.9)) * smooth(h, 0.9, 1.5) * (1 - 0.6 * steep);
        if (w > 0.01) {
          tint.copy(DIRT).lerp(c, 0.35);
          c.lerp(tint, w * 0.72);
          stats.onTrail++;
        }
      }
      // 4) tmavší zemina pod stromy a u kamenů
      const dPlant = plants.nearest(x, z);
      if (dPlant < 3.2) {
        const w = (1 - smooth(dPlant, 0.2, 3.2)) * land;
        if (w > 0.01) {
          tint.copy(c).multiplyScalar(0.55).lerp(SOIL, 0.3);
          c.lerp(tint, w * 0.6);
          stats.underPlants++;
        }
      }
      // 5) vlhčí písek těsně u vody
      const wet = (1 - smooth(h, 0.1, 0.85)) * smooth(h, -1.2, -0.2);
      if (wet > 0.01) {
        c.lerp(WET, wet * 0.4);
        stats.wet++;
      }
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }
  return stats;
}

// Drobné nerovnosti řešené vizuálně: jemné zrnění barvy terénu ve fragment shaderu,
// do dálky mizí (žádné blikání). Vkládá se za výpočet barvy terénu.
export const GRAIN_GLSL = `
{vec2 grainP=groundPoint.xz+1.7*vec2(sin(groundPoint.z*.53),sin(groundPoint.x*.47));
 float grain=sin(grainP.x*2.3+1.3*sin(grainP.y*1.1))*sin(grainP.y*1.9+1.1*sin(grainP.x*1.3));
 float grainFade=1.-smoothstep(28.,75.,length(vViewPosition));
 diffuseColor.rgb*=1.+.04*grain*grainFade*smoothstep(.2,1.4,groundPoint.y);}`;
