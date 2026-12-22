// 4.2.6: sdílený systém překážek pro turisty, správce a zvířata.
// Statické překážky (kmeny, sloupky, zdi, skály, velké kameny) jsou v mřížce 8 × 8 m,
// takže dotaz stojí jedno vyhledání buňky. Pohyblivé postavy se od sebe oddělují přes druhou,
// každý krok znovu naplněnou mřížku. Nic z toho nemění původní data světa (walls, trees…).

const CELL = 8;
const MARGIN = 1.6; // překážka se zapíše i do sousedních buněk, kam zasahuje s rezervou na poloměr postavy
const key = (cx, cz) => (cx + 4096) * 8192 + (cz + 4096);
const EMPTY = [];

export function createObstacles({ walls, rocks, height, floorsNear }) {
  const grid = new Map();
  const all = [];

  function add(o) {
    all.push(o);
    const ex = (o.r ?? o.rx) + MARGIN,
      ez = (o.r ?? o.rz) + MARGIN;
    for (let cx = Math.floor((o.x - ex) / CELL); cx <= Math.floor((o.x + ex) / CELL); cx++)
      for (let cz = Math.floor((o.z - ez) / CELL); cz <= Math.floor((o.z + ez) / CELL); cz++) {
        const k = key(cx, cz);
        let cell = grid.get(k);
        if (!cell) grid.set(k, (cell = []));
        cell.push(o);
      }
  }

  for (const w of walls) {
    if (w.hut) continue; // střecha altánu není překážka v úrovni země; jeho sloupky jsou samostatné zdi
    if (w.rx) add({ x: w.x, z: w.z, rx: w.rx, rz: w.rz, y0: w.y, y1: w.y + w.h, kind: "box" });
    // 4.4.3: kmeny, krystaly a věže pokračují pod zem – na strmém svahu kolidují i s postavou stojící níž
    else add({ x: w.x, z: w.z, r: w.r, y0: w.y - 2, y1: w.y + w.h, kind: w.palm !== undefined ? "tree" : "pillar" });
  }
  // Velké kameny: postavy je obcházejí. Malé kamínky a tráva překážkou nejsou.
  for (const s of rocks) add({ x: s.x, z: s.z, r: s.r, y0: s.y - 1, y1: s.y + s.h + 0.6, kind: "rock" });

  const near = (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || EMPTY;

  // Zem pod postavou: terén, nebo nízká podlaha (např. altánu), na kterou se dá vystoupit.
  const probe = { x: 0, z: 0 };
  function ground(x, z) {
    let y = Math.max(-0.28, height(x, z));
    probe.x = x;
    probe.z = z;
    for (const b of floorsNear(probe)) {
      if (b.solid || b.branch) continue;
      const step = b.y - y;
      if (step > 0 && step < 0.75 && Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) y = b.y;
    }
    return y;
  }

  // Hloubka průniku kruhu (x, z, radius) do překážky o; záporná = volno. Normála se uloží do out.
  const out = { nx: 0, nz: 0 };
  function depth(o, x, z, radius, y) {
    if (y + 1.4 < o.y0 || y + 0.25 > o.y1) return -1;
    if (o.r !== undefined) {
      const dx = x - o.x,
        dz = z - o.z,
        d = Math.hypot(dx, dz);
      const pen = o.r + radius - d;
      if (pen <= 0) return pen;
      if (d > 1e-6) {
        out.nx = dx / d;
        out.nz = dz / d;
      } else {
        out.nx = 1;
        out.nz = 0;
      }
      return pen;
    }
    const dx = x - o.x,
      dz = z - o.z;
    const cx = Math.max(-o.rx, Math.min(o.rx, dx)),
      cz = Math.max(-o.rz, Math.min(o.rz, dz));
    const ox = dx - cx,
      oz = dz - cz,
      d = Math.hypot(ox, oz);
    if (d > 1e-6) {
      const pen = radius - d;
      if (pen > 0) {
        out.nx = ox / d;
        out.nz = oz / d;
      }
      return pen;
    }
    // střed postavy je uvnitř kvádru: ven nejkratší cestou
    const px = o.rx - Math.abs(dx),
      pz = o.rz - Math.abs(dz);
    if (px < pz) {
      out.nx = dx < 0 ? -1 : 1;
      out.nz = 0;
      return px + radius;
    }
    out.nx = 0;
    out.nz = dz < 0 ? -1 : 1;
    return pz + radius;
  }

  // Je bod pro postavu daného poloměru volný?
  function blocked(x, z, radius, y, land) {
    if (land && height(x, z) < 0.12) return true; // suchozemské postavy nelezou do vody
    for (const o of near(x, z)) if (depth(o, x, z, radius, y) > 0.001) return true;
    return false;
  }

  // Vytlačí polohu q ze statických překážek (klouzání podél hran). Vrací true, když došlo ke kontaktu.
  // settle(): po posunu srovná výšku podle země, vytlačí postavu z překážek a když ani to nestačí
  // (kout mezi dvěma překážkami), vrátí ji na předchozí volné místo. Postava tak nikdy neskončí v překážce.
  function settle(q, px, pz, radius) {
    q.y = ground(q.x, q.z);
    resolve(q, radius);
    q.y = ground(q.x, q.z);
    if (blocked(q.x, q.z, radius - 0.01, q.y) && !blocked(px, pz, radius - 0.01, ground(px, pz))) {
      q.x = px;
      q.z = pz;
      q.y = ground(px, pz);
    }
    return q.y;
  }
  function resolve(q, radius) {
    let hit = false;
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const o of near(q.x, q.z)) {
        const pen = depth(o, q.x, q.z, radius, q.y);
        if (pen > 0) {
          q.x += out.nx * (pen + 0.0005);
          q.z += out.nz * (pen + 0.0005);
          hit = moved = true;
        }
      }
      if (!moved) break;
    }
    return hit;
  }

  // Lokální vyhýbání: když je cesta ve směru heading zablokovaná, vrátí nejbližší volný směr.
  // Strana se chvíli drží (memo.side, memo.hold), aby postava nekmitala zleva doprava.
  const ANGLES = [0.5, 0.95, 1.4, 1.9, 2.4];
  function freeAhead(q, a, look, radius, land) {
    return !blocked(q.x + Math.sin(a) * look, q.z + Math.cos(a) * look, radius, q.y, land);
  }
  function steer(q, heading, radius, memo, dt, land) {
    memo.hold = Math.max(0, (memo.hold || 0) - dt);
    const look = radius + 0.7;
    if (freeAhead(q, heading, look, radius, land)) {
      if (!memo.hold) return heading;
      // ještě chvíli držet odklon, dokud postava překážku neobejde
      const kept = heading + memo.side * 0.5;
      return freeAhead(q, kept, look, radius, land) ? kept : heading;
    }
    // Nejdřív celá dosud zvolená strana (postava jde podél zdi jedním směrem), teprve potom druhá.
    const first = memo.side || 1;
    for (let pass = 0; pass < 2; pass++) {
      const side = pass ? -first : first;
      for (let i = 0; i < ANGLES.length; i++) {
        if (freeAhead(q, heading + side * ANGLES[i], look, radius, land)) {
          memo.side = side;
          memo.hold = 0.7;
          return heading + side * ANGLES[i];
        }
      }
    }
    return heading + Math.PI; // slepá ulička: otočit se
  }

  // Oddělování pohyblivých postav. begin() vyprázdní mřížku, insert() přidá postavu,
  // separate() ji odsune od sousedů (každá dvojice se řeší jen s postavami ve stejné a sousední buňce).
  const movers = new Map(),
    pool = [];
  let used = 0;
  const MOVER_CELL = 3;
  function begin() {
    for (let i = 0; i < used; i++) pool[i].length = 0;
    movers.clear();
    used = 0;
  }
  function insert(q, radius) {
    const k = key(Math.floor(q.x / MOVER_CELL), Math.floor(q.z / MOVER_CELL));
    let cell = movers.get(k);
    if (!cell) {
      cell = pool[used] || (pool[used] = []);
      used++;
      movers.set(k, cell);
    }
    cell.push(q, radius);
  }
  function separate(q, radius, strength = 0.5) {
    const cx = Math.floor(q.x / MOVER_CELL),
      cz = Math.floor(q.z / MOVER_CELL);
    let touched = false;
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cz - 1; j <= cz + 1; j++) {
        const cell = movers.get(key(i, j));
        if (!cell) continue;
        for (let n = 0; n < cell.length; n += 2) {
          const other = cell[n];
          if (other === q) continue;
          if (Math.abs(other.y - q.y) > 1.6) continue;
          const dx = q.x - other.x,
            dz = q.z - other.z,
            d = Math.hypot(dx, dz),
            pen = radius + cell[n + 1] - d;
          if (pen <= 0) continue;
          touched = true;
          if (d > 1e-5) {
            q.x += (dx / d) * pen * strength;
            q.z += (dz / d) * pen * strength;
          } else q.x += pen * strength;
        }
      }
    return touched;
  }

  return { all, near, ground, depth, blocked, resolve, settle, steer, begin, insert, separate, normal: out };
}
