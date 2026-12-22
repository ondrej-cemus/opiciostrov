// 4.3.0: grafický základ – výškový opar, nálady oblastí, obrysové světlo postav a kontaktní stíny.
// Modul nemění data světa (loot, walls, platforms, relics, trees, animals); jen z nich čte.
import * as T from "three";

// ---------- výškový opar ----------
// Opar houstne se vzdáleností a řídne s výškou: vzdálené břehy a údolí blednou do barvy obzoru,
// vrcholky zůstávají ostré. Počítá se ve stejném kroku jako původní mlha, bez dalšího průchodu.
export const HAZE = { reach: 2.3, fall: 0.055, max: 0.42 };
const glsl = (n) => (Number.isInteger(n) ? n + "." : String(n));
// Stejný výpočet pro vestavěné materiály i pro vlastní shader moře.
export const hazeGLSL = `float hazeAt(float depth,float y,float density){
 float far=depth*density*${glsl(HAZE.reach)};
 return ${glsl(HAZE.max)}*(1.-exp(-far*far))*exp(-max(y,0.)*${glsl(HAZE.fall)});
}`;
export function patchFog() {
  const C = T.ShaderChunk;
  if (C.fog_pars_vertex.includes("vFogY")) return;
  C.fog_pars_vertex = C.fog_pars_vertex.replace("varying float vFogDepth;", "varying float vFogDepth;\n\tvarying float vFogY;");
  // světová výška bodu z pohledových souřadnic – funguje i pro instance, body a sprity
  C.fog_vertex = C.fog_vertex.replace("vFogDepth = - mvPosition.z;", "vFogDepth = - mvPosition.z;\n\tvFogY = cameraPosition.y + dot( viewMatrix[1].xyz, mvPosition.xyz );");
  C.fog_pars_fragment = C.fog_pars_fragment.replace("varying float vFogDepth;", "varying float vFogDepth;\n\tvarying float vFogY;\n\t" + hazeGLSL);
  C.fog_fragment = C.fog_fragment.replace(
    "float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );",
    "float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );\n\t\tfogFactor = 1.0 - ( 1.0 - fogFactor ) * ( 1.0 - hazeAt( vFogDepth, vFogY, fogDensity ) );",
  );
  if (!C.fog_fragment.includes("hazeAt")) throw Error("Mlhu se nepodařilo rozšířit o výškový opar");
}

