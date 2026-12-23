// 4.2.7: chování turistů, správců a zvířat v klidu.
// Modul jen rozhoduje, KAM a JAK RYCHLE chce postava jít a co zrovna dělá. Samotný pohyb, kolize
// a vyhýbání překážkám řeší game.js a obstacles.js. Rozhoduje se v delších intervalech (časovače
// stavů), pohyb mezi rozhodnutími je plynulý. Útěk, pronásledování hráče a souboje se tu neřeší
// a zůstávají beze změny.

const TAU = Math.PI * 2;
const ROAD_X = 27,
  ROAD_Z = 22,
  ROAD_R = 17; // okružní silnice ve vesnici

// Jednoduchý vlastní generátor, aby chování nezáviselo na generátoru světa a bylo opakovatelné.
function makeRandom(seed) {
  let s = (seed * 2654435761) % 4294967296 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export const onRoad = (x, z, margin = 2.4) => Math.abs(Math.hypot(x - ROAD_X, z - ROAD_Z) - ROAD_R) < margin;

// Druhy zvířat (pořadí podle pole beasts): jak dlouho odpočívají, jak rychle a daleko se toulají.
// Rychlosti lovu, útěku, zdraví a zásahy se tu NEMĚNÍ – ty zůstávají v game.js.
export const SPECIES = [
  { name: "Lev", rest: [6, 12], roam: [4, 8], speed: 0.8, range: 6 },
  { name: "Tygr", rest: [2, 4], roam: [5, 9], speed: 1.6, range: 9 },
  { name: "Leopard", rest: [3, 6], roam: [4, 8], speed: 1.5, range: 8 },
  { name: "Hyena", rest: [1, 3], roam: [4, 7], speed: 1.8, range: 9 },
  { name: "Krokodýl", rest: [8, 16], roam: [3, 6], speed: 0.6, range: 5, low: true },
  { name: "Had", rest: [2, 5], roam: [3, 6], speed: 0.9, range: 5 },
  { name: "Divoké prase", rest: [1, 2], roam: [4, 8], speed: 1.1, range: 7, forage: true },
  { name: "Gorila", rest: [5, 10], roam: [3, 6], speed: 0.9, range: 5, watch: true },
];

export function createBehavior({ height, blocked, huts }) {
  const between = (r, a, b) => a + r() * (b - a);
  const free = (x, z) => height(x, z) > 0.6 && !blocked(x, z, 0.5, Math.max(-0.28, height(x, z)), true);

  // ---------- turisté ----------
  function brainOf(a, i) {
    return (
      a.brain ||
      (a.brain = {
        random: makeRandom(i + 11),
        state: "pause",
        timer: 0.5 + (i % 7) * 0.6,
        tx: a.x,
        tz: a.z,
        f: 0,
        mate: null,
        pose: "",
        checkTimer: 2,
        cx: a.x,
        cz: a.z,
        stuck: 0,
        visited: {},
        point: 0,
      })
    );
  }

  function pickStroll(a, b, q) {
    for (let n = 0; n < 8; n++) {
      const ang = b.random() * TAU,
        r = 3 + b.random() * 6,
        x = a.x + Math.sin(ang) * r,
        z = a.z + Math.cos(ang) * r;
      if (!onRoad(x, z) && free(x, z)) {
        b.tx = x;
        b.tz = z;
        return true;
      }
    }
    b.tx = q.x;
    b.tz = q.z;
    return false;
  }

  function nearestShelter(a) {
    let best = null,
      bd = 16;
    for (const h of huts) {
      if (h.high) continue;
      const d = Math.hypot(h.x - a.x, h.z - a.z);
      if (d < bd) {
        bd = d;
        best = h;
      }
    }
    return best;
  }

  function enter(b, state, timer) {
    b.state = state;
    b.timer = timer;
    b.pose = "";
    b.visited[state] = (b.visited[state] || 0) + 1;
    b.checkTimer = 2;
  }

  // Vrací přes b.f a b.s, kam a jak rychle chce turista jít. env: { people, animals, dt }
  function tourist(a, i, q, env) {
    const b = brainOf(a, i),
      dt = env.dt;
    b.timer -= dt;
    b.s = 0;

    if (a.guard) return patrol(a, i, q, b, dt);

    // partner na povídání odešel (lekl se, odběhl) → konec rozhovoru
    if (b.state === "chat" && (!b.mate || b.mate.brain?.mate !== a || b.mate.fear > 0)) {
      b.mate = null;
      enter(b, "pause", 1);
    }

    switch (b.state) {
      case "stroll":
      case "toShelter":
      case "toChat": {
        if (b.state === "toChat" && b.mate) {
          b.tx = b.mate.o.position.x;
          b.tz = b.mate.o.position.z;
        }
        const dx = b.tx - q.x,
          dz = b.tz - q.z,
          gap = Math.hypot(dx, dz);
        b.f = Math.atan2(dx, dz);
        b.s = 1;
        const reach = b.state === "toChat" ? 1.25 : 0.6;
        if (gap < reach) {
          if (b.state === "toShelter") enter(b, "rest", between(b.random, 6, 12));
          else if (b.state === "toChat" && b.mate) {
            const t = between(b.random, 5, 9);
            enter(b, "chat", t);
            const m = b.mate.brain;
            m.state = "chat";
            m.timer = t;
            m.pose = "chat";
            m.visited.chat = (m.visited.chat || 0) + 1;
          } else enter(b, "pause", between(b.random, 2, 6));
          b.s = 0;
        } else if (b.timer <= 0) {
          if (b.mate) {
            if (b.mate.brain) b.mate.brain.mate = null;
            b.mate = null;
          }
          enter(b, "pause", 1.5);
        } else if ((b.checkTimer -= dt) <= 0) {
          // detekce uváznutí: za 2 s se skoro nepohnul → jiný cíl
          if (Math.hypot(q.x - b.cx, q.z - b.cz) < 0.4) {
            b.stuck++;
            if (b.state === "stroll") pickStroll(a, b, q);
            else {
              if (b.mate?.brain) b.mate.brain.mate = null;
              b.mate = null;
              enter(b, "pause", 1);
            }
          }
          b.cx = q.x;
          b.cz = q.z;
          b.checkTimer = 2;
        }
        break;
      }
      case "chat": {
        b.pose = "chat";
        if (b.mate) b.f = Math.atan2(b.mate.o.position.x - q.x, b.mate.o.position.z - q.z);
        if (b.timer <= 0) {
          if (b.mate?.brain?.mate === a) {
            b.mate.brain.mate = null;
            enter(b.mate.brain, "pause", between(b.mate.brain.random, 1, 3));
          }
          b.mate = null;
          enter(b, "pause", between(b.random, 1, 3));
        }
        break;
      }
      case "rest": {
        b.pose = "rest";
        if (b.timer <= 0) enter(b, "pause", 1);
        break;
      }
      case "photo": {
        b.pose = "photo";
        if (b.subject) b.f = Math.atan2(b.subject.x - q.x, b.subject.z - q.z);
        if (b.timer <= 0) enter(b, "pause", between(b.random, 1, 3));
        break;
      }
      default: {
        // pause: chvíli stojí a rozhlíží se, pak se rozhodne, co dál
        b.f = b.look ?? b.f;
        if (b.timer > 0) break;
        b.look = b.random() * TAU;
        const roll = b.random();
        if (roll < 0.2) {
          const h = nearestShelter(a);
          if (h) {
            b.tx = h.x + between(b.random, -1.3, 1.3);
            b.tz = h.z + between(b.random, -1.3, 1.3);
            enter(b, "toShelter", 25);
            break;
          }
        }
        if (roll < 0.4) {
          // povídání: nejbližší volný turista v klidu
          let mate = null,
            md = 7;
          for (const o of env.people) {
            if (o === a || o.guard || o.fear > 0 || !o.brain || o.brain.mate) continue;
            if (o.brain.state !== "pause" && o.brain.state !== "stroll") continue;
            const d = Math.hypot(o.o.position.x - q.x, o.o.position.z - q.z);
            if (d < md) {
              md = d;
              mate = o;
            }
          }
          if (mate) {
            b.mate = mate;
            mate.brain.mate = a;
            mate.brain.state = "pause"; // partner počká na místě
            mate.brain.timer = 12;
            enter(b, "toChat", 10);
            break;
          }
        }
        if (roll < 0.55) {
          // focení: nejbližší viditelné zvíře
          let subject = null,
            sd = 30;
          for (const o of env.animals) {
            if (!(o.sim ?? o.o.visible)) continue; // 4.7.0: dosah simulace, ne dohled grafiky
            const d = Math.hypot(o.o.position.x - q.x, o.o.position.z - q.z);
            if (d < sd) {
              sd = d;
              subject = o.o.position;
            }
          }
          if (subject) {
            b.subject = subject;
            enter(b, "photo", between(b.random, 3, 5));
            break;
          }
        }
        pickStroll(a, b, q);
        enter(b, "stroll", 14);
      }
    }
    return b;
  }

  // Správce: obchází čtyři body kolem svého stanoviště a na každém se rozhlédne.
  function patrol(a, i, q, b, dt) {
    if (b.state !== "patrol" && b.state !== "inspect") {
      b.state = "patrol";
      b.timer = 20;
    }
    if (b.state === "inspect") {
      b.scan = (b.scan || 0) + dt;
      b.f = b.base + Math.sin(b.scan * 1.6) * 1.1;
      b.s = 0;
      b.pose = "inspect";
      if (b.timer <= 0) {
        b.point = (b.point + 1) % 4;
        b.state = "patrol";
        b.timer = 20;
        b.pose = "";
        b.visited.patrol = (b.visited.patrol || 0) + 1;
      }
      return b;
    }
    // najdi další použitelný bod trasy (mimo silnici a překážky); u silnice se okruh zmenší
    let x = a.x,
      z = a.z,
      found = false;
    for (let n = 0; n < 4 && !found; n++) {
      const index = (b.point + n) % 4,
        ang = i * 1.3 + index * (Math.PI / 2);
      for (let ring = 0; ring < 3 && !found; ring++) {
        const r = [6, 4, 2.5][ring];
        const px = a.x + Math.sin(ang) * r,
          pz = a.z + Math.cos(ang) * r;
        if (!onRoad(px, pz) && free(px, pz)) {
          x = px;
          z = pz;
          b.point = index;
          found = true;
        }
      }
    }
    const dx = x - q.x,
      dz = z - q.z;
    b.f = Math.atan2(dx, dz);
    b.s = 1.2;
    if (Math.hypot(dx, dz) < 0.7 || b.timer <= 0) {
      b.state = "inspect";
      b.timer = 2.5;
      b.base = b.f;
      b.scan = 0;
      b.visited.inspect = (b.visited.inspect || 0) + 1;
      b.s = 0;
    }
    return b;
  }

  // ---------- zvířata v klidu ----------
  // Střídá odpočinek a toulání po svém území podle druhu. Lov, útěk a návrat domů řeší game.js.
  function animalIdle(a, i, q, env) {
    const kind = SPECIES[a.k] || SPECIES[0];
    const m =
      a.idle ||
      (a.idle = { random: makeRandom(i + 101), mode: "rest", timer: (i % 5) * 0.8, tx: a.x, tz: a.z, f: 0, s: 0, seen: {} });
    m.timer -= env.dt;
    if (m.mode === "rest") {
      m.s = 0;
      // gorila pozoruje hráče, když je poblíž; ostatní se pomalu rozhlížejí
      if (kind.watch && env.playerDistance < 25) m.f = env.playerHeading;
      else m.f = (m.base ?? 0) + Math.sin((m.scan = (m.scan || 0) + env.dt * 0.5)) * 0.5;
      if (m.timer <= 0) {
        let bx = a.x,
          bz = a.z,
          bh = Infinity;
        for (let n = 0; n < (kind.low ? 4 : 1); n++) {
          const ang = m.random() * TAU,
            r = 1.5 + m.random() * (kind.range - 1.5),
            x = a.x + Math.sin(ang) * r,
            z = a.z + Math.cos(ang) * r,
            h = height(x, z);
          // krokodýl si vybírá nejníže položené místo (u vody), ostatní první volné
          if (h > 0.2 && (!kind.low || h < bh)) {
            bx = x;
            bz = z;
            bh = h;
          }
        }
        m.tx = bx;
        m.tz = bz;
        m.mode = "roam";
        m.timer = between(m.random, kind.roam[0], kind.roam[1]);
        m.seen.roam = (m.seen.roam || 0) + 1;
      }
    } else {
      const dx = m.tx - q.x,
        dz = m.tz - q.z;
      m.f = Math.atan2(dx, dz);
      m.s = kind.speed;
      if (Math.hypot(dx, dz) < 0.8 || m.timer <= 0) {
        m.mode = "rest";
        m.timer = between(m.random, kind.rest[0], kind.rest[1]);
        m.base = m.f;
        m.scan = 0;
        m.s = 0;
        m.seen.rest = (m.seen.rest || 0) + 1;
      }
    }
    return m;
  }

  return { tourist, animalIdle, brainOf };
}