// ---------- nálady oblastí ----------
// fog/sun/bounce: [barva, síla 0–1]; density: násobek hustoty mlhy; sunGain/fillGain: násobky jasu světel.
export const MOODS = {
  neutral: { name: "Otevřené moře", fog: [0xcdefff, 0], sun: [0xffffff, 0], bounce: [0xffc6ac, 0], density: 1, sunGain: 1, fillGain: 1 },
  village: { name: "Turistická vesnice", fog: [0xffe7c0, 0.22], sun: [0xffd49a, 0.28], bounce: [0xe9a86e, 0.55], density: 1, sunGain: 1.04, fillGain: 1 },
  jungle: { name: "Tropická džungle", fog: [0x9fdcab, 0.4], sun: [0xfff2b4, 0.18], bounce: [0x4fa64d, 0.65], density: 1.28, sunGain: 0.94, fillGain: 0.93 },
  beach: { name: "Slunečná pláž", fog: [0xdff7ff, 0.28], sun: [0xfff3d2, 0.14], bounce: [0xffdfa0, 0.75], density: 0.84, sunGain: 1.1, fillGain: 1.05 },
  rocks: { name: "Skalnaté oblasti", fog: [0xcbdcf0, 0.34], sun: [0xffffff, 0.22], bounce: [0x98a2ad, 0.55], density: 0.8, sunGain: 1.06, fillGain: 0.96 },
  volcano: { name: "Vulkanický ostrov", fog: [0xd88463, 0.5], sun: [0xffa983, 0.42], bounce: [0x8c3a2b, 0.72], density: 1.32, sunGain: 0.96, fillGain: 0.9 },
  frost: { name: "Mrazivé štíty", fog: [0xe6f5ff, 0.42], sun: [0xe8f5ff, 0.5], bounce: [0xcfe6ff, 0.7], density: 1.1, sunGain: 1.02, fillGain: 1.04 },
  blossom: { name: "Kvetoucí háj", fog: [0xffdbeb, 0.32], sun: [0xffe4d6, 0.22], bounce: [0xf2a3c2, 0.48], density: 1, sunGain: 1, fillGain: 1 },
  canyons: { name: "Rudé kaňony", fog: [0xffc594, 0.42], sun: [0xffc48a, 0.36], bounce: [0xd96d3c, 0.62], density: 0.9, sunGain: 1.05, fillGain: 0.96 },
  lagoon: { name: "Tyrkysová laguna", fog: [0xa4f2e4, 0.42], sun: [0xfffbe0, 0.1], bounce: [0x58dfc6, 0.62], density: 0.84, sunGain: 1.06, fillGain: 1.04 },
  mushroom: { name: "Houbový les", fog: [0xb7a3e0, 0.42], sun: [0xe5d2ff, 0.36], bounce: [0x775bb0, 0.62], density: 1.3, sunGain: 0.93, fillGain: 0.94 },
  dunes: { name: "Jantarové duny", fog: [0xffe5ac, 0.42], sun: [0xffde9c, 0.32], bounce: [0xf0be6c, 0.72], density: 0.9, sunGain: 1.08, fillGain: 1 },
  crystal: { name: "Křišťálový hřbet", fog: [0xc2c7f5, 0.42], sun: [0xdfe5ff, 0.42], bounce: [0x8c83d9, 0.62], density: 1.05, sunGain: 1, fillGain: 0.98 },
  mystic: { name: "Mystická oblast totemů", fog: [0xb3a5ff, 0.34], sun: [0xd6c9ff, 0.28], bounce: [0x7868d6, 0.55], density: 1.15, sunGain: 0.97, fillGain: 0.97 },
};
const REALM_MOOD = ["", "volcano", "frost", "blossom", "canyons", "lagoon", "mushroom", "dunes", "crystal"];
export const MOOD_KEYS = Object.keys(MOODS);
// Společná úprava světla celé hry: teplejší slunce, chladnější světlo oblohy → hlubší a barevnější stíny.
export const GRADE = { sunWarm: [0xffe2a6, 0.3], skyCool: [0xb4d8ff, 0.55], sunGain: 1.14, fillGain: 0.86 };

const smooth = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createLook({ scene, sun, fill, skyUniforms, modelMaterial, realms, trees, rocks, height }) {
  // --- hustota stromů (džungle) v hrubé mřížce 8 m ---
  const CELL = 8,
    canopy = new Map();
  for (const a of trees) {
    const k = Math.floor(a.x / CELL) + "," + Math.floor(a.z / CELL);
    canopy.set(k, (canopy.get(k) || 0) + 1);
  }
  function canopyAt(x, z) {
    // vážený počet stromů v okolních 3×3 buňkách (≈ 12 m okolo)
    const cx = x / CELL - 0.5,
      cz = z / CELL - 0.5,
      i = Math.floor(cx),
      j = Math.floor(cz),
      u = cx - i,
      v = cz - j;
    const at = (a, b) => canopy.get(a + "," + b) || 0;
    const n = at(i, j) * (1 - u) * (1 - v) + at(i + 1, j) * u * (1 - v) + at(i, j + 1) * (1 - u) * v + at(i + 1, j + 1) * u * v;
    return Math.min(1, n / 2);
  }
  const stones = realms.flatMap((a) => a.stones);

  // --- váhy oblastí v daném místě (součet ≤ 1; zbytek je neutrální nálada) ---
  const weights = Object.fromEntries(MOOD_KEYS.map((k) => [k, 0]));
  // (pomocné proměnné mimo funkci: ve smyčce snímků se nic nealokuje)
  let rest = 1,
    out = weights;
  const take = (k, w) => {
    w = Math.min(rest, Math.max(0, w));
    out[k] += w;
    rest -= w;
  };
  function moodAt(x, z, into = weights) {
    out = into;
    for (const k of MOOD_KEYS) out[k] = 0;
    rest = 1;
    // totemy a kamenné brány mají přednost před okolní krajinou
    let near = 1e9;
    for (const b of stones) near = Math.min(near, Math.hypot(x - b.x, z - b.z));
    take("mystic", 0.85 * (1 - smooth(near, 7, 19)));
    for (let i = 1; i < realms.length; i++) {
      const a = realms[i];
      take(REALM_MOOD[i], rest * (1 - smooth(Math.hypot(x - a.x, z - a.z), 92, 132)));
    }
    const home = rest * (1 - smooth(Math.hypot(x, z), 96, 132));
    if (home > 0.001) {
      const h = height(x, z);
      // domovský ostrov je plochý (většina kolem 2 m), písek sahá do 1,7 m, Gorilí hora nad 5 m
      const beach = 1 - smooth(h, 1.0, 1.7),
        rock = smooth(h, 5, 9) * (1 - beach),
        village = (1 - smooth(Math.hypot(x, z - 17), 20, 34)) * (1 - beach) * (1 - rock),
        jungle = canopyAt(x, z) * (1 - beach) * (1 - rock) * (1 - village);
      take("beach", home * beach);
      take("rocks", home * rock);
      take("village", home * village);
      take("jungle", home * jungle);
    }
    out.neutral = rest;
    return out;
  }

  // --- vyhlazený stav nálady ---
  const cur = { fog: new T.Color(), fogA: 0, sun: new T.Color(), sunA: 0, bounce: new T.Color(), bounceA: 0, density: 1, sunGain: 1, fillGain: 1 },
    goal = { fog: new T.Color(), fogA: 0, sun: new T.Color(), sunA: 0, bounce: new T.Color(), bounceA: 0, density: 1, sunGain: 1, fillGain: 1 },
    tmp = new T.Color(),
    sunWarm = new T.Color(GRADE.sunWarm[0]),
    skyCool = new T.Color(GRADE.skyCool[0]),
    palette = Object.fromEntries(MOOD_KEYS.map((k) => [k, { fog: new T.Color(MOODS[k].fog[0]), sun: new T.Color(MOODS[k].sun[0]), bounce: new T.Color(MOODS[k].bounce[0]) }]));
  let ready = false,
    lastX = 0,
    lastZ = 0;
  function target(x, z) {
    moodAt(x, z);
    goal.fog.setRGB(0, 0, 0);
    goal.sun.setRGB(0, 0, 0);
    goal.bounce.setRGB(0, 0, 0);
    goal.fogA = goal.sunA = goal.bounceA = goal.density = goal.sunGain = goal.fillGain = 0;
    for (const k of MOOD_KEYS) {
      const w = weights[k];
      if (!w) continue;
      const m = MOODS[k],
        c = palette[k];
      // barvy se míchají podle síly, aby slabá nálada nepřebarvila silnou
      goal.fog.r += c.fog.r * w * m.fog[1]; goal.fog.g += c.fog.g * w * m.fog[1]; goal.fog.b += c.fog.b * w * m.fog[1]; goal.fogA += w * m.fog[1];
      goal.sun.r += c.sun.r * w * m.sun[1]; goal.sun.g += c.sun.g * w * m.sun[1]; goal.sun.b += c.sun.b * w * m.sun[1]; goal.sunA += w * m.sun[1];
      goal.bounce.r += c.bounce.r * w * m.bounce[1]; goal.bounce.g += c.bounce.g * w * m.bounce[1]; goal.bounce.b += c.bounce.b * w * m.bounce[1]; goal.bounceA += w * m.bounce[1];
      goal.density += w * m.density;
      goal.sunGain += w * m.sunGain;
      goal.fillGain += w * m.fillGain;
    }
    if (goal.fogA > 1e-4) goal.fog.multiplyScalar(1 / goal.fogA);
    if (goal.sunA > 1e-4) goal.sun.multiplyScalar(1 / goal.sunA);
    if (goal.bounceA > 1e-4) goal.bounce.multiplyScalar(1 / goal.bounceA);
  }
  function ease(dt, snap) {
    const k = snap ? 1 : 1 - Math.exp(-1.6 * dt);
    for (const c of ["fog", "sun", "bounce"]) {
      // barva bez síly nemá význam – převezme cílovou, aby se přes ni neprolínalo do černé
      if (cur[c + "A"] < 1e-3) cur[c].copy(goal[c]);
      else if (goal[c + "A"] > 1e-3) cur[c].lerp(goal[c], k);
      cur[c + "A"] += (goal[c + "A"] - cur[c + "A"]) * k;
    }
    cur.density += (goal.density - cur.density) * k;
    cur.sunGain += (goal.sunGain - cur.sunGain) * k;
    cur.fillGain += (goal.fillGain - cur.fillGain) * k;
  }

  // --- obrysové světlo postav ---
  // Jemné světlo oblohy na hranách modelů odděluje hnědé opičky od hnědé země a tmavých kmenů.
  const rim = { value: new T.Color(0, 0, 0) },
    rimBase = new T.Color(0xcfe9ff);
  modelMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.rimLight = rim;
    shader.fragmentShader =
      "uniform vec3 rimLight;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `{vec3 rimN=normalize(normal);
  float rimEdge=pow(1.-clamp(dot(rimN,normalize(vViewPosition)),0.,1.),4.);
  float rimUp=.35+.65*clamp(dot(rimN,normalize(viewMatrix[1].xyz))*.5+.5,0.,1.);
  outgoingLight+=rimLight*rimEdge*rimUp*(.35+.65*diffuseColor.rgb);}
  #include <opaque_fragment>`,
      );
    if (!shader.fragmentShader.includes("rimEdge")) throw Error("Obrysové světlo se nepodařilo přidat");
  };
  modelMaterial.customProgramCacheKey = () => "rim430";
  modelMaterial.needsUpdate = true;

  // --- kontaktní stíny pod stromy a kameny ---
  // Jedna instancovaná síť (jedno volání kreslení): měkký tmavý kotouč položený na svah.
  const disc = (() => {
    const SEG = 10,
      xyz = [0, 0, 0],
      rgba = [1, 1, 1, 0.8],
      index = [];
    for (const [r, a] of [[1, 0]])
      for (let i = 0; i < SEG; i++) {
        const f = (i / SEG) * Math.PI * 2;
        xyz.push(Math.sin(f) * r, 0, Math.cos(f) * r);
        rgba.push(1, 1, 1, a);
      }
    for (let i = 0; i < SEG; i++) {
      const j = (i + 1) % SEG;
      index.push(0, 1 + i, 1 + j);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgba, 4));
    g.setIndex(index);
    return g;
  })();
  const spots = [];
  for (const a of trees) if (a.y > 0.4) spots.push([a.x, a.z, a.palm ? 1.15 : 1.9]);
  for (const a of rocks) if (a.y > 0.4) spots.push([a.x, a.z, a.r * 1.75]);
  const contact = new T.InstancedMesh(
    disc,
    new T.MeshBasicMaterial({ color: 0x0f2a1c, vertexColors: true, transparent: true, opacity: 0.46, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    spots.length,
  );
  {
    const m = new T.Matrix4(),
      q = new T.Quaternion(),
      up = new T.Vector3(0, 1, 0),
      n = new T.Vector3(),
      s = new T.Vector3(),
      p = new T.Vector3();
    spots.forEach(([x, z, r], i) => {
      const e = 0.6;
      n.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
      q.setFromUnitVectors(up, n);
      p.set(x, height(x, z) + 0.07, z);
      contact.setMatrixAt(i, m.compose(p, q, s.set(r, 1, r)));
    });
    contact.instanceMatrix.needsUpdate = true;
    contact.frustumCulled = false;
    contact.renderOrder = -1;
    contact.matrixAutoUpdate = false;
    scene.add(contact);
  }

  // --- použití: volá se každý snímek po výpočtu denní doby ---
  // Vstupem jsou hodnoty, které hra právě spočítala (slunce, obloha, mlha); nálada je jen dobarví.
  function apply(x, z, dt, water) {
    target(x, z);
    const snap = !ready || Math.hypot(x - lastX, z - lastZ) > 30;
    ease(dt, snap);
    ready = true;
    lastX = x;
    lastZ = z;
    const night = skyUniforms.night.value,
      day = 1 - 0.75 * night;
    // společné ladění světla
    sun.color.lerp(sunWarm, GRADE.sunWarm[1] * day);
    fill.color.lerp(skyCool, GRADE.skyCool[1]);
    sun.intensity *= GRADE.sunGain * cur.sunGain;
    fill.intensity *= GRADE.fillGain * cur.fillGain;
    // nálada oblasti (v noci slabší, aby noc zůstala nocí)
    sun.color.lerp(cur.sun, cur.sunA * day);
    fill.groundColor.lerp(cur.bounce, cur.bounceA);
    skyUniforms.horizon.value.lerp(tmp.copy(cur.fog).multiply(skyUniforms.horizon.value).lerp(cur.fog, 0.5), cur.fogA * day);
    scene.fog.color.copy(skyUniforms.horizon.value);
    scene.fog.density *= cur.density;
    if (water) water.value = scene.fog.density;
    rim.value.copy(rimBase).lerp(skyUniforms.horizon.value, 0.35).multiplyScalar(0.34 * (1 - 0.45 * night));
  }
  return { apply, moodAt, contact, state: cur, rim, spots: spots.length };
}
