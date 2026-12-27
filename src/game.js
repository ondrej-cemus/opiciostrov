let backupURL=null;
const GAME_VERSION="5.5.4";
// Fixed coordinates keep the original village and its saved positions intact.
const realms = [
  ["Opičí ostrov", 0, 0, 0x68b843, 0x39844a, "Domov, safari a Gorilí hora"],
  [
    "Sopka Křikloun",
    0,
    -210,
    0x7d5350,
    0x423e51,
    "Prozkoumej čedičové věže pod kráterem.",
  ],
  [
    "Mrazivé štíty",
    210,
    -210,
    0xb7e6ea,
    0xe9f9ff,
    "Zasněžené hřebeny poslouží jako odrazový můstek.",
  ],
  [
    "Kvetoucí háj",
    210,
    0,
    0x92c865,
    0x509e79,
    "Mezi růžovými korunami hledej kamenné brány.",
  ],
  [
    "Rudé kaňony",
    210,
    210,
    0xe2a05c,
    0xbd5935,
    "Cestu mezi stolovými horami střeží lvi.",
  ],
  [
    "Perlová laguna",
    0,
    210,
    0x53c886,
    0x24986a,
    "Projeď na surfu zaplaveným středem atolu.",
  ],
  [
    "Houbový les",
    -210,
    210,
    0x658faf,
    0x675589,
    "Skoč na klobouk obří houby a nech se vystřelit.",
  ],
  [
    "Jantarové duny",
    -210,
    0,
    0xf5c974,
    0xc58840,
    "Hledej poklady u stupňovitých pyramid.",
  ],
  [
    "Křišťálový hřbet",
    -210,
    -210,
    0x628f89,
    0x7c78bc,
    "Fialové krystaly ukazují cestu k hřebeni.",
  ],
].map(([name, x, z, base, peak, description], id) => ({
  name,
  x,
  z,
  base,
  peak,
  description,
  id,
  stones: [],
}));
function region(x, z) {
  let i = Math.round(clamp(x / 210, -1, 1)),
    j = Math.round(clamp(z / 210, -1, 1));
  return realms[[8, 1, 2, 7, 0, 3, 6, 5, 4][(j + 1) * 3 + i + 1]];
}
function altitude(x, z) {
  let a = region(x, z);
  if (!a.id) return homeHeight(x, z);
  x -= a.x;
  z -= a.z;
  let d = hypot(x, z),
    r = d + 4 * sin(0.12 * x) + 3 * cos(0.14 * z) + 2 * sin(0.21 * (x + z)),
    u = sin(0.095 * x) * cos(0.083 * z),
    v = cos(0.14 * x + 0.09 * z);
  let h = 5 + 2.6 * u + 1.6 * v,
    peak = (i, j, w) => max(0, w - hypot(x - i, z - j));
  switch (a.id) {
    case 1:
      h += max(0, 49 - d * 0.95) - max(0, 15 - d) * 1.8;
      break;
    case 2:
      h += max(peak(0, 0, 39), peak(28, -29, 32), peak(-34, 16, 30)) * 1.12;
      break;
    case 3:
      h += peak(-10, 30, 28) * 0.55 + peak(38, -29, 24) * 0.62;
      break;
    case 4:
      h += min(
        19,
        max(peak(-29, -18, 29), peak(30, 24, 30), peak(-19, 46, 19)) * 2,
      );
      break;
    case 5:
      h = min(h, (d + 4 * u - 29) * 0.46);
      break;
    case 6:
      h += 5 + 5 * sin(x * 0.05) * sin(z * 0.07);
      break;
    case 7:
      h += 4 + 4 * sin(0.14 * x + 0.045 * z + v * 0.45);
      break;
    case 8:
      h += max(0, 30 - abs(x - 0.48 * z) * 0.91 - abs(z) * 0.3) + u * 3;
      break;
  }
  return max(-4, min(h, (91 - r) * 0.48));
}

import * as T from "three";
import { createPostFx, clampPost } from "./postfx.js";
import { BUILDINGS, BUILDER, freshTown, readTown, budget, levelOf, builtCount, totalLevels, nextLevel, missing, canBuild, build as buildTown, fistBoost, stoneBonus, healthBoost, bananaHeal, showsTreasures, guideOf, priceText, missingText, peckTarget, hoverSpot } from "./town.js";
import { MEDALS, MEDAL_ICONS, medalFor, medalGain, timesFromPar, timesFromLimit, PAR, TRACK_NAMES, ROUTE, findTrack, dayKey, dailyFor, isNextDay, dailyReward, dailyProgress, HARD, freshRuns, readRuns } from "./trials.js";
import { roarPlan, driveCurve } from "./roar.js";
import { ISLES as LIGHT_ISLES, SHARDS, SITES, LIGHT_NAMES, TOWER, SHARD_REACH, REWARD as LIGHT_REWARD, freshLights, readLights, hasShard, shardCount, canLight, litCount, allLit, takeShard, light as lightUp, beamOf, lightStatus, beamYaw, LANTERN, PITS, lanternLimit, lanternWet, finaleDue, finish as finishLights } from "./lights.js";
import { needFor, phaseOf, signFor, surgeFor, applySign, waveView, fadeHits, canEnter, SIGNS, SIGN_NAMES, SIGN_HINTS } from "./duel.js";
import samplesUrl from "./assets/samples.mp3?url";
import { offsets, notes } from "./music-notes.js";
import { createDiagnostics } from "./diagnostics.js";
import { createObstacles } from "./obstacles.js";
import { createBehavior } from "./behavior.js";
import { patchFog, createLook, hazeGLSL } from "./graphics.js";
import { detailTerrain, HOME_PATHS, realmPaths, GRAIN_GLSL, samplePath } from "./terrain-detail.js";
import { treeExtras, undergrowth, plantParts, createFallingLeaves } from "./vegetation.js";
import { rockLook, rockExtras } from "./rocks.js";
import { hutParts, hutCrates, hutBench, hutColliders, propSpots } from "./huts.js";
import { bodyParts, wheelParts, axles, steerAngle, CAR_COLORS, WHEEL_R, TRACK } from "./vehicles.js";
import { createWaterFx } from "./water-fx.js";
import { createQuality, MODES, MODE_NAMES, LEVELS } from "./quality.js";
import { LOOK_KEY, FIELDS, PALETTE, DEFAULT_LOOK, sanitizeLook, applyChoice, choiceCode, randomLook, furColor, skinColor, scarfColors, hatParts, glassesParts, earParts, packParts as backpackParts, partKeys } from "./look.js";
import { bearingTo, heading, goalOffset, tapeMarks, goalOnTape, northOnRadar, cardinalIndex, CARDINAL_NAMES } from "./navigation.js";
import { whyText, directionText, waypointSpot, WAYPOINT } from "./journal.js";
import { bagCards, playTime, ageText, newestIndex, levelFor } from "./inventory.js";
import { PHOTO, stepFov, panDelta } from "./photo.js";
import { createTutorial, stepText, TUTORIAL_KEY } from "./tutorial.js";
import { ALIVE, blink, pickFocus, lookAngles, idleGlance, eyeOffset, weightShift, breathRate, breathScale, nextEffort, spring, tailTargets, scarfFlutter } from "./alive.js";
import { createMood, faceFor, bodyFor } from "./emotion.js";
import { FIGHT, nextSeries, isCritical, hitDamage, lungeHits, windupPose, hitReaction, comboTier, rewardChips } from "./fight.js";
import { placeSound } from "./sound-space.js";
import { createHudMode, createCombo, dangerArrow, promptHTML, placeLabel, heroLabel, firstInvalid, layoutSize, fullscreenPlan, HUD } from "./hud-mode.js";
// 4.3.0: výškový opar se přidává do společné mlhy dřív, než se sestaví první materiál
patchFog();
const
  $ = (s) => document.getElementById(s),
  V = (...a) => new T.Vector3(...a),
  { sin, cos, hypot, PI, abs, max, min } = Math,
  clamp = (n, a, b) => max(a, min(b, n));
let seed = 73,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// MSAA is disproportionately expensive on software-only WebGL.
// Probe once, since context attributes cannot change after creation.
function hardwareAA() {
  const probe = document.createElement("canvas").getContext("webgl2");
  if (!probe) return true;
  try {
    const info = probe.getExtension("WEBGL_debug_renderer_info");
    return (
      !info ||
      !/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(
        probe.getParameter(info.UNMASKED_RENDERER_WEBGL),
      )
    );
  } finally {
    probe.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(58, 1, 0.06, 465),
  renderer = new T.WebGLRenderer({ antialias: hardwareAA() });
renderer.domElement.id = "world";
// 4.2.4: diagnostika F3 (FPS, P95/P99, kroky fyziky, draw calls, GPU…).
// 4.7.0: úroveň grafiky (Automaticky / Nízká–Ultra). qp = právě platné parametry; hra z nich jen čte.
let qp = null, qualityDirty = true;
const graphics = createQuality({
  // adresa …/?grafika=low|medium|high|ultra|auto má přednost před uloženou volbou (ladění a měření)
  mode: (() => { const forced = new URLSearchParams(location.search).get("grafika"); if (MODES.includes(forced)) return forced; try { return localStorage.getItem("opiceGrafika") || "auto"; } catch { return "auto"; } })(),
  device: (() => {
    let gpu = "";
    try { const gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info"); gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch {}
    return { gpu, mobile: /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)), memory: navigator.deviceMemory || 0, cores: navigator.hardwareConcurrency || 0 };
  })(),
  onChange: (p) => { qp = p; qualityDirty = true; },
});
const diagnostics = createDiagnostics(renderer, () => ({
  version: GAME_VERSION,
  quality: graphics.describe() + (postFx.level || postFx.failed ? " · obraz: " + postFx.describe() : ""), // 5.1.0
  // 4.7.1: kde hráč je – aby šlo měření z různých míst porovnat
  place: state === "menu" || !player ? "nabídka" : placeLabel({ state, region: region(P.x, P.z).name, surf, y: P.y, ground: height(P.x, P.z), x: P.x, z: P.z }),
  hero: state === "menu" || !player ? "" : heroLabel(heroState()), // 5.0.1
  slowShare: graphics.governor.state.slow ?? 0,
  adaptiveLimit: qp.dprCap * qp.resolution,
  activeNpc: actors.reduce((n, a) => n + (a.o.visible ? 1 : 0), 0),
}));
// 5.0.1: stav postavy hráče pro diagnostiku (hlášení „zmizela opice“). Jen čte; hru nemění.
let heroDrawnAt = -1, renderSeq = 0; // pořadí posledního snímku, ve kterém se díl opice opravdu vykreslil
function heroWatch(o) {
  // každý pevný díl postavy ohlásí, že ho hlavní průchod kreslení opravdu vykreslil
  const seen = () => { if (o === player) heroDrawnAt = renderSeq; };
  o.traverse((m) => { if (m.isMesh && !m.isInstancedMesh) m.onAfterRender = seen; });
}
function heroState() {
  let meshes = 0, shown = 0, bad = "";
  const name = (o) => o === player ? "kořen" : o === player.body ? "tělo" : o === player.head ? "hlava" : o === player.tail ? "ocas" : "díl";
  player.updateMatrixWorld(true);
  player.traverse((o) => {
    if (o.isMesh) { meshes++; let v = true; for (let q = o; q; q = q.parent) if (!q.visible) { v = false; break; } if (v) shown++; }
    if (!bad) { const e = o.matrixWorld.elements; for (let i = 0; i < 16; i++) if (!Number.isFinite(e[i])) { bad = name(o); break; } }
  });
  const scale = player.scale.x;
  return {
    visible: player.visible, inScene: player.parent === scene, drawn: heroDrawnAt === renderSeq,
    meshes, shown, view: surf ? "Surf" : glide ? "Kluzák" : views[view][0], arm: camLength, hideBelow: scale * 1.48,
    above: P.y - height(P.x, P.z), mode: surf ? "surf" : glide ? "kluzák" : mode || (ride ? "na vozidle" : ""), scale, finite: !bad, bad, heals: poseHeals, cause: poseCause, // 5.4.1: surf a kluzák už nejsou „chůze“
  };
}
document.body.prepend(renderer.domElement);
scene.background = new T.Color(0x75dafa);
scene.fog = new T.FogExp2(0xbde9ef, 0.0068);
const sun = new T.DirectionalLight(0xffedc3, 2.1);
sun.position.set(45, 76, 30);
scene.add(sun, new T.HemisphereLight(0xdcf3ff, 0xffc6ac, 1.47));
const smallRock = new T.IcosahedronGeometry(1, 0);
const sphere = new T.SphereGeometry(1, 10, 8),
  rock = new T.DodecahedronGeometry(1),
  cube = new T.BoxGeometry(1, 1, 1),
  rod = new T.CylinderGeometry(1, 1, 1, 8),
  cone = new T.ConeGeometry(1, 1, 7),
  mats = {};
function put(p, o, x, y, z) {
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
function group(p = scene, x = 0, y = 0, z = 0) {
  return put(p, new T.Group(), x, y, z);
}
function mesh(p, g, c, x, y, z, w = 1, h = 1, d = 1) {
  let o = put(
    p,
    new T.Mesh(
      g,
      (mats[c] ??= new T.MeshLambertMaterial({
        color: c,
        flatShading: g !== sphere,
      })),
    ),
    x,
    y,
    z,
  );
  o.scale.set(w, h, d);
  return o;
}
const ball = (p, ...a) => mesh(p, sphere, ...a),
  poly = (p, ...a) => mesh(p, a[4] < 1.1 ? smallRock : rock, ...a),
  box = (p, ...a) => mesh(p, cube, ...a);
function stick(p, c, a, b, r) {
  let v = b.clone().sub(a),
    o = mesh(p, rod, c, ...a.clone().lerp(b, 0.5).toArray(), r, v.length(), r);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return o;
}

// Pack the rigid parts of a single joint, retaining its local coordinates.
// Colours are already in linear space. Animated children stay independent.
const bakedModels = new Map(),
  modelMaterial = new T.MeshLambertMaterial({ vertexColors: true });
function fixedTransform(o) {
  o.updateMatrix();
  o.matrixAutoUpdate = false;
  return o;
}
function packParts(parent, key, movable = []) {
  const parts = parent.children.filter((o) => o.isMesh && !movable.includes(o));
  if (!parts.length) return;
  let geometry = bakedModels.get(key);
  if (!geometry) {
    const xyz = [],
      rgb = [],
      normals = [],
      indices = [];
    const v = V(),
      normal = new T.Matrix3();
    for (const o of parts) {
      o.updateMatrix();
      normal.getNormalMatrix(o.matrix);
      const g = o.geometry,
        a = g.attributes,
        c = o.material.color,
        offset = xyz.length / 3;
      for (let i = 0; i < a.position.count; i++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrix);
        xyz.push(v.x, v.y, v.z);
        v.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
        normals.push(v.x, v.y, v.z);
        rgb.push(c.r, c.g, c.b);
      }
      const n = g.index ? g.index.count : a.position.count;
      for (let i = 0; i < n; i++)
        indices.push(offset + (g.index ? g.index.getX(i) : i));
    }
    geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    bakedModels.set(key, geometry);
  }
  parent.remove(...parts);
  const model = fixedTransform(new T.Mesh(geometry, modelMaterial));
  parent.add(model);
  return model;
}
const foliageMaterial = new T.MeshLambertMaterial({ flatShading: true });
const clusters = [],
  instanceMat = new T.MeshLambertMaterial({ flatShading: true });
function batch(root) {
  let bins = {};
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.isMesh)
      (bins[
        o.geometry.id +
          ((o.userData.fine ?? (o.scale.y < 0.8 && o.scale.x < 1)) ? "fine" : "") +
          "-" +
          Math.floor(o.matrixWorld.elements[12] / 44) +
          "-" +
          Math.floor(o.matrixWorld.elements[14] / 44)
      ] ??= []).push(o);
  });
  for (let a of Object.values(bins)) {
    let m = new T.InstancedMesh(
      a[0].geometry,
      root === leaves ? foliageMaterial : instanceMat,
      a.length,
    );
    a.forEach((o, i) => {
      m.setMatrixAt(i, o.matrixWorld);
      m.setColorAt(i, o.material.color);
    });
    m.computeBoundingSphere();
    m.userData.fine = a[0].userData.fine ?? (a[0].scale.y < 0.8 && a[0].scale.x < 1);
    clusters.push(m);
    scene.add(m);
    if (root === leaves) fronds.push(m);
    else fixedTransform(m);
  }
  root.clear();
}
const fronds = [];
const land = group(),
  leaves = group(),
  brown = 0x713919,
  cream = 0xffbd76,
  black = 0x23131a;
// 4.8.1: barvy kožichu podle stupně jsou vytažené ven, aby je uměl přebarvit vzhled opice
const MONKEY_FUR = [
  0x94421e, 0xaa5021, 0x84381a, 0x753120, 0x482828, 0x413742, 0x292739,
  0x484755, 0x26202c, 0xe68b12,
];
const monkeySkin = (l) => (l >= 5 ? 0xbe8a70 : cream);
// tag odliší sloučenou geometrii hráčovy opice ("h") od opic ve světě – přebarvení hráče je nesmí změnit
function monkey(l = 0, tag = "") {
  let o = group(),
    fur = MONKEY_FUR[l],
    skin = monkeySkin(l);
  o.scale.setScalar(0.78 + l * 0.145);
  let body = group(o, 0, 0.81, 0),
    head = group(body, 0, 0.68, 0.04),
    limbs = [];
  ball(body, fur, 0, 0, 0, 0.39 + l * 0.035, 0.54, 0.35 + l * 0.02);
  ball(body, l === 7 ? 0xcad3dc : skin, 0, -0.045, 0.18, 0.32, 0.41, 0.209);
  if (l === 7) ball(body, 0xc0c4cf, 0, 0.13, -0.24, 0.57, 0.42, 0.3);
  ball(head, fur, 0, 0.03, 0, 0.66, 0.63, 0.57);
  // 4.9.0: hráčova opice (tag) má oči a ústa v jedné instancované síti (jedno volání kreslení, stejně jako dřív samotná
  // ústa), aby mohla mrkat a pohybovat očima; opice ve světě mají oči sloučené s hlavou jako dosud
  const eyes = tag ? { position: new T.Vector3(0, 0.083, 0), scale: new T.Vector3(1, 1, 1) } : null;
  for (let s of [-1, 1]) {
    ball(head, fur, s * 0.63, 0.02, 0, 0.29, 0.31, 0.16);
    ball(head, 0xf79165, s * 0.65, 0.02, 0.08, 0.2, 0.214, 0.105);
    ball(head, skin, s * 0.206, 0.045, 0.36, 0.33, 0.365, 0.202);
    if (!eyes) {
      ball(head, black, s * 0.226, 0.083, 0.54, 0.106, 0.145, 0.064);
      ball(head, 0xffffff, s * 0.226 - 0.024, 0.14, 0.597, 0.034, 0.044, 0.02);
    }
    if (!eyes) ball(head, fur, s * 0.242, 0.302, 0.486, 0.105, 0.032, 0.05).rotation.z =
      s * 0.21;
    ball(head, 0xf98862, s * 0.367, -0.089, 0.523, 0.091, 0.044, 0.023);
    for (let j of [0, 1]) {
      let a = group(body, s * (j ? 0.22 : 0.4 + l * 0.03), j ? -0.31 : 0.22, 0),
        r = j ? 0.137 : 0.123 + l * 0.012;
      const lower=j?group(a,0,-.205,0):a;
      if(j){
        a.knee=lower;
        ball(a,fur,0,-.102,0,r,.157,r);
        ball(lower,fur,0,-.085,0,r*.95,.146,r*.95);
      }else ball(a,fur,0,-.213,0,r,.32+l*.013,r);
      let y = j ? -0.185 : -0.53 - l * 0.02;
      ball(lower, skin, 0, y, 0.045, r * 1.14, 0.117, j ? 0.21 : 0.136);
      for (let k = -1; k <= 1; k++)
        ball(
          lower,
          skin,
          k * 0.067,
          y - (j ? 0 : 0.092),
          j ? 0.193 : 0.103,
          0.047,
          j ? 0.061 : 0.096,
          0.076,
        );
      if(j)packParts(lower,"shin"+l+tag);
      limbs.push(a);
    }
  }
  ball(head, skin, 0, -0.171, 0.481, 0.364, 0.24, 0.186);
  for (let s of [-1, 1])
    ball(head, brown, s * 0.05, -0.08, 0.656, 0.024, 0.021, 0.013);
  if (eyes) {
    o.mouth = { scale: new T.Vector3(0.151, 0.078, 0.018) }; // animate() dál nastavuje scale.y, kreslí je faceUpdate()
    o.face = new T.InstancedMesh(sphere, faceMaterial, 7); // 4.9.1: + dvě obočí pro výraz
    for (let i = 0; i < 7; i++) o.face.setColorAt(i, faceColor.set(i > 4 ? fur : i === 1 || i === 3 ? 0xffffff : black));
    o.expr = { brow: 0, tilt: 0, eye: 1 };
    o.face.frustumCulled = false;
    head.add(o.face);
  } else o.mouth = ball(head, black, 0, -0.21, 0.651, 0.151, 0.078, 0.018);
  ball(head, 0xff7472, 0, -0.244, 0.667, 0.083, 0.032, 0.009);
  for (let i = -1; i <= 1; i++)
    mesh(
      head,
      cone,
      fur,
      i * 0.115,
      0.635,
      0,
      0.118,
      0.24 - i * 0.06,
      0.12,
    ).rotation.z = -0.49;
  if (l > 7)
    for (let i = -2; i <= 2; i++)
      mesh(head, cone, 0xffd332, i * 0.14, 0.65, 0.15, 0.13, 0.35, 0.13);
  let tail = group(body, 0, -0.2, -0.25);
  tail.visible = l < 4;
  let prev = V();
  for (let i = 1; i <= 14; i++) {
    let q = V(
      0.25 * sin(i * 0.22),
      0.55 - 0.55 * cos(i * 0.26),
      -0.48 * sin(i * 0.26) - i * 0.044,
    );
    stick(tail, fur, prev, q, 0.06);
    prev = q;
  }
  packParts(head, "head" + l + tag, [o.mouth, o.face]);
  const chest = packParts(body, "body" + l + tag);
  packParts(tail, "tail" + l + tag);
  limbs.forEach((limb, i) => packParts(limb, "limb" + l + "-" + (i % 2) + tag));
  Object.assign(o, { head, body, tail, limbs, eyes, chest });
  faceUpdate(o);
  return o;
}
// 4.9.0: oči (2× černá, 2× odlesk) a ústa hráčovy opice; oči se posouvají (pohled) a mačkají na výšku (mrknutí)
const faceMaterial = new T.MeshLambertMaterial({ color: 0xffffff }), faceColor = new T.Color(), faceMatrix = new T.Matrix4(), faceP = new T.Vector3(), faceS = new T.Vector3(), faceQ = new T.Quaternion(), faceTurn = new T.Quaternion(), faceAxis = new T.Vector3(0, 0, 1);
function faceUpdate(o) {
  const f = o.face;
  if (!f) return;
  const e = o.eyes, x = o.expr, open = e.scale.y * x.eye;
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    f.setMatrixAt(i * 2, faceMatrix.compose(faceP.set(s * 0.226 + e.position.x, e.position.y, 0.54), faceQ, faceS.set(0.106, 0.145 * open, 0.064)));
    f.setMatrixAt(i * 2 + 1, faceMatrix.compose(faceP.set(s * 0.226 - 0.024 + e.position.x, e.position.y + 0.057 * open, 0.597), faceQ, faceS.set(0.034, 0.044 * min(1, open), 0.02)));
    // obočí: zdvih a sklopení vnitřního konce podle výrazu (tilt > 0 = zamračení)
    f.setMatrixAt(5 + i, faceMatrix.compose(faceP.set(s * 0.242, 0.302 + x.brow, 0.486), faceTurn.setFromAxisAngle(faceAxis, s * (0.21 + x.tilt)), faceS.set(0.105, 0.032, 0.05)));
  }
  f.setMatrixAt(4, faceMatrix.compose(faceP.set(0, -0.21, 0.651), faceQ, faceS.copy(o.mouth.scale)));
  f.instanceMatrix.needsUpdate = true;
}
function animate(o, t, v = 0, mode = "", phase=t*(6+v)) {
  let f = phase,
    a = sin(f),
    b = abs(a),
    l = o.scale.x;
  o.body.position.y = 0.81 + 0.024 * sin(t * 3) + min(0.14, v * 0.018) * b;
  o.body.rotation.x = v * 0.034 * l;
  o.head.rotation.y = v ? 0 : 0.32 * sin(t * 1.7);
  o.head.rotation.z = 0.05 * sin(t * 3);
  o.tail.rotation.z = sin(t * 4) * 0.52;
  o.mouth.scale.y = mode === "roar" ? 0.16 : 0.067 + 0.018 * sin(t * 5);
  if (o.face) faceUpdate(o);
  o.limbs.forEach((arm, i) => {
    arm.rotation.x = a * (i === 0 || i === 3 ? 1 : -1) * min(1.2, v * 0.14);
    arm.rotation.z = i % 2 ? 0 : (i ? -1 : 1) * -0.18;
    if (i % 2 === 0) {
      if (["hang", "vine", "win"].includes(mode)) arm.rotation.x = -2.95;
      if (mode === "climb") arm.rotation.x = -2 + a * (i ? 1 : -1);
      if (mode === "jump") arm.rotation.z = (i ? -1 : 1) * -1.42;
      if (mode === "eat" || mode === "roar") {
        arm.rotation.x = -1.52 + sin(t * 24) * 0.4;
        arm.rotation.z = (i ? 1 : -1) * 0.7;
      }
      if (mode === "hit" && !i) arm.rotation.x = -1.7;
      if (mode === "wave" && i) {
        arm.rotation.z = 2.69 + 0.38 * sin(t * 8);
        arm.rotation.x = -0.3;
      }
    }
  });
}
const river = (z) => -29 + 4 * sin(z * 0.09),
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
let graded=false;
const huts=[];
function height(x, z) {
  const y=altitude(x,z);
  if(graded && ((z>9&&z<36&&x>-18&&x<37)||(z>162&&z<258&&abs(x)<54))){
    for(const a of huts){
      if(a.high)continue;
      const d=max(abs(a.x-x),abs(a.z-z));
      if(d<10)return T.MathUtils.lerp(meshHeight(x,z),y,T.MathUtils.smoothstep(d,6,10));
    }
  }
  return y;
}
function homeHeight(x, z) {
  let r = hypot(x, z) + 3 * sin(x * 0.13) + 2 * sin(z * 0.2),
    h = 2 + 0.48 * sin(x * 0.21) * cos(z * 0.25) + 0.36 * cos(z * 0.14);
  h +=
    max(0, 25 - hypot(x - 6, z + 52) * 0.96) +
    max(0, 12 - hypot(x + 34, z + 44) * 0.81) +
    max(0, 7 - hypot(x - 49, z + 18) * 0.77);
  if (z > -41) h = min(h, -1.6 + max(0, abs(x - river(z)) - 2) * 1.32);
  return max(
    -4,
    min(h, (79 - r) * 0.32),
    3 - hypot(x - 87, z - 22) * 0.39,
    3 - hypot(x + 83, z + 17) * 0.44,
  );
}
const wetSand=new T.Color(0xb78a60),drySand=new T.Color(0xffdf98);
function beach(c,h){
 c.lerp(drySand,1-T.MathUtils.smoothstep(h,.74,1.96));
 return c.lerp(wetSand,1-T.MathUtils.smoothstep(h,-.19,.67));
}
const terrainMat = new T.MeshStandardMaterial({roughness:.89,
  vertexColors: true,
  flatShading: true,
});
terrainMat.onBeforeCompile=shader=>{
 shader.uniforms.windTime=breeze;
 shader.vertexShader="varying vec3 groundPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ngroundPoint=(modelMatrix*vec4(position,1.)).xyz;");
 shader.fragmentShader="varying vec3 groundPoint;\nuniform float windTime;\n"+shader.fragmentShader
 .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(.22,roughnessFactor,smoothstep(.02,.85,groundPoint.y));")
 .replace("#include <color_fragment>","#include <color_fragment>\nvec2 skyUV=(groundPoint.xz-vec2(1.6*windTime,0.))*.115;float cloud=sin(skyUV.x+.43*sin(skyUV.y*1.6))+cos(skyUV.y+.5*sin(skyUV.x*1.4));diffuseColor.rgb*=1.-.145*smoothstep(.71,1.9,cloud);"+GRAIN_GLSL)
;
 // 4.3.0: zvláštní opar terénu nahradil společný výškový opar všech materiálů (src/graphics.js)
};
let terrain = new T.PlaneGeometry(200, 200, 128, 128)
    .rotateX(-PI / 2)
    .toNonIndexed(),
  pos = terrain.attributes.position,
  col = [],terrainShade=1,groundColor=new T.Color(),stoneColor=new T.Color(0x82766c);
for (let i = 0; i < pos.count; i++) {
  let x = pos.getX(i),
    z = pos.getZ(i),
    h = height(x, z);
  pos.setY(i, h);
  if(i%3===0) terrainShade=.94+.055*rand();
  const c=groundColor.setHex(x>31&&z<14?0xc6ce50:abs(hypot(x-27-(x<27?3.6*max(0,1-((z-22)/17)**2)**2:0),z-22)-17)<2.6?0xd89a54:0x69bd49);
  c.lerp(stoneColor,T.MathUtils.smoothstep(h,9,14));
  beach(c,h).multiplyScalar(terrainShade+.07*sin(x*.33)*cos(z*.4));
  col.push(c.r,c.g,c.b);
}
// Preserve the v2.1 random stream for trees, loot indices and existing saves.
for (let i = pos.count / 3; i < 80000; i++) rand();
terrain.setAttribute("color", new T.Float32BufferAttribute(col, 3));
terrain.computeVertexNormals();
scene.add(new T.Mesh(terrain, terrainMat));
let sea = new T.PlaneGeometry(768, 768, 128, 128).rotateX(-PI / 2),
  water = new T.Mesh(sea, modelMaterial);
scene.add(water);
// 4.2.6: velké kameny jako překážky pro turisty a zvířata (nová data, původní struktury se nemění).
const rocks = [];
// 4.4.3: kolize krajních hrotů krystalů a čedičových věží. Samostatná struktura – původní `walls` se nemění.
const sideWalls = [];
const trees = [],
  platforms = [],
  walls = [],
  loot = [],
  clouds = [];
// Side faces of structures use the same coordinates as their visible meshes.
function solidBox(x, z, bottom, top, w, d) {
  walls.push({ x, y: bottom, z, h: top - bottom, rx: w / 2, rz: d / 2 });
}
function platform(x, y, z, w, d, c = brown, h = 0.35, branch = false) {
  box(land, c, x, y - h / 2, z, w, h, d);
  const solid = h >= 1 && h !== 2;
  platforms.push({ x, y, z, w, d, h, solid, branch });
  if (solid) solidBox(x, z, -5, y, w, d);
}
// 4.4.1: ozdobné díly rostlin (bez kolizí) – vstupují do stávajících dávek, žádné nové volání kreslení
const partUp=new T.Vector3(0,1,0),partDir=new T.Vector3();
function addParts(parts){
  for(const q of parts){
    if(q.kind==="stick"){stick(land,q.color,V(q.from[0],q.from[1],q.from[2]),V(q.to[0],q.to[1],q.to[2]),q.r);continue}
    const leafy=q.kind==="clump"||q.kind==="blade"||q.kind==="bloom"||q.leaf,
      geo=q.kind==="rod"?rod:q.kind==="box"?cube:q.kind==="cone"?cone:q.kind==="clump"||q.geo==="rock"?rock:smallRock,
      o=mesh(leafy?leaves:land,geo,q.color,q.x,q.y,q.z,q.w,q.h,q.d);
    if(q.fine!==undefined)o.userData.fine=q.fine;
    if(q.rotY)o.rotation.y=q.rotY;
    if(q.dir){partDir.set(q.dir[0],q.dir[1],q.dir[2]).normalize();o.quaternion.setFromUnitVectors(partUp,partDir);o.position.addScaledVector(partDir,q.h/2)}
  }
}
// 4.4.4: počty ozdob altánů (pro testy)
const hutStats={parts:0,crates:0,benches:0};
// 4.4.2: kámen = původní tvar a kolize, nově natočený, s odstínem a doplňky (tmavý spodek, úlomky, světlá hrana, mech)
const rockStats={rocks:0,parts:0};
function rockDetail(o,a,base,realm,big){const l=rockLook(a.x,a.z,base);o.material=mats[l.color]??=new T.MeshLambertMaterial({color:l.color,flatShading:true});o.rotation.set(l.tilt,l.rotY,0);
  const parts=rockExtras(a,base,realm,big);addParts(parts);rockStats.rocks++;rockStats.parts+=parts.length}
const plantStats={ferns:0,flowers:0,bushes:0,parts:0,treeParts:0,spots:[]};
function tree(x, z, palm = false) {
  let y = height(x, z),
    h = palm ? 5 + rand() * 4 : 6,
    r = palm ? 0.25 : 0.63;
  if (y < 1 || abs(hypot(x - 27, z - 22) - 17) < 4) return;
  // Move palms and their colliders together without drawing new random numbers.
  if(palm && x>10 && x<16 && abs(z-22)<6){x+=4;y=height(x,z)}
  if(palm && z>160 && z<260)
    for(let i=0;i<6;i++){
      const u=41*cos(i*1.047),v=210+41*sin(i*1.047);
      if(abs(x-u)<4 && abs(z-v)<4){
        x=u+(x<u?-7:7);z=v+(z<v?-5:5);y=height(x,z);break;
      }
    }
  let a = { x, z, y, h, r, palm };
  trees.push(a);
  walls.push(a);
  stick(land, 0x76402b, V(x, y - 0.6, z), V(x, y + h, z), r);
  {const extra=treeExtras(a);plantStats.treeParts+=extra.length;addParts(extra)}
  if (palm) {
    for (let i = 0; i < 9; i++) {
      let f = i * 0.7,
        g = group(leaves, x, y + h, z);
      g.rotation.y = f;
      let c = [0x128845, 0x75ce29, 0x31a52c][i % 3];
      poly(g, c, 1, 0.33, 0, 1.53, 0.22, 0.59).rotation.z = 0.34;
      poly(g, c, 2.66, 0.08, 0, 1.32, 0.16, 0.44).rotation.z = -0.63;
    }
    for (let s of [-1, 1])
      poly(land, brown, x + s * 0.33, y + h - 0.3, z, 0.35, 0.45, 0.36);
  } else {
    platform(x, y + h, z, 8, 1.36, brown, 0.35, true);
    platform(x, y + h + 0.02, z, 1.38, 7, brown, 0.35, true);
    for (let s of [-1, 1])
      stick(land, brown, V(x, y + 3, z), V(x + s * 2.9, y + h - 0.25, z), 0.25);
    for (let i = 0; i < 7; i++)
      poly(
        leaves,
        [0x087355, 0x20a45b, 0x84cd3b][i % 3],
        x + cos(i) * 2.5,
        y + h + 3.45 + rand(),
        z + sin(i) * 2.5,
        3.55,
        1.68,
        3.2,
      );
    a.vine = stick(
      scene,
      0x497324,
      V(x + 3, y + h + 3, z),
      V(x + 3, y + 1, z),
      0.06,
    );
  }
}
tree(0, 11);
tree(9, 11);
tree(-9, 11);
tree(0, 3);
for (let i = 0; i < 325; i++) {
  let x = rand() * 150 - 75,
    z = rand() * 150 - 75;
  if (
    hypot(x, z) > 75 ||
    hypot(x, z - 15) < 14 ||
    (x > 15 && z > 0) ||
    (x > 27 && z > -30) ||
    abs(z + 5) < 3 ||
    height(x, z) > 8
  )
    continue;
  tree(x, z, rand() < 0.61);
}
for (let i = 0; i < 1150; i++) {
  let x = rand() * 154 - 77,
    z = rand() * 154 - 77,
    y = height(x, z);
  if (y < 1.3 || abs(hypot(x - 27, z - 22) - 17) < 3) continue;
  if (i % 6 === 0) {
    const stone = poly(land, 0x918e74, x, y, z, 0.73, 0.6, 0.77);
    rocks.push({ x, y, z, r: 0.62, h: 0.6 });
    rockDetail(stone, rocks[rocks.length - 1], 0x918e74, 0, false);
  }
  else
    for (let j = -1; j <= 1; j++)
      poly(
        leaves,
        [0x288e36, 0xa9d92a, 0x189955][j + 1],
        x + j * 0.25,
        y + 0.24,
        z,
        0.135,
        0.65,
        0.21,
      ).rotation.z = -j * 0.7;
  if (i % 5 === 0)
    poly(land, i % 2 ? 0xff5523 : 0xffbb12, x, y + 0.71, z, 0.18, 0.19, 0.17);
}
for (let i = 0; i < 38; i++) {
  let g = group(
    scene,
    rand() * 300 - 150,
    24 + rand() * 23,
    rand() * 260 - 130,
  );
  clouds.push(g);
  for (let j = -2; j <= 2; j++)
    poly(g, 0xffffff, j * 4, rand() * 2, 0, 6, 5 - abs(j), 5);
}
for (let z of [-5, 29])
  for (let i = -7; i <= 7; i++) {
    platform(river(z) + i, 2.62, z, 0.96, 4, 0xab622c);
    if (i % 2)
      for (let s of [-2, 2])
        box(land, brown, river(z) + i, 1, z + s, 0.23, 5, 0.23);
  }
for (let i = 0; i < 16; i++)
  box(
    land,
    i % 2 ? 0x8bf6ff : 0x32d4fa,
    -29 + i * 0.32,
    4,
    -40,
    0.35,
    9 + rand() * 2,
    1.3,
  );
function hut(x, z, h) {
  let y = height(x, z);
  const roof={x,z,y,r:4.4,h:h+6.40,hut:true,deck:y+h,high:h>2};
  huts.push(roof);walls.push(roof);
  for (let i of [-2, 2])
    for (let j of [-2, 2]) {
      box(land, brown, x + i, y + h / 2+.525, z + j, 0.29, h + 6.05, 0.29);
      solidBox(x + i, z + j, y - 2.5, y + h + 3.55, 0.29, 0.29);
    }
  platform(x, y + h, z, 5, 5, 0xb9773c);
  platforms[platforms.length-1].hut=roof;
  mesh(land, cone, 0xda4923, x, y + h + 5.05, z, 4.4, 2.7, 4.4).rotation.y = 0.35;
  for (let i = -2; i <= 2; i++)
    box(
      land,
      i % 2 ? 0xffedac : 0xf46435,
      x + i,
      y + h + 3.65,
      z + 2,
      1,
      0.43,
      1,
    );
  // 4.4.4: trámy, spoje, prkna, střecha, strop, lucerna; u přízemních altánů lavička, bedny a sud
  {const index=huts.length-1,parts=hutParts(roof,index),spots=propSpots(roof,index),
    free=([px,pz])=>h<2&&height(px,pz)>1.4&&abs(height(px,pz)-y)<.7&&abs(hypot(px-27,pz-22)-17)>5&&!walls.some(w=>w!==roof&&hypot(w.x-px,w.z-pz)<(w.r||max(w.rx,w.rz))+1),
    crates=free(spots.crate),bench=free(spots.bench);
   addParts(parts);if(crates)addParts(hutCrates(roof,index,height));if(bench)addParts(hutBench(roof,index,height));
   hutStats.parts+=parts.length;hutStats.crates+=crates?1:0;hutStats.benches+=bench?1:0;
   for(const c of hutColliders(roof,index,height,crates,bench))sideWalls.push(c)}
}
hut(-6, 21, 0.4);
hut(7, 22, 0.45);
hut(25, 19, 0.3);
hut(39, 26, 4);
for (let i = 0; i < 24; i++) platform(5, 1.9, 60 + i, 4, 0.96);
for (let i = 0; i < 6; i++)
  platform(-48, 3 + i, -16, 13 - i * 1.7, 13 - i * 1.7, 0xb2a479, 1);
for (let s of [-1, 1]) {
  box(land, 0x585158, -51 + s * 3, 4, 17, 3, 7, 10);
  solidBox(-51 + s * 3, 17, 0.5, 7.5, 3, 10);
}
platform(-51, 9, 17, 10, 11, 0x635e59, 2);
for (let i = 0; i < 8; i++)
  for (let j = 0; j < 4; j++) tree(-22 + i * 3, 34 + j * 4, true);
batch(land);
batch(leaves);
// Soft contact shadows follow terrain slope
const shade = new T.MeshBasicMaterial({
    color: 0x183525,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  }),
  circle = new T.CircleGeometry(1, 14).rotateX(-PI / 2);
function shadow(q, r = 1) {
  let o = new T.Mesh(circle, shade);
  scene.add(o);
  o.scale.setScalar(r);
  moveShadow(o, q);
  return o;
}
function moveShadow(o, q) {
  let { x, z } = q,
    y = height(x, z);
  o.position.set(x, y + 0.075, z);
  o.rotation.set(
    Math.atan(height(x, z - 0.5) - height(x, z + 0.5)),
    0,
    Math.atan(height(x + 0.5, z) - height(x - 0.5, z)),
  );
  o.visible = y > 0.1;
}
const playerShadow = shadow(V());

function banana(p, x, y, z, gold) {
  let o = group(p, x, y, z);
  for (let i = -2; i <= 2; i++)
    mesh(
      o,
      rod,
      i === 2 ? 0x74602b : gold ? 0xff9700 : 0xffdd13,
      0.18 * i,
      0.075 * i * i,
      0,
      i === 2 ? 0.06 : 0.115,
      0.267,
      i === 2 ? 0.06 : 0.115,
    ).rotation.z = -PI / 2 + i * 0.49;
  return o;
}
function pickup(x, z, k = 0, y = height(x, z)) {
  if (y < 0) return;

  loot.push({ x, z, y, k, wait: 0 });
}
// The logical list is never filtered or reordered. Only the visible draw
// instances are compacted, in three independent buffers with shared geometry.
function lootModel(kind) {
  const root = new T.Group();
  if (kind === 1) poly(root, 0x69728a, 0, 0, 0, 0.3, 0.22, 0.24);
  else {
    const fruit = banana(root, 0, 0, 0, kind === 2);
    if (kind === 2)
      mesh(fruit, new T.TorusGeometry(0.61, 0.021, 5, 20), 0xffdd12, 0, 0.1, 0);
    return packParts(fruit, "fruit" + kind).geometry;
  }
  return packParts(root, "stone").geometry;
}

for (let i = 0; i < 320; i++)
  pickup(rand() * 150 - 75, rand() * 150 - 75, i % 4 === 0 ? 1 : 0);
for (let a of trees) if (!a.palm) pickup(a.x - 2.8, a.z, 0, a.y + a.h);
for (let i = 0; i < 25; i++)
  pickup(-21 + (i % 7) * 3, 35 + Math.floor(i / 7) * 4);
for (let x of [-3, -1, 1, 3]) pickup(x, 14);
pickup(1, 16, 1);
for (let [x, z, y] of [
  [-51, 17],
  [-48, -16, 8],
  [87, 22],
  [-83, -17],
  [6, -52],
  [-29, -39, 1],
  [39, 26, 6],
])
  pickup(x, z, 2, y);
const npcs = [],
  cars = [],
  animals = [],
  people = [],
  pals = [],
  birds = [];
function place(o, x, z) {
  o.position.set(x, height(x, z), z);
  return o;
}
const names = [
  "Děda Banán",
  "Bába Liána",
  "Profesor Kokos",
  "Franta Šimpanz",
  "Král goril",
];
[
  [-4, 13],
  [5, 9],
  [18, 21],
  [-15, 33],
  [6, -52],
].forEach(([x, z], i) => {
  let o = place(monkey([2, 1, 3, 4, 8][i]), x, z);
  if (i === 0 || i === 4) {
    poly(o.head, 0xe2dfcf, 0, -0.433, 0.425, 0.33, 0.32, 0.21);
    stick(o, brown, V(0.65, 0, 0.3), V(0.65, 1.63, 0.3), 0.055);
  }
  if (i === 1) ball(o.head, 0xff5588, 0, 0.62, 0, 0.26, 0.23, 0.26);
  if (i === 2)
    for (let s of [-1, 1])
      mesh(
        o.head,
        new T.TorusGeometry(0.176, 0.028, 6, 16),
        black,
        s * 0.22,
        0.08,
        0.605,
      );
  if (i === 3) mesh(o.head, rod, 0xef3431, 0, 0.28, 0, 0.625, 0.135, 0.58);
  let mark = group(o, 0, 2.83, 0);
  box(mark, 0xffcc00, 0, 0.13, 0, 0.17, 0.56, 0.17);
  ball(mark, 0xffcc00, 0, -0.29, 0, 0.11, 0.11, 0.11);
  npcs.push({ o, x, z, i, mark });
});
for (let i = 0; i < 6; i++)
  pals.push(place(monkey(i % 3), trees[i].x + 2, trees[i].z));
// 4.4.5: díly popsané v místních souřadnicích (src/vehicles.js) → sítě v zadané skupině
const rimGeo = new T.TorusGeometry(1, 0.14, 6, 14); // 4.8.1: obroučky brýlí
function buildParts(parent,parts){
  for(const q of parts){
    if(q.kind==="stick"){stick(parent,q.color,V(q.from[0],q.from[1],q.from[2]),V(q.to[0],q.to[1],q.to[2]),q.r);continue}
    const o=mesh(parent,q.kind==="box"?cube:q.kind==="ball"?sphere:q.kind==="rod"?rod:q.kind==="cone"?cone:q.kind==="ring"?rimGeo:smallRock,q.color,q.x,q.y,q.z,q.w,q.h,q.d);
    if(q.rotX)o.rotation.x=q.rotX;if(q.rotY)o.rotation.y=q.rotY;if(q.rotZ)o.rotation.z=q.rotZ;
  }
}
for (let i = 0; i < 5; i++) {
  let o = group(),
    d = i ? 3.9 : 6.4;
  // 4.4.5: karoserie s interiérem je ve skupině, která se naklání podle terénu; kola jsou samostatná
  const shell = group(o), color = CAR_COLORS[i];
  buildParts(shell, bodyParts(d, color));
  const body = packParts(shell, "car" + d + "-" + color);
  // 4.2.3: každé vozidlo má vlastní materiál, aby se mohlo zprůhlednit, když zakryje kameru.
  body.material = body.material.clone();
  const ax = axles(d), wheels = [];
  for (const [z, front] of [[ax.front, true], [ax.rear, false]])
    for (const s of [-1, 1]) wheels.push({ front, x: s * TRACK, z, lift: 0, angle: 0 });
  cars.push({ o, a: i * 1.257, stop: 0, d, mat: body.material, fade: 0, hide: 0, shell, wheels, base: ax.base, steer: 0, roll: 0, pitch: 0, lastYaw: null, lastX: null, lastZ: 0 });
}
// 4.4.5: všech 20 kol kreslí jedna instancovaná síť (jedno volání kreslení místo dvaceti)
const wheelMesh = (() => {
  const g = group();
  buildParts(g, wheelParts());
  const m = new T.InstancedMesh(packParts(g, "wheel").geometry, modelMaterial, 20);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled = false;
  m.castShadow = true;
  scene.add(m);
  return m;
})();
const wheelM = new T.Matrix4(), wheelQ = new T.Quaternion(), wheelE = new T.Euler(0, 0, 0, "YXZ"), wheelP = V(), wheelS = V(), wheelZero = new T.Matrix4().makeScale(0, 0, 0);
// Volá se těsně před kreslením (po vyhlazení poloh), aby kola seděla na vozidle při každé obnovovací frekvenci.
function placeWheels() {
  let n = 0, any = false;
  for (const c of cars) {
    const o = c.o, show = o.visible !== false && c.fade < 0.3 && dist(o.position, cam.position) < 150,
      cs = cos(o.rotation.y), sn = sin(o.rotation.y);
    for (const w of c.wheels) {
      if (!show) { wheelMesh.setMatrixAt(n++, wheelZero); continue; }
      any = true;
      wheelP.set(o.position.x + cs * w.x + sn * w.z, o.position.y + WHEEL_R + w.lift, o.position.z - sn * w.x + cs * w.z);
      wheelE.set(w.angle, o.rotation.y + (w.front ? c.steer : 0), 0);
      wheelMesh.setMatrixAt(n++, wheelM.compose(wheelP, wheelQ.setFromEuler(wheelE), wheelS.set(1, 1, 1)));
    }
  }
  wheelMesh.visible = any;
  wheelMesh.instanceMatrix.needsUpdate = true;
}
for (let i = 0; i < 21; i++) {
  let x = 12 + rand() * 30,
    z = 12 + rand() * 17,
    o = place(group(), x, z),
    guard = i < 2;
  box(
    o,
    guard ? 0x255835 : [0xf05438, 0x48bfca, 0xffca33][i % 3],
    0,
    1,
    0,
    0.64,
    0.85,
    0.39,
  );
  ball(o, cream, 0, 1.7, 0, 0.33, 0.39, 0.33);
  let hat = group(o, 0, 2, 0);
  mesh(hat, rod, 0xc17c32, 0, 0, 0, 0.54, 0.08, 0.54);
  mesh(hat, rod, 0xeeb452, 0, 0.12, 0, 0.33, 0.22, 0.33);
  let arms = [];
  for (let s of [-1, 1]) {
    box(o, 0x355279, s * 0.19, 0.34, 0, 0.22, 0.68, 0.26);
    ball(o, black, s * 0.12, 1.75, 0.315, 0.04, 0.05, 0.032);
    arms.push(ball(o, cream, s * 0.39, 1.16, 0.16, 0.11, 0.34, 0.11));
  }
  box(o, i % 2 ? black : 0xf1952a, 0, 1.23, 0.39, 0.46, 0.32, 0.24);
  if (i % 2) ball(o, 0x68bbd8, 0, 1.24, 0.54, 0.13, 0.13, 0.12);
  packParts(o, "tourist" + (guard ? "g" : "t") + (i % 6), arms);
  packParts(hat, "hat");
  people.push({
    x,
    z,
    o,
    hat,
    arms,
    guard,
    fear: 0,
    snack: !(i % 2),
    photo: i % 2,
  });
}
const beasts = [
  "Lev",
  "Tygr",
  "Leopard",
  "Hyena",
  "Krokodýl",
  "Had",
  "Divoké prase",
  "Gorila",
];
for (let i = 0; i < 88; i++) {
  let k = i % 8,
    x = [45, 25, -17, 40, -29, -42, 19, 9][k] + (i >> 3) * 3,
    z = [10, -17, -12, -12, 4, 16, 42, -39][k] + (i >> 3) * 4;
  if (i >= 24) {
    let a = realms[Math.floor(i / 8) - 2];
    x = a.x + 48 * cos(k * 0.785);
    z = a.z + 48 * sin(k * 0.785);
  }
  let o = place(k === 7 ? monkey(5) : group(), x, z),
    c = [0xe9a234, 0xff7722, 0xdfa33c, 0x92745b, 0x43783e, 0x89b928, 0x693931][
      k
    ];
  if (k < 7) {
    poly(o, c, 0, 0.78, 0, 0.62, 0.56, 1.13);
    if (!k) poly(o, brown, 0, 1.12, 0.81, 0.82, 0.83, 0.62);
    ball(o, c, 0, 1.21, 1, 0.59, 0.56, 0.57);
    ball(o, k === 4 ? c : cream, 0, 1, 1.44, 0.36, 0.25, k === 4 ? 0.84 : 0.25);
    ball(o, black, 0, 1.1, 1.66, 0.14, 0.091, 0.092);
    for (let s of [-1, 1]) {
      ball(o, black, s * 0.236, 1.34, 1.51, 0.068, 0.084, 0.057);
      if (k !== 5 && k !== 4)
        mesh(o, cone, c, s * 0.4, 1.66, 0.98, 0.18, 0.38, 0.16);
      if (k !== 5)
        for (let j of [-1, 1])
          poly(o, c, s * 0.38, 0.41, j * 0.63, 0.19, 0.49, 0.23);
      if (k === 1 || k === 2 || k === 3)
        for (let j = -2; j <= 2; j++)
          poly(
            o,
            black,
            s * 0.53,
            0.9,
            j * 0.29,
            0.095,
            k === 1 ? 0.36 : 0.11,
            0.095,
          );
    }
    if (k === 4 || k === 5) {
      // Lower each part independently, keeping the eyes round.
      for (const child of o.children) {
        child.position.y *= 0.58;
        if (child.geometry === sphere && child.scale.y > 0.1)
          child.scale.y *= 0.72;
        if (child.geometry !== sphere) child.scale.y *= 0.72;
      }
      for (let j = 0; j < 7; j++)
        poly(
          o,
          c,
          sin(j) * 0.34,
          0.32,
          -1 - j * 0.3,
          0.43 - j * 0.048,
          0.26 - j * 0.02,
          0.45,
        );
    }
  }
  if (k < 7) packParts(o, "beast" + k);
  animals.push({ o, x, z, k, hp: 65 + k * 12, cool: 0, fear: 0, dead: 0 });
}
for (let i = 0; i < 24; i++) {
  let o = group();
  for (let s of [-1, 1])
    poly(o, i % 2 ? 0xffffff : 0xecf4ff, s * 0.36, 0, 0, 0.47, 0.06, 0.22);
  birds.push(o);
}
// Foreground for the title scene
const hero = monkey(0, "h"),
  stage = group();
stage.add(hero);
hero.scale.setScalar(1.72);
poly(stage, 0x71604c, 0, -1.28, 0, 3.8, 1.49, 2.6);
poly(stage, 0x84c735, 0, -0.72, 0, 3.59, 0.88, 2.44);
for (let j = 0; j < 28; j++) {
  let f = j * 0.24,
    s = 1 + rand();
  poly(
    stage,
    j % 2 ? 0x12a153 : 0x459e23,
    cos(f) * 2.65,
    -0.26,
    sin(f) * 1.6,
    0.33,
    s * 0.59,
    0.31,
  ).rotation.z = -cos(f) * 0.9;
  if (j % 3 === 0)
    poly(stage, 0xff5421, cos(f) * 2.65, 0.31, sin(f) * 1.6, 0.26, 0.28, 0.26);
}
packParts(stage, "title-island");
banana(stage, 0.98, 0.44, 1.15).scale.setScalar(1.7);

const actors = [...people, ...animals, ...cars, ...npcs];
for (let a of actors)
  a.shadow = shadow(a.o.position, a.d ? 1.64 : a.hat ? 0.46 : 0.81);
// Keep the animated transforms as simulation objects. Only matching geometry AND
// materials are drawn together. Check the original part bounds before instancing.
const crowdGroups=new Map(),crowdView=new T.Frustum(),crowdProjection=new T.Matrix4();
function bindPart(part){
  const key=part.geometry.id+":"+part.material.id;
  let group=crowdGroups.get(key);
  if(!group){
    group={geometry:part.geometry,material:part.material,parts:[],mesh:null};
    crowdGroups.set(key,group);
  }
  group.parts.push(part);
}
for(const a of actors){
  scene.remove(a.shadow);
  bindPart(a.shadow);
}
for(const a of people){
  scene.remove(a.o);
  a.o.traverse(part=>{if(part.isMesh)bindPart(part)});
}
const skyFlocks=[...birds,...clouds];
for(const flock of skyFlocks){
 scene.remove(flock);
 for(const part of flock.children)bindPart(part);
}
for(const g of crowdGroups.values()){
  const m=g.mesh=new T.InstancedMesh(g.geometry,g.material,g.parts.length);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled=false;
  scene.add(m);
}
function drawCrowd(){
  cam.updateMatrixWorld();
  crowdView.setFromProjectionMatrix(crowdProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(const flock of skyFlocks)flock.updateMatrixWorld(true);
  for(const a of people)if(a.o.visible)a.o.updateMatrixWorld(true);
  for(const a of actors)if(a.shadow.visible)a.shadow.updateMatrixWorld(true);
  for(const g of crowdGroups.values()){
    const m=g.mesh;
    m.count=0;
    for(const part of g.parts){
      if(!part.visible||part.parent&&(!part.parent.visible||part.parent.parent&&!part.parent.parent.visible))continue;
      if(crowdView.intersectsObject(part))m.setMatrixAt(m.count++,part.matrixWorld);
    }
    m.visible=m.count>0;
    if(m.visible)m.instanceMatrix.needsUpdate=true;
  }
}

// Fishing boats and the hidden stash
for (let j of [-1, 1]) {
  const bx = 5 + j * 5,
    bz = 74 + j * 3;
  solidBox(bx, bz, -1, 1.08, 3.05, 7.36);
  solidBox(bx, bz, 1.08, 5.46, 0.24, 4.35);
  platforms.push({
    x: bx,
    z: bz,
    y: 1.08,
    w: 3.05,
    d: 7.36,
    h: 2.08,
    solid: true,
  });
  let o = group(scene, bx, 0.26, bz);
  poly(o, 0x854020, 0, 0, 0, 1.53, 0.81, 4);
  box(o, 0xe29d4f, 0, 0.51, 0, 2.4, 0.31, 5.25);
  box(o, brown, 0, 2.7, 0, 0.14, 5, 0.14);
  mesh(o, cone, j < 0 ? 0xff6542 : 0xffe7ac, 0, 3, 0, 0.12, 4, 2.46);
}
let chest = place(group(), -51, 15);
box(chest, 0x9b491f, 0, 0.41, 0, 1.7, 0.85, 1.1);
for (let s of [-1, 1])
  box(chest, 0xffbd18, s * 0.55, 0.42, 0, 0.15, 0.91, 1.13);
box(chest, 0xffd323, 0, 0.6, 0.57, 0.3, 0.34, 0.11);
let lid = group(chest, 0, 0.86, -0.55);
box(lid, 0x692a18, 0, 0.12, 0.55, 1.8, 0.26, 1.16);
for (let i = 0; i < 8; i++)
  poly(chest, 0xffce14, rand() - 0.5, 0.85, rand() - 0.5, 0.2, 0.17, 0.22);
const spray = [];
for (let j = 0; j < 20; j++)
  spray.push(
    poly(scene, 0xd4ffff, -29 + rand() * 5, 0, -39 + rand(), 0.32, 0.68, 0.3),
  );

// Terrain and landmarks. Outer terrain uses two-metre triangles.
const mushrooms = [],
  beacons = [],
  relics = [],
  outerTerrain = [];
function terrainTile(a) {
  const geo = new T.PlaneGeometry(208, 208, 72, 72)
      .rotateX(-PI / 2)
      .toNonIndexed(),
    v = geo.attributes.position,
    colors = [];
  const base = new T.Color(a.base),
    peak = new T.Color(a.peak);
  for (let i = 0; i < v.count; i++) {
    let x = a.x + v.getX(i),
      z = a.z + v.getZ(i),
      h = height(x, z);
    v.setY(i, h);
    let c = base.clone().lerp(peak, clamp((h - 5) / 16, 0, 1));
    if (a.id === 1 && h > 30 && h < 39 && hypot(x - a.x, z - a.z) < 10)
      c.setHex(0xff5715);
    beach(c,h);
    c.multiplyScalar(
      0.97 + 0.08 * sin(0.31 * x) * cos(0.24 * z),
    );
    colors.push(...c.toArray());
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  outerTerrain.push(put(scene, new T.Mesh(geo, terrainMat), a.x, 0, a.z));
}
function decorate(a, x, z, s) {
  let y = height(x, z),
    k = a.id;
  if (
    y < 1.6 ||
    a.stones.some((q) => hypot(q.x - x, q.z - z) < 6) ||
    hypot(x - a.spawn.x, z - a.spawn.z) < 7
  )
    return;
  const g = group(land, x, y, z);
  if (k !== 5)
    walls.push({
      x,
      y,
      z,
      r:
        k === 6
          ? 0.49
          : k === 2 || k === 3
            ? 0.34
            : k === 4 || k === 7
              ? 0.37
              : 0.68 * s,
      h: k === 6 ? 2.45 * s : 4.6 * s,
    });
  g.rotation.y = rand() * 6.28;
  if (k === 1 || k === 8) {
    // 4.4.3: dřív měl kolizi jen prostřední hrot a do krajních šlo vejít
    for (const i of [-1, 1]) {
      const sx = x + i * 1.35 * cos(g.rotation.y),
        sz = z - i * 1.35 * sin(g.rotation.y),
        r = (k === 8 ? 0.5 : 0.6) * s;
      // spodek je 1,5 m pod zemí, aby hrot na svahu kolidoval i s postavou stojící níž
      sideWalls.push({ x: sx, y: height(sx, sz) - 1.5, z: sz, r, h: (k === 8 ? 3.1 : 2.4) * s + 1.5, side: true });
    }

    for (let i = -1; i < 2; i++) {
      let gem = mesh(
        g,
        k === 8 ? newGem : rod,
        k === 8
          ? [0x91f8ff, 0xb076ff, 0x4578f1][i + 1]
          : [0x393246, 0x624553, 0x443b4a][i + 1],
        i * 1.35,
        s * (i ? 1 : 1.75) - 0.55,
        0,
        s * 0.65,
        s * (i ? 3 : 5),
        s * 0.65,
      );
      gem.rotation.z = -i * 0.29;
    }
  } else if (k === 2) {
    stick(g, brown, V(0, -1, 0), V(0, 5 * s, 0), 0.35);
    for (let j = 0; j < 3; j++) {
      mesh(
        g,
        cone,
        0x166363,
        0,
        (2 + j * 1.55) * s,
        0,
        (2.3 - j * 0.4) * s,
        4 * s,
        (2.3 - j * 0.4) * s,
      );
      mesh(
        g,
        cone,
        0xf0ffff,
        0,
        (2.62 + j * 1.55) * s,
        0,
        (1.86 - j * 0.33) * s,
        3.38 * s,
        (1.86 - j * 0.33) * s,
      );
    }
  } else if (k === 3) {
    stick(g, 0x502839, V(0, -1, 0), V(0.6, s * 5, 0), 0.38);
    for (let i = -1; i <= 1; i++) {
      stick(g, 0x502839, V(0.4, s * 2.7, 0), V(i * 2, s * 4, 0), 0.24);
      poly(
        g,
        [0xf16694, 0xffb3bc, 0xf980af][i + 1],
        i * 1.99 * s,
        (i ? 4.3 : 5.7) * s,
        0,
        2.7 * s,
        1.7 * s,
        2.45 * s,
      );
    }
  } else if (k === 4 || k === 7) {
    if (rand() < 0.43) {
      // The three sandstone tiers have a much larger footprint than a cactus.
      Object.assign(walls[walls.length - 1], {
        r: 2.86 * s,
        h: 4.43 * s,
        rock: true,
      });
      for (let j = 0; j < 3; j++)
        poly(
          g,
          j === 1 ? 0xb15b3c : 0xd9864f,
          0,
          (j * 1.5 - 0.3) * s,
          0,
          (3 - 0.4 * j) * s,
          1.7 * s,
          (2.7 - j * 0.25) * s,
        );
    } else {
      stick(g, 0x238662, V(0, -0.8, 0), V(0, 3.5 * s, 0), 0.34);
      for (let i of [-1, 1]) {
        stick(g, 0x238662, V(0, 1.3, 0), V(i * 0.98, 1.6, 0), 0.23);
        stick(
          g,
          0x238662,
          V(i * 0.98, 1.6, 0),
          V(i * 0.98, 2.4 + i * 0.44, 0),
          0.23,
        );
      }
    }
  } else if (k === 6) {
    stick(g, 0xffe6be, V(0, -1, 0), V(0, 3 * s, 0), 0.51);
    poly(g, 0xff5372, 0, 3 * s, 0, 2.6 * s, 0.95 * s, 2.6 * s);
    for (let j = 0; j < 6; j++)
      poly(
        g,
        0xffedb5,
        cos(j) * 1.57 * s,
        3.69 * s,
        sin(j) * 1.57 * s,
        0.32,
        0.13,
        0.32,
      );
    mushrooms.push({ x, z, y: y + 3.83 * s, r: 2.22 * s });
  } else tree(x, z, true);
}
const newGem = new T.OctahedronGeometry(1),
  glow = new T.MeshStandardMaterial({color:0xffe55b,emissive:0xffa021,emissiveIntensity:.71,metalness:.39,roughness:.24}),
  ringGeo = new T.TorusGeometry(1, 0.052, 6, 24);
const beamGeometry = new T.CylinderGeometry(0.35, 1.3, 145, 8, 1, true);
for (let a of realms) {
  if (!a.id) {
    a.spawn = { x: 0, z: 17 };
    continue;
  }
  terrainTile(a);
  let f = Math.atan2(-a.z, -a.x);
  a.spawn = { x: a.x + cos(f) * 67, z: a.z + sin(f) * 67 };
  for (let j = 0; j < 3; j++) {
    let r = j === 2 && a.id !== 5 ? 9 : 54,
      ang = f + 0.92 + j * 2.13,
      x = a.x + cos(ang) * r,
      z = a.z + sin(ang) * r,
      y = height(x, z);
    let o = group(scene, x, y + 1.9, z);
    let gem = put(o, new T.Mesh(newGem, glow), 0, 0, 0);
    gem.scale.set(0.52, 1.03, 0.52);
    put(o, new T.Mesh(ringGeo, glow), 0, 0, 0);
    let b = { x, z, y, o, a, index: relics.length };
    a.stones.push(b);
    relics.push(b);
    for (let s of [-1, 1]) {
      box(land, 0x485364, x + s * 2, y + 1, z, 1, 6, 1);
      solidBox(x + s * 2, z, y - 2, y + 4, 1, 1);
      box(land, 0xffb129, x + s * 2, y + 3.4, z, 1.2, 0.43, 1.2);
    }
    box(land, 0x26374a, x, y + 4.3, z, 6, 0.6, 1.54);
  }
  let x = a.spawn.x + sin(f) * 8 - 4,
    z = a.spawn.z - cos(f) * 8,
    y = height(x + 4, z);
  for (let j = 0; j < 5; j++)
    mesh(
      land,
      rod,
      j % 2 ? 0x156c76 : 0xf0ce8b,
      x + 4,
      y + j * 1.44,
      z,
      2 - j * 0.2,
      1.5,
      2 - j * 0.2,
    );
  walls.push({ x: x + 4, y, z, r: 1.75, h: 7 });
  let lamp = poly(scene, 0xffa126, x + 4, y + 7.61, z, 1, 1.75, 1);
  const beam = put(
    scene,
    new T.Mesh(
      beamGeometry,
      new T.MeshBasicMaterial({
        color: 0xffa126,
        transparent: true,
        opacity: 0.22,
        side: T.DoubleSide,
        depthWrite: false,
        fog: false,
      }),
    ),
    x + 4,
    y + 78,
    z,
  );
  beacons.push({ lamp, beam, a });
  for (let i = 0; i < 165; i++) {
    let angle = rand() * 6.28,
      d = 85 * Math.sqrt(rand());
    decorate(
      a,
      a.x + cos(angle) * d,
      a.z + sin(angle) * d,
      0.65 + rand() * 1.14,
    );
  }
  for (let i = 0; i < 620; i++) {
    let x = a.x + rand() * 176 - 88,
      z = a.z + rand() * 176 - 88,
      y = height(x, z);
    if (y < 1.55 || hypot(x - a.spawn.x, z - a.spawn.z) < 4) continue;
    if (i % 4 === 0) {
      const stone = poly(land, a.peak, x, y, z, 1.29, 0.87, 1);
      rocks.push({ x, y, z, r: 0.95, h: 0.87 });
      rockDetail(stone, rocks[rocks.length - 1], a.peak, a.id, true);
    }
    else
      for (let j of [-1, 1])
        poly(
          leaves,
          i % 5 === 0 ? 0xffab28 : a.id === 2 ? 0xeaffff : 0x329464,
          x + 0.23 * j,
          y + 0.38,
          z,
          0.18,
          0.77,
          0.31,
        ).rotation.z = -j * 0.59;
  }
  for (let i = 0; i < 94; i++) {
    let angle = i * 0.41,
      d = 38 + 25 * sin(i * 0.27);
    pickup(
      a.x + cos(angle) * d,
      a.z + sin(angle) * d,
      i % 19 === 0 ? 2 : i % 9 === 0 ? 1 : 0,
    );
  }
  for (let j = 0; j < 6; j++) {
    let x = a.x + cos(j * 1.047) * 41,
      z = a.z + sin(j * 1.047) * 41,
      y = height(x, z);
    if (a.id === 7)
      for (let k = 0; k < 8; k++)
        platform(
          x,
          y + k * 1.23,
          z,
          16 - 2 * k,
          16 - 2 * k,
          k % 2 ? 0xebb969 : 0xd0904d,
          1.65,
        );
    if (a.id === 3) {
      for (let s of [-1, 1]) {
        box(land, 0xd03824, x + s * 3, y + 3, z, 0.7, 9, 0.7);
        solidBox(x + s * 3, z, y - 1.5, y + 7.5, 0.7, 0.7);
      }
      box(land, 0xd03824, x, y + 5.6, z, 9, 0.53, 0.73);
      box(land, 0x332333, x, y + 7.3, z, 11, 0.7, 1.34);
    }
    if (a.id === 5) hut(x, z, 0.55);
  }
  for (let j = 0; j < 5; j++) {
    let x = a.spawn.x + 9 * (j - 2),
      z = a.spawn.z + 12;
    tree(x, z);
    pickup(x - 2, z, 0, height(x, z) + 6);
  }
  batch(land);
  batch(leaves);
}
const lootMeshes = [0, 1, 2].map((kind) => {
  const o = new T.InstancedMesh(
    lootModel(kind),
    kind===1?modelMaterial:new T.MeshStandardMaterial({vertexColors:true,metalness:kind===2?.37:.07,roughness:.31,emissive:kind===2?0xa64a03:0x492300}),
    loot.filter((a) => a.k === kind).length,
  );
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.count = 0;
  o.frustumCulled = false;
  scene.add(fixedTransform(o));
  return o;
});
const lootMatrix = new T.Matrix4(),
  goldScale = V(1.7, 1.7, 1.7);
function drawLoot(eye, menu, time) {
  for (const m of lootMeshes) m.count = 0;
  const radius = menu ? 28 : 30;
  for (const a of loot) {
    if (!menu && a.wait) continue;
    const dx = eye.x - a.x,
      dz = eye.z - a.z;
    if (dx * dx + dz * dz >= radius * radius) continue;
    const m = lootMeshes[a.k];
    lootMatrix.makeRotationY(time * 1.6);
    if (a.k === 2) lootMatrix.scale(goldScale);
    lootMatrix.setPosition(a.x, a.y + (a.k === 1 ? 0.25 : 0.74), a.z);
    m.setMatrixAt(m.count++, lootMatrix);
  }
  for (const m of lootMeshes) {
    m.visible = m.count > 0;
    if (!m.visible) continue;
    m.instanceMatrix.clearUpdateRanges();
    m.instanceMatrix.addUpdateRange(0, m.count * 16);
    m.instanceMatrix.needsUpdate = true;
  }
}

// Vertex-coloured shallows and a moving sun over the horizon.
const skyUniforms = {
  eclipse: { value: 0 },night:{value:0},polaris:{value:0},
  sunDir: { value: V(0.6, 0.52, -0.65).normalize() },
  zenith: { value: new T.Color() },
  horizon: { value: new T.Color() },
};
const sky = new T.Mesh(
  new T.SphereGeometry(419, 32, 20),
  new T.ShaderMaterial({
    uniforms: skyUniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 dir; uniform vec3 zenith,horizon,sunDir; uniform float eclipse,night,polaris;
 void main(){vec3 d=normalize(dir);float s=max(dot(d,sunDir),0.);
 vec3 rgb=mix(horizon,zenith,smoothstep(-.05,.72,d.y)) + vec3(1.,.72,.38)*(.42*pow(s,24.)+1.3*pow(s,850.));
 float corona=smoothstep(.991,.995,s);
 rgb+=eclipse*vec3(1.,.51,.09)*corona;
 rgb=mix(rgb,vec3(.033,.014,.085),smoothstep(.995,.996,s)*smoothstep(0.,.28,eclipse));
 vec2 star=d.xz*172./max(.16,d.y+.57);
 float sparkle=fract(sin(dot(floor(star),vec2(127.1,311.7)))*43758.5453);
 rgb+=night*smoothstep(.15,.55,d.y)*step(.984,sparkle)*(1.-smoothstep(.02,.23,length(fract(star)-.5)));
 float pole=max(dot(d,vec3(0.,.6,-.8)),0.); // 5.5.1: Severka po finále druhé kapitoly
 rgb+=polaris*night*vec3(.92,.96,1.)*(1.6*pow(pole,9000.)+.35*pow(pole,900.));
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 }`,
  }),
);
sky.renderOrder = 10; // Fill only the sky pixels left after opaque objects.
scene.add(sky);
const fill = scene.children.find((o) => o.isHemisphereLight);
scene.add(sun.target);
const skyBlue = new T.Color(0x1183ec),
  skyPink = new T.Color(0x645399),
  mist = new T.Color(0xc3f0ff),
  peach = new T.Color(0xffad74);
const board = group(),
  wings = group();
poly(board, 0xfa552a, 0, 0, 0, 0.62, 0.14, 1.69);
poly(board, 0xffdc3e, 0, 0.08, 0, 0.29, 0.12, 1.54);
for (let s of [-1, 1]) {
  let wing = group(wings, s * 0.06, 0, 0);
  wing.rotation.z = s * 0.2;
  for (let j = -2; j <= 2; j++)
    poly(
      wing,
      j % 2 ? 0x53be32 : 0x9be636,
      s * (1.17 - 0.09 * abs(j)),
      0,
      j * 0.31,
      1.38 - 0.12 * abs(j),
      0.13,
      0.37,
    ).rotation.y = s * j * 0.12;
  stick(wing, brown, V(0, -0.84, 0), V(s * 1.7, 0, 0), 0.04);
}
const motes = new T.BufferGeometry(),
  dust = [];
for (let j = 0; j < 240; j++)
  dust.push(rand() * 50 - 25, rand() * 19 - 7, rand() * 50 - 25);
motes.setAttribute("position", new T.Float32BufferAttribute(dust, 3));
const dustCloud = new T.Points(
  motes,
  new T.PointsMaterial({
    color: 0xfff49e,
    size: 0.095,
    transparent: true,
    opacity: 0.8,
  }),
);
scene.add(dustCloud);
let shadowTick=0;
function atmosphere(eye) {
  if (state === "play") cutaway.value.copy(P);
  else cutaway.value.set(0, -500, 0);
  if (state === "play") cutaway.value.y += 1.3 * bodySize;
  if (state === "menu") for (let g of gates) g.o.visible = true;
  let phase = state === "menu" ? 0.2 : p.time / 165,
    evening = (1 - cos(phase)) * 0.5;
  sky.position.copy(cam.position);
  skyUniforms.zenith.value.copy(skyBlue).lerp(skyPink, evening);
  skyUniforms.horizon.value.copy(mist).lerp(peach, evening);
  scene.fog.color.copy(skyUniforms.horizon.value);
  let dir = skyUniforms.sunDir.value
    .set(0.82 * cos(phase), 0.83 - 0.64 * evening, -0.66)
    .normalize();
  sun.position.copy(eye).addScaledVector(dir, 90);
  sun.target.position.copy(eye);
  if(++shadowTick%qp.shadowEvery===0)sun.shadow.needsUpdate=true;
  sun.intensity = 2.24 - 0.57 * evening;
  sun.color.setHex(0xffefcf).lerp(peach, evening);
  fill.intensity = 1.53 - 0.36 * evening;
  let range = qp.range;
  scene.fog.density = 1.04 / range;
  for (let m of clusters) {
    let b = m.boundingSphere;
    m.visible =
      dist(b.center, eye) <
      (m.userData.fine ? range * qp.fine : range * 0.82) + b.radius;
  }
  for (let m of outerTerrain) m.visible = dist(m.position, eye) < range + 95;
  originalFloor.visible = dist(eye, { x: 0, z: 0 }) < range + 96;
  for (let a of trees) if (a.vine) a.vine.visible = dist(a, eye) < 55;
  for (let b of relics) {
    b.o.visible = state === "play" && !p.seals[b.index] && dist(b, eye) < 125;
    b.o.rotation.y = t * 1.75;
    b.o.position.y = b.y + 1.85 + sin(t * 3) * 0.26;
  }
  for (const b of beacons) {
    const done = state === "play" && completed(b.a);
    b.lamp.material = done ? glow : mats[0xffa126];
    b.beam.material.color.setHex(done ? 0x44ffdb : 0xffa126);
    b.beam.visible = state === "play";
  }
  board.visible = state === "play" && surf && !first;
  wings.visible = state === "play" && glide && !first;
  dustCloud.position.copy(eye);
  dustCloud.position.y += sin(t) * 1.1;
  dustCloud.rotation.y = t * 0.06;
  let area = region(eye.x, eye.z).id;
  let snow = area === 2,
    petals = area === 3;
  dustCloud.material.color.setHex(
    snow ? 0xffffff : petals ? 0xff96c2 : area === 1 ? 0xff6929 : 0xffe992,
  );
  dustCloud.material.size = snow ? 0.22 : petals ? 0.17 : 0.064;
  if (snow || petals || area === 1) {
    let a = motes.attributes.position;
    for (let i = 0; i < a.count; i++) {
      a.setY(
        i,
        ((((dust[3 * i + 1] + 144 + (area === 1 ? t : -t) * 2) % 18) + 18) %
          18) -
          6,
      );
    }
    a.needsUpdate = true;
  }
  if (state === "play") {
    board.position.copy(P);
    board.rotation.y = player.rotation.y;
    board.rotation.z = sin(t * 4) * 0.11;
    wings.position.copy(P);
    wings.position.y += player.scale.x * 2.47;
    wings.rotation.y = player.rotation.y;
  }
}
const views = [
  ["Za zády", 5.9, 0.26, 62, 0],
  ["Vlastní oči", 0, 0.02, 76, 0],
  ["Přes rameno", 3.65, 0.18, 56, 0.78],
  ["Široký záběr", 10, 0.48, 69, 0],
  ["Z výšky", 17, 1.08, 54, 0],
];
// Shared by both scripts. null means absent, undefined means access was denied.
function readStored(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return undefined;
  }
}
function writeStored(key, value) {
  try {
    localStorage.setItem(key, String(value));
    return "";
  } catch (error) {
    return error?.name === "QuotaExceededError"
      ? "Úložiště je plné nebo zápis není povolen."
      : "Prohlížeč nepovolil zápis do úložiště.";
  }
}
function storedNumber(key, fallback, low, high, whole = false) {
  const raw = readStored(key);
  if (!raw?.trim()) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) &&
    n >= low &&
    n <= high &&
    (!whole || Number.isInteger(n))
    ? n
    : fallback;
}
let settingWarning = "";
function storeSetting(key, value) {
  const problem = writeStored(key, value);
  if (!problem) return;
  settingWarning = "Některé volby platí jen do obnovení stránky. " + problem;
  if ($("settingWarning")) $("settingWarning").textContent = settingWarning;
  if (state === "play") msg(settingWarning, 4);
  if (!$("menu").hidden) refreshSlot();
}
let view = storedNumber("viewIndex", 0, 0, views.length - 1, true),
  zoom = storedNumber("zoomFactor", 1, 0.4, 2.4),
  // 4.2.3: zorné pole pro Vlastní oči a samostatné přiblížení při míření.
  firstFov = storedNumber("firstFov", 76, 35, 95),
  aimFov = storedNumber("aimFov", 43, 20, 60),
  sensitivity = storedNumber("lookSpeed", 1, 0.25, 2.5),
  invertY = readStored("flip") === "1",
  surf = false,
  glide = false,
  buffer = 0,
  grace = 0,
  moveX = 0,
  moveZ = 0,
  exhausted = false,
  autoRun = false,
  camLength = 0,
  frameTime = 0.016;
function chooseView(i) {
  view = i;
  storeSetting("viewIndex", i);
  // 4.2.8: přepnutí pohledu není střih – starý náklon se plynule dorovná na nový
  if (state === "play" && !reduceMotion.matches) tiltCarry += pitch - views[i][2];
  pitch = views[i][2];
  first = i === 1;
  if (state === "play") {
    camera(reduceMotion.matches);
    hud();
    msg(views[i][0], 1);
  } else page("Nastavení");
}
// 4.8.5: nastavení je rozdělené do čtyř skupin s rychlou navigací; volby HUD jsou nové
const hudOpts = { waypoint: readStored("hudWaypoint") !== "0", compass: readStored("hudCompass") !== "0", calm: readStored("hudCalm") !== "0" };
const HUD_OPTIONS = [
  ["waypoint", "hudWaypoint", "Značka cíle v obraze", "Žlutý kosočtverec se vzdáleností na místě cíle."],
  ["compass", "hudCompass", "Pás kompasu", "Světové strany a směr k cíli nahoře uprostřed."],
  ["calm", "hudCalm", "Skrývat ukazatele v klidu", "Zdraví a výdrž zmizí, když jsou plné a nic se neděje."],
];
function applyHudOptions() {
  $("hud").classList.toggle("noCompass", !hudOpts.compass);
}
applyHudOptions();
function hudSettings() {
  return "<h4>Co ukazuje obrazovka</h4>" + HUD_OPTIONS.map(([k, , name, note], i) =>
    btn(name + " • " + (hudOpts[k] ? "zapnuto" : "vypnuto"), "hudOption:" + i) + "<p>" + note + "</p>").join("");
}
const fovText = (v) => Math.round(v) + "°", timesText = (v) => Number(v).toFixed(2).replace(".", ",") + "×";
function cameraSettings() {
  const slider = (name, key, min, max, step, value, text) =>
    '<label class="mixer"><span>' + name + '</span><input aria-label="' + name + '" type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value +
    '" data-setting="' + key + '"><output id="' + key + 'Number">' + text(value) + "</output></label>";
  return (
    views.map(([name], i) => btn((i === view ? "✓ " : "") + name, "chooseView:" + i)).join("") +
    slider("Citlivost", "lookSpeed", ".25", "2.5", ".05", sensitivity, timesText) +
    slider("Vzdálenost", "zoomFactor", ".4", "2.4", ".05", zoom, timesText) +
    slider("Zorné pole – Vlastní oči", "firstFov", "35", "95", "1", firstFov, fovText) +
    slider("Zorné pole – míření", "aimFov", "20", "60", "1", aimFov, fovText) +
    btn((invertY ? "✓ " : "") + "Obrátit svislou osu", "invert") +
    btn("Výchozí vzdálenost a zorné pole", "resetZoomSetting")
  );
}
function graphicsSettings() {
  return (
    btn((graphics.mode === "auto" ? "✓ " : "") + "Automaticky (doporučeno)", "graphics:0") +
    "<p class=\"hint\">Hra sama hlídá plynulost. Teď: " + graphics.describe() + ".</p>" +
    "<details" + (graphics.mode === "auto" ? "" : " open") + "><summary>Pokročilé – ruční úroveň</summary>" +
    MODES.slice(1).map((m, i) => btn((graphics.mode === m ? "✓ " : "") + MODE_NAMES[m], "graphics:" + (i + 1))).join("") +
    "</details>"
  );
}
const SETTING_GROUPS = ["Hra", "Kamera", "Zvuk", "Grafika"];
function settingsBody() {
  const group = (i, html) => '<section class="setGroup" id="set' + i + '"><h3>' + SETTING_GROUPS[i] + "</h3>" + html + "</section>";
  return (
    '<div role="status" id="settingWarning">' + escapeText(settingWarning) + "</div>" +
    '<nav class="setNav" aria-label="Části nastavení">' + SETTING_GROUPS.map((n, i) => btn(n, "settingsJump:" + i)).join("") + "</nav>" +
    group(0, lifeSetting() + hudSettings()) +
    group(1, cameraSettings()) +
    group(2, soundControls() + btn(silent ? "Zapnout zvuk" : "Vypnout zvuk", "soundSetting")) +
    group(3, graphicsSettings() + btn("Diagnostika výkonu (F3)", "diagnostics"))
  );
}
// překreslí Nastavení po změně volby a nechá hráče tam, kde byl (dřív stránka skočila nahoru)
function refreshSettings() {
  const top = $("panel").scrollTop;
  page("Nastavení");
  $("panel").scrollTop = top;
}
function intersectsWall(w, q, padding = 0) {
  if(w.hut){
    if(q.y<w.deck+3.435-padding||q.y>w.y+w.h+padding)return false;
    return (q.y>=w.deck+3.70-padding&&q.y<=roofTop(w,q.x,q.z,padding)+padding)
      || (abs(q.z-w.z-2)<.5+padding&&abs(q.x-w.x)<2.5+padding&&q.y<w.deck+3.865+padding);
  }
  if (q.y >= w.y + w.h + padding || q.y < w.y - padding) return false;
  return w.rx
    ? abs(q.x - w.x) < w.rx + padding && abs(q.z - w.z) < w.rz + padding
    : dist(q, w) < w.r + padding;
}
// Repeated separation lets the player slide around a corner and handles adjoining steps.
function resolveWalls(previousX, previousZ) {
  const radius = 0.37 * player.scale.x,
    ox = P.x,
    oz = P.z;
  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (const w of localWalls) {
      if(w.hut)continue;
      const dx = P.x - w.x,
        dz = P.z - w.z;
      if (
        abs(dx) > 10 ||
        abs(dz) > 10 ||
        P.y >= w.y + w.h - 0.07 ||
        P.y + 1.55 * bodySize < w.y
      )
        continue;
      if (w.rx) {
        const px = w.rx + radius - abs(dx),
          pz = w.rz + radius - abs(dz);
        if (px <= 0 || pz <= 0) continue;
        if (px < pz) P.x += (dx < 0 ? -1 : 1) * (px + 0.001);
        else P.z += (dz < 0 ? -1 : 1) * (pz + 0.001);
      } else {
        const r = hypot(dx, dz),
          limit = w.r + radius;
        if (r >= limit) continue;
        P.x = w.x + (r ? dx / r : 1) * (limit + 0.001);
        P.z = w.z + (r ? dz / r : 0) * (limit + 0.001);
      }
      moved = true;
    }
    if (!moved) return;
  }
  // Overlapping geometry can leave no exit along a single contact normal.
  const clear = (x, z) =>
    !localWalls.some((w) => {
      if (w.hut||P.y >= w.y + w.h - 0.07 || P.y + 1.55 * bodySize < w.y)
        return false;
      return w.rx
        ? abs(x - w.x) < w.rx + radius && abs(z - w.z) < w.rz + radius
        : hypot(x - w.x, z - w.z) < w.r + radius;
    });
  if (clear(P.x, P.z)) return;
  if (previousX !== undefined && clear(previousX, previousZ)) {
    P.x = previousX;
    P.z = previousZ;
    return;
  }
  for (let d = 0.25; d <= 20; d += 0.25)
    for (let j = 0; j < 32; j++) {
      let x = ox + cos((j * PI) / 16) * d,
        z = oz + sin((j * PI) / 16) * d;
      if (clear(x, z)) {
        P.set(x, max(P.y, height(x, z)), z);
        return;
      }
    }
}
// Shared scratch space for collision probes; none of these vectors escape a frame.
const camOffset = V(),
  camDirection = V(),
  camPivot = V(),
  camRay = V(),
  probe = V(),
  vehicleProbe = V(),
  eyeProbe = V(),
  hitProbe = V(),
  hitEnd = V();
function inVehicle(q) {
  for (const car of cars) {
    const o = car.o;
    if (abs(q.x - o.position.x) > 5 || abs(q.z - o.position.z) > 5) continue;
    const local = vehicleCoords(o,q,vehicleProbe);
    if (
      abs(local.x) < 1.35 &&
      abs(local.z + 0.3) < car.d / 2 + 0.24 &&
      local.y > -0.08 &&
      local.y < 2.35
    )
      return true;
  }
  return false;
}
function blockedHit(q) {
  let d = dist(q, P),
    eye = eyeProbe.copy(P);
  eye.y += 0.8 * bodySize;
  for (let j = 0.1; j < d; j += 0.13) {
    let test = hitProbe.copy(eye).lerp(hitEnd.set(q.x, q.y + 0.85, q.z), j / d);
    if (localWalls.some(w=>intersectsWall(w,test))||localFloors.some(b=>abs(test.x-b.x)<b.w/2&&abs(test.z-b.z)<b.d/2&&test.y<=b.y&&test.y>=b.y-b.h))return true;
  }
  return false;
}
// The rendered plane uses two triangles per cell. Interpolate the same
// vertices as the renderer, keeping the movement height field unchanged.
function meshHeight(x, z) {
  const id = region(x, z).id;
  const tile = cameraTiles[id];
  const n = tile.userData.cells;
  const u = (x - tile.position.x) * tile.userData.density + n / 2;
  const v = (z - tile.position.z) * tile.userData.density + n / 2;
  if (u < 0 || v < 0 || u > n || v > n) return -Infinity;
  const i = min(n - 1, Math.floor(u)),
    j = min(n - 1, Math.floor(v));
  const a = u - i,
    b = v - j,
    index = (j * n + i) * 6;
  const pos = tile.geometry.attributes.position;
  return (
    tile.position.y +
    (a + b <= 1
      ? pos.getY(index) * (1 - a - b) +
        pos.getY(index + 1) * b +
        pos.getY(index + 2) * a
      : pos.getY(index + 3) * (1 - a) +
        pos.getY(index + 4) * (a + b - 1) +
        pos.getY(index + 5) * (1 - b))
  );
}
function cameraFloor(x, z) {
  return max(-0.04, meshHeight(x, z));
}
let cameraRise = 0;
// Raise the arm just enough to see over the slope. Ease back down on exit.
// The subsequent wall and roof probes use the corrected direction.
function clearSlope(pivot, ray, direction, length, radius, snap, k) {
  if (!length || !radius || first || aim) {
    cameraRise = 0;
    return;
  }
  // On each triangle the height is linear. Its limiting point on a ray
  // is an endpoint, a grid edge or the diagonal u+v = integer.
  let rise = 0;
  function sample(t) {
    const y = cameraFloor(pivot.x + t * ray.x, pivot.z + t * ray.z) + 0.26;
    rise = max(rise, (y - pivot.y) / t - ray.y);
  }
  function crossings(origin, delta) {
    if (Math.abs(delta) < 1e-8) return;
    const edge = delta > 0 ? Math.floor(origin) + 1 : Math.ceil(origin) - 1;
    const step = 1 / Math.abs(delta);
    for (let t = (edge - origin) / delta; t < 1; t += step) sample(t);
  }
  sample(1);
  for (const tile of cameraTiles) {
    const dx = pivot.x - tile.position.x,
      dz = pivot.z - tile.position.z;
    const { cells, density } = tile.userData,
      half = cells / (2 * density);
    if (abs(dx) > half + abs(ray.x) || abs(dz) > half + abs(ray.z)) continue;
    const u = dx * density + cells / 2,
      v = dz * density + cells / 2;
    crossings(u, ray.x * density);
    crossings(v, ray.z * density);
    crossings(u + v, (ray.x + ray.z) * density);
  }
  // 4.2.8: zdvih nad svah roste nejvýš o 24 m/s, aby kamera na hraně srázu neposkočila o metr za snímek
  cameraRise = snap ? rise : max(min(rise, cameraRise + 24 * frameTime), cameraRise * (1 - k));
  if (cameraRise > 0.0001) {
    ray.y += cameraRise;
    // A negative pitch is a deliberate look up. Keep that input responsive.
    direction.y += (cameraRise / radius) * clamp(1 + direction.y, 0.55, 1);
    direction.normalize();
  }
}
function protectNearPlane() {
  // Moving vertically leaves the orientation, near-plane offsets and XZ fixed.
  cam.updateMatrixWorld();
  let dy = 0;
  for (let a = -1; a <= 1; a += 2)
    for (let b = -1; b <= 1; b += 2) {
      probe.set(a, b, -1).unproject(cam);
      dy = max(dy, cameraFloor(probe.x, probe.z) + 0.05 - probe.y);
    }
  if (dy > 0) {
    cam.position.y += dy;
    cam.updateMatrixWorld();
  }
}
const armWalls=[],armFloors=[],reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
let lastHeading=0,bankAngle=0,cinema=null,photo=null;
const sceneStrip=document.createElement("div");
sceneStrip.id="sceneStrip";sceneStrip.hidden=true;
sceneStrip.innerHTML='<strong></strong><button> Přeskočit › </button>';
document.body.append(sceneStrip);
sceneStrip.lastChild.onclick=endFilm;
function film(title,boss=-1,done=null){
 if(reduceMotion.matches||state!=="play"||cinema){if(done)done();return}
 cinema={f:0,boss,duration:boss>=0?1.72:1.28,done};
 sceneStrip.firstChild.textContent=title;sceneStrip.hidden=false;
 $("hud").hidden=true;resetInput();
}
function endFilm(){
 if(!cinema)return;
 const cb=cinema.done;cinema=null;sceneStrip.hidden=true;$("hud").hidden=false;ui=0;
 if(cb)cb();else chronicle.advance();
}
const photoTarget=V(),photoDir=V();
function startPhoto(){
 if(state!=="pause"||photo)return;
 const panel=document.createElement("section");panel.id="studio";
 // 4.8.5: ohnisko, posun tažením, výška tlačítky (dotyk), skrytí opice a mřížka třetin
 const touch=matchMedia("(pointer:coarse)").matches;
 panel.innerHTML='<div><button id="leavePic">‹ Pauza</button><button id="togglePic">Skrýt lištu</button><button id="snapPic">Uložit snímek</button></div>'+
  '<div class="picTools"><div><button id="picMinus" aria-label="Oddálit kameru">−</button><b>Vzdálenost</b><button id="picPlus" aria-label="Přiblížit kameru">+</button></div>'+
  '<div><button id="picWide" aria-label="Širší záběr">−</button><b id="picFov"></b><button id="picTele" aria-label="Delší ohnisko">+</button></div>'+
  '<div><button id="picDown" aria-label="Kamera níž">▼</button><b>Výška</b><button id="picUp" aria-label="Kamera výš">▲</button></div>'+
  '<div><button id="picDrag" aria-pressed="false"></button><button id="picMonkey" aria-pressed="false"></button><button id="picGrid" aria-pressed="false">Mřížka</button></div>'+
  '<span>'+(touch?"Táhni prstem · tlačítky měň vzdálenost, ohnisko a výšku":"Táhni myší · kolečko vzdálenost · WASD pohyb · Q/E výška · P snímek · H lišta")+'</span></div>';
 document.body.append(panel);
 photo={panel,down:null,keys:{},yaw,pitch:clamp(pitch,-.7,1.42),zoom:clamp(camLength,3,18),fov:PHOTO.fovDefault,pan:false,hide:false};
 const labels=()=>{
  $("picFov").textContent="Ohnisko "+photo.fov+"°";
  $("picDrag").textContent="Tažení: "+(photo.pan?"posouvá":"otáčí");$("picDrag").setAttribute("aria-pressed",photo.pan);
  $("picMonkey").textContent="Opice: "+(photo.hide?"skrytá":"vidět");$("picMonkey").setAttribute("aria-pressed",photo.hide);
  $("picGrid").setAttribute("aria-pressed",panel.classList.contains("grid"));
 };
 photoTarget.copy(P);photoTarget.y+=1.2*bodySize;
 $("panel").hidden=true;$("hud").hidden=true;player.visible=true;arcOff();
 panel.onpointerdown=e=>{
  if(e.target!==panel)return;
  panel.setPointerCapture(e.pointerId);photo.down={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 panel.onpointermove=e=>{
   const d=photo?.down;if(!d||d.id!==e.pointerId)return;
   if(photo.pan){
    const m=panDelta(photo.yaw,photo.pitch,e.clientX-d.x,e.clientY-d.y,photo.zoom);
    photoTarget.x+=m.x;photoTarget.z+=m.z;photoTarget.y=clamp(photoTarget.y+m.y,.3,95);
   }else{
   photo.yaw-=(e.clientX-d.x)*.006;
   photo.pitch=clamp(photo.pitch+(e.clientY-d.y)*.006,-1.1,1.5);
   }
   d.x=e.clientX;d.y=e.clientY;
 };
 panel.onlostpointercapture=()=>{if(photo)photo.down=null};
 panel.onwheel=e=>{e.preventDefault();photoZoom(Math.sign(e.deltaY))};
 panel.onclick=e=>{if(e.target===panel&&panel.classList.contains("clean"))panel.classList.remove("clean")};
 $("leavePic").onclick=leavePhoto;
 $("togglePic").onclick=()=>panel.classList.toggle("clean");
 $("picPlus").onclick=()=>photoZoom(-1);$("picMinus").onclick=()=>photoZoom(1);
 $("snapPic").onclick=takePicture;
 $("picWide").onclick=()=>{photo.fov=stepFov(photo.fov,1);labels()};
 $("picTele").onclick=()=>{photo.fov=stepFov(photo.fov,-1);labels()};
 $("picDrag").onclick=()=>{photo.pan=!photo.pan;labels()};
 $("picMonkey").onclick=()=>{photo.hide=!photo.hide;player.visible=!photo.hide;labels()};
 $("picGrid").onclick=()=>{panel.classList.toggle("grid");labels()};
 for(const [id,code] of [["picUp","KeyE"],["picDown","KeyQ"]]){
  const b=$(id);
  b.onpointerdown=e=>{photo.keys[code]=1;try{b.setPointerCapture(e.pointerId)}catch{}};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(photo)photo.keys[code]=0};
 }
 labels();
}
function arcOff(){combat.frame()}
function leavePhoto(){
 if(!photo)return;
 photo.panel.remove();photo=null;player.visible=true;resetInput();camera(true);drawCrowd();renderer.render(scene,cam);page("Pauza");
}
function photoZoom(n){photo.zoom=clamp(photo.zoom*Math.exp(n*.14),.65,60)}
function photoKey(e){
 if(e.code==="Tab")return;
 if(e.key==="Enter"&&e.target.tagName==="BUTTON")return;
 e.preventDefault();
 if(e.code==="Escape")return leavePhoto();
 if(e.repeat)return;
 if(e.code==="KeyH")photo.panel.classList.toggle("clean");
 if(e.code==="KeyP")takePicture();
 photo.keys[e.code]=1;
}
addEventListener("keyup",e=>{if(photo)photo.keys[e.code]=0});
function photoFrame(dt){
 const a=photo,k=a.keys,step=dt*(k.ShiftLeft?19:6),x=(k.KeyD||0)-(k.KeyA||0),z=(k.KeyS||0)-(k.KeyW||0);
 photoTarget.x+=step*(cos(a.yaw)*x+sin(a.yaw)*z);
 photoTarget.z+=step*(cos(a.yaw)*z-sin(a.yaw)*x);
 photoTarget.y=clamp(photoTarget.y+step*((k.KeyE||0)-(k.KeyQ||0)),.3,95);
 photoDir.set(sin(a.yaw)*cos(a.pitch),sin(a.pitch),cos(a.yaw)*cos(a.pitch));
 cam.position.copy(photoTarget).addScaledVector(photoDir,a.zoom);
 cam.position.y=max(cam.position.y,.33,cameraFloor(cam.position.x,cam.position.z)+.4);
 cam.lookAt(photoTarget);cam.fov=a.fov;cam.updateProjectionMatrix();protectNearPlane();drawCrowd();renderer.render(scene,cam);
}
function takePicture(){
 photoFrame(0);
 screenEl.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Opici-ostrov-"+GAME_VERSION+"-"+Date.now()+".png";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 },"image/png");
}

let fightingView=0;
// 4.2.8: tenké překážky (kmeny, sloupky altánů, tyče) kameru nepřitahují k hráči – rameno kamery je mine
// a kamera se jim jen plynule vyhne do strany. Přitažení zůstává pro stěny, skály, střechy a terén.
let thinWalls=null;
function isThinWall(w){
  if(!thinWalls){thinWalls=new Set();for(const a of solidWalls)if(!a.hut&&(a.rx?min(a.rx,a.rz)<=.3:a.r<=.7))thinWalls.add(a)}
  return thinWalls.has(w);
}
const camPush=V(),camPushGoal=V(),feetProbe=V(),feetStep=V(),aheadVel=V(),aheadLast=V(),aheadPivot=V(),aheadDir=V(),lastRay=V();
// Volná délka ramene kamery z bodu pv ve směru dir (nejvýš maxLen). Tenké překážky se přeskakují.
function armFree(pv,dir,maxLen,step,scale,mark,thinToo=false){
  for(let j=.08;j<maxLen;j+=step){
    const q=probe.copy(pv).addScaledVector(dir,j);
    // 4.2.3: vozidlo mezi kamerou a hráčem se zprůhlední, kamera kvůli němu neskáče.
    if(mark&&j>.6*scale){const c=carAt(q);if(c&&c!==ride)c.hide=1}
    if(q.y<cameraFloor(q.x,q.z)+.22)return max(0,j-.14);
    for(const w of armWalls)if((thinToo||!isThinWall(w))&&intersectsWall(w,q,.15))return max(0,j-.14);
    for(const b of armFloors)if(abs(q.x-b.x)<b.w/2&&abs(q.z-b.z)<b.d/2&&q.y<b.y+.13&&q.y>b.y-b.h-.13)return max(0,j-.14);
  }
  return maxLen;
}
let tiltCarry=0,sideSmooth=null,liftSmooth=null,shelterSmooth=0,hiddenTime=0;
// Zakrývá podlaha nízkého altánu nohy hráče při délce ramene len?
function deckHidesFeet(pivot,desired,len,floors){
  let any=false;
  for(const b of floors)if(b.hut&&!b.hut.high&&P.y<b.y-.05){any=true;break}
  if(!any)return false;
  feetStep.copy(pivot).addScaledVector(desired,len);
  feetProbe.set(P.x,P.y+.25,P.z);
  for(let s=.02;s<1;s+=.04){
    const x=feetStep.x+(feetProbe.x-feetStep.x)*s,y=feetStep.y+(feetProbe.y-feetStep.y)*s,z=feetStep.z+(feetProbe.z-feetStep.z)*s;
    for(const b of floors)if(b.hut&&!b.hut.high&&P.y<b.y-.05&&abs(x-b.x)<b.w/2&&abs(z-b.z)<b.d/2&&y<b.y-.02&&y>b.y-1)return true;
  }
  return false;
}
function camera(snap) {
  nearby();
  let [, distance, , fov, side] = views[view],
    scale = bodySize;
  first = view === 1;
  // 4.2.8: měkký přechod mezi pohledy – náklon, boční posun a výška se po přepnutí dorovnají plynule
  const blend = snap ? 1 : 1 - Math.exp(-9 * frameTime);
  if (snap) tiltCarry = 0;
  else tiltCarry *= Math.exp(-6 * frameTime);
  const sideGoal = aim && !first ? 0.65 : side;
  sideSmooth = snap || sideSmooth === null ? sideGoal : sideSmooth + (sideGoal - sideSmooth) * blend;
  let tilt = (aim && view === 4 ? 0.22 : pitch) + tiltCarry,
    offset = camOffset
      .set(cos(yaw), 0, -sin(yaw))
      .multiplyScalar(sideSmooth * scale);
  // Keep a shallow, continuous viewing angle below a roof, including at the doorway.
  let shelter=0;
  // 4.2.5: nízká kamera pod střechou platí jen pro hráče opravdu pod střechou altánu (střecha má poloměr 4,4 m).
  // Dřív působila až do 8,5 m a víc a hráče stojícího na zemi vedle podlahy altánu ta podlaha zakryla.
  for (const w of huts) {
    if(P.y>w.deck+3.65)continue;
    if(!w.high&&P.y<w.deck-.3)continue;
    const d=hypot(P.x-w.x,P.z-w.z);
    shelter=max(shelter,1-T.MathUtils.smoothstep(d,4.6,6.4));
  }
  // 4.2.8: přechod do nízkého pohledu pod střechou trvá vždy aspoň 0,7 s, i když hráč pod střechu vběhne
  shelterSmooth=snap?shelter:shelterSmooth+clamp(shelter-shelterSmooth,-1.4*frameTime,1.4*frameTime);
  shelter=shelterSmooth;
  const battleView=!cinema&&!aim&&!first&&combat.engaged()?1-shelter:0;
  fightingView=snap?battleView:T.MathUtils.lerp(fightingView,battleView,1-Math.exp(-7*frameTime));
  if(!first&&!aim)tilt+=fightingView*clamp(.53-tilt,0,.24);
  if(!first&&!aim)tilt=T.MathUtils.lerp(tilt,clamp(tilt,-.08,.09),shelter);
  const orbit=cinema?sin(PI*cinema.f)**2:0;
  const heading=yaw+(cinema?orbit*(cinema.boss>=0?1.3:.85):0);
  if(cinema){first=false;offset.set(0,0,0);tilt=T.MathUtils.lerp(tilt,.15,orbit)}
  let v = camDirection.set(
    sin(heading) * cos(tilt),
    sin(tilt),
    cos(heading) * cos(tilt),
  );
  let pivot = camPivot.copy(P);
  const liftGoal = first ? 1.56 : 1.32;
  liftSmooth = snap || liftSmooth === null ? liftGoal : liftSmooth + (liftGoal - liftSmooth) * blend;
  pivot.y = max(
    pivot.y + scale * liftSmooth,
    cameraFloor(P.x, P.z) + 0.58,
  );
  let r = first ? 0 : (aim ? 2.45 : distance * zoom) * max(1, scale * 0.86);
  const zoomBase = distance * max(1, scale * 0.86), freeR = r;
  if(!first&&!aim)r=T.MathUtils.lerp(r,min(r,3.52+scale*.98),shelter);
  if(cinema){r=T.MathUtils.lerp(view===1?0:r,cinema.boss>=0?6.6:4,orbit);pivot.y+=orbit*(cinema.boss>=0?1.1:.34)}
  offset.multiplyScalar(1-.8*shelter);
  if(!first&&!aim&&!cinema&&duck){
    offset.x+=cos(yaw)*duck*.87;offset.z-=sin(yaw)*duck*.87;
  }
  let desired = camRay.copy(v).multiplyScalar(r).add(offset),
    length = desired.length();
  const k = snap ? 1 : 1 - Math.exp(-11 * frameTime);
  clearSlope(pivot, desired, v, length, r, snap, k);
  length=desired.length();
  // 4.2.8: při přechodu do „Vlastních očí“ je rameno nulové a směr by zmizel – kamera by skočila k hráči.
  // Dokud se rameno nezkrátí, drží se poslední směr ramene z předchozího pohledu.
  if(first){
    if(!snap&&camLength>=.06&&lastRay.lengthSq()>.5)desired.copy(lastRay);
    else desired.set(0,0,0);
    length=0;
  }else if(length>.01){desired.normalize();lastRay.copy(desired)}
  else desired.set(0,0,0);
  const requested=length;
  if(!first&&!snap&&length>.01)length=max(length,camLength);
  armWalls.length=armFloors.length=0;
  for(const w of cameraWalls)if(abs(P.x-w.x)<length+10&&abs(P.z-w.z)<length+10)armWalls.push(w);
  for(const b of cameraFloors)if(abs(P.x-b.x)<length+b.w&&abs(P.z-b.z)<length+b.d)armFloors.push(b);
  const nearWalls=armWalls,nearFloors=armFloors;
  length=armFree(pivot,desired,length,.13,scale,true);
  // 4.2.8: předvídání – kam se rameno dostane za 0,5 s při současném pohybu hráče a otáčení pohledu.
  // Kamera se tak začne přibližovat dřív, než jí překážka (střecha, stěna, větev) rameno přetne.
  let ahead=length;
  if(!snap&&!first&&frameTime>0){
    aheadVel.subVectors(P,aheadLast).divideScalar(max(frameTime,.004));aheadVel.y=0;
    if(aheadVel.lengthSq()>144)aheadVel.setLength(12);
    const spin=clamp(Math.atan2(sin(yaw-lastHeading),cos(yaw-lastHeading))/max(frameTime,.004),-4,4)*.25;
    if(aheadVel.lengthSq()>.04||abs(spin)>.01){
      aheadPivot.copy(pivot).addScaledVector(aheadVel,.5);
      aheadPivot.y=max(aheadPivot.y,cameraFloor(aheadPivot.x,aheadPivot.z)+.58);
      const c=cos(spin),sn=sin(spin);
      aheadDir.set(desired.x*c+desired.z*sn,desired.y,-desired.x*sn+desired.z*c);
      ahead=armFree(aheadPivot,aheadDir,length,.2,scale,false);
    }
  }
  aheadLast.copy(P);
  let goal=min(requested,length,ahead);
  // 4.2.8: kmen nebo sloupek přímo mezi kamerou a hráčem. Při míjení se nic neděje; když ale hráče zakrývá
  // déle než 0,35 s (hráč za ním stojí), kamera se před něj plynule přesune.
  if(!first&&length>.5){
    const thinLen=armFree(pivot,desired,length,.13,scale,false,true);
    hiddenTime=thinLen<length-.05?(snap?1:hiddenTime+frameTime):0;
    if(hiddenTime>.35)goal=min(goal,thinLen);
  }else hiddenTime=0;
  // 4.2.8: když by podlaha altánu zakryla nohy hráče, kamera se plynule přiblíží (strmější pohled podlahu mine)
  if(!first&&!aim&&!cinema&&goal>1.3*scale&&deckHidesFeet(pivot,desired,goal,nearFloors)){
    let lo=1.3*scale,hi=goal;
    if(!deckHidesFeet(pivot,desired,lo,nearFloors)){
      for(let n=0;n<6;n++){const mid=(lo+hi)/2;if(deckHidesFeet(pivot,desired,mid,nearFloors))hi=mid;else lo=mid}
      goal=lo;
    }
  }
  // 4.2.5: kolik zoomu je teď skutečně vidět. Když kameru drží střecha nebo stěna, kolečko „dál“ nic nemění.
  zoomBlocked=!first&&!aim&&!cinema&&(r<freeR-.05||goal<requested-.05);
  zoomReach=zoomBase>0?goal/zoomBase:zoom;
  const ease=1-Math.exp(-(goal<camLength?16:7)*frameTime);
  const lengthBefore=camLength;
  if(snap)camLength=goal;
  else if(first)camLength=camLength<.06?0:camLength-min(camLength*(1-Math.exp(-22*frameTime)),24*frameTime);
  else camLength+=clamp((goal-camLength)*ease,-24*frameTime,13*frameTime);
  // 4.2.8: pevná stěna má přednost, ale kamera se k ní stáhne rychlým plynulým pohybem (27 m/s),
  // ne skokem o několik metrů za jediný snímek. Pod terén se kamera nedostane (viz zdvih níže).
  if(camLength>length)camLength=snap?length:min(camLength,max(length,lengthBefore-27*frameTime));
  cam.position.copy(pivot).addScaledVector(desired, camLength);
  // Vyhnutí tenkým překážkám do strany; posun se dorovnává plynule, takže ani tady kamera neskočí.
  camPushGoal.set(0,0,0);
  if(!first)for(const w of nearWalls){
    if(!isThinWall(w))continue;
    const cx=cam.position.x+camPushGoal.x,cz=cam.position.z+camPushGoal.z;
    if(cam.position.y<w.y-.3||cam.position.y>w.y+w.h+.3)continue;
    const R=(w.rx?max(w.rx,w.rz):w.r)+.32,dx=cx-w.x,dz=cz-w.z,d=hypot(dx,dz);
    if(d>=R)continue;
    if(d>1e-4){camPushGoal.x+=dx/d*(R-d);camPushGoal.z+=dz/d*(R-d)}
    else{camPushGoal.x+=cos(yaw)*R;camPushGoal.z-=sin(yaw)*R}
  }
  if(snap)camPush.copy(camPushGoal);
  else{
    camPush.lerp(camPushGoal,1-Math.exp(-10*frameTime));
  }
  cam.position.add(camPush);
  cam.position.y = max(
    cam.position.y,
    0.18,
    cameraFloor(cam.position.x, cam.position.z) + 0.19,
  );
  {const c=carAt(cam.position);if(c&&c!==ride)c.hide=1}
  fadeCars(snap);
  cam.lookAt(probe.copy(cam.position).addScaledVector(v, -10));
  const turn=Math.atan2(sin(yaw-lastHeading),cos(yaw-lastHeading))/max(frameTime,.008);
  lastHeading=yaw;
  bankAngle=snap?0:T.MathUtils.lerp(bankAngle,surf||ride?clamp(-turn*.036+(ride?.018:0),-.095,.095):0,1-Math.exp(-5*frameTime));
  cam.rotateZ(bankAngle);
  player.visible = !first && camLength > scale * 1.48;
  cam.fov +=
    ((aim ? aimFov : (first ? firstFov : fov) - orbit*9 + (surf||glide?7:ride?4:(keys.ShiftLeft||keys.ShiftRight||hypot(...joy)>1)&&pose.speed>6?4:0)) -
      cam.fov) *
    k;
  cam.updateProjectionMatrix();
  protectNearPlane();
}
function completed(a) {
  return a.stones.every((b) => p.seals[b.index]);
}
function locate() {
  let a = realms[p.destination];
  if (!a) return null;
  if (!a.id) return { x: 0, z: 17, name: "Vesnice" };
  let b = a.stones
    .filter((o) => !p.seals[o.index])
    .sort((x, y) => dist(P, x) - dist(P, y))[0];
  return b
    ? {
        x: b.x,
        z: b.z,
        name:
          a.name +
          " · " +
          (a.stones.filter((o) => p.seals[o.index]).length + 1) +
          "/3",
      }
    : { ...a.spawn, name: a.name };
}
function expeditionStep() {
  let a = region(P.x, P.z);
  if(p.side.track<0&&p.side.goal<0)slalom();
  if (height(P.x, P.z) > 0.1 && !p.visited[a.id]) {
    p.visited[a.id] = true;
    if (completed(realms[p.destination])) p.destination = a.id;
    msg(a.name + " • " + a.description, 4);
    tone(720, 0.59, 1150);
  }
  for (let b of a.stones)
    if (!p.seals[b.index] && dist(P, b) < 2.45 && abs(P.y - b.y) < 4) {
      p.seals[b.index] = true;
      let done = completed(a),
        n = p.seals.filter(Boolean).length;
      reward(done ? 100 : 15, done ? 120 : 25);
      burst(P, 35);buzz(36);
      tone(360, 1.2, 1500, "triangle");
      msg(
        n === 24
          ? "Vládce souostroví! Všech 24 pečetí je tvých."
          : done
            ? a.name + " • " + boons[a.id]
            : "Sluneční pečeť • " + n + " / 24",
        4,
      );
      chronicle.acquired(a, done, n);
      film("Sluneční pečeť  ·  "+n+" / 24");
      if (done) {
        let next = realms.find((a) => !completed(a));
        p.destination = next?.id ?? 0;
      }
    }
}
// All nine islands share one permanent scene and one shore map. Travel changes transforms only.
function travel(i) {
  let a = realms[i];
  if (!free && !completed(a)) return;
  resetSmoothing();
  side.travelReset();
  trials.cancel();
  lights.cancel();
  arrive();fx.clear();let { x, z } = a.spawn;
  P.set(x, height(x, z) + 0.1, z);
  mode = "";
  attach = ride = null;
  vy = moveX = moveZ = buffer = grace = 0;
  drift.set(0, 0, 0);
  ground = true;
  surf = glide = false;
  gate = 0;
  p.destination = i;
  yaw = i ? Math.atan2(x - a.x, z - a.z) : 0;
  pitch = views[view][2];
  player.rotation.y = PI + yaw;
  play();
  nearby();
  fitUnderRoof();
  resolveWalls();
  camera(true);
  hud();
  save();
  msg(a.name + " • " + a.description, 3);
}
function atlas(i = p.destination) {
  const a = realms[i];
  page(
    "Souostroví",
    '<canvas id="atlas" width="600" height="510"></canvas><h3>' +
      a.name +
      "　" +
      (i ? a.stones.filter((b) => p.seals[b.index]).length + " / 3" : "") +
      "</h3><div>" +
      a.description +
      "</div>" +
      (i
        ? "<div class=perk>" +
          (completed(a) ? "✓ " : "Odměna • ") +
          boons[i] +
          "</div>"
        : "<div class=perk>U jižního mola začíná slalom na surfu.</div>") +
      btn("Navigovat", "destination:" + i + "") +
      (free || completed(a)
        ? btn("Cestovat", "travel:" + i)
        : "<p>Najdi tři pečeti a odemkni rychlou cestu.</p>") +
      (free ? "" : btn("Deník výpravy", "chronicle.book:" + i + "")) +
      btn("Místní mapa", "page:Mapa"),
  );
  let c = $("atlas"),
    g = c.getContext("2d");
  c.dataset.region = i;
  g.fillStyle = "#0c5269";
  g.fillRect(0, 0, 600, 510);
  for (let a of realms) {
    let x = 300 + a.x * 0.89,
      z = 255 + a.z * 0.78;
    g.save();
    g.translate(x, z);
    if (i === a.id) {
      g.fillStyle = "#ffe483";
      g.beginPath();
      g.roundRect(-91, -78, 182, 156, 18);
      g.fill();
      g.fillStyle = "#124157";
      g.beginPath();
      g.roundRect(-88, -75, 176, 150, 16);
      g.fill();
    }
    for (let u = -96; u <= 96; u += 3)
      for (let v = -96; v <= 96; v += 3) {
        let h = height(a.x + u, a.z + v);
        if (h <= 0) continue;
        g.fillStyle =
          h < 2
            ? "#ffde91"
            : "#" + (h > 10 ? a.peak : a.base).toString(16).padStart(6, "0");
        g.fillRect(u * 0.63 - 1, v * 0.63 - 12, 2.4, 2.4);
      }
    for (let b of a.stones) {
      g.strokeStyle = "#422816";
      g.fillStyle = p.seals[b.index] ? "#44ffdb" : "#ffce17";
      g.beginPath();
      g.arc((b.x - a.x) * 0.63, (b.z - a.z) * 0.63 - 12, 6, 0, 2 * PI);
      g.fill();
      g.stroke();
    }
    g.fillStyle = "white";
    g.font = "19px L";
    g.textAlign = "center";
    g.fillText((completed(a) ? "✓ " : "") + a.name, 0, 64);
    if (region(P.x, P.z) === a) {
      g.fillStyle = "white";
      g.strokeStyle = "#18354a";
      g.lineWidth = 3;
      g.beginPath();
      g.arc((P.x - a.x) * 0.63, (P.z - a.z) * 0.63 - 12, 7, 0, 2 * PI);
      g.fill();
      g.stroke();
    }
    g.restore();
  }
  northMark(g, 572, 30);
  c.addEventListener("click",(e) => {
    let b = c.getBoundingClientRect();
    atlas(
      region(
        (((e.clientX - b.left) / b.width) * 600 - 300) / 0.89,
        (((e.clientY - b.top) / b.height) * 510 - 255) / 0.78,
      ).id,
    );
  });
}
// 4.8.2: jeden zdroj cíle pro text navigace, šipku na minimapě i pás kompasu
function navGoal() {
  const s = trials.pointer() || lights.pointer() || town.pointer() || side.pointer(); // 5.3.0: navigace ke staviteli má přednost, dokud ji hráč nezruší
  return gate && !s ? gates[gate] : s || locate();
}
// 4.8.3: značka cíle přímo v obraze (kosočtverec se vzdáleností); volá se každý snímek po nastavení kamery
const wayPoint = new T.Vector3();
let wayText = "";
function waypointMark() {
  const el = $("waypoint"), goal = hudOpts.waypoint && state === "play" && !cinema && !photo ? navGoal() : null;
  let spot = null, d = 0;
  if (goal) {
    d = dist(P, goal);
    wayPoint.set(goal.x, (goal.y ?? height(goal.x, goal.z)) + WAYPOINT.lift, goal.z).project(cam);
    spot = waypointSpot(wayPoint, d);
  }
  if (el.hidden !== !spot) el.hidden = !spot;
  if (!spot) return;
  el.style.left = spot.left.toFixed(2) + "%";
  el.style.top = spot.top.toFixed(2) + "%";
  const text = Math.round(d) + " m";
  if (text !== wayText) el.lastElementChild.textContent = wayText = text;
}
let tapeKey = "";
function compassTape() {
  const c = $("compass"), goal = navGoal(), head = heading(yaw);
  const off = goal ? goalOffset(P.x, P.z, yaw, goal.x, goal.z) : null;
  const key = head.toFixed(3) + "|" + (off === null ? "" : off.toFixed(3));
  if (key === tapeKey) return;
  tapeKey = key;
  const g = c.getContext("2d"), w = c.width, h = c.height, half = w / 2 - 14;
  g.clearRect(0, 0, w, h);
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineCap = "round";
  for (const m of tapeMarks(head)) {
    const x = w / 2 + m.x * half, fade = 1 - 0.55 * m.x * m.x;
    g.globalAlpha = fade;
    if (m.label) {
      g.font = (m.major ? "bold 19px L" : "13px L");
      g.fillStyle = m.label === "S" ? "#ff8a70" : m.major ? "#fff" : "#cfe9ea";
      g.fillText(m.label, x, h / 2 + 1);
    } else {
      g.strokeStyle = "#ffffff99"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, h / 2 - 4); g.lineTo(x, h / 2 + 4); g.stroke();
    }
  }
  g.globalAlpha = 1;
  // střed = kam se dívám
  g.fillStyle = "#fff";
  g.beginPath(); g.moveTo(w / 2 - 5, 0); g.lineTo(w / 2 + 5, 0); g.lineTo(w / 2, 6); g.closePath(); g.fill();
  if (off !== null) {
    const q = goalOnTape(off), x = w / 2 + q.x * half;
    g.fillStyle = "#ffdf4d"; g.strokeStyle = "#392210"; g.lineWidth = 3; g.lineJoin = "round";
    g.beginPath();
    if (q.edge) { g.moveTo(x + q.edge * 9, h / 2); g.lineTo(x - q.edge * 5, h / 2 - 9); g.lineTo(x - q.edge * 5, h / 2 + 9); }
    else { g.moveTo(x, h - 13); g.lineTo(x + 7, h - 2); g.lineTo(x - 7, h - 2); }
    g.closePath(); g.stroke(); g.fill();
  }
  c.title = "Díváš se na " + CARDINAL_NAMES[cardinalIndex(head)];
}
function compass() {
  compassTape();
  if (gate&&!side.pointer()) {
    $("nav").textContent =
      "Slalom　" +
      gate +
      " / 8　" +
      max(0, 15 - (p.time - clockStart)).toFixed(1) +
      " s";
    $("route").textContent = "Projeď zlatým kruhem";
    return;
  }
  let q = side.pointer()||locate(),
    angle = Math.atan2(P.x - q.x, P.z - q.z) - yaw;
  const nav=$("nav"),label=" "+(q.name||"Děda Banán")+"　"+Math.round(dist(P,q))+" m";
  if(nav.firstElementChild?.tagName!=="SPAN"){
    const arrow=document.createElement("span");
    arrow.textContent="➤";arrow.style.display="inline-block";
    nav.replaceChildren(arrow,document.createTextNode(label));
  }
  if(nav.lastChild.nodeValue!==label)nav.lastChild.nodeValue=label;
  nav.firstChild.style.transform="rotate("+(-PI/2-angle)+"rad)";
  if (nav.title !== "Mapa souostroví") nav.title = "Mapa souostroví"; // 5.5.2: nepřepisovat stejnou hodnotu
  $("route").textContent =
    (surf ? "Surf" : glide ? "Kluzák" : views[view][0]) +
    "  •  ◆ " +
    p.seals.filter(Boolean).length +
    "/24";
}
// Darken the ground under foliage once rather than rendering all island shadows each frame.
function bakeGroves() {
  let shadeGrid = new Float32Array(201 * 201);
  for (let a of trees) {
    if (Math.abs(a.x) > 95 || Math.abs(a.z) > 95) continue;
    for (let x = Math.round(a.x) - 6; x <= a.x + 5; x++)
      for (let z = Math.round(a.z) - 5; z <= a.z + 6; z++) {
        let q = x + 100 + (z + 100) * 201,
          dx = x - a.x,
          dz = z - a.z;
        let dark =
          0.34 * max(0, 1 - hypot(dx + 1.5, dz - 1.6) / (a.palm ? 3 : 5.7)) +
          0.22 * max(0, 1 - hypot(dx, dz) / 2.4);
        shadeGrid[q] = min(0.61, shadeGrid[q] + dark);
      }
  }
  let c = terrain.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      z = pos.getZ(i),
      h = pos.getY(i);
    let f = shadeGrid[Math.round(x) + 100 + (Math.round(z) + 100) * 201];
    let base = new T.Color().fromBufferAttribute(c, i);
    if (h > 1.3 && h < 5) {
      let path = min(
        abs(x + 1.5 * sin(z * 0.23) + 1.2),
        abs(z - 17 + 0.8 * sin(x * 0.28)),
      );
      let trail =
        clamp(2.6 - path + 0.45 * sin(x * 3 + z), 0, 1) *
        clamp((30 - abs(z - 10)) / 8, 0, 1) *
        clamp((19 - abs(x)) / 6, 0, 1);
      base.lerp(new T.Color(0xe6b16a), trail * 0.85);
      base.g *= 1 + 0.095 * sin(x * 1.1 + z * 0.32);
    }
    base.multiplyScalar(1 - f);
    base.b += f * 0.031;
    c.setXYZ(i, base.r, base.g, base.b);
  }
  c.needsUpdate = true;
}
bakeGroves();
const collarGeo = new T.TorusGeometry(0.376, 0.089, 6, 16);
function scarf(o) {
  const collar = mesh(o.body, collarGeo, 0xe83321, 0, 0.313, 0);
  collar.rotation.x = PI / 2;
  collar.scale.x = o === hero ? 1 : 1 + 0.32 * (o.scale.x - 0.78);
  const knot = poly(o.body, 0xffb636, 0.26, 0.312, -0.32, 0.106, 0.1, 0.11);
  o.scarfParts = [collar, knot]; // 4.8.1: vzhled opice umí šálu schovat a přebarvit
  for (let i = 0; i < 2; i++)
    o.scarfParts[2 + i] = poly(
      o.body,
      i ? 0xf33825 : 0xd71816,
      0.34 + i * 0.074,
      0.16 - i * 0.07,
      -0.41,
      0.08,
      0.23,
      0.041,
    );
  o.scarfParts[2].rotation.z = 0.29;
  o.scarfParts[3].rotation.z = 0.69;
}
scarf(hero);
for (let a of trees) {
  if (a.palm) continue;
  for (let i = 0; i < 5; i++) {
    let f = i * 1.257,
      dx = cos(f),
      dz = sin(f);
    stick(
      land,
      0x603322,
      V(a.x + dx * 0.38, a.y + 1.7, a.z + dz * 0.38),
      V(a.x + dx * 1.4, a.y - 0.32, a.z + dz * 1.4),
      0.27,
    );
    for (let j = 0; j < 3; j++) {
      let ang = f + j * 0.44;
      poly(
        leaves,
        j % 2 ? 0x2d9d4c : 0x84be25,
        a.x + cos(ang) * 0.645,
        a.y + 1.45 + j * 0.28 + i * 0.34,
        a.z + sin(ang) * 0.645,
        0.17,
        0.25,
        0.16,
      ).rotation.z = ang;
    }
  }
}
for (let j = 0; j < 1300; j++) {
  let x = rand() * 108 - 54,
    z = rand() * 108 - 54,
    y = height(x, z);
  if (y < 1.46 || abs(hypot(x - 27, z - 22) - 17) < 3) continue;
  for (let i = -1; i <= 1; i++)
    mesh(
      leaves,
      cone,
      i ? 0x4ba437 : 0x9aca32,
      x + i * 0.094,
      y + 0.1,
      z,
      0.061,
      0.23 + rand() * 0.36,
      0.07,
    ).rotation.z = i * 0.48;
  if (j % 7 === 0) {
    let flower = group(leaves, x, y + 0.31, z);
    for (let i = 0; i < 5; i++)
      poly(
        flower,
        j % 2 ? 0xff6343 : 0xffeaaa,
        0.12 * cos(i * 1.257),
        0.06 * sin(i * 1.257),
        0.13 * sin(i * 1.257),
        0.102,
        0.088,
        0.103,
      );
    poly(flower, 0xffba00, 0, 0.09, 0, 0.11, 0.08, 0.11);
  }
}
for (let i = 0; i < 2; i++) {
  let x = i ? 7 : -7,
    z = 12,
    y = height(x, z);
  stick(land, brown, V(x, y - 0.4, z), V(x, y + 5.25, z), 0.1);
}
for (let i = 0; i <= 16; i++) {
  let x = -7 + i * 0.875,
    y = 6.01 + 0.022 * x * x;
  if (i < 16)
    stick(
      land,
      0x523220,
      V(x, y, 12),
      V(x + 0.875, 6.01 + 0.022 * (x + 0.875) ** 2, 12),
      0.026,
    );
  mesh(
    land,
    cone,
    [0xffb814, 0xf14d32, 0x04afad, 0xffedb5][i % 4],
    x,
    y - 0.35,
    12,
    0.37,
    0.75,
    0.064,
  ).rotation.x = PI;
}
// 4.4.1: podrost (kapradiny, květiny, keříky) na všech ostrovech – jen ozdoba, bez kolizí a bez rand()
{
  const cell=8,wallGrid=new Map(),lootGrid=new Map(),trailGrid=new Map(),key=(i,j)=>i*4096+j;
  const push=(g,i,j,v)=>{const k=key(i,j);let a=g.get(k);if(!a)g.set(k,a=[]);a.push(v)};
  for(const w of walls){const rx=w.r??w.rx,rz=w.r??w.rz;
    for(let i=Math.floor((w.x-rx-5)/cell);i<=Math.floor((w.x+rx+5)/cell);i++)for(let j=Math.floor((w.z-rz-5)/cell);j<=Math.floor((w.z+rz+5)/cell);j++)push(wallGrid,i,j,w)}
  for(const a of loot)push(lootGrid,Math.floor(a.x/cell),Math.floor(a.z/cell),a);
  for(const line of [...HOME_PATHS,...realms.slice(1).flatMap(a=>realmPaths(a,huts))].map(samplePath))for(const q of line)push(trailGrid,Math.floor(q[0]/cell),Math.floor(q[1]/cell),q);
  const around=(g,x,z,f)=>{const i=Math.floor(x/cell),j=Math.floor(z/cell);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=g.get(key(i+a,j+b));if(l)for(const v of l)if(f(v))return true}return false};
  // vzdálenost k povrchu nejbližšího kmene nebo objektu (do 5 m, jinak 99)
  const near=(x,z)=>{let best=99;const i=Math.floor(x/cell),j=Math.floor(z/cell),l=wallGrid.get(key(i,j));
    if(l)for(const w of l){const d=w.r!==undefined?hypot(x-w.x,z-w.z)-w.r:max(abs(x-w.x)-w.rx,abs(z-w.z)-w.rz);if(d<best)best=d}return best};
  const blocked=(x,z)=>{
    const y=height(x,z);
    if(abs(hypot(x-27,z-22)-17)<4.2)return true; // silnice kolem vesnice
    if(around(trailGrid,x,z,q=>hypot(q[0]-x,q[1]-z)<2.1))return true; // pěšiny zůstávají volné
    if(around(lootGrid,x,z,a=>hypot(a.x-x,a.z-z)<1.5))return true; // banány a předměty musí být vidět
    for(const a of realms){if(hypot(a.spawn.x-x,a.spawn.z-z)<5)return true;for(const b of a.stones)if(hypot(b.x-x,b.z-z)<5)return true}
    for(const a of huts)if(hypot(a.x-x,a.z-z)<7.5)return true;
    for(const a of platforms)if(a.y<y+2.2&&abs(a.x-x)<a.w/2+.8&&abs(a.z-z)<a.d/2+.8)return true; // nízké plošiny, schody, mola
    return false};
  for(const q of undergrowth({height,realms,near,blocked})){
    const parts=plantParts(q);addParts(parts);plantStats.parts+=parts.length;plantStats.spots.push([q.x,q.z,q.type]);
    plantStats[q.type==="fern"?"ferns":q.type==="flowers"?"flowers":"bushes"]++;
  }
}
batch(land);
batch(leaves);
// One dynamic instance batch for the 72 parts. Update the wings only near their island.
const butterflies=new T.InstancedMesh(smallRock,instanceMat,72);
butterflies.instanceMatrix.setUsage(T.DynamicDrawUsage);
butterflies.frustumCulled=false;
scene.add(butterflies);
for(let j=0;j<72;j++)
  butterflies.setColorAt(j,new T.Color(j%2?0x262452:j%8<4?0xff9a0a:0x22bbf5));
const butterflyBody=new T.Matrix4(),butterflyWing=new T.Matrix4(),wingPart=new T.Matrix4();
function details(eye){
  const a=region(eye.x,eye.z);
  butterflies.visible=dist(a.spawn,eye)<42;
  if(!butterflies.visible)return;
  let index=0;
  for(let j=0;j<18;j++){
    const x=a.spawn.x+sin(j*3.47+t*.26)*10,z=a.spawn.z+cos(t*.41+j*1.61)*8;
    butterflyBody.makeRotationY(t*.66+j).setPosition(x,height(x,z)+1.1+sin(t*2+j)*.51,z);
    for(let s=-1;s<=1;s+=2){
      butterflyWing.makeRotationZ(-s*sin(t*19+j)).premultiply(butterflyBody);
      wingPart.makeScale(.17,.034,.105).setPosition(s*.14,0,0).premultiply(butterflyWing);
      butterflies.setMatrixAt(index++,wingPart);
      wingPart.makeScale(.052,.04,.082).setPosition(s*.267,0,.014).premultiply(butterflyWing);
      butterflies.setMatrixAt(index++,wingPart);
    }
  }
  butterflies.instanceMatrix.needsUpdate=true;
}
let originalFloor = scene.children.find((o) => o.geometry === terrain);
originalFloor.receiveShadow = true;
for (let m of outerTerrain) m.receiveShadow = true;
for (let m of clusters) {
  m.castShadow = true;
  m.receiveShadow = true;
}
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {
  left: -26,
  right: 26,
  top: 26,
  bottom: -26,
  near: 1,
  far: 170,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.055;
sun.shadow.bias = -0.00032;
renderer.shadowMap.type = T.PCFShadowMap; // 5.1.0: Three.js 0.188 měkké stíny sloučil do PCFShadowMap
// 5.1.0 (studie): zpracování obrazu – zatím jen přes adresu …/?obraz=1|2|3, výchozí je vypnuto
const postFx = createPostFx(renderer, scene, cam);
postFx.set(clampPost(new URLSearchParams(location.search).get("obraz")));
{ // ladění studie z adresy: …&ladeni={"tone":"agx","bloom":{"strength":0.3}}
  const raw = new URLSearchParams(location.search).get("ladeni");
  if (raw) try { for (const [k, v] of Object.entries(JSON.parse(raw))) postFx.tune(k, v); } catch {}
}
function frameShadows() {
  renderer.shadowMap.enabled=true;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
}
const boons = [
  "",
  "Údery způsobují o 30 % větší poškození.",
  "Kluzák klesá o třetinu pomaleji.",
  "Zdraví se obnovuje třikrát rychleji.",
  "Sprint spotřebuje polovinu výdrže.",
  "Surf je o třetinu rychlejší.",
  "Skok je o 20 % vyšší.",
  "Předměty sbíráš z větší dálky.",
  "Řev se obnoví za dvě sekundy.",
];
function gift(i) {
  return completed(realms[i]);
}
// Slalom from the old pier to the atoll, with a timed return gate.
const gates = [];
for (let i = 0; i < 8; i++) {
  let x = 5 + sin(i * 1.22) * 6,
    z = 86 + i * 4.2;
  let o = group(scene, x, 1.66, z);
  const hoop = mesh(
    o,
    new T.TorusGeometry(2.64, 0.15, 6, 24),
    0xff8a16,
    0,
    0,
    0,
  );
  for (let s of [-1, 1]) {
    poly(o, 0xff6531, 2.38 * s, -1.34, 0, 0.54, 0.67, 0.54);
    poly(o, 0xfffee2, 2.38 * s, -1.2, 0, 0.57, 0.26, 0.57);
  }
  gates.push({ o, x, z, hoop });
}
let gate = 0,
  clockStart = 0;
function slalom() {
  if (!gate && dist(P, gates[0]) < 3 && P.y < 4) {
    clockStart = p.time;
    gate = 1;
    msg("Slalom! Projeď zářícími kruhy do 15 s.");
  } else if (gate && p.time - clockStart >= 15) {
    gate = 0;
    msg("Čas vypršel. Nový start najdeš u mola.");
  } else if (gate && dist(P, gates[gate]) < 2.93 && P.y < 4) {
    tone(490 + gate * 83, 0.28, 1100);
    gate++;
    if (gate === 8) {
      let result = p.time - clockStart;
      gate = 0;
      let problem = "";
      if (!free) {
        const bestTime = storedNumber("surfTime", Infinity, 0, 15);
        if (result < bestTime) problem = writeStored("surfTime", result);
      }
      reward(30, 40);
      msg(
        "Cíl! " +
          result.toFixed(2) +
          " s • +30 🍌" +
          (problem ? " • Čas neuložen. " + problem : ""),
        problem ? 5 : 3.3,
      );
    }
  }
  for (let i = 0; i < 8; i++) {
    let b = gates[i];
    b.hoop.material = gate === i ? glow : mats[0xff8a16];
    b.o.visible = i >= gate && dist(P, b) < 118;
  }
}
const cutaway = { value: new T.Vector3() };
// Only move leaves that would cover the view. Clipping a tunnel through
// all solid scenery used to hollow out trunks and temple stairs.
foliageMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.focus = cutaway;shader.uniforms.timeWind=breeze;
  shader.vertexShader =
    "uniform vec3 focus;uniform float timeWind;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
    #include <begin_vertex>
    vec3 path=cameraPosition-focus;
    vec3 center=(modelMatrix*instanceMatrix[3]).xyz;
    float tView=clamp(dot(center-focus,path)/max(dot(path,path),0.001),0.,1.);
    float spread=max(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
    float sway=sin(timeWind*1.52+center.x*.36+center.z*.12);
    transformed.x+=.042*sway*(.61+position.y);
    transformed.z+=.021*cos(timeWind*1.74+center.z);
    float gap=length(center-focus-path*tView);
    if(focus.y>-100. && spread>0.85 && dot(path,path)>0.01) {
       transformed *= mix(0.001,1.0,smoothstep(0.55,1.2,gap/(spread+0.65)));
    }`,
    );
};
let lastGamepad = [],
  stickAxis = [0, 0];
function navigatePad(code) {
  const panel = $("panel");
  const root = panel.hidden ? $("menu") : panel;
  if (
    state === "menu" &&
    (code === "KeyR" || code === "Escape") &&
    !panel.hidden
  ) {
    home();
    return;
  }
  const mapCanvas = $("atlas");
  if (mapCanvas && !panel.hidden && ["Prev", "Next"].includes(code)) {
    atlas((Number(mapCanvas.dataset.region) + (code === "Prev" ? 8 : 1)) % 9);
    return;
  }
  const buttons = Array.from(
    root.querySelectorAll("button:not(:disabled),input[type=range],summary,a[href]"),
  ).filter((b) => b.getClientRects().length);
  if (!buttons.length) return;
  let idx = buttons.indexOf(document.activeElement);
  if (code === "Space") {
    (buttons[idx] || buttons[0]).click();
    return;
  }
  if (!["KeyF", "KeyG", "Prev", "Next"].includes(code)) return;
  if (
    idx >= 0 &&
    buttons[idx].type === "range" &&
    ["Prev", "Next"].includes(code)
  ) {
    const input = buttons[idx];
    if (code === "Prev") input.stepDown();
    else input.stepUp();
    input.dispatchEvent(new Event("input",{bubbles:true}));
    return;
  }
  let step = code === "KeyF" || code === "Prev" ? -1 : 1;
  buttons[idx < 0 ? 0 : (idx + step + buttons.length) % buttons.length].focus();
}
function readPad(dt) {
  let gp;
  try {
    gp = navigator.getGamepads?.()[0];
  } catch {
    return;
  }
  if (!gp || gp.mapping !== "standard") {
    if (lastGamepad.length) {
      lastGamepad = [];
      resetInput();
    }
    stickAxis = [0, 0];
    return;
  }
  if(cinema){
    const confirm=gp.buttons[0]?.pressed;
    if(confirm&&!lastGamepad[0])endFilm();
    lastGamepad[0]=confirm;return;
  }
  let axis = (i) => (abs(gp.axes[i]) < 0.17 ? 0 : gp.axes[i]);
  if (state === "play") {
    stickAxis = [axis(0), -axis(1)];
    yaw -= axis(2) * dt * 2.9 * sensitivity;
    pitch = clamp(
      pitch + axis(3) * dt * 1.9 * sensitivity * (invertY ? -1 : 1),
      -0.82,
      1.18,
    );
    aim = mouseAim || gp.buttons[6].pressed;
  }
  let mapping = [
    "Space",
    "KeyR",
    "KeyE",
    "KeyC",
    "ShiftLeft",
    "KeyQ",
    null,
    "Use",
    "KeyM",
    "Escape",
    "Tab",
    "KeyK",
    "KeyF",
    "KeyG",
    "Prev",
    "Next",
  ];
  mapping.forEach((code, i) => {
    let down = gp.buttons[i]?.pressed;
    if (down && !lastGamepad[i] && code) {
      if (state === "play" && (code === "Next" || code === "Prev"))
        p.slot = (p.slot + (code === "Next" ? 1 : 4)) % 5;
      else if (state === "play") press(code);
      else if (chronicle.visible()) chronicle.gamepad(code);
      else if (
        state === "pause" &&
        ["KeyM", "Tab", "KeyK", "Escape", "KeyR"].includes(code)
      )
        play();
      else navigatePad(code);
    }
    if (!down && lastGamepad[i]) keys[code] = 0;
    lastGamepad[i] = down;
  });
}
// Beyond the playing boundary, keep a continuous horizon.
const deep = mesh(
  scene,
  new T.PlaneGeometry(1750, 1750),
  0x116caa,
  0,
  -0.68,
  0,
);
deep.rotation.x = -PI / 2;

function tileSurface(surface, n, block) {
  const geo = surface.geometry;
  // Level the ground below low porches, blending into the hillside outside the eaves.
  const v=geo.attributes.position;
  for(const a of huts){
    if(a.high||abs(a.z-surface.position.z)>99)continue;
    for(let i=0;i<v.count;i++){
      const d=max(abs(v.getX(i)+surface.position.x-a.x),abs(v.getZ(i)+surface.position.z-a.z));
      if(d<8.5)v.setY(i,T.MathUtils.lerp(a.deck-.125,v.getY(i),T.MathUtils.smoothstep(d,5.45,8.5)));
    }
  }
  geo.computeVertexNormals();
  // Keep the original attributes for all tiles. Only the index lists differ.
  for (let z = 0; z < n; z += block)
    for (let x = 0; x < n; x += block) {
      const g = new T.BufferGeometry(),
        indices = [],
        box = new T.Box3(),
        point = V();
      for (const key of ["position", "normal", "color"])
        g.setAttribute(key, geo.attributes[key]);
      for (let j = z; j < z + block; j++)
        for (let i = x; i < x + block; i++) {
          const index = (j * n + i) * 6;
          for (let k = 0; k < 6; k++) {
            indices.push(index + k);
            box.expandByPoint(
              point.fromBufferAttribute(geo.attributes.position, index + k),
            );
          }
        }
      g.setIndex(indices);
      g.boundingBox = box;
      g.boundingSphere = box.getBoundingSphere(new T.Sphere());
      const tile = new T.Mesh(g, surface.material);
      tile.receiveShadow = true;
      surface.add(fixedTransform(tile));
    }
  // The parent keeps the island's visibility and translation.
  scene.remove(surface);
  const root = new T.Group();
  root.position.copy(surface.position);
  root.geometry = geo;
  root.userData.cells = n;
  const positions = geo.attributes.position;
  root.userData.density =
    n / (positions.getX(positions.count - 1) - positions.getX(0));
  root.add(...surface.children);
  scene.add(root);
  return fixedTransform(root);
}
originalFloor = tileSurface(originalFloor, 128, 32);
for (let i = 0; i < outerTerrain.length; i++)
  outerTerrain[i] = tileSurface(outerTerrain[i], 72, 24);
const cameraTiles = [originalFloor, ...outerTerrain];
graded=true;
for (const item of loot) {
  const h=height(item.x,item.z),original=altitude(item.x,item.z);
  if(h!==original && abs(item.y-original)<1.9)item.y+=h-original;
}
fixedTransform(scene);
fixedTransform(water);
fixedTransform(deep);

// Fixed geometry is indexed once. Include padding for contact probes and the previous physics step.
const bins=new Map(),lootBins=new Map(),waiting=new Set(),empty={w:[],b:[],h:[]},nothing=[];
function indexItem(map,item,field,x,z){
  for(let i=Math.floor((item.x-x)/8);i<=Math.floor((item.x+x)/8);i++)
  for(let j=Math.floor((item.z-z)/8);j<=Math.floor((item.z+z)/8);j++){
    const key=i*512+j;
    if(!map.has(key))map.set(key,field?{w:[],b:[],h:[]}:[]);
    const bin=map.get(key);
    if(field)bin[field].push(item);else bin.push(item);
  }
}
for(const a of walls){
  indexItem(bins,a,'w',7+(a.rx||a.r),7+(a.rz||a.r));
  if(a.hut)indexItem(bins,a,'h',10,10);
}
// 5.3.0: parcely vesnice – na každé vždy něco stojí (staveniště nebo stavba), proto je překážka stálá
for(const b of BUILDINGS)sideWalls.push({x:b.plot[0],z:b.plot[1],y:height(b.plot[0],b.plot[1])-1.5,h:5.5,r:1.75,town:b.id});
// 5.5.0: majáky druhé kapitoly – pevná překážka na každém z osmi ostrovů
for(const id of LIGHT_ISLES){const [x,z]=SITES[id].tower;sideWalls.push({x,z,y:height(x,z)-1.5,h:TOWER.height+2.5,r:TOWER.radius,light:id})}
// 4.4.3: krajní hroty krystalů a věží kolidují stejně jako ostatní překážky
// Hrot nesmí zavřít sbíraný předmět, bránu, místo přistání ani plošinu, po které se chodí.
const sideSkipped=[];
for(let i=sideWalls.length-1;i>=0;i--){const a=sideWalls[i];if(!a.side)continue; // lavičky a bedny altánů se neodstraňují
  if(loot.some(q=>hypot(q.x-a.x,q.z-a.z)<a.r+.9)||realms.some(b=>hypot(b.spawn.x-a.x,b.spawn.z-a.z)<a.r+2||b.stones.some(q=>hypot(q.x-a.x,q.z-a.z)<a.r+2))
   ||platforms.some(b=>abs(b.x-a.x)<b.w/2+a.r&&abs(b.z-a.z)<b.d/2+a.r&&b.y<a.y+a.h+.5))sideSkipped.push(sideWalls.splice(i,1)[0])}
for(const a of sideWalls)indexItem(bins,a,'w',7+(a.rx||a.r),7+(a.rz||a.r));
const solidWalls=walls.concat(sideWalls);
for(const a of platforms)indexItem(bins,a,'b',3+a.w/2,3+a.d/2);
for(const a of loot)indexItem(lootBins,a,null,6,6);
function cellOf(q){return Math.floor(q.x/8)*512+Math.floor(q.z/8)}
function spaceNear(q){return bins.get(cellOf(q))||empty}
function lootNear(q){return lootBins.get(cellOf(q))||nothing}
let localWalls=[],localFloors=[],localHuts=[],cameraWalls=[],cameraFloors=[],lastCell=-Infinity;
function nearby(){
  const local=spaceNear(P);
  localWalls=local.w;localFloors=local.b;localHuts=local.h;
  const x=Math.floor(P.x/16)*16+8,z=Math.floor(P.z/16)*16+8,key=x*512+z;
  if(lastCell===key)return;
  lastCell=key;
  cameraWalls=solidWalls.filter(a=>abs(a.x-x)<80&&abs(a.z-z)<80);
  cameraFloors=platforms.filter(a=>abs(a.x-x)<80+a.w/2&&abs(a.z-z)<80+a.d/2);
}
function vehicleCoords(o,q,v){
  const c=cos(o.rotation.y),s=sin(o.rotation.y),dx=q.x-o.position.x,dz=q.z-o.position.z;
  return v.set(c*dx-s*dz,q.y-o.position.y,s*dx+c*dz);
}
// 4.2.3: opačný převod – z místních souřadnic vozidla do světa (výška zůstává místní + výška vozidla).
function vehicleWorld(o,l,out){
  const c=cos(o.rotation.y),s=sin(o.rotation.y);
  return out.set(o.position.x+c*l.x+s*l.z,o.position.y+l.y,o.position.z-s*l.x+c*l.z);
}
// 4.2.3: karoserie jako natočený kvádr. Šířka podle kabiny a střechy, délka podle vozidla.
// Nad úrovní střechy (2 m) se nekoliduje, aby šlo na střechu vyskočit a seskočit z ní.
const CAR_HALF_WIDTH=1.15,CAR_ROOF=2,carProbe=V(),carWorld=V();
function pushOutOfCars(){
  const radius=.37*player.scale.x;
  let moved=false;
  for(const c of cars){
    if(c===ride)continue;
    const o=c.o;
    if(abs(o.position.x-P.x)>6||abs(o.position.z-P.z)>6)continue;
    const l=vehicleCoords(o,P,carProbe);
    if(l.y>=CAR_ROOF||l.y+1.55*bodySize<.25)continue;
    const px=CAR_HALF_WIDTH+radius-abs(l.x),pz=c.d/2+radius-abs(l.z);
    if(px<=0||pz<=0)continue;
    if(px<pz)l.x+=(l.x<0?-1:1)*(px+.001);
    else l.z+=(l.z<0?-1:1)*(pz+.001);
    vehicleWorld(o,l,carWorld);
    P.x=carWorld.x;P.z=carWorld.z;
    moved=true;
  }
  return moved;
}
// 4.2.3: hráč stojí na silnici před vozidlem (ne na jeho střeše) – vozidlo zastaví.
function playerAhead(c){
  if(c===ride||state!=="play")return false;
  const o=c.o;
  if(abs(o.position.x-P.x)>9||abs(o.position.z-P.z)>9)return false;
  const l=vehicleCoords(o,P,carProbe),radius=.37*player.scale.x;
  return l.y<CAR_ROOF&&abs(l.x)<CAR_HALF_WIDTH+radius+.35&&l.z>c.d/2-.4&&l.z<c.d/2+radius+3.2;
}
// 4.2.3: vozidlo, ve kterém leží bod q (pro kameru). Vrací vozidlo nebo null.
function carAt(q){
  for(const c of cars){
    const o=c.o;
    if(abs(q.x-o.position.x)>5||abs(q.z-o.position.z)>5)continue;
    const l=vehicleCoords(o,q,vehicleProbe);
    if(abs(l.x)<CAR_HALF_WIDTH+.2&&abs(l.z)<c.d/2+.2&&l.y>-.08&&l.y<2.35)return c;
  }
  return null;
}
// 4.2.3: plynulé zprůhlednění vozidel, která zakrývají kameru.
function fadeCars(snap){
  const k=snap?1:1-Math.exp(-10*frameTime);
  for(const c of cars){
    c.fade+=((c.hide?1:0)-c.fade)*k;
    if(c.fade<.002)c.fade=0;
    const opacity=1-.72*c.fade,see=opacity<.995;
    c.mat.opacity=opacity;
    if(c.mat.transparent!==see){c.mat.transparent=see;c.mat.depthWrite=!see}
    c.hide=0;
  }
}
// Seven face normals match the rotated roof mesh.
const normals=Array.from({length:7},(_,i)=>{const a=.35+(2*i+1)*PI/7;return [sin(a),cos(a)]});
function roofTop(a,x,z,padding=0){
  let edge=0;
  for(const n of normals)edge=max(edge,n[0]*(x-a.x)+n[1]*(z-a.z));
  const f=(edge-padding)/(4.4*cos(PI/7));
  return f>1?-Infinity:a.deck+6.4-2.7*max(0,f);
}
let bodySize=1,duck=0;
function crouchPose(o){
 const b=o.body,c=duck;
 if(c>0){
   b.position.y=T.MathUtils.lerp(b.position.y,.535+.022*abs(sin(pose.stride)),c);
   b.rotation.x=T.MathUtils.lerp(b.rotation.x,1.225,c);
   b.rotation.z*=1-c;
   o.head.rotation.x=T.MathUtils.lerp(o.head.rotation.x,-1.18,c);
   o.head.position.y=.68-.18*c;
 }else o.head.position.y=.68;
 if(o.diadem)o.diadem.position.y=.53-.226*c;
 if(o.headwear)o.headwear.position.y=-.129*c;
 for(let j=1;j<=3;j+=2){
    const leg=o.limbs[j],cycle=sin(pose.stride)*(j===1?1:-1)*min(1,pose.speed*.24);
    leg.knee.rotation.x=(1.87-.25*cycle)*c;
    leg.position.y=-.31+c*.08;
    leg.position.z=.026*c;
    leg.rotation.x=T.MathUtils.lerp(leg.rotation.x,-.94-b.rotation.x+.24*cycle,c);
    const arm=o.limbs[j-1];arm.rotation.x=T.MathUtils.lerp(arm.rotation.x,-1.98+.23*cycle,c);arm.rotation.z=T.MathUtils.lerp(arm.rotation.z,j===1?-.33:.33,c);
 }
}
function fitUnderRoof(){
  const scale=player.scale.x;
  let sy=scale;
  for(const a of localHuts){
    if(P.y>a.deck+3.65)continue;
    const d=max(abs(P.x-a.x),abs(P.z-a.z));
    const limit=a.high&&P.y<a.deck-1?1.49:1.51;
    sy=min(sy,T.MathUtils.lerp(limit,scale,T.MathUtils.smoothstep(d,4.65,7.2)));
  }
  bodySize=sy;
  duck=clamp((scale-sy)/max(.3,scale-1.49),0,1);
}
// The depth map is built from the same triangles as the camera. One lookup per
// water pixel, no depth prepass or readback. The texture survives context loss.
function oceanMaterial(){
 const N=1024, map=new Uint8Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const h=meshHeight(((x+.5)/N-.5)*768,((y+.5)/N-.5)*768);
  map[y*N+x]=Math.round(255*clamp((h+5)/6,0,1));
 }
 const coast=new T.DataTexture(map,N,N,T.RedFormat);
 coast.magFilter=coast.minFilter=T.LinearFilter;
 coast.needsUpdate=true;
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{...skyUniforms,clock:breeze,coast:{value:coast},fogAmount:{value:0},sunTint:{value:sun.color},detail:{value:1}},
  vertexShader:`
    varying vec3 seaPoint;
    uniform float clock;
    void main(){
      vec3 p=position;
      p.y=.115*sin(dot(p.xz,vec2(.31,.18))+clock*1.35)+.078*cos(p.z*.45-clock*1.1);
      seaPoint=p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
   varying vec3 seaPoint;
   uniform sampler2D coast;
   uniform float clock, fogAmount, detail;
   uniform vec3 zenith, horizon, sunDir, sunTint;
   ${hazeGLSL}
   void main(){
    vec2 p=seaPoint.xz;
    float depth=max(0.,seaPoint.y+5.-6.*texture2D(coast,p/768.+.5).r);
    vec3 v=cameraPosition-seaPoint;
    float distance2=dot(v,v);
    v=normalize(v);
    float t=clock;
    // 4.7.1: lehká voda (detail 0) vynechává zvlnění souřadnic a třetí, nejjemnější vrstvu vln
    vec2 q=p;
    if(detail>.5)q=p+vec2(sin(p.y*.82+t*.74)+cos(dot(p,vec2(.68,.53))-t),sin(p.x*.9-p.y*.31+t))*1.35;
    float a=sin(dot(q,vec2(.67,.89))+t*1.8);
    float b=cos(dot(q,vec2(-1.16,.33))+t*1.36+a*.53);
    float c=0.;
    if(detail>.5)c=sin(dot(q,vec2(2.94,-1.91))+b*1.6-t*2.7);
    vec3 n=normalize(vec3(.096*a+.063*b+.042*c,1.,.092*b-.081*a+.048*c));
    vec3 r=reflect(-v,n);
    float fresnel=.052+.69*pow(1.-clamp(dot(n,v),.045,1.),5.);
    vec3 sky=mix(horizon,zenith,smoothstep(-.04,.82,r.y));
    // 4.4.6: tři odstíny podle hloubky – světlá mělčina, tyrkysová střední voda, tmavá hloubka
    vec3 sea=mix(vec3(.11,.9,.7),vec3(.02,.62,.64),smoothstep(.1,1.5,depth));
    sea=mix(sea,vec3(.006,.305,.48),smoothstep(1.2,4.85,depth));
    sea=mix(sea,vec3(.006,.105,.32),smoothstep(600.,9700.,distance2)*.74);
    vec3 rgb=mix(sea*(.98+.055*b+.065*a),sky,fresnel);
    float sparkle=pow(max(0.,dot(r,sunDir)),175.);
    rgb+=sunTint*(2.5*sparkle+.42*smoothstep(.88,1.,c)*smoothstep(.76,1.,a)*(1.-smoothstep(360.,1900.,distance2)));
    float edge=depth+.052*a+.023*c+.05*sin(2.*t+b);
    float wash=(1.-smoothstep(.024,.225,edge))+.72*(1.-smoothstep(.012,.065,abs(edge-.44)))*smoothstep(-.7,.35,b);
    float breaker=abs(edge-.63-.19*sin(1.62*t+.84*a)-.074*c);
    float foam=clamp(wash,0.,1.);
    // 4.7.0: příbojová pěna a kaustiky jen při plné kvalitě vody (detail 2)
    if(detail>1.5){
     float froth=(1.-smoothstep(.012,.115,breaker))*smoothstep(-.85,.56,b+.45*c);
     foam=clamp(wash+.73*froth,0.,1.);
     float caustic=1.-smoothstep(.02,.19,abs(sin(q.x*4.+t*.72+a)+cos(q.y*3.8-t*.66+b)));
     rgb+=vec3(.16,.29,.215)*caustic*(1.-smoothstep(.36,2.1,depth))*(1.-smoothstep(180.,2200.,distance2));
    }
    rgb=mix(rgb,vec3(.91,1.,1.),foam);
    float fog=1.-exp(-distance2*fogAmount*fogAmount);
    fog=1.-(1.-fog)*(1.-hazeAt(sqrt(distance2),seaPoint.y,fogAmount));
    // 4.4.6: průhlednější mělčina a měkká hrana vody u břehu (dřív voda končila ostrou čarou)
    gl_FragColor=vec4(mix(rgb,horizon,fog),max(foam,(.26+.74*smoothstep(.04,1.7,depth))*smoothstep(0.,.07,depth)));
    #include <colorspace_fragment>
   }`
 });
}
const breeze={value:0};
water.material=oceanMaterial();
water.renderOrder=-2;
const midnight=new T.Color(0x191b54), eveningFog=new T.Color(0x847ab0), moonTint=new T.Color(0xb7caff);
const duskGround=new T.Color(0x926885),dayGround=new T.Color(0xffc6ac);
const goldenSun=new T.Color(0xffad59),goldenHaze=new T.Color(0xffae80);
function lightCycle(){
 breeze.value=t;
 water.material.uniforms.fogAmount.value=scene.fog.density;
 const umbra=skyUniforms.eclipse.value;
 const night=1-T.MathUtils.smoothstep(skyUniforms.sunDir.value.y,.19,.42);
 skyUniforms.night.value=night;
 const lowSun=(1-abs(night*2-1))*(1-umbra*.48);
 skyUniforms.horizon.value.lerp(goldenHaze,.47*lowSun);
 sun.color.lerp(goldenSun,.76*lowSun);
 skyUniforms.zenith.value.lerp(midnight,night);
 skyUniforms.horizon.value.lerp(eveningFog,night*.88);
 scene.fog.color.copy(skyUniforms.horizon.value);
 sun.color.lerp(moonTint,night*.93);
 fill.intensity*=1-.14*night;
 sun.intensity*=1-.39*night;
 fill.groundColor.copy(dayGround).lerp(duskGround,clamp(night,0,1)*.84);
 fill.color.setHex(0xdcf3ff).lerp(skyUniforms.horizon.value,.23);
 sun.intensity*=1-.14*umbra;
}

// Visuals have a separate stream from gameplay. A fixed ring recycles the
// particles and uploads only the active prefix of the instance buffers.
const randomFx=Math.random;
const fx=(()=>{
 const count=240, flakes=Array.from({length:count},()=>({pos:V(),velocity:V(),life:0}));
 const batch=new T.InstancedMesh(smallRock,new T.MeshBasicMaterial(),count);
 batch.frustumCulled=false;
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const m=new T.Matrix4(),scale=V(),color=new T.Color();
 batch.setColorAt(0,color);
 batch.instanceColor.setUsage(T.DynamicDrawUsage);
 batch.count=0; scene.add(fixedTransform(batch));
 let index=0, step=0, nextLeaf=0, bug=0, wet=false;
 const palms=trees.filter(a=>a.palm);
 function spawn(type,x,y,z){
  const f=flakes[index++%count], r=randomFx,angle=r()*6.283;
  f.type=type;
  f.pos.set(x,y,z);
  f.life=f.total=(type===3?5:type===4?2.2:.49)+r()*.41;
  const speed=(.45+r())*[3,1.75,.65,.36,.25][type];
  f.velocity.set(sin(angle)*speed,[2.8+r()*4,1+r()*2,.45,-1.43,.26][type],cos(angle)*speed);
  f.gravity=[13,8,-.4,0,0][type];
  f.size=(.7+r()*.6)*[.086,.092,.14,.12,.048][type];
  f.tint=[r()<.4?0xfff8b2:0xffbf22,r()<.6?0xd4ffff:0x5de9ff,0xecc087,r()<.55?0x9bc33b:0x53962c,0xfffc78][type];
 }
 function toss(type,n,q,y=0){n=max(1,Math.round(n*qp.particles));for(let i=0;i<n;i++)spawn(type,q.x,q.y+y,q.z)}
 function clear(){for(const f of flakes)f.life=0;wet=false;batch.count=step=bug=nextLeaf=0}
 function update(dt){
  batch.visible=state==="play";
  if(!batch.visible)return;
  const isWet=surf||P.y<0;
  // 4.4.6: při vstupu do vody víc kapek a kruh na hladině
  if(isWet&&!wet){toss(1,34,P,.16);if(qp.cosmetics){waterFx().ripple(P.x,P.z,1.2);waterFx().ripple(P.x,P.z,.6)}}
  wet=isWet;
  const moving=moveX*moveX+moveZ*moveZ>.34;
  if(moving&&t>step){
    if(wet)toss(1,surf?4:2,P,.14);
    else if(ground&&!ride&&!mode&&(keys.ShiftLeft||keys.ShiftRight||hypot(...joy)>1))toss(2,2,P,.09);
    step=t+.084;
  }
  if(t>nextLeaf){
   nextLeaf=t+(qp.particles<.6?.7:.34);
   let nearest=null,d=27;
   for(const a of palms){const n=dist(a,P);if(n<d){nearest=a;d=n}}
   if(nearest)spawn(3,nearest.x+randomFx()*3-1.5,nearest.y+nearest.h,nearest.z);
  }
  if(t>bug&&(skyUniforms.sunDir.value.y<.41||skyUniforms.eclipse.value>.68)&&!wet){
   bug=t+.108;
   const x=P.x+randomFx()*15-7.5,z=P.z+randomFx()*15-7.5,h=height(x,z);
   if(h>.15)spawn(4,x,h+.46+randomFx()*2,z);
  }
  let n=0;
  for(const f of flakes){
   if(f.life<=0||(f.life-=dt)<=0)continue;
   f.velocity.y-=dt*f.gravity;
   f.pos.addScaledVector(f.velocity,dt);
   const s=f.size*Math.min(1,f.life*3),a=f.total-f.life;
   if(f.type>=3)f.pos.x+=dt*sin(3*a+f.pos.z)*1.24;
   if(f.type===4)f.pos.y+=dt*cos(4*a)*.68;
   scale.set(s,f.type===3?s*.32:f.type===4?s:s*1.66,f.type===3?s*1.95:s*.82);
   m.makeRotationZ(f.type===1?.1:a*5).scale(scale).setPosition(f.pos);
   batch.setMatrixAt(n,m);
   batch.setColorAt(n++,color.setHex(f.tint).multiplyScalar(f.type===4?.85+.6*sin(8*a):1));
  }
  batch.count=n;
  if(n){
   for(const attr of [batch.instanceMatrix,batch.instanceColor]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
   }
  }
 }
 return {update,toss,clear};
})();
function burst(q,n=14){fx.toss(0,n,q,.86)}
const pose={stride:0,speed:0,facing:0,turn:0,land:0,limbs:new Float32Array(8),
 // 4.9.0: živá opice
 extra:{headX:0,bodyY:0,bodyX:0,bodyZ:0},idle:0,effort:0,breath:0,lookYaw:0,lookPitch:0,eyeX:0,eyeY:0,turnRate:0,tailSide:{x:0,v:0},tailBack:{x:0,v:0},focus:null,focusAt:0};
const focusList=[];
// 4.9.1: nálada hráčovy opice (úlek, bolest, radost, soustředění) – jen výraz a drobný pohyb těla
const mood=createMood();let startledAt=-99;
function startle(){if(t-startledAt>4&&mood.set("startle",t))startledAt=t}
// na co se opice dívá: útočící šelma > postava s úkolem > turista > banán poblíž
function heroFocus(){
 if(t<pose.focusAt)return pose.focus;
 pose.focusAt=t+.25;focusList.length=0;
 if(!free)for(const a of animals)if(!a.dead&&a.o.visible)focusList.push({x:a.o.position.x,y:a.o.position.y+.9*a.o.scale.y,z:a.o.position.z,priority:a.hunting&&!(a.fear>0)?4:2,range:a.hunting?16:9});
 for(const a of npcs)focusList.push({x:a.x,y:height(a.x,a.z)+1.5,z:a.z,priority:3,range:7});
 for(const a of people)if(a.o.visible)focusList.push({x:a.o.position.x,y:a.o.position.y+1.5,z:a.o.position.z,priority:1.5,range:6});
 for(const a of lootNear(P))if(a.k!==1&&!a.wait)focusList.push({x:a.x,y:a.y,z:a.z,priority:1,range:4.5});
 return pose.focus=pickFocus(P.x,P.z,focusList);
}
// oči, pohled, dýchání, váha, ocas a šála; volá se po základní animaci, mění jen vzhled
function heroAlive(o,dt,quiet){
 const r=pose,still=r.speed<.3&&ground&&!mode&&!quiet;
 r.idle=still?r.idle+dt:0;
 // mrkání a pohled
 let yawT=0,pitchT=0,ex=0,ey=0;
 const f=quiet?null:heroFocus(),look=f&&lookAngles(P.x,P.y+1.35*o.scale.y,P.z,o.rotation.y,f.x,f.y,f.z);
 if(look){yawT=look.yaw*(r.speed>2?.55:1);pitchT=look.pitch;const e=eyeOffset(look.yaw,look.pitch);ex=e.x;ey=e.y}
 else if(still){const e=idleGlance(t);ex=e.x;ey=e.y;yawT=.2*sin(t*1.1)+ex*6}
 const kh=1-Math.exp(-dt*6),ke=1-Math.exp(-dt*16);
 r.lookYaw+=(yawT-r.lookYaw)*kh;r.lookPitch+=(pitchT-r.lookPitch)*kh;
 r.eyeX+=(ex-r.eyeX)*ke;r.eyeY+=(ey-r.eyeY)*ke;
 if(!quiet){o.head.rotation.y=r.lookYaw;o.head.rotation.x+=r.lookPitch;r.extra.headX=r.lookPitch}
 // výraz obličeje a pohyb těla podle nálady
 if(!free&&t-lastHitAt<1.2)mood.set("focus",t);
 const m=mood.current(t),face=faceFor(m),body=bodyFor(m);
 if(o.eyes){
  o.eyes.position.set(r.eyeX,.083+r.eyeY,0);o.eyes.scale.y=max(.08,blink(t));
  o.expr.brow=face.brow;o.expr.tilt=face.tilt;o.expr.eye=face.eye;
  o.mouth.scale.x=face.mouthW;if(face.mouthH!=null)o.mouth.scale.y+=(face.mouthH-o.mouth.scale.y)*face.mouthK;
  faceUpdate(o);
 }
 if(!quiet){
  o.body.position.y+=body.hop;o.body.rotation.x+=body.back;r.extra.bodyY=body.hop;r.extra.bodyX=body.back;
  if(body.arms>0)for(const j of [0,2]){const a=o.limbs[j].rotation;a.x+=(-2.2-a.x)*body.arms;a.z+=((j?-1:1)*-.5-a.z)*body.arms}
 }
 // dýchání
 r.effort=nextEffort(r.effort,r.speed,dt);r.breath+=dt*breathRate(r.effort);
 if(o.chest){const b=breathScale(r.breath,r.effort);o.chest.scale.set(b.x,b.y,b.z);o.chest.updateMatrix()}
 // přenášení váhy v klidu
 const w=weightShift(t,r.idle);
 o.body.position.x+=(w.x-o.body.position.x)*kh;o.body.rotation.z+=w.roll;r.extra.bodyZ=w.roll;
 // ocas: zpoždění za zatáčením a během
 const tt=tailTargets(r.turnRate,r.speed,ground?0:vy);
 r.tailSide=spring(r.tailSide,tt.side,dt);r.tailBack=spring(r.tailBack,tt.back,dt,45,8);
 o.tail.rotation.z=sin(t*4)*tt.wag+r.tailSide.x;o.tail.rotation.x=r.tailBack.x;
 // šála
 if(o.scarfParts)for(let i=0;i<2;i++){const m=o.scarfParts[2+i],s=scarfFlutter(t,r.speed,i);m.rotation.z=(i?.69:.29)+s.wave;m.rotation.x=s.lift}
}
// Positions and phases are immutable. The vertex shader drives the lights.
const weather=(()=>{
 const seed=[],spark=[];
 function cluster(x,y,z,n,r,hot){
   for(let j=0;j<n;j++){
     const a=j*2.39996,d=r*Math.sqrt((j+.5)/n);
     seed.push(x+d*sin(a),y+(j%8)*.21,z+d*cos(a));spark.push(j*13.85,hot);
   }
 }
 for(const a of beacons)cluster(a.lamp.position.x,a.lamp.position.y-5,a.lamp.position.z,22,4,0);
 for(let i=0;i<22;i++){const x=17*cos(i*.286),z=-210+17*sin(i*.286);cluster(x,height(x,z),z,8,2,1)}
 cluster(-4,2.35,13,16,3,0);
 const geo=new T.BufferGeometry();
 geo.setAttribute("position",new T.Float32BufferAttribute(seed,3));geo.setAttribute("spark",new T.Float32BufferAttribute(spark,2));
 const mat=new T.ShaderMaterial({uniforms:{time:breeze,night:skyUniforms.night},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:"uniform float time,night;attribute vec2 spark; varying vec4 tint;void main(){float age=fract(time*.28+spark.x);vec3 p=position;p.y+=mix(.64*sin(spark.x+time),age*4.,spark.y);p.xz+=vec2(sin(spark.x+time),cos(spark.x+time*.6))*.47;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(72./max(1.,-q.z),1.,15.);tint=vec4(mix(vec3(1.,.92,.34),vec3(1.,.27,.04),spark.y),(.6+.4*sin(time*4.+spark.x))*mix(.56+.44*night,sin(age*3.14159),spark.y)*(1.-smoothstep(27.,60.,-q.z)));}",
 fragmentShader:"varying vec4 tint;void main(){float r=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.08,.5,r)));}"});
 const lights=new T.Points(geo,mat);lights.frustumCulled=false;scene.add(lights);
 const nut=poly(scene,0x844620,0,0,0,.18,.21,.18);nut.visible=false;
 let due=1,tree=null;
 return eye=>{
  if(t>due){
    due=t+5.6;tree=null;
    for(const a of trees)if(a.palm&&dist(a,eye)<20){tree=a;break}
  }
  nut.visible=false;
  if(tree){
    const age=t-due+5.6;
    if(age<1.6){
      const x=tree.x+.63+age*.42,z=tree.z+.34;
      nut.position.set(x,max(height(x,z)+.16,tree.y+tree.h-.5-age*age*6),z);
      nut.rotation.z=age*6;nut.visible=true;
    }
  }
 };
})();

// 5.5.3: póza opice se vyhlazuje z předchozího snímku, takže jediné neplatné číslo (NaN) v ní zůstalo napořád
// a opice zmizela až do nového načtení. Hlídač po každém snímku zkontroluje čísla pózy; při neplatném si zapíše
// první příčinu pro diagnostiku a vrátí model do klidové pózy.
let poseHeals=0,poseCause="";
function poseRest(o){ // klidová poloha všech dílů modelu, uložená při prvním použití
 if(o.userData.rest)return o.userData.rest;
 const rest=[];
 o.traverse(q=>{if(q!==o)rest.push([q,q.position.clone(),q.rotation.clone(),q.scale.clone()])});
 return o.userData.rest=rest;
}
function poseNumbers(o,dt,speed){
 const r=pose,b=o.body,h=o.head;
 return {"krok času":dt,"rychlost pohybu":speed,rychlost:r.speed,krok:r.stride,otočení:r.turn,dopad:r.land,klid:r.idle,dech:r.breath,námaha:r.effort,
  "pohled do strany":r.lookYaw,"pohled nahoru":r.lookPitch,"rychlost otáčení":r.turnRate,"ocas do strany":r.tailSide.x,"ocas dozadu":r.tailBack.x,
  "přídavek hlavy":r.extra.headX,"přídavek těla Y":r.extra.bodyY,"přídavek těla X":r.extra.bodyX,"přídavek těla Z":r.extra.bodyZ,
  "tělo X":b.position.x,"tělo Y":b.position.y,"tělo Z":b.position.z,"náklon těla X":b.rotation.x,"náklon těla Y":b.rotation.y,"náklon těla Z":b.rotation.z,
  "hlava X":h.rotation.x,"hlava Y":h.rotation.y,"hlava Z":h.rotation.z,"otočení opice":o.rotation.y,"měřítko":o.scale.x,"přikrčení":duck};
}
function poseGuard(o,dt,speed){
 let why=firstInvalid(poseNumbers(o,dt,speed));
 if(!why)for(let j=0;j<4&&!why;j++){const a=o.limbs[j].rotation;why=firstInvalid({["končetina "+(j+1)]:a.x+a.y+a.z})}
 if(!why)return false;
 poseHeals++;
 if(!poseCause)poseCause=why+" · "+(surf?"surf":glide?"kluzák":mode||(ground?"chůze":"ve vzduchu"))+" · čas "+(Number.isFinite(t)?t.toFixed(1):t)+" s";
 for(const [q,pos,rot,sc] of poseRest(o)){q.position.copy(pos);q.rotation.copy(rot);q.scale.copy(sc)}
 const r=pose;
 r.stride=r.speed=r.turn=r.land=r.idle=r.effort=r.breath=r.lookYaw=r.lookPitch=r.eyeX=r.eyeY=r.turnRate=0;
 r.limbs.fill(0);r.extra.headX=r.extra.bodyY=r.extra.bodyX=r.extra.bodyZ=0;r.tailSide={x:0,v:0};r.tailBack={x:0,v:0};r.focus=null;r.focusAt=0;
 if(!Number.isFinite(o.rotation.y))o.rotation.y=0;
 r.facing=o.rotation.y;if(!Number.isFinite(duck))duck=0;mood.reset();
 if(o.eyes)faceUpdate(o);
 return true;
}
function heroMotion(dt,speed){
 poseRest(player);
 if(!Number.isFinite(dt)||!Number.isFinite(speed)){poseGuard(player,dt,speed);dt=Number.isFinite(dt)?dt:0;speed=Number.isFinite(speed)?speed:0}
 const o=player,b=o.body,r=pose,k=1-Math.exp(-dt*13);
 const waterMove=surf||P.y<0, swimming=!surf&&P.y<0;
 r.speed+=(min(11,speed)-r.speed)*k;
 r.stride+=dt*(5+.96*r.speed);
 const delta=o.rotation.y-r.facing;
 r.facing=o.rotation.y;
 r.turnRate=dt>0?Math.atan2(sin(delta),cos(delta))/dt:0;
 r.turn+=(clamp(Math.atan2(sin(delta),cos(delta))*3.5,-.35,.35)-r.turn)*k;
 r.land*=Math.exp(-dt*13);
 // 4.9.2: přídavky z oživení a emocí (pohled, poskok, záklon, váha) se před vyhlazením základní pózy odečtou.
 // Dřív zůstávaly v póze a každý snímek se přičetly znovu – hlava se pak sklopila několikanásobně víc, než měla
 // (tím víc, čím vyšší snímková frekvence).
 const ex=r.extra;
 o.head.rotation.x-=ex.headX;b.position.y-=ex.bodyY;b.rotation.x-=ex.bodyX;b.rotation.z-=ex.bodyZ;
 ex.headX=ex.bodyY=ex.bodyX=ex.bodyZ=0;
 const prevY=b.position.y,prevX=b.rotation.x,head=o.head.rotation.y;
 for(let j=0;j<4;j++){const a=o.limbs[j].rotation;r.limbs[j*2]=a.x;r.limbs[j*2+1]=a.z}
 animate(o,t,r.speed,glide?"hang":waterMove?"":t<until?act:mode||(!ground?"jump":""),r.stride);
 const crawl=sin(t*5.2);
 for(let j=0;j<4;j++){
  const a=o.limbs[j].rotation,side=j<2?1:-1;
  if(waterMove){
    if(j%2===0){
     a.x=swimming?-1.42+1.23*side*crawl:-.79+side*.84*crawl;
     a.z=side*(swimming?-.95-.62*side*cos(t*5.2):-.91-.34*cos(t*5.2));
    }else a.x=swimming?.68+side*.41*crawl:.28*side;
  }
  a.x=r.limbs[j*2]+(a.x-r.limbs[j*2])*k;
  a.z=r.limbs[j*2+1]+(a.z-r.limbs[j*2+1])*k;
 }
 const stretch=1+(!ground&&!mode&&!glide?clamp(vy*.012,0,.14):.013*sin(t*3))-r.land;
 b.position.y=prevY+(b.position.y*stretch-prevY)*k;
 b.rotation.x=prevX+((swimming?.91:surf?.2+.075*crawl:glide?.15:b.rotation.x)-prevX)*k;
 b.rotation.z+=(-r.turn+(surf?.11*crawl:0)-b.rotation.z)*k;
 o.head.rotation.y=head+(o.head.rotation.y-head)*k;
 o.head.rotation.x+=((swimming?-.58:0)-o.head.rotation.x)*k;
 heroAlive(o,dt,swimming||glide||duck>0||(t<until&&act==="wave"));
 if(t<until&&act==="wave")o.head.rotation.z=.27;
 crouchPose(o);
 poseGuard(o,dt,speed);
}

// Story screens run in the ordinary pause state. The duel uses its own clock.
const chronicle = (() => {
  const cast = [
    [
      "Šero",
      "Krkavec bez hvězd",
      "#b285ff",
      "#562375",
      "„Když přinesu noc, zavřete okenice. Dnes se konečně podíváte nahoru.“",
      "V druhé půli se světla přesouvají. Sleduj, kam dopadnou.",
    ],
    [
      "Uhlík",
      "Beran z kráteru",
      "#ff8c4a",
      "#ac3231",
      "„Sopka se probudila dřív než slunce. Ukaž, že poznáš jiskru mezi uhlíky.“",
      "Po každém zážehu přiletí dvě trnité koule. Uhni do volné dráhy.",
    ],
    [
      "Jinovatka",
      "Rys z ledovce",
      "#8feaff",
      "#345cca",
      "„Ve sněhu zmizely všechny stopy až na jednu. Zkus se jí držet, i když se led pohne.“",
      "Světla kloužou do vedlejší dráhy. Počkej, až zabrzdí.",
    ],
    [
      "Poupě",
      "Liška ze sadu",
      "#ffb5ce",
      "#ad365f",
      "„Květiny zůstaly zavřené. Když jedna rozkvete, zůstane ještě chvíli na místě.“",
      "Chytej světla ve dvojicích. Druhé padá na stejné místo.",
    ],
    [
      "Rezák",
      "Lev z průsmyku",
      "#ffce68",
      "#b3421a",
      "„Skály mi vracejí ozvěnou cizí hlas. Poslouchej, jak přeskočí z jedné stěny na druhou.“",
      "Světla létají z kraje na kraj. Použij dvě stisknutí nebo vyber dráhu přímo.",
    ],
    [
      "Perla",
      "Želva z laguny",
      "#7df8da",
      "#007e86",
      "„Proud mi přinesl černé pero. Zpátky ti ho dám, když rozsvítíš hladinu.“",
      "Na hladinu dopadá vždy jedno slunce. Postav se pod něj a vyhni se trnům.",
    ],
    [
      "Klobouček",
      "Žabák z podhoubí",
      "#beed65",
      "#427625",
      "„Houby teď svítí i v poledne. Pozor, tady všechno skáče!“",
      "Sleduj odraz. V polovině pádu slunce poskočí stranou.",
    ],
    [
      "Skarab",
      "Brouk ze skla",
      "#ffe080",
      "#af6020",
      "„Písek mi zasypal sluneční hodiny. Stihneš chytit poslední paprsky?“",
      "Každé chycené slunce urychlí další vlnu.",
    ],
    [
      "Třpytka",
      "Sova z křišťálu",
      "#deb7ff",
      "#7449c8",
      "„V každém střepu vidím jinou oblohu. Jen jeden odraz ukazuje pravdu.“",
      "Střídají se trny a světla. Někdy je nejlepší volbou prázdná dráha.",
    ],
  ];
  const tales = [
    [],
    [
      "Zvon pod kráterem",
      "Pod kráterem visí zvon, který ohlašuje ráno. Uhlík do něj celé hodiny tluče rohy. Ze zvonu ale padají jen saze.",
      "Uhlík zvedá rohy. Ze zvonu vypadlo ohořelé pero a hora se znovu rozezněla.",
    ],
    [
      "Stopy ve vánici",
      "Mláďata rysa šla po odlesku majáku a zatoulala se ve sněhu. Jinovatka hlídá jejich poslední stopy.",
      "V ledu se rozsvítila cestička. Dvě klubka srsti už se tisknou Jinovatce k tlapám.",
    ],
    [
      "Sad, který zaspal",
      "Zítra mají přiletět včely. Poupě zatím nedokázala otevřít ani jediný květ a sklenice pro první med zejí prázdnotou.",
      "Poupě má čenich žlutý od pylu. První květ se otevřel a v něm vězí černé pero.",
    ],
    [
      "Hlas za skálou",
      "Místo odpovědi svého bratra slyší Rezák z druhé strany kaňonu jen krákání. Má strach sejít do tmy.",
      "Z druhého břehu odpověděl lví řev. Rezák ti na oplátku ukáže, co našel ve skalách.",
    ],
    [
      "Ztracené lodě",
      "Perla čeká na poslední rybáře. V laguně je takové šero, že z lodí není vidět ani bílá pěna na útesech.",
      "Tři odrazy na hladině ukázaly rybářům cestu. Perla ti podává pero, které našla v síti.",
    ],
    [
      "Lucerny pod listím",
      "Klobouček mění klobouky hub v lucerny pro noční poutníky. Bez odpočinku za dne ale houby brzy zhasnou.",
      "Malé houby konečně spí. Klobouček našel pod poslední lucernou vzkaz.",
    ],
    [
      "Hodiny bez stínu",
      "Skarab měří čas podle stínu pyramidy. Bez něj neví, kdy otevřít stavidla, a v oáze už zbývá poslední džbán vody.",
      "Po písku přeběhl stín. Skarab otevřel stavidla a voda vyplavila vzkaz.",
    ],
    [
      "Křídlo v zrcadle",
      "Křišťálové zrcadlo střeží vzpomínky ostrova. Po zmizení koruny se rozbilo. Třpytka hledá poslední střep.",
      "Třpytka zasadila střep do zrcadla. Z hlubin křišťálu se vynořila vzpomínka na Šera.",
    ],
  ];

  const clues = [
    "Na černém peru se třpytí sůl. Šero přiletěl od moře, kde se v noci ztratila rybářská loď.",
    "Loď se domů dostala podle hlasu krkavce. Nad přístavem totiž zmizela Severka.",
    "Děda Banán si vzpomněl na slavnost, kdy poprvé rozsvítili všech osm majáků najednou.",
    "Od té noci už nikdo neviděl hvězdy. Světla majáků mířila vzhůru a zářila až do rána.",
    "Šero býval nočním strážcem. Cestu mezi útesy se naučil číst na obloze ještě jako mládě.",
    "U každého majáku našli vzkaz vyrytý zobákem. „Sklopte světla k vlnám.“ Nikdo si ho nevšiml.",
    "Šero schoval korunu, aby se hvězdy vrátily. Jenže pečeti se rozletěly a s nimi zmizela i cesta ke svítání.",
    "V osmi perech je nákres nové lucerny. Světlo dolů pro lodě, tma nahoře pro hvězdy. Teď o tom přesvědč Šera ve vesnici.",
  ];
  const ids = [5, 6, 7, 8, 1, 2, 3, 4];
  const count = (i) => realms[i].stones.filter((s) => p.seals[s.index]).length;
  const allies = () => p.guardians.filter(Boolean).length;
  const stars = () => p.stars.filter(Boolean).length;
  const ready = (i) => (i ? count(i) === 3 : allies() === 8);
  let returnToPause = false,
    battle = null,
    pending = 0;
  function validate(data, s, bad, flags) {
    s.guardians = flags("strážci", data.guardians ?? [], 8);
    s.stars = flags("hvězdy", data.stars ?? [], 8);
    if (data.crowned !== undefined && typeof data.crowned !== "boolean")
      bad("koruna");
    s.crowned = data.crowned === true;
    for (let j = 0; j < 8; j++) {
      if (s.guardians[j] && !s.seals.slice(j * 3, j * 3 + 3).every(Boolean))
        bad("strážci");
      if (s.stars[j] && !s.crowned) bad("hvězdy");
    }
    if (s.crowned && !s.guardians.every(Boolean)) bad("koruna");
  }
  function reset() {
    p.guardians ??= Array(8).fill(false);
    p.stars ??= Array(8).fill(false);
    p.crowned ??= false;
    pending = 0;
    battle = null;
    returnToPause = false;
  }
  function createCrown(star) {
    const band = new T.Group();
    band.position.set(0,.53,0);
    const color=star?0x50faff:0xffcb24;
    mesh(band, rod, color, 0, 0, 0, 0.48, 0.15, 0.46);
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      mesh(
        band,
        cone,
        color,
        0.4 * sin(a),
        0.16,
        0.39 * cos(a),
        0.116,
        j % 2 ? 0.28 : 0.49,
        0.114,
      );
    }
    poly(band, 0xff653f, 0, 0.05, 0.465, 0.085, 0.118, 0.048);
    poly(band, 0xff653f, 0, 0.05, -0.465, 0.085, 0.118, 0.048);
    packParts(band,star?"starDiadem":"sunDiadem").castShadow=true;
    return band;
  }
  const crowns=[createCrown(false),createCrown(true)];
  function regalia(){
    if(!player||!p.crowned)return;
    if(player.diadem)player.head.remove(player.diadem);
    player.diadem=crowns[+(stars()===8)];
    player.head.add(player.diadem);
    outfitVisibility();
  }
  function target() {
    if (p.crowned) return ids.find((i) => !p.stars[i - 1]) ?? 0;
    if (allies() === 8) return 0;
    const d = p.destination;
    return (
      ids.find((i) => ready(i) && !p.guardians[i - 1]) ??
      (d && !p.guardians[d - 1] ? d : ids.find((i) => !p.guardians[i - 1]))
    );
  }
  const atHome = () => dist(P, realms[0].spawn) < 9;
  function goal(i) {
    if (p.crowned)
      return stars() === 8
        ? "Všech osm hvězd září"
        : "Hvězdné zkoušky · " + stars() + "/8";
    if (!i) return atHome() ? "Vyzvi Šera ve vesnici" : "Vrať se do vesnice";
    if (ready(i)) return "Vyzvi strážce · " + cast[i][0];
    if (i === 5 && !p.seals.some(Boolean) && region(P.x, P.z).id === 0)
      return "Zamiř k moři · najdi první pečeť";
    return "Najdi " + (count(i) + 1) + ". pečeť · " + realms[i].name;
  }
  function hud() {
    const o = $("objective");
    o.hidden = free;
    if (free) return;
    const name = side.pointer()?(p.side.track>=0?"Opičí stezka · projdi brány":"Výzva · "+(side.pointer().name||"sleduj šipku")):goal(target()),
      hint = matchMedia("(pointer:coarse)").matches ? "Deník" : "B · Deník";
    const text = name + "　" + hint;
    if (o.dataset.text !== text) {
      o.innerHTML = "<span>" + name + "</span><b>" + hint + "</b>";
      o.dataset.text = text;
    }
    if (
      !p.crowned &&
      allies() === 8 &&
      atHome() &&
      !mode &&
      dist(npcs[0], P) >= 3
    )
      hintBox.textContent =
        (lastGamepad.length
          ? "X"
          : matchMedia("(pointer:coarse)").matches
            ? "Akce"
            : "E") + " • vyzvat Šera";
  }
  function finalAction() {
    if (
      !free &&
      !mode &&
      !p.crowned &&
      allies() === 8 &&
      atHome() &&
      dist(npcs[0], P) >= 3
    ) {
      challenge(0);
      return true;
    }
    return false;
  }
  function acquired(a, done) {
    if (free) return;
    if (done) {
      pending = a.id;
      return;
    }
    const s = cast[a.id];
    if (count(a.id) === 1)
      msg(s[0] + " · 1/3 · " + tales[a.id][0] + " · příběh v deníku", 3.7);
    else msg(s[0] + " · 2/3 · Nad poslední pečetí hledej masku.", 3.7);
  }
  function advance() {
    if (!cinema && pending && state === "play") {
      const i = pending;
      pending = 0;
      challenge(i, true);
    }
  }
  function visible() {
    return !$("panel").hidden && !!$("saga");
  }
  function screen(kind, content) {
    if (!visible()) returnToPause = state === "pause";
    page(
      "Průvodce",
      '<section id="saga" class="' +
        kind +
        '" role="region" aria-label="Ukradený úsvit">' +
        content +
        "</section>",
    );
    $("saga").querySelector("[data-first]")?.focus({ preventScroll: true });
  }
  function exit(resume = true) {
    battle = null;
    if (resume) {
      play();
      hud();
    } else page("Pauza");
  }
  function button(label, fn, primary = false, attrs = "") {
    return (
      "<button " +
      attrs +
      ' class="' +
      (primary ? "primary" : "") +
      '" data-action="chronicle.' +
      fn +
      '">' +
      label +
      "</button>"
    );
  }
  const back = () => button("Zpět do hry", "exit", false, 'id="sagaBack"');
  const tag = (text) => '<div class="chapter">' + text + "</div>";
  function intro() {
    screen(
      "film",
      landscape(false) +
        '<div class="script">' +
        tag("OPIČÍ OSTROV　 /　 KAPITOLA I") +
        "<h2>Ukradený<br><em>úsvit</em></h2><p>Ráno se na obloze objevil krkavec Šero. V zobáku měl sluneční korunu. Pak se ozvalo prasknutí a zlaté pečeti se rozletěly přes moře.</p>" +
        "<p><strong>Získej 24 pečetí, spoj osm strážců a přiveď slunce zpátky.</strong></p>" +
        '<div class="commands">' +
        button(
          "Vyrazit do laguny",
          "depart",
          true,
          'id="depart" data-first',
        ) +
        button("Přeskočit", "exit") +
        "</div><small>Jdi za šipkou k moři. Surf se zapne sám.</small></div>",
    );
  }
  function depart() {
    p.destination = 5;
    exit();
    faceGoal();
    msg("Jdi za šipkou k první pečeti. Na moři se zapne surf.", 5);
  }
  function faceGoal() {
    const q = locate();
    yaw = Math.atan2(P.x - q.x, P.z - q.z);
    pitch = views[view][2];
    player.rotation.y = PI + yaw;
    camera(true);
    hud();
  }

  function navigate(i) {
    side.travelReset();p.side.goal=-1;
    p.destination = i;
    exit();
    faceGoal();
    msg("Sleduj šipku · " + locate().name, 3);
  }
  // 4.8.3: co dělat, kam jít a proč – jedním pohledem nahoře v deníku
  function now() {
    const i = target(), s = side.pointer(), q = navGoal();
    const what = s ? (p.side.track >= 0 ? "Opičí stezka · projdi brány" : "Výzva · " + (s.name || "sleduj šipku")) : goal(i);
    const where = q ? directionText(dist(P, q), bearingTo(P.x, P.z, q.x, q.z)) + (q.name ? " · " + q.name : "") : "";
    const why = whyText({ crowned: p.crowned, stars: stars(), allies: allies(), isFinal: !i, ready: !!i && ready(i), seals: i ? count(i) : 0, sideActive: !!s });
    return { what, where, why };
  }
  function book(i = target()) {
    if (free) return;
    tutorialJournal++;
    battle = null;
    const step = now();
    const wins = allies(),
      isStar = p.crowned,
      finished = i ? p.guardians[i - 1] : p.crowned;
    const slot = cast[i];
    let task,
      cta = "",
      info = "";
    if (!i) {
      task = p.crowned
        ? "Slunce se vrátilo"
        : wins < 8
          ? "Shromáždi osm strážců"
          : atHome()
            ? "Šero čeká ve vesnici"
            : "Vrať se do Opičí vesnice";
      info = p.crowned
        ? "Na každém ostrově tě čeká těžší zkouška bez jediné chyby. Získej osm hvězd a tvá koruna zazáří tyrkysově."
        : wins < 8
          ? "Sesbírej na každém ostrově tři pečeti a získej jeho strážce na svou stranu. Při osmém vítězství se Šero ukáže ve vesnici."
          : clues[7];
      cta =
        !p.crowned && wins === 8
          ? atHome()
            ? button("Vyzvat Šera", "challenge:0", true)
            : button("Zpět do vesnice", "village", true)
          : button(
              p.crowned ? "Přehrát korunovaci" : "Aktuální cíl",
              p.crowned ? "ending" : "book",
              true,
            );
    } else {
      task = isStar
        ? p.stars[i - 1]
          ? "Hvězda získána"
          : "Hvězdná zkouška"
        : finished
          ? "Strážce je tvůj spojenec"
          : ready(i)
            ? "Strážce tě vyzývá"
            : "Najdi všechny tři pečeti";
      info = !ready(i)
        ? realms[i].description +
          " Vyber Navigovat a následuj šipku. Pečeť sebereš, když se k ní přiblížíš."
        : isStar
          ? slot[5] + " Vyhni se všem trnům a chyť každé slunce."
          : finished
            ? boons[i]
            : slot[4];
      if (!ready(i)) cta = button("Navigovat", "navigate:" + i, true);
      else {
        if (!finished || isStar)
          cta = button(
            isStar ? "Zkusit hvězdnou zkoušku" : "Vyzvat strážce",
            "challenge:" + i,
            true,
          );
        else cta = button("Další cíl", "book", true);
        cta += button("Cestovat", "visit:" + i);
      }
    }
    const list = [...ids, 0]
      .map((j) => {
        const mark = j
          ? p.stars[j - 1]
            ? "★"
            : p.guardians[j - 1]
              ? "✓"
              : count(j) + "/3"
          : p.crowned
            ? "✓"
            : wins + "/8";
        return (
          '<button class="isle" aria-pressed="' +
          (i === j) +
          '" data-action="chronicle.book:' +
          j +
          '">' +
          portrait(j) +
          "<span>" +
          (j ? realms[j].name : "Šero · finále") +
          "</span><b>" +
          mark +
          "</b></button>"
        );
      })
      .join("");
    const history = wins
      ? '<details id="clues"><summary>Stopy v černém peří · ' +
        wins +
        "/8</summary><ol>" +
        clues
          .slice(0, wins)
          .map((c) => "<li>" + c + "</li>")
          .join("") +
        "</ol></details>"
      : "";
    const story = i
      ? "<details><summary>" +
        tales[i][0] +
        "</summary><p>" +
        tales[i][1] +
        "</p>" +
        (finished ? "<p>" + tales[i][2] + "</p>" : "") +
        "</details>"
      : "";
    const tasksList =
      "<details><summary>Úkoly ve vesnici · " +
      p.q.filter((v) => v === 2).length +
      "/5</summary>" +
      tasks
        .map(
          (v, k) =>
            "<p>" +
            names[k] +
            " · " +
            (p.q[k] === 2
              ? "✓ Hotovo"
              : p.q[k] === 1
                ? v
                : "Promluv si s postavou") +
            "</p>",
        )
        .join("") +
      "</details>";
    screen(
      "journal",
      '<div class="pages"><header><h2>Deník výpravy</h2>' +
        button(
          (returnToPause && visible()) || (!visible() && state === "pause")
            ? "Zpět do pauzy"
            : "Zpět do hry",
          "closeBook",
          false,
          'id="closeBook"',
        ) +
        "</header>" +
        '<div class="tally"><span>◆ ' +
        p.seals.filter(Boolean).length +
        "/24 pečetí</span><span>✦ " +
        wins +
        "/8 strážců</span>" +
        (p.crowned ? "<span>★ " + stars() + "/8 hvězd</span>" : "") +
        "</div>" +
        '<div class="now" role="status"><b>Teď</b><span>' + step.what + "</span>" +
        (step.where ? "<b>Kam</b><span>" + step.where + "</span>" : "") +
        "<b>Proč</b><span>" + step.why + "</span></div>" +
        '<div class="spread"><div class="pick">' +
        list +
        '</div><div class="entry"><div class="face" style="--shine:' +
        slot[2] +
        '">' +
        portrait(i) +
        "</div>" +
        tag(i ? realms[i].name : "Opičí ostrov") +
        "<h3>" +
        slot[0] +
        '</h3><div class="epithet">' +
        slot[1] +
        "</div><strong>" +
        task +
        "</strong><p>" +
        info +
        '</p><div class="commands">' +
        cta +
        "</div>" +
        story +
        history +
        btn("Výzvy a mapy pokladů","extras")+
        tasksList +
        "</div></div></div>",
    );
  }
  function closeBook() {
    exit(!returnToPause);
  }
  function visit(i) {
    travel(i);
  }
  function village() {
    travel(0);
    msg("Šero čeká tady. Zvol Akce nebo otevři deník.", 4);
  }
  function challenge(i, automatic = false) {
    if (
      free ||
      !ready(i) ||
      (!i && (!atHome() || p.crowned)) ||
      (i && p.guardians[i - 1] && !p.crowned)
    )
      return book(i);
    battle = null;
    const s = cast[i];
    screen(
      "film duelBrief",
      landscape(false, i) +
        '<div class="script">' +
        tag(
          (p.crowned
            ? "Hvězdná zkouška"
            : i
              ? realms[i].name
              : "Poslední souboj") +
            "　 /　" +
            s[1],
        ) +
        "<h2>" +
        s[0] +
        "</h2><p>" +
        s[4] +
        "</p>" +
        (automatic
          ? '<div class="prize">◆ 3/3 · Rychlá cesta odemčena<br>' +
            boons[i] +
            "</div>"
          : "") +
        "<p><strong>" +
        s[5] +
        '</strong></p><p class="rules">Chytej zlatá slunce v řadě pro kombo až ×5. Červeným trnům uhni. ' +
        (p.crowned ? "Chyť vše bez chyby." : "Tři zásahy trnem ukončí pokus.") +
        "</p>" +
        '<div class="commands">' +
        button(
          "Začít souboj",
          "fight:" + i,
          true,
          'data-first id="fight"',
        ) +
        button("Později", "exit") +
        "</div><small>Šipky ← →, A / D nebo klepni na dráhu. Souboj najdeš i v deníku.</small></div>",
    );
  }
  function ending() {
    screen(
      "film dawn",
      landscape(true) +
        '<div class="script">' +
        tag("KORUNOVACE　 /　 24 PEČETÍ · 8 STRÁŽCŮ") +
        "<h2>Vládce<br><em>souostroví</em></h2><p>Šero ti pokládá korunu na hlavu. Společně obrátíte světla majáků k moři. Lodě najdou přístav a poprvé po letech se nad vesnicí ukáže Severka.</p>" +
        "<p><strong>„Ráno patří tobě,“ zašeptá Šero. „A já pohlídám noc.“</strong></p>" +
        '<div class="commands">' +
        button("Hvězdné zkoušky", "book", true, "data-first") +
        back() +
        "</div><small>Po korunovaci můžeš dál hrát a získat osm hvězd.</small></div>",
    );
  }
  function harbour() {
    screen(
      "film dawn",
      landscape(false) +
        '<div class="script">' +
        tag("SKLOPENÁ SVĚTLA　 /　 8 MAJÁKŮ") +
        "<h2>Světla<br><em>k vlnám</em></h2><p>Osm paprsků se sklonilo k moři. Z tmy za útesy se vynořila plachta a po ní druhá. První loď po letech našla přístav sama, bez krkavčího hlasu.</p>" +
        "<p><strong>„Podívej,“ řekne Šero a ukáže křídlem nad vesnici. Na nebi svítí Severka.</strong></p>" +
        '<div class="commands">' +
        back() +
        "</div><small>Loď kotví u domovského ostrova. Severku uvidíš každou noc. V Šatníku přibyla čepice strážce majáku.</small></div>",
    );
  }
  // Artwork uses only deterministic coordinates, without touching the world's seed.
  function mirror(half) {
    return half + '<g transform="scale(-1 1)">' + half + "</g>";
  }
  function art(body, box = "-120 -113 240 226", cls = "") {
    return (
      '<svg class="' +
      cls +
      '" viewBox="' +
      box +
      '" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' +
      body +
      "</svg>"
    );
  }
  function portrait(i) {
    const [, , light, dark] = cast[i];
    const crest = [
      "M0 -63L34 -106 40 -68 83 -92 67 -42 100 -32 63 18 42 -37Z",
      "M35 -49Q112 -108 111 -11Q106 46 69 36L64 10Q102 27 91 -21Q78 -49 50 -11Z",
      "M9 -45L81 -86 69 -18 95 -5 76 9 89 26 47 51Z",
      "M14 -35L83 -103 75 -33 90 -10 36 42Z",
      "M0 -79L28 -70 60 -83 60 -60 92 -58 86 -35 109 -11 86 6 98 33 65 34 68 64 42 57 25 86 0 70Z",
      "M18 -38Q38 -90 81 -57L71 -29 102 -4 73 35 44 24Z",
      "M13 -50Q56 -104 80 -46L74 10 101 38 60 48Z",
      "M3 -49L12 -85 35 -103 26 -68 58 -83 48 -36 84 -61 77 -1Z",
      "M0 -59L98 -87 78 -46 101 -39 62 8 81 12 26 64Z",
    ][i];
    const snouts = [
      '<path fill="#ffb535" d="M-24 13L0 -4 24 13 0 74Z"/><path fill="#ffed89" d="M0 -4L0 74 -24 13Z"/><path fill="#ae4b29" d="M0 22L24 13 0 74Z"/>',
      '<path fill="#ffce91" d="M-32 19L0 3 32 19 24 52 0 65 -24 52Z"/><path fill="#3b1936" d="M-19 31L0 34 19 31 0 49Z"/>',
      ...[2, 3, 4].map(
        () =>
          '<path fill="#fff1bc" d="M-42 32L0 6 42 32 14 56 0 52 -14 56Z"/><path fill="#301836" d="M-18 17L0 12 18 17 0 34Z"/>',
      ),
      '<path fill="#a5ffd5" d="M-54 21Q0 9 54 21L31 50 0 57 -31 50Z"/><path fill="#103b46" d="M-34 25Q0 41 34 25Q0 56 -34 25"/>',
      '<path fill="#eff994" d="M-69 19Q0 35 69 19Q0 94 -69 19"/><path fill="#203233" d="M-53 26Q0 38 53 26Q0 70 -53 26"/>',
      '<path fill="#ffdf72" d="M-45 21L-9 16 -14 45 0 66 -32 52ZM45 21L9 16 14 45 0 66 32 52Z"/>',
      '<path fill="#fcbb45" d="M-18 13L0 -1 18 13 0 47Z"/>',
    ][i];
    const face =
      mirror(
        '<path fill="' +
          light +
          '" stroke="#17142e" stroke-width="5" stroke-linejoin="round" d="' +
          crest +
          '"/>',
      ) +
      '<path fill="' +
      dark +
      '" stroke="#17142e" stroke-width="6" d="M0 -74L57 -54 77 9 45 53 0 82 -45 53 -77 9 -57 -54Z"/>' +
      '<path fill="#151530" opacity=".35" d="M0 -74L57 -54 77 9 45 53 0 82Z"/>' +
      mirror(
        '<path fill="' +
          light +
          '" d="M5 -26L61 -52 68 -19 43 23 14 14Z"/><path fill="#181535" d="M1 -10L79 -39 57 12 23 23 3 13Z"/>' +
          (i === 6 || i === 8
            ? '<circle cx="36" cy="-5" r="22" fill="#fffdd5"/><circle cx="33" cy="-5" r="12" fill="#1a1832"/>'
            : '<path fill="' +
              (i ? "#fffed5" : "#ff663d") +
              '" d="M12 0L59 -19Q46 18 12 0Z"/><path fill="#ffdf45" d="M26 -2L51 -13 38 0Z"/>') +
          '<path fill="' +
          light +
          '" d="M31 30L67 14 56 33 27 44Z"/>',
      ) +
      snouts +
      '<path fill="#ffbb27" d="M0 -70L17 -45 0 -18 -17 -45Z"/><path fill="#fff7b1" d="M0 -64L0 -26 -12 -45Z"/>';
    return art(face, undefined, "mask");
  }
  function wings() {
    let feathers = "";
    for (let n = 0; n < 6; n++)
      feathers +=
        '<path transform="rotate(' +
        (-11 + n * 11) +
        ' 45 20)" fill="' +
        (n % 2 ? "#312652" : "#231f42") +
        '" stroke="#121329" stroke-width="3" d="M35 32Q158 -18 251 -103Q229 -9 95 39L40 55Z"/>';
    return art(
      mirror(
        feathers +
          '<path fill="#101631" d="M31 -12L159 -39 205 -46 165 -8 188 -9 148 14 163 16 110 44 89 82 44 52Z"/><path fill="#5c497b" d="M49 8L164 -24 107 3 126 2 65 26Z"/><path fill="#efab4b" d="M88 -7L176 -34 119 -11 103 7Z"/>',
      ),
      "-275 -174 550 348",
      "wingspan",
    );
  }
  function hero(crown = false) {
    return art(
      '<ellipse cy="78" rx="60" ry="12" fill="#120b28" opacity=".4"/><path fill="#6c2d20" stroke="#35132a" stroke-width="4" d="M-29 65L-24 7 24 7 29 65Z"/>' +
        mirror(
          '<ellipse cx="22" cy="69" rx="21" ry="12" fill="#ffb678" stroke="#381d29" stroke-width="5"/><circle cx="71" cy="-13" r="32" fill="#994120" stroke="#3a1927" stroke-width="5"/><circle cx="73" cy="-12" r="18" fill="#f98661"/>',
        ) +
        '<path fill="#f53b35" d="M28 34Q70 27 103 56L72 51 84 66 13 43 -28 42 -36 25Z"/><path fill="#9e4220" stroke="#3a1927" stroke-width="5" d="M-68 1Q-83 -59 -22 -74L-28 -90 -3 -79 3 -99 26 -73Q80 -57 68 1Q58 47 0 47Q-58 47 -68 1Z"/>' +
        '<path fill="#ffcc90" d="M0 -32Q-55 -76 -56 -6Q-56 39 0 40Q56 39 56 -6Q55 -76 0 -32Z"/>' +
        mirror(
          '<ellipse cx="26" cy="-7" rx="10" ry="14" fill="#31172c"/><circle cx="23" cy="-13" r="4" fill="white"/><ellipse cx="44" cy="8" rx="8" ry="4" fill="#f6895d"/>',
        ) +
        '<path fill="#3c1528" d="M-19 15Q0 21 19 15Q0 44 -19 15"/>' +
        (crown
          ? '<path stroke="#672731" stroke-width="4" fill="#ffbf13" d="M-41 -56L-51 -95 -21 -79 0 -109 21 -79 51 -95 41 -56Z"/><path fill="#fff1a2" d="M-40 -69H40V-60H-40Z"/><path fill="#10b6bc" d="M0 -90L11 -77 0 -63 -11 -77Z"/>'
          : ""),
      undefined,
      "heroIcon",
    );
  }
  function landscape(day = false, id = 0) {
    let rays = "",
      dots = "",
      waves = "",
      palms = "";
    for (let i = 0; i < 24; i++)
      rays +=
        '<path transform="rotate(' +
        i * 15 +
        ')" d="M-8 -108L-50 -480 50 -480 8 -108Z"/>';
    for (let i = 0; i < 73; i++)
      dots +=
        '<circle cx="' +
        ((i * 347) % 1000) +
        '" cy="' +
        ((i * 171) % 389) +
        '" r="' +
        (1 + (i % 3) * 0.56) +
        '"/>';
    for (let n = 0; n < 28; n++)
      waves +=
        '<path d="M' +
        (457 + sin(n * 3.4) * 62 - n * 3) +
        " " +
        (428 + n * 8) +
        "h" +
        (40 + n * 6 + 43 * cos(n)) +
        '" stroke-width="' +
        (2 + (n % 5)) +
        '"/>';
    for (const [x, y, s] of [
      [85, 524, 1.3],
      [173, 525, 0.6],
      [857, 518, 0.7],
      [945, 516, 1.5],
    ]) {
      const flip = x > 500 ? -1 : 1;
      palms +=
        '<g transform="translate(' +
        x +
        " " +
        y +
        ") scale(" +
        s * flip +
        " " +
        s +
        ')"><path d="M-10 0Q-16 -96 25 -141Q-6 -86 11 0Z"/><g transform="translate(24 -138)">';
      for (let i = 0; i < 7; i++)
        palms +=
          '<path transform="rotate(' +
          (i * 40 - 213) +
          ')" d="M0 0Q29 -38 85 10L45 -1 48 -10 38 -2 24 -7 17 -13 18 -6Z"/>';
      palms += "</g></g>";
    }
    const g = art(
      '<defs><linearGradient id="evening" x2="0" y2="1"><stop stop-color="' +
        (day ? "#08687f" : "#101536") +
        '"/><stop offset=".41" stop-color="' +
        (day ? "#45c7c0" : id ? cast[id][3] : "#754177") +
        '"/><stop offset=".68" stop-color="#ff9952"/><stop offset="1" stop-color="#ffc84b"/></linearGradient><linearGradient id="ocean" x2="0" y2="1"><stop stop-color="#3795a1"/><stop offset="1" stop-color="#081731"/></linearGradient></defs>' +
        '<path fill="url(#evening)" d="M0 0h1000v690H0Z"/><g transform="translate(500 264)"><g class="rays" fill="#ffe986" opacity=".13">' +
        rays +
        '</g><circle r="207" fill="#ffad46" opacity=".13"/><circle r="177" fill="none" stroke="#ffed9d" stroke-width="2" opacity=".7"/><circle r="157" fill="#fff099"/>' +
        (day ? "" : '<circle class="eclipse" r="142" fill="#241938"/>') +
        '</g><g class="twinkle" fill="#fff8b6">' +
        dots +
        "</g>" +
        '<path fill="#773d65" opacity=".7" d="M0 420V254L192 336 241 282 347 390 381 366 425 408 580 410 688 301 710 316 733 287 890 396 1000 317V430Z"/>' +
        '<path fill="url(#ocean)" d="M0 422h1000v288H0Z"/><g stroke="#ffe897" opacity=".63">' +
        waves +
        "</g>" +
        '<g fill="#153354"><path d="M0 310L166 380 205 354 316 421 423 440H0ZM1000 338L754 382 658 436H1000Z"/></g><g fill="#081c33">' +
        palms +
        '<path d="M0 400L178 498 284 520 422 693H0ZM1000 401L910 476 724 521 625 690H1000Z"/></g>' +
        '<path fill="#071127" d="M0 507Q363 644 507 590L581 583 1000 493V700H0Z"/>',
      "0 0 1000 690",
      "scenery",
    );
    return (
      '<div class="vista">' +
      g +
      '<div class="totem">' +
      (day ? hero(true) : (id === 0 ? wings() : "") + portrait(id)) +
      "</div>" +
      (day ? "" : '<div class="watch">' + hero() + "</div>") +
      "</div>"
    );
  }
  const sunIcon = art(
    '<path fill="#ffb31e" stroke="#fff094" stroke-width="5" d="M0 -95L22 -56 66 -68 56 -23 95 0 56 23 66 68 22 56 0 95 -22 56 -66 68 -56 23 -95 0 -56 -23 -66 -68 -22 -56Z"/><circle r="46" fill="#ffffaf"/><path fill="#ffb41f" d="M0 -37L23 0 0 37 -23 0Z"/>',
  );
  const thornIcon = art(
    '<path fill="#411939" stroke="#ff615c" stroke-width="9" stroke-linejoin="round" d="M0 -91L27 -49 76 -60 59 -12 96 24 48 36 42 88 0 60 -42 88 -48 36 -96 24 -59 -12 -76 -60 -27 -49Z"/><path stroke="#ff968a" stroke-width="16" stroke-linecap="round" d="M-23 -22L23 22M23 -22L-23 22"/>',
  );
  const sequences = [
    [1, 2, -1, 0, 1, -1, 0, 2, 1],
    [1, -1, 0, -1, 2, -1, 1],
    [0, 2, 1, 2, 0, 1],
    [0, 0, 2, 2, 1, 1],
    [2, 0, 2, 0, 2, 0],
    [1, 0, 2, 1, 2, 0],
    [2, 1, 0, 1, 2, 0],
    [1, 0, 2, 0, 1, 2],
    [0, -1, 1, -1, 2, -1, 1],
  ];
  function wave() {
    const b = battle,
      i = b.id,
      seq = sequences[i],
      n = b.wave;
    const d = seq[n % seq.length];
    const second = !i && phaseOf(0, b.hits, b.need) >= 2; // 5.2.0: druhá fáze finále začíná podle duel.js
    b.safe = d === -1 ? (n + 1 + Math.floor(n / 3)) % 3 : d;
    b.solar = d !== -1;
    b.slide = i === 2 || i === 6 || second || (b.hard && n % 3 === 2);
    b.jump = i === 6;
    b.time = 0;
    b.duration =
      (b.hard ? 1.12 : i === 5 ? 1.95 : second ? 1.2 : 1.55) -
      (i === 7 ? 0.11 * b.hits : 0);
    const progression=b.hard?.08:i===0?.12:i===5?0:allies()*.026;
    b.duration=max(b.hard?.74:i===5?1.55:.86,b.duration-progression-.032*b.hits);
    b.lanes = [0, 1, 2].map((j) =>
      j === b.safe
        ? b.solar
          ? "light"
          : "empty"
        : !b.hard && i === 5 && j === (b.safe + 1) % 3
          ? "empty"
          : "thorn",
    );
    // 5.2.0: fáze a podpis strážce
    const phase = phaseOf(i, b.hits, b.need),
      sign = signFor(i, phase, n),
      newPhase = phase > b.phase;
    b.phase = phase;
    const tide = surgeFor(n, sign === "tide");
    b.surge=tide.surge;b.air=0;b.leapt=false;
    if(b.surge){
      b.safe=tide.safe;b.solar=b.slide=b.jump=false;
      for(let j=0;j<3;j++)b.lanes[j]=j===b.safe?"empty":"thorn";
    }
    b.view = applySign({ sign, wave: n, surge: b.surge, lanes: b.lanes, safe: b.safe, solar: b.solar, slide: b.slide, jump: b.jump,
      prevLanes: b.prevLanes, lane: b.lane, failed: b.failed });
    b.lanes = b.view.lanes; b.safe = b.view.safe;
    $("track").dataset.sign = sign;
    $("track").dataset.burn = b.view.burn;
    $("track").classList.toggle("surge",b.surge);
    $("leap").hidden=!b.surge;
    $("runner").style.translate="";
    $("chain").classList.remove("fireworks");
    $("volley").innerHTML = b.lanes
      .map(
        (k) =>
          '<div class="drop ' +
          k +
          '">' +
          (k === "light" || k === "decoy" ? sunIcon : k === "thorn" ? thornIcon : "") +
          "</div>",
      )
      .join("");
    $("call").textContent =
      (newPhase ? phase + ". fáze · " + SIGN_NAMES[SIGNS[i]] + " · " : b.view.label ? b.view.label + " · " : "") +
      (b.surge?"Vlna! Uhni nebo skoč":b.solar ? "Chyť slunce" : "Uhni do mezery");
    if (newPhase) tone(392, 0.3, 784, "triangle");
    $("track").dataset.feedback = "";
    $("saga").querySelector(".duelist").classList.remove("struck");
    drawWave();
  }
  function drawWave() {
    // 5.2.0: pohyb vlny počítá duel.js (pro původní skluz a odraz dává stejný pohyb jako dřív)
    const b = battle,
      v = waveView(b.view, b.time / b.duration);
    const row = $("volley");
    row.style.transform = "translateY(" + v.y * 100 + "%)";
    row.style.opacity = v.opacity;
    for (let j = 0; j < 3; j++) {
      row.children[j].style.transform = "translateX(" + v.shift[j] * 100 + "%)";
      if (j === b.view.decoy) row.children[j].classList.toggle("shed", v.shed);
    }
  }
  function fight(i,enter=false) {
    if (
      free ||
      !ready(i) ||
      (!i && (!atHome() || p.crowned)) ||
      (i && p.guardians[i - 1] && !p.crowned)
    )
      return;

    if(!enter&&!reduceMotion.matches){
      state="play";$("panel").hidden=true;stage.visible=false;
      film(cast[i][0],i,()=>fight(i,true));return;
    }
    const hard = p.crowned,
      need = needFor(i, hard); // 5.2.0: počty sluncí jsou v duel.js
    battle = {
      id: i,
      hard,
      need,
      hits: 0,
      loss: 0,streak:0,bonus:0,
      wave: 0,
      lane: 1,
      held: false,
      phase: 1, failed: false, prevLanes: null, view: null, // 5.2.0: podpis strážce a druhá fáze
    };
    screen(
      "arena",
      landscape(false, i) +
        '<div class="ring"><header><div>' +
        tag(hard ? "HVĚZDNÁ ZKOUŠKA" : i ? realms[i].name : "FINÁLE") +
        "<h2>" +
        cast[i][0] +
        "</h2></div>" +
        button("Pauza", "hold", false, 'id="hold"') +
        '</header><div class="duelist">' +
        portrait(i) +
        '</div><div class="scoreline"><span id="power"></span><span id="chain"></span><span id="shield"></span></div><div id="call"></div><div id="track">' +
        [0, 1, 2]
          .map(
            (j) =>
              '<button aria-label="' +
              ["Vlevo", "Uprostřed", "Vpravo"][j] +
              '" data-action="chronicle.lane:' +
              j +
              '" data-lane="' +
              j +
              '"><span>' +
              (j + 1) +
              "</span></button>",
          )
          .join("") +
        '<div id="volley"></div><div id="runner">' +
        hero(hard) +
        '</div></div><div class="instruction">← → &nbsp; / &nbsp; A D &nbsp; / &nbsp; 1 2 3 &nbsp; · &nbsp; Klepni na dráhu <button hidden id="leap" data-action="chronicle.leap">Skok ↑</button></div></div><div hidden id="duelPause"><div><h2>Oddech</h2><p>Chytej slunce a vyhni se trnům. Vlnu přeskoč mezerníkem těsně před nárazem. Pohybuj se šipkami nebo klepnutím na dráhu.</p>' +
        button("Pokračovat", "hold", true, 'id="carry"') +
        button("Odejít do deníku", "book:" + i + "") +
        "</div></div>",
    );
    score();
    lane(1);
    wave();
  }
  function score() {
    const b = battle;
    $("power").textContent = "☀ " + b.hits + " / " + b.need;
    $("chain").textContent=b.streak>1?"×"+Math.min(5,b.streak)+" KOMBO":"";
    $("shield").textContent = b.hard
      ? "★ Bez chyby"
      : "Štít　" + "◆".repeat(3 - b.loss) + "◇".repeat(b.loss);
  }
  function leap(){
    const b=battle;
    if(!b?.surge||b.held||b.resolved||b.leapt)return;
    b.leapt=true;b.air=.54;tone(265,.21,655);
  }
  function lane(j) {
    if (!battle || battle.held) return;
    j = clamp(j, 0, 2);
    if (!canEnter(battle.view, j)) { // 5.2.0: do hořící dráhy se nedá vstoupit
      if (!battle.resolved) { $("call").textContent = "Tam hoří!"; tone(150, 0.12, 110, "triangle"); }
      return;
    }
    battle.lane = j;
    $("runner").style.transform = "translateX(" + battle.lane * 100 + "%)";
    $("track").dataset.lane = battle.lane;
  }
  function hold() {
    if (!battle) return;
    battle.held = !battle.held;
    $("duelPause").hidden = !battle.held;
    if (battle.held) $("carry").focus();
    else $("carry").blur();
  }
  function frame(dt) {
    if (!battle || battle.held || !visible()) return;
    const b = battle;
    b.time += min(0.085, dt);
    if(b.air>0){
      b.air=max(0,b.air-min(.085,dt));
      $("runner").style.translate="0 -"+(sin(PI*b.air/.54)*105)+"%";
    }
    if (b.resolved) {
      if (b.time > 0.39) {
        if (b.hits === b.need) return result(true);
        if (b.loss >= (b.hard ? 1 : 3)) return result(false);
        b.wave++;
        b.resolved = false;
        wave();
      }
      return;
    }
    drawWave();
    if (b.time < b.duration) return;
    const item = b.lanes[b.lane];
    const catchSun = item === "light";
    const cleared=b.surge&&b.air>0&&item==="thorn";
    const failed = (item === "thorn"&&!cleared) || (b.hard && b.solar && !catchSun);
    if (catchSun) {
      b.hits++;
      $("saga").querySelector(".duelist").classList.add("struck");
    }
    b.failed = failed; b.prevLanes = b.lanes; // 5.2.0: pro hořící dráhu příští vlny
    let faded = false;
    if (failed && !b.hard) { const left = fadeHits(b.id, b.hits, b.need); faded = left < b.hits; b.hits = left; }
    if (failed) {
      b.loss++;buzz(85);
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
       $("saga").querySelector(".ring").animate([{transform:"translateX(0)"},{transform:"translateX(7px)"},{transform:"translateX(-6px)"},{transform:"translateX(3px)"},{transform:"translateX(0)"}],210);
    }
    if(failed||(b.solar&&!catchSun))b.streak=0;
    else if(catchSun){
     b.streak++;
     if(b.streak>1){b.bonus+=Math.min(5,b.streak)*5;
     if(!matchMedia("(prefers-reduced-motion: reduce)").matches)$("chain").animate([{transform:"scale(1.34)"},{transform:"scale(1)"}],310)}
    }
    $("call").textContent = catchSun
      ? "Odraženo!"
      : failed
        ? faded ? "Zásah! Paprsek zhasl" : "Zásah!"
        : item === "decoy"
          ? "Jen okvětí!"
        : b.solar
          ? "Vedle"
          : cleared?"Přeskočeno!":"Úskok!";
    if(catchSun&&b.streak>=3){
       $("chain").classList.add("fireworks");
       $("call").textContent="✦ Kombo ×"+b.streak+" ✦";
       tone(920,.32,1560);
    }
    $("track").dataset.feedback = catchSun ? "yes" : failed ? "no" : "";
    if (catchSun) tone(460 + b.hits * 60, 0.25, 1280);
    if (failed) tone(190, 0.22, 65, "triangle");
    score();
    b.resolved = true;
    b.time = 0;
  }
  function result(win) {
    const { id: i, hard,bonus } = battle;
    battle = null;
    if (!win) {
      screen(
        "film",
        landscape(false, i) +
          '<div class="script">' +
          tag(cast[i][0]) +
          "<h2>Ještě jednou?</h2><p>Pečeti i zdraví ti zůstávají. " +
          cast[i][5] + " " + SIGN_HINTS[i] +
          '</p><div class="commands">' +
          button("Zkusit znovu", "fight:" + i, true, "data-first") +
          back() +
          "</div></div>",
      );
      return;
    }
    p.score=Math.min(1e12,p.score+bonus);
    if (!i) p.crowned = true;
    else if (hard) p.stars[i - 1] = true;
    else p.guardians[i - 1] = true;
    if (!hard) p.destination = target();
    regalia();
    side.mount();
    tone(587,.36,880,"triangle",.047);
    if (!i) ending();
    else {
      const next = target();
      const nextBtn =
        !next && !hard
          ? button("Zpět do vesnice", "village", true, "data-first")
          : button("Otevřít deník", "book", true, "data-first");
      screen(
        "film success",
        landscape(false, i) +
          '<div class="script">' +
          tag(
            hard ? "HVĚZDY　" + stars() + "/8" : "STRÁŽCI　" + allies() + "/8",
          ) +
          "<h2>" +
          (hard
            ? stars() === 8
              ? "Hvězdná koruna"
              : "Hvězda získána"
            : cast[i][0]) +
          "</h2><p><strong>" +
          (hard
            ? stars() === 8
              ? "Koruna září tyrkysově. Pokořil jsi všech osm zkoušek."
              : "Dokonalý souboj. Hvězda je tvoje."
            : tales[i][2]) +
          "</strong></p>" +
          (hard ? "" : "<p>" + clues[allies() - 1] + "</p>") +
          '<div class="commands">' +
          nextBtn +
          back() +
          "</div><small>" +
          goal(next) +
          "</small></div>",
      );
    }
    const panel = $("saga");
    const status = document.createElement("small");
    panel.querySelector(".script").append(status);
    Promise.resolve(save()).then(() => {
      status.textContent = (bonus?"Kombo +"+bonus+" bodů · ":"")+saveStatus();
    });
  }
  function key(e) {
    if (!visible()) return false;
    const c = e.code;
    if(battle?.surge&&!battle.held&&["Space","ArrowUp","KeyW"].includes(c)){e.preventDefault();if(!e.repeat)leap();return true}
    if (
      ["Enter", "Space"].includes(c) &&
      !e.repeat &&

      e.target.closest?.("button,summary")
    )
      return true;
    e.preventDefault();
    if (e.repeat) return true;
    if (battle) {
      if (c === "Escape" || c === "KeyP") hold();
      else if (["ArrowLeft", "KeyA"].includes(c)) lane(battle.lane - 1);
      else if (["ArrowRight", "KeyD"].includes(c)) lane(battle.lane + 1);
      else if (/^Digit[123]$/.test(c)) lane(Number(c[5]) - 1);
    } else if (c === "Escape" || c === "KeyB") {
      if ($("closeBook")) closeBook();
      else exit();
    } else if (c === "Enter" || c === "Space")
      $("saga").querySelector("[data-first]")?.click();
    return true;
  }
  function gamepad(c) {
    if (battle && ["Escape", "KeyR"].includes(c)) return hold();
    if (battle?.held) {
      if (c === "Space") document.activeElement?.click();
      else if (["KeyF", "KeyG", "Prev", "Next"].includes(c)) {
        const controls = $("duelPause").querySelectorAll("button");
        controls[document.activeElement === controls[0] ? 1 : 0].focus();
      }
      return;
    }
    if (battle && !battle.held) {
      if(c==="Space")return leap();
      if (c === "Prev" || c === "Next")
        lane(battle.lane + (c === "Prev" ? -1 : 1));
      return;
    }
    if (["Escape", "KeyR"].includes(c))
      return $("closeBook") ? closeBook() : exit();
    navigatePad(c);
  }
  addEventListener("blur", () => {
    if (battle && !battle.held) hold();
  });
  // One cached, rigid mask per island. No changes to the collision grid.
  const masks = new Map(),
    twilight = new T.Color(0x413b85),
    sunset = new T.Color(0xffb78f);
  let apparition = null;
  function makeMask(i) {
    if (masks.has(i)) return masks.get(i);
    const face = group(),
      light = parseInt(cast[i][2].slice(1), 16),
      dark = parseInt(cast[i][3].slice(1), 16);
    const ink = 0x1b1738;
    mesh(face, rock, dark, 0, 0, 0, 1.18, 1.27, 0.64);
    mesh(face, newGem, 0xffcf40, 0, 0.62, 0.56, 0.27, 0.39, 0.2);
    for (const side of [-1, 1]) {
      const horn = i === 3 || i === 2 || !i;
      if (horn)
        mesh(
          face,
          cone,
          light,
          side * 0.88,
          0.87,
          0,
          0.4,
          1.24,
          0.44,
        ).rotation.z = -side * 0.52;
      else if (i === 1 || i === 6)
        mesh(face, rock, light, side * 0.84, 0.51, 0, 0.65, 0.66, 0.36);
      else if (i === 7)
        mesh(
          face,
          cone,
          light,
          side * 0.45,
          1.09,
          0,
          0.23,
          1.4,
          0.24,
        ).rotation.z = -side * 0.23;
      else
        mesh(
          face,
          newGem,
          light,
          side * 1,
          0.4,
          0,
          0.48,
          0.8,
          0.33,
        ).rotation.z = -side * 0.98;
      if (i === 4)
        for (let f = 0; f < 6; f++) {
          const a = f * 0.5;
          mesh(
            face,
            cone,
            light,
            side * sin(a) * 1.13,
            cos(a) * 1.13,
            -0.1,
            0.42,
            0.96,
            0.43,
          ).rotation.z = -side * a;
        }
      for (const [y, z, w, h, color] of [
        [0.22, 0.51, 0.78, 0.28, light],
        [0.03, 0.63, 0.63, 0.3, ink],
        [0, 0.77, 0.32, 0.11, i ? 0xffee8e : 0xff742a],
      ])
        mesh(
          face,
          rock,
          color,
          side * 0.48,
          y,
          z,
          w,
          i === 8 || i === 6 ? h * 1.48 : h,
          0.15,
        ).rotation.z = side * 0.37;
      mesh(
        face,
        newGem,
        light,
        0.72 * side,
        -0.45,
        0.36,
        0.19,
        0.51,
        0.21,
      ).rotation.z = side * -0.67;
    }
    if (i === 5 || i === 6)
      mesh(face, rock, light, 0, -0.46, 0.55, 0.72, 0.24, 0.25);
    else
      mesh(
        face,
        cone,
        i ? ink : 0xffb420,
        0,
        -0.43,
        0.68,
        0.39,
        i ? 0.68 : 1.04,
        0.43,
      ).rotation.x = PI;
    packParts(face, "guardian-" + i);
    if (!i)
      for (const side of [-1, 1]) {
        let wing = group(face, side * 0.8, 0, -0.17);
        for (let f = 0; f < 5; f++) {
          mesh(
            wing,
            rock,
            f % 2 ? dark : ink,
            side * (1.09 - 0.12 * f),
            0.62 - 0.29 * f,
            0,
            1.73 - 0.19 * f,
            0.215,
            0.32,
          ).rotation.z = side * (0.43 - 0.29 * f);
        }
        packParts(wing, "ravenWing" + side);
      }
    masks.set(i, face);
    return face;
  }
  for(let id=0;id<=8;id++)makeMask(id).visible=false;
  function world() {
    if (apparition) apparition.visible = false;
    const active = state === "play" && !free;
    const eclipse = active && !p.crowned ? 1 - allies() * 0.09 : 0;
    skyUniforms.eclipse.value = eclipse;
    if (eclipse) {
      skyUniforms.zenith.value.lerp(twilight, eclipse * 0.81);
      skyUniforms.horizon.value.lerp(sunset, eclipse * 0.57);
      scene.fog.color.copy(skyUniforms.horizon.value);
      sun.color.lerp(sunset, eclipse * 0.33);
    }
    for (const b of beacons) {
      // After the pact, the beacon shines down from its lantern.
      const down = active && p.crowned;
      b.beam.scale.set(down ? 3 : 1, down ? -0.05 : 1, down ? 3 : 1);
      b.beam.position.y = b.lamp.position.y + (down ? -3.62 : 70.39);
      b.beam.material.opacity = down ? 0.36 : 0.22;
    }
    if(cinema&&cinema.boss>=0){
     const m=apparition=makeMask(cinema.boss);
     m.visible=true;m.position.set(P.x-sin(yaw)*2.1,P.y+3.1+.18*sin(PI*cinema.f),P.z-cos(yaw)*2.1);
     m.rotation.y=Math.atan2(cam.position.x-m.position.x,cam.position.z-m.position.z);
     m.scale.setScalar(.91);return;
    }
    if (!active || p.crowned) return;
    const i = region(P.x, P.z).id;
    let q;
    if (i) {
      if (count(i) !== 2) return;
      q = realms[i].stones.find((s) => !p.seals[s.index]);
    } else if (allies() === 8) q = { x: 3.26, z: 13.9, y: height(3.26, 13.9) };
    if (!q || dist(q, P) > 100) return;
    const m = (apparition = makeMask(i));
    m.visible = true;
    m.position.set(q.x, q.y + (i ? 6.65 : 2.87) + sin(t * 2) * 0.26, q.z);
    m.rotation.y = Math.atan2(cam.position.x - q.x, cam.position.z - q.z);
    m.rotation.x = 0.1;
    m.scale.setScalar(i ? 1 : 0.87);
    if (!i)
      for (const wing of m.children)
        if (wing.isGroup)
          wing.rotation.z = Math.sign(wing.position.x) * 0.22 * sin(t * 3);
  }
  function dialogue(i) {
    if (free || i !== 0) return talk[i];
    if (p.crowned)
      return p.lights?.done&&stars()===8
        ? "Lodě zase nacházejí přístav a nad vesnicí svítí Severka. Lepšího vládce si souostroví nemohlo přát."
        : p.lights&&!allLit(p.lights)
        ? "Šero zase drží noční hlídku, jenže lampy majáků po letech vyhasly. Na každém ostrově leží tři úlomky čočky. Posbírej je a majáky rozsviť."
        : "Šero zase drží noční hlídku. Když zvládneš všech osm hvězdných zkoušek v deníku, tvá koruna zazáří jako moře.";
    if (allies() >= 6)
      return "Kéž bychom si těch vzkazů na majácích všimli dřív. Až uvidíš Šera, řekni mu, že už víme, kam namířit světla.";
    if (allies() >= 2)
      return "Tuhle noc jsem na nebi hledal Severku. Viděl jsem jen zář majáků. Co o tom vědí strážci?";
    if (allies())
      return "Schovej to černé pero. Podívej se do deníku, jaké stopy po sobě Šero nechal.";
    return "Moře běží až k Perlové laguně. Vydej se za šipkou, surf tě unese. Tři pečeti probudí strážkyni Perlu.";
  }

  return {
    cue(){
     if(!visible())return -1;
     if(battle)return battle.id===0?6:5;
     if($("saga").matches(".dawn,.success"))return 7;
     return 4;
    },
    world,
    dialogue,
    validate,
    reset,
    regalia,
    hud,
    finalAction,
    acquired,
    advance,
    visible,
    frame,
    intro,
    depart,
    navigate,
    book,
    now,
    closeBook,
    challenge,
    visit,
    village,
    exit,
    ending,
    harbour,
    fight,
    leap,
    lane,
    hold,
    key,
    gamepad,
  };
})();

const levels = [0, 20, 50, 100, 200, 350, 500, 750, 1000, 2000],
  health = [100, 125, 150, 200, 250, 350, 500, 700, 1000, 1500],
  maxHealth = () => Math.round(health[l] * healthBoost(p?.town)), // 5.3.0: kuchyně zvyšuje zdraví
  forms = [
    "Opičí mimino",
    "Malá opička",
    "Mladá opice",
    "Dospělá opice",
    "Šimpanz",
    "Mladá gorila",
    "Gorila",
    "Stříbrohřbetá gorila",
    "Král džungle",
    "Zlatá gorila",
  ],
  gear = ["Pěst", "Kamínek", "Slupka", "Kokos", "Banán"],
  tasks = [
    "Sněz 5 banánů",
    "Vylez na strom",
    "Nasbírej 50 XP",
    "Doběhni za 45 s k Dědovi",
    "Poraz dvě šelmy",
  ],
  talk = [
    "Slupku si nech. Turisté po ní přímo letí!",
    "U kmene stiskni E a drž W. Nahoře se pusť na větev.",
    "Za 50 XP ti prodám vyšší skok.",
    "Závodíme! Děda čeká v Opičí vesnici.",
    "Síla se pozná podle odvahy.",
  ];
let state = "menu",
  p,
  player,
  P,
  l = 0,
  t = 0,
  yaw = 0,
  pitch = 0.29,
  first = false,
  free = false,
  keys = {},
  joy = [0, 0],
  vy = 0,
  ground = false,
  attach = null,
  mode = "",
  act = "",
  until = 0,
  cool = 0,
  roar = 0,
  special = 0,
  notice = 0,
  ride = null,
  combo = "",
  last = -5,
  aim = false,
  quality = 3,
  silent = readStored("silent") === "true",
  audio,
  shots = [],

  dash = 0,
  drift = V(),
  checkpoint = 0;
let resizeRetry=0,lastW=0,lastH=0,raf=null,hiddenTab=document.hidden;
function size(reset=false){
 // 5.5.3: při přiblížení stránky (iPhone) hlásí innerWidth jen viditelný výřez; plocha hry má zůstat přes celou stránku
 const {w,h}=layoutSize(innerWidth,innerHeight,globalThis.visualViewport?.scale);
 // 4.7.0: strop poměru pixelů a celkový počet pixelů určuje úroveň grafiky; regulátor rozlišení ubírá až nakonec
 const ratio=min(devicePixelRatio||1,2,qp.dprCap,Math.sqrt(qp.pixels/(w*h)))*qp.resolution;
 if(reset||lastW!==w||lastH!==h||abs(renderer.getPixelRatio()-ratio)>.001){
   lastW=w;lastH=h;cam.aspect=w/h;
   cam.updateProjectionMatrix();
   renderer.setDrawingBufferSize(w,h,ratio);
   renderer.domElement.style.width=w+"px";renderer.domElement.style.height=h+"px";
   if(reset)frameShadows();
 }
}
// 5.5.3: iPhone dovolí stránku přiblížit prsty i přes zákaz v hlavičce. Hra gesto přiblížení odmítá a když se
// stránka přesto přiblíží, požádá prohlížeč o návrat na měřítko 1 (znovu zapíše nastavení zobrazení).
for(const type of ["gesturestart","gesturechange","gestureend"])document.addEventListener(type,e=>e.preventDefault(),{passive:false});
document.addEventListener("touchmove",e=>{if(e.scale!==undefined&&e.scale!==1)e.preventDefault()},{passive:false});
let zoomFixAt=0,zoomFlip=false;
function unzoom(){
 const scale=globalThis.visualViewport?.scale;
 if(!(scale>1.01)||performance.now()<zoomFixAt)return false;
 zoomFixAt=performance.now()+800;zoomFlip=!zoomFlip;
 const meta=document.querySelector('meta[name="viewport"]');
 if(meta)meta.setAttribute("content","width=device-width, initial-scale="+(zoomFlip?"1.0":"1")+", maximum-scale=1, user-scalable=no");
 scrollTo(0,0);
 return true;
}
function resizeView(){
 unzoom();
 size();
 clearTimeout(resizeRetry);
 resizeRetry=setTimeout(()=>size(),160);
}
addEventListener("resize",resizeView);
addEventListener("orientationchange",resizeView);
globalThis.screen?.orientation?.addEventListener?.("change",resizeView);
globalThis.visualViewport?.addEventListener("resize",resizeView);
globalThis.visualViewport?.addEventListener("scroll",resizeView); // posun přiblížené stránky
size(true);
// 5.4.4: měření práce prohlížeče po snímku
let afterStamp = 0;
const afterChannel = new MessageChannel(), afterPort = afterChannel.port2;
afterChannel.port1.onmessage = () => diagnostics.after(performance.now() - afterStamp);
function nextFrame(){
 if(!hiddenTab)raf=requestAnimationFrame(frame);
}
function visibility(){
 if(hiddenTab===document.hidden)return;
 hiddenTab=document.hidden;
 if(hiddenTab){
   if(raf!==null)cancelAnimationFrame(raf);
   raf=null;
   if(state==="play")pause();
   if(chronicle.visible()&&$("track")&&$("duelPause").hidden)chronicle.hold();
   resetInput();releaseMouse();
   if(audio&&audio.state!=="closed")audio.suspend().catch(()=>{});
 }else{
   resizeView();
   if(audio&&audio.state!=="closed")audio.resume().catch(()=>{});
   nextFrame();
 }
 prev=performance.now();acc=sample=frames=0;
 score.mix(true);mixSea();
}
document.addEventListener("visibilitychange",visibility);
function tone(hz, len = 0.15, end = hz, type = "sine", vol = 0.05) {
  if(!audio||silent||document.hidden)return;
  let a = audio.createOscillator(),
    v = audio.createGain(),
    now = audio.currentTime;
  a.type = type;
  a.frequency.value = hz;
  a.frequency.exponentialRampToValueAtTime(end, now + len);
  v.gain.value = vol;
  v.gain.exponentialRampToValueAtTime(0.0001, now + len);
  v.gain.setValueAtTime(.0001,now);v.gain.linearRampToValueAtTime(vol,now+.004);a.connect(v).connect(score.fx);
  a.start();
  a.stop(now + len);
}
// 5.5.4: řev opice – vrstvený zvuk podle src/roar.js (dva rozladěné hlasy, spodní tón, drsnost, zkreslení, šum dechu)
let roarNoise=null,roarCurve=null;
function roarSound(level=l){
  if(!audio||silent||document.hidden)return null;
  const q=roarPlan(level),now=audio.currentTime,end=now+q.len;
  const mix=audio.createGain(),shape=audio.createWaveShaper(),throat=audio.createBiquadFilter(),amp=audio.createGain(),out=audio.createGain();
  mix.gain.value=.5;shape.curve=roarCurve??=driveCurve(q.drive);
  throat.type="lowpass";throat.Q.value=4;throat.frequency.setValueAtTime(q.throat[0],now);throat.frequency.exponentialRampToValueAtTime(q.throat[1],end);
  amp.gain.setValueAtTime(.0001,now);amp.gain.linearRampToValueAtTime(1,now+q.attack);amp.gain.setValueAtTime(1,now+q.len*.45);amp.gain.exponentialRampToValueAtTime(.0001,end);
  out.gain.value=q.vol;
  const voices=[["sawtooth",1,1],["sawtooth",q.detune,1],["square",.5,q.sub]].map(([type,ratio,vol])=>{
    const o=audio.createOscillator(),g=audio.createGain();o.type=type;g.gain.value=vol;
    o.frequency.setValueAtTime(q.base*ratio,now);o.frequency.linearRampToValueAtTime(q.peak*ratio,now+q.rise);o.frequency.exponentialRampToValueAtTime(q.end*ratio,end);
    o.connect(g).connect(mix);o.start(now);o.stop(end);return o});
  // drsnost: pomalý oscilátor chvěje hlasitostí
  const lfo=audio.createOscillator(),depth=audio.createGain();lfo.type="sawtooth";lfo.frequency.value=q.rough;depth.gain.value=q.roughDepth;
  lfo.connect(depth).connect(amp.gain);lfo.start(now);lfo.stop(end);
  mix.connect(shape).connect(throat).connect(amp).connect(out).connect(score.fx);
  // dech: šum přes pásmový filtr
  if(!roarNoise){const n=Math.ceil(audio.sampleRate*1.7);roarNoise=audio.createBuffer(1,n,audio.sampleRate);const d=roarNoise.getChannelData(0);let seed=9173;for(let i=0;i<n;i++){seed=(seed*1664525+1013904223)>>>0;d[i]=seed/2147483648-1}}
  const src=audio.createBufferSource(),band=audio.createBiquadFilter(),ng=audio.createGain();src.buffer=roarNoise;
  band.type="bandpass";band.Q.value=.8;band.frequency.setValueAtTime(q.breathBand[0],now);band.frequency.exponentialRampToValueAtTime(q.breathBand[1],end);
  ng.gain.setValueAtTime(.0001,now);ng.gain.linearRampToValueAtTime(q.breath,now+q.attack*1.5);ng.gain.exponentialRampToValueAtTime(.0001,end);
  src.connect(band).connect(ng).connect(amp);src.start(now);src.stop(end);
  return {plan:q,voices:voices.length};
}
// 5.0.0: zvuk s místem ve světě – hlasitost podle vzdálenosti od kamery a strana podle směru pohledu
const soundAhead = new T.Vector3();
function toneAt(q, hz, len = 0.15, end = hz, type = "sine", vol = 0.05) {
  if (!audio || silent || document.hidden) return;
  cam.getWorldDirection(soundAhead);
  const s = placeSound(cam.position.x, cam.position.z, soundAhead.x, soundAhead.z, q.x, q.z);
  if (!audio.createStereoPanner) return tone(hz, len, end, type, vol * s.gain);
  const a = audio.createOscillator(), v = audio.createGain(), pan = audio.createStereoPanner(), now = audio.currentTime;
  a.type = type;
  a.frequency.value = hz;
  a.frequency.exponentialRampToValueAtTime(end, now + len);
  pan.pan.value = s.pan;
  v.gain.setValueAtTime(0.0001, now);
  v.gain.linearRampToValueAtTime(vol * s.gain, now + 0.004);
  v.gain.exponentialRampToValueAtTime(0.0001, now + len);
  a.connect(v).connect(pan).connect(score.fx);
  a.start();
  a.stop(now + len);
}
function unlock() {
  if(!globalThis.AudioContext)return;
  if(document.hidden)return;
  if(!audio){
   try{audio=new AudioContext()}catch{return}
   score.create();buildSea();
  }
  if(audio.state!=="running")audio.resume().catch(()=>{});
  score.sync();
}
addEventListener("pointerdown", unlock);
addEventListener("keydown",e=>{if(!e.repeat)unlock()});
function mute() {
  silent = !silent;mixSea();score.mix(true);score.sync();
  storeSetting("silent", silent);
  $("sound").textContent = silent ? "Zvuk ×" : "Zvuk ✓";
  tone(440);
}
// The eight arrangements share one sample bank (src/assets/samples.mp3). Decode on demand,
// serialize rapid requests and keep only the current cue and its fading tail.
const score=(()=>{
 const cues=[["Za obzorem", "Hlavní téma", 96, 40.0], ["Stezka v korunách", "Průzkum ostrovů", 100, 38.4], ["Po hřebenech vln", "Surf a otevřené moře", 114, 33.68421875], ["Červená země", "Sopka, kaňony a duny", 93, 41.2903125], ["Pod souhvězdím palem", "Noc, ledovce a příběh", 72, 53.33334375], ["Rytmus strážců", "Souboj v aréně", 128, 30.0], ["Stín nad vesnicí", "Finále se Šerem", 138, 27.82609375], ["Slunce se vrací", "Vítězství a korunovace", 102, 18.82353125]];
  // Rebuild one stereo cue at a time from the shared 32 kHz instrument bank.
 // Yield between batches so the game can keep processing input during a transition.
 let instruments=null;
 const deferMix=()=>globalThis.scheduler?.yield?.()??new Promise(ok=>{setTimeout(ok,1)});
 async function arrange(id){
   const rate=32000,N=Math.round(cues[id][3]*rate),beat=60/cues[id][2];
   if(!instruments){
     const response=await fetch(samplesUrl);
     if(!response.ok)throw Error("HTTP "+response.status);
     const bytes=await response.arrayBuffer();
     const reader=new OfflineAudioContext(1,1,rate);
     const sample=await new Promise((ok,no)=>{reader.decodeAudioData(bytes,ok,no)});
     instruments=sample.getChannelData(0);
   }
   if(id!==wanted||document.hidden)return null;
   const mix=audio.createBuffer(2,N,rate),L=mix.getChannelData(0),R=mix.getChannelData(1);
   const send=new Float32Array(N);
   let stamp=performance.now();
   for(const [sample,ix,length,l,r,wet,semitone] of notes[id]){
     const base=offsets[sample],speed=2**(semitone/12);
     for(let k=0;k<length;k++){
       const f=k*speed,i=f|0,j=ix+k<N?ix+k:ix+k-N;
       const s=instruments[base+i],v=(s+(instruments[base+i+1]-s)*(f-i))*Math.min(1,(length-k)/4960)*.0001;
       L[j]+=v*l;R[j]+=v*r;send[j]+=v*(l+r)*wet*.005;
     }
     if(performance.now()-stamp>3){
       await deferMix();stamp=performance.now();
       if(id!==wanted||document.hidden)return null;
     }
   }
   let energy=0;
   const e1=1312,e2=1824,d1=Math.round(beat*.75*rate),d2=Math.round(beat*1.5*rate);
   for(let j=0;j<N;j++){
     L[j]+=.33*send[j<e1?j+N-e1:j-e1]+.32*send[j<d1?j+N-d1:j-d1];
     R[j]+=.33*send[j<e2?j+N-e2:j-e2]+.32*send[j<d2?j+N-d2:j-d2];
     energy+=L[j]*L[j]+R[j]*R[j];
     if((j&32767)===0&&performance.now()-stamp>3){await deferMix();stamp=performance.now()}
   }
   if(!(energy>0))throw Error("Prázdná stopa");
   const gain=.155/Math.sqrt(energy/(2*N));
   for(let j=0;j<N;j++){
     const x=gain*L[j],y=gain*R[j];
     L[j]=.887*x/Math.sqrt(1+x*x);
     R[j]=.887*y/Math.sqrt(1+y*y);
     if((j&32767)===0&&performance.now()-stamp>3){await deferMix();stamp=performance.now()}
   }
   return mix;
 }
 const positions=new Float64Array(cues.length);
 let songVolume=storedNumber("songVolume",.45,0,1),effectsVolume=storedNumber("effectsVolume",.7,0,1);
 let bus,effects,playing=null,tail=null,decoding=false,wanted=-1,failed=-1,selection=0;
 // 4.2.2: po chybě načtení (např. výpadek sítě) to hudba zkusí znovu s rostoucím odstupem.
 let retryTimer=0,retryDelay=5000;
 let candidate=-1,since=0,modeId=-1,level=-1;
 let previewPaused=false,pausedOffset=0;
 const inPlayer=()=>!$("panel").hidden && !!$("collection");
 function create(){
   if(bus)return;
   bus=audio.createGain();effects=audio.createGain();
   bus.gain.value=0;effects.gain.value=0;
   bus.connect(audio.destination);effects.connect(audio.destination);
   mix(true);
 }
 function mix(force=false){
   if(!bus)return;
   const paused=state==="pause"&&!chronicle.visible()&&!inPlayer();
   const held=chronicle.visible()&&$("duelPause")&&!$("duelPause").hidden;
   const muted=silent||document.hidden||contextLost;
   const amount=muted||inPlayer()&&previewPaused?0:songVolume*(inPlayer()?1:held||paused?.23:state==="menu"?.84:.74);
   if(force||amount!==level){
     level=amount;
     bus.gain.setTargetAtTime(amount,audio.currentTime,amount?.09:.022);
     effects.gain.setTargetAtTime(muted?0:effectsVolume,audio.currentTime,.015);
   }
 }
 function offset(c){return (audio.currentTime-c.start+c.from)%c.duration}
 function stop(c,seconds){
   if(!c)return;
   const now=audio.currentTime;
   if(c===playing&&c.id>0&&c.id<5)positions[c.id]=offset(c);
   const env=c.gain.gain;
   const value=env.value;env.cancelScheduledValues(now);env.setValueAtTime(value,now);
   env.linearRampToValueAtTime(0,now+seconds);
   c.src.stop(now+seconds+.015);
 }
 function start(id,buffer){
   const now=audio.currentTime,src=audio.createBufferSource(),gain=audio.createGain();
   src.buffer=buffer;src.loop=true;
   const duration=Math.min(buffer.duration,cues[id][3]);src.loopEnd=duration;
   const from=inPlayer()?pausedOffset%duration:positions[id]%duration;
   const next={id,src,gain,duration,start:now,from};
   const fade=inPlayer()?.22:id>=5?.31:.85;
   if(tail)stop(tail,.025);
   tail=playing;
   if(tail)stop(tail,fade);
   src.onended=()=>{src.disconnect();gain.disconnect();if(tail===next)tail=null};
   gain.gain.value=0;gain.gain.setValueAtTime(0,now);
   gain.gain.linearRampToValueAtTime(1,now+(playing?fade:.18));
   src.connect(gain).connect(bus);
   src.start(now,from);playing=next;
 }
 async function load(){
   if(decoding||wanted===playing?.id||wanted===failed||wanted<0||document.hidden||!bus)return;
   decoding=true;
   const id=wanted;
   try{
     const buffer=await arrange(id);
     if(buffer&&wanted===id&&!document.hidden){start(id,buffer);retryDelay=5000}
   }catch{
     failed=id;clearTimeout(retryTimer);
     retryTimer=setTimeout(()=>{if(failed===id){failed=-1;load();paint()}},retryDelay);
     retryDelay=Math.min(retryDelay*2,60000);
   }
   finally{decoding=false;if(id!==wanted)load();paint()}
 }
 function target(){
   if(inPlayer())return selection;
   if(state==="menu")return 0;
   const cue=chronicle.cue();
   if(cue>=0)return cue;
   if(state==="pause"&&modeId>=1&&modeId<=4)return modeId;
   if(surf||gate)return 2;
   if(skyUniforms.night.value>.65)return 4;
   const id=region(P.x,P.z).id;
   return id===2||id===8?4:id===1||id===4||id===7?3:1;
 }
 function sync(){
   if(!bus||document.hidden)return;
   const id=target(),now=performance.now();
   if(id!==candidate){candidate=id;since=now}
   mix();
   if(!inPlayer()&&state==="play"&&modeId>=1&&modeId<=4&&id!==modeId&&now-since<(id===2?350:800))return;
   modeId=id;
   if(silent||!songVolume||inPlayer()&&previewPaused){
     wanted=-1;
     if(playing){stop(playing,.075);playing=null}
   }else{wanted=id;load()}
   paint();
 }
 function slider(key,text,value){
  return '<label class="mixer"><span>'+text+'</span><input aria-label="'+text+'" type="range" min="0" max="1" step=".01" data-setting="'+key+'" value="'+value+'"><output id="'+key+'Number">'+Math.round(value*100)+' %</output></label>';
 }
 function setVolume(key,val){
   if(key==="songVolume")songVolume=val;
   else effectsVolume=val;
   $(key+"Number").textContent=Math.round(val*100)+" %";
   mix(true);sync();
 }
 function sliders(){
   return slider("songVolume","Hudba",songVolume)+slider("effectsVolume","Efekty",effectsVolume);
 }
 function show(){
   selection=playing?.id??0;previewPaused=false;pausedOffset=0;
   page("Hudba ostrova",'<section id="collection"><header><div class="record" aria-hidden="true"></div><div><small>UKRADENÝ ÚSVIT</small><strong id="trackTitle"></strong><span id="trackScene"></span></div><button id="switchSong" data-action="switchSong"></button></header><div id="timeline"><div></div></div>'+
    slider("songVolume","Hudba",songVolume)+
    '<div class="tracks">'+cues.map(([title,desc,,d],i)=>'<button data-action="song:'+i+'" title="'+desc+'"><span>'+String(i+1).padStart(2,"0")+'</span><strong>'+title+'</strong><time>'+Math.floor(Math.round(d)/60)+':'+String(Math.round(d)%60).padStart(2,"0")+'</time></button>').join("")+
    '</div><p>Ve hře se hudba mění automaticky podle místa a dění.</p></section>');
   sync();paint();
 }
 function choose(id){
   if(!cues[id])return;
   if(silent)mute();
   if(!songVolume){setVolume("songVolume",.45);storeSetting("songVolume",.45);$("collection").querySelector("input").value=.45}
   if(selection!==id||!previewPaused)pausedOffset=0;selection=id;failed=-1;previewPaused=false;
   sync();
 }
 function toggle(){
   if(previewPaused||silent||!songVolume||failed===selection)return choose(selection);
   if(playing?.id===selection)pausedOffset=offset(playing);
   previewPaused=true;
   sync();
 }
 function paint(){
   if(!inPlayer())return;
   const [title,scene]=cues[selection];
   const active=!previewPaused&&!silent&&songVolume>0;
   const btn=$("switchSong");
   const text=!active?"▶":failed===selection?"↻":"Ⅱ";
   if(btn.textContent!==text){
     btn.textContent=text;btn.setAttribute("aria-label",!active?"Přehrát":failed===selection?"Opakovat":"Pozastavit");
   }
   const sub=!globalThis.AudioContext?"Zvuk není podporován":failed===selection?"Hudbu se nepodařilo načíst":silent?"Zvuk je vypnutý":!songVolume?"Hlasitost je na nule":scene;
   if($("trackTitle").textContent!==title||$("trackScene").textContent!==sub){
    $("trackTitle").textContent=title;$("trackScene").textContent=sub;
    $("collection").querySelectorAll(".tracks button").forEach((el,i)=>el.setAttribute("aria-pressed",i===selection));
   }
   if(!previewPaused)$("timeline").firstChild.style.transform="scaleX("+(playing?.id===selection?offset(playing)/playing.duration:0)+")";
 }
 return {create,sync,mix,sliders,setVolume,show,choose,toggle,
  get fx(){return effects},get current(){return playing?.id??-1}};
})();

let noiseBuffer;
function rustle(freq, volume) {
  if(!audio||silent||document.hidden)return;
  if (!noiseBuffer) {
    noiseBuffer = audio.createBuffer(
      1,
      audio.sampleRate * 0.55,
      audio.sampleRate,
    );
    let samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  let src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain();
  src.buffer = noiseBuffer;
  filter.frequency.value = freq;
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(volume, audio.currentTime + 0.08);
  gain.gain.linearRampToValueAtTime(0, audio.currentTime + 0.54);
  src.connect(filter).connect(gain).connect(score.fx);
  src.start();
}
setInterval(() => {
  if(document.hidden||!audio||silent)return;
  if (state === "play" && player) {
    if (cars.some((c) => dist(c.o.position, P) < 9))
      tone(56, 0.52, 65, "triangle", 0.039);
    if(mode&&rand()<.26)rustle(990,.023);
  }
  if (state==="play"&&!surf&&rand()<.035)tone(1350,.18,2010,"sine",.009);
}, 420);
function msg(s, d = 2.2) {
  $("toast").innerText = s;
  notice = t + d;
}
function action(s, d = 0.4) {
  act = s;
  until = t + d;
}
const heroes=Array.from({length:levels.length},(_,i)=>{
 const actor=monkey(i,"h");scarf(actor);scene.remove(actor);return actor;
});
// ---------- 4.8.1: vzhled opice (jen kosmetika; data a výpočty v src/look.js) ----------
let outfit = sanitizeLook(readStored(LOOK_KEY));
const tintFrom = [new T.Color(), new T.Color()], tintTo = [new T.Color(), new T.Color()];
const lookMat = (c, g) => (mats[c] ??= new T.MeshLambertMaterial({ color: c, flatShading: g !== sphere }));
// přebarví sloučenou geometrii hráčovy opice daného stupně; vychází vždy z původních barev
function tintLevel(lv) {
  tintFrom[0].set(MONKEY_FUR[lv]); tintFrom[1].set(monkeySkin(lv));
  tintTo[0].set(furColor(MONKEY_FUR[lv], outfit.fur)); tintTo[1].set(skinColor(monkeySkin(lv), outfit.skin, lv >= 5));
  for (const key of ["head" + lv, "body" + lv, "tail" + lv, "shin" + lv, "limb" + lv + "-0", "limb" + lv + "-1"]) {
    const g = bakedModels.get(key + "h");
    if (!g) continue;
    const c = g.attributes.color, base = (g.userData.rgb0 ??= Float32Array.from(c.array));
    for (let i = 0; i < c.count; i++) {
      const r = base[i * 3], gr = base[i * 3 + 1], b = base[i * 3 + 2];
      let to = null;
      for (let k = 0; k < 2; k++) {
        const f = tintFrom[k];
        if (abs(f.r - r) + abs(f.g - gr) + abs(f.b - b) < 1e-4) to = tintTo[k];
      }
      c.setXYZ(i, to ? to.r : r, to ? to.g : gr, to ? to.b : b);
    }
    c.needsUpdate = true;
  }
}
function tintBrows(actor, lv) {
  if (!actor.face) return;
  faceColor.set(furColor(MONKEY_FUR[lv], outfit.fur));
  actor.face.setColorAt(5, faceColor); actor.face.setColorAt(6, faceColor);
  actor.face.instanceColor.needsUpdate = true;
}
function tintScarf(actor) {
  const parts = actor.scarfParts;
  if (!parts) return;
  const [collar, light, dark] = scarfColors(outfit.scarfColor), colors = [collar, 0xffb636, dark, light];
  parts.forEach((m, i) => { m.visible = !!outfit.scarf; m.material = lookMat(colors[i], m.geometry); });
}
// doplňky: každý je jedna sloučená síť (jedno volání kreslení), stejná volba sdílí geometrii
function dress(actor, lv, shadow) {
  const keys = partKeys(outfit, lv), worn = (actor.outfit ??= {});
  const make = {
    hat: () => hatParts(outfit.hat, outfit.hatColor, lv > 7), glasses: () => glassesParts(outfit.glasses, outfit.glassesColor),
    ear: () => earParts(outfit.ear, outfit.earColor), pack: () => backpackParts(outfit.pack, outfit.packColor, lv),
  };
  for (const k in keys) {
    const old = worn[k];
    if (old && old.userData.key === keys[k]) continue;
    if (old) old.removeFromParent();
    worn[k] = null;
    if (!keys[k]) continue;
    const g = new T.Group();
    buildParts(g, make[k]());
    const m = packParts(g, keys[k]);
    m.userData.key = keys[k];
    m.castShadow = shadow;
    (k === "pack" ? actor.body : actor.head).add(m);
    worn[k] = m;
  }
}
// odměny ze Šatníku a koruna mají přednost: čepici schovají, maska schová i brýle
function outfitVisibility() {
  if (!player?.outfit) return;
  const reward = !!player.headwear, crown = !!(player.diadem && player.diadem.visible);
  if (player.outfit.hat) player.outfit.hat.visible = !reward && !crown;
  if (player.outfit.glasses) player.outfit.glasses.visible = !(reward && p.side?.hat === 2);
}
const outfitView = { canvas: null, renderer: null, scene: null, cam: null, actor: null, actors: [], level: 0, failed: false };
function applyOutfit() {
  for (let i = 0; i < heroes.length; i++) { tintLevel(i); tintScarf(heroes[i]); tintBrows(heroes[i], i); dress(heroes[i], i, true); }
  tintScarf(hero); tintBrows(hero, 0); dress(hero, 0, false);
  for (let i = 0; i < outfitView.actors.length; i++) if (outfitView.actors[i]) { tintScarf(outfitView.actors[i]); tintBrows(outfitView.actors[i], i); dress(outfitView.actors[i], i, false); }
  outfitVisibility();
}
applyOutfit();
heroes.forEach(heroWatch); // 5.0.1
function outfitOpen() { return !!outfitView.canvas?.isConnected && !$("panel").hidden; }
function outfitActor(lv) {
  const v = outfitView;
  if (!v.renderer && !v.failed) {
    v.canvas = document.createElement("canvas");
    v.canvas.id = "outfitView";
    v.canvas.setAttribute("aria-hidden", "true");
    try {
      v.renderer = new T.WebGLRenderer({ canvas: v.canvas, antialias: true, alpha: true });
      v.renderer.setPixelRatio(min(devicePixelRatio || 1, 2));
      v.renderer.setSize(220, 250, false);
      v.scene = new T.Scene();
      const light = new T.DirectionalLight(0xffedc3, 2.1);
      light.position.set(2.5, 4, 5);
      v.scene.add(light, new T.HemisphereLight(0xdcf3ff, 0xffc6ac, 1.47));
      v.cam = new T.PerspectiveCamera(30, 220 / 250, 0.1, 40);
      v.cam.position.set(0, 1.45, 5.7);
      v.cam.lookAt(0, 1.2, 0);
    } catch {
      v.failed = true; v.renderer = null; // bez druhého kontextu zůstane výběr funkční, jen bez náhledu
    }
  }
  if (!v.renderer) return null;
  if (v.actor) v.scene.remove(v.actor);
  let a = v.actors[lv];
  if (!a) {
    a = v.actors[lv] = monkey(lv, "h");
    scarf(a);
    scene.remove(a);
    a.scale.setScalar(1);
    tintScarf(a); tintBrows(a, lv); dress(a, lv, false);
  }
  v.level = lv; v.actor = a;
  a.rotation.y = 0.5;
  v.scene.add(a);
  return a;
}
function outfitDraw(dt = 0) {
  const v = outfitView;
  if (!v.renderer || !v.actor) return;
  v.actor.rotation.y += dt * 0.7;
  if (v.actor.eyes) { v.actor.eyes.scale.y = max(.08, blink(performance.now() / 1000, 7)); faceUpdate(v.actor); } // 5.0.0: i náhled mrká
  v.renderer.render(v.scene, v.cam);
}
function outfitOptions() {
  const lv = outfitView.level, hex = (c) => "#" + c.toString(16).padStart(6, "0");
  let h = "";
  FIELDS.forEach((f, fi) => {
    if (f.needs && !outfit[f.needs]) return;
    h += "<h3>" + f.title + '</h3><div class="' + (f.kind ? "swatches" : "styles") + '" role="group" aria-label="' + f.title + '">';
    f.options.forEach((name, i) => {
      const color = f.kind === "color" ? PALETTE[i][1] : f.kind === "fur" ? furColor(MONKEY_FUR[lv], i) : f.kind === "skin" ? skinColor(monkeySkin(lv), i, lv >= 5) : null;
      h += '<button data-action="outfit:' + choiceCode(fi, i) + '" aria-pressed="' + (outfit[f.id] === i) + '"' +
        (color === null ? ">" + name : ' class="swatch" data-c="' + hex(color) + '" aria-label="' + name + '" title="' + name + '">') + "</button>";
    });
    h += "</div>";
  });
  return h;
}
function outfitRefresh(problem = "") {
  const box = $("outfitOptions");
  if (!box) return;
  box.innerHTML = outfitOptions();
  for (const el of box.querySelectorAll("[data-c]")) el.style.setProperty("--c", el.dataset.c);
  const covered = player && state !== "menu" && outfit.hat && (player.headwear ? "Čepici teď zakrývá odměna ze Šatníku (Výzvy a odměny)." : player.diadem?.visible ? "Čepici teď zakrývá koruna." : "");
  $("outfitNote").textContent = problem || covered || (outfitView.failed ? "Náhled se nepodařilo spustit, volby ale fungují." : "");
  outfitDraw();
}
function setOutfit(next) {
  outfit = sanitizeLook(next);
  const problem = writeStored(LOOK_KEY, JSON.stringify(outfit));
  applyOutfit();
  outfitRefresh(problem ? "Vzhled se nepodařilo uložit: " + problem : "");
}
function outfitPage() {
  const lv = state === "play" || state === "pause" ? l : 0;
  page("Vzhled opice", '<div id="outfit"><div id="outfitStage"></div><p id="outfitNote" role="status"></p><div class="outfitTools">' +
    btn("Náhodně", "outfitRandom") + btn("Výchozí", "outfitReset") + '</div><div id="outfitOptions"></div></div>');
  if (outfitActor(lv)) $("outfitStage").append(outfitView.canvas);
  else outfitView.level = lv;
  outfitRefresh();
}
function evolve() {
  let next = levels.filter((a) => p.b >= a).length - 1;
  if (next === l && player) return;
  if(player){scene.remove(player);if(player.diadem){player.head.remove(player.diadem);player.diadem=null}}
  pose.extra.headX=pose.extra.bodyY=pose.extra.bodyX=pose.extra.bodyZ=0; // 4.9.2: nový model přídavky nemá
  l = next;
  player=heroes[l];bodySize=player.scale.x;scene.add(player);player.visible=true;
  chronicle.regalia();
  side.mount();
  player.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  player.rotation.y = PI + yaw;
  P = player.position;
  P.set(p.x, p.y, p.z);
}
function reward(n, x = 2) {
  p.b += n;
  p.xp += x;
  p.score += n * 5 + x;
  p.hp = min(maxHealth(), p.hp + n * bananaHeal(p.town)); // 5.3.0: kuchyně
  tone(550, 0.23, 1100);
  action("eat");
  msg("+" + n + " 🍌   +" + x + " XP", 1.2);
  if (p.b >= levels[l + 1]) {
    Object.assign(p, P);
    let facing = player.rotation.y;
    evolve();
    player.rotation.y = facing;nearby();fitUnderRoof();
    mood.set("joy", t); // 4.9.1: radost z nové formy
    p.hp = maxHealth();
    burst(P, 65);
    action("win", 2);
    msg("★ " + forms[l] + " ★", 3);
    tone(294,.48,880,"triangle",.065);
  }
}
let immortal = readStored("immortal") !== "0",
  savedAt = 0,
  saveError = false,
  saveProblem = "",
  sessionOnly = false;
const storageBlocked = "Úložiště není dostupné. Hraješ bez ukládání.";
function lifeSetting() {
  return (
    btn(
      "Nesmrtelnost • " + (immortal ? "zapnutá" : "vypnutá"),
      "toggleLife",
    ) +
    "<p>" +
    (immortal
      ? "Zdraví zůstává plné i při útoku šelmy."
      : "Šelmy ubírají zdraví. Při nule se vrátíš do vesnice.") +
    "</p>"
  );
}
function toggleLife() {
  immortal = !immortal;
  storeSetting("immortal", immortal ? "1" : "0");
  if (state === "pause" && immortal) {
    p.hp = maxHealth();
    save();
  }
  refreshSettings();
}
function saveStatus() {
  if (free) return "Volný průzkum se neukládá.";
  if (sessionOnly) return storageBlocked;
  if (saveError) return saveProblem;
  return savedAt
    ? "Uloženo v " +
        new Date(savedAt).toLocaleTimeString("cs-CZ")
    : "Ukládání v prohlížeči každé 3 sekundy";
}
async function manualSave() {
  if (staleGame()) {
    if (state === "play") pause();
    return library(conflictText);
  }
  await save();

  if (state === "play") msg(saveStatus(), saveError ? 5 : 2.6);
}
function reportSave(problem) {
  if (problem && problem !== saveProblem && state === "play") msg(problem, 5);
  saveProblem = problem;
  saveError = !!problem;
  if (state === "pause" && $("saveState"))
    $("saveState").textContent = saveStatus();
}
let activeRaw,
  saveGeneration = 0;
const conflictText =
  "Jiná karta změnila pozici. Automatické ukládání je pozastavené. V nabídce Uložené hry a zálohy si ulož vlastní zálohu nebo načti hru z druhé karty.";
const journalKey = "opicePendingSwap";
const previousKey = "opiceBeforeImport";
function staleGame() {
  return (
    !free &&
    !sessionOnly &&
    state !== "menu" &&
    readStored("opice") !== activeRaw
  );
}
function changedSave() {
  const firstWarning = saveProblem !== conflictText;
  reportSave(conflictText);
  if (firstWarning && state === "play") pause();
  if ($("libraryStatus")) $("libraryStatus").textContent = conflictText;
}
addEventListener("storage", (e) => {
  if (e.key !== null && e.key !== "opice") return;
  if (state === "menu") refreshSlot();
  else if (staleGame()) changedSave();
});

// Save the old pair before changing either member. A changed primary means
// the last write committed. Only roll back a value staged by this exchange.
function recoverSwap() {
  const raw = readStored(journalKey);
  if (raw === null) return "";
  if (raw === undefined) return storageBlocked;
  try {
    const { main, backup } = JSON.parse(raw);
    parseSave(main);
    if (backup !== null && typeof backup !== "string") throw Error();
    const current = readStored("opice"),
      previous = readStored(previousKey);
    if (current === undefined || previous === undefined) return storageBlocked;
    if (current === main && previous === main && backup !== main) {
      if (backup === null) localStorage.removeItem(previousKey);
      else {
        const problem = writeStored(previousKey, backup);
        if (problem) return problem;
      }
    }
    localStorage.removeItem(journalKey);
    return "";
  } catch {
    return "Obnovu předchozí pozice nelze dokončit. Ukládání je pozastavené.";
  }
}
// Web Locks serialize read-check-write sequences across tabs on secure origins.
// Legacy browsers still compare the complete input, including saves without a date.
function withSaveLock(run, fail) {
  function commit() {
    const problem = recoverSwap();
    if (problem) return fail(problem);
    return run();
  }
  if (navigator.locks)
    return navigator.locks
      .request("opice.save.v2", commit)
      .catch(() => fail("Uložení se nezdařilo. Zkus to znovu."));
  return commit();
}
function swapSave(previous, raw) {
  if (!previous.data || previous.raw === raw) return writeStored("opice", raw);
  const backup = readStored(previousKey);
  if (backup === undefined) return storageBlocked;
  let problem = writeStored(
    journalKey,
    JSON.stringify({ main: previous.raw, backup }),
  );
  if (problem) return problem;
  problem = writeStored(previousKey, previous.raw) || writeStored("opice", raw);
  const recovery = recoverSwap();
  return problem ? recovery || problem : "";
}
function snapshot() {
  return checkedSave({
    ...p,
    gameVersion:GAME_VERSION,
    x: P.x,
    y: P.y,
    z: P.z,
    v: 2,
    yaw,
    timers: loot.map((a) => a.wait),
    savedAt: Date.now(),
  });
}
function commitSave(raw) {
  const current = readStored("opice");
  if (current === undefined) return reportSave(storageBlocked);
  if (current !== activeRaw) return changedSave();
  const problem = writeStored("opice", raw);
  if (problem) return reportSave("Hra se neuložila. " + problem);
  activeRaw = raw;
  const data = JSON.parse(raw);
  savedAt = p.savedAt = data.savedAt;
  // Do not restore an older position over movement since the lock request.
  reportSave("");
  if (data.score > storedNumber("best", 0, 0, 1e12))
    writeStored("best", data.score);
}
function save(leaving = false) {
  if (!player || free || state === "menu") return;
  if (sessionOnly) return reportSave(storageBlocked);
  let raw;
  try {
    raw = snapshot();
  } catch (error) {
    return reportSave("Hra se neuložila. " + saveReason(error));
  }
  if (leaving) {
    // Navigation can cancel asynchronous requests. Never interrupt an exchange.
    saveGeneration++;
    if (readStored(journalKey) === null && readStored("opice") === activeRaw)
      commitSave(raw);
    return;
  }
  const generation = saveGeneration;
  return withSaveLock(
    () => {
      if (generation !== saveGeneration) return;
      commitSave(raw);
      if (state === "menu") refreshSlot();
    },
    (problem) => {
      if (generation === saveGeneration) reportSave(problem);
    },
  );
}
setInterval(() => {
  if (!hiddenTab&&state === "play") save();
}, 3000);
addEventListener("pagehide",() => save(true));
function resetInput() {
  autoRun = false;
  buffer = 0;
  pointer = null;
  keys = {};
  joy = [0, 0];
  aim = mouseAim = false;
  stickAxis = [0, 0];
  pad.querySelector("span").style.transform = "";
}
function home(discard = false) {
  clearBackupURL();
  if (!discard && staleGame()) {
    return confirmChoice(
      "Odejít do menu?",
      "<p>Automatická pozice patří jiné kartě. Neuložený postup v této kartě ztratíš. Přes Zrušit si ho můžeš uložit do ruční zálohy.</p>",
      "Odejít do menu",
      () => home(true),
    );
  }
  if (!discard) save();
  state = "menu";
  cam.fov = 58;
  cam.updateProjectionMatrix();
  releaseMouse();
  $("panel").hidden = $("hud").hidden = true;
  $("menu").hidden = $("sound").hidden = false;
  refreshSlot();
  stage.visible = true;
  if (player) player.visible = false;
}
function play() {
  clearBackupURL();
  state = "play";
  $("panel").hidden = $("menu").hidden = $("sound").hidden = true;
  $("hud").hidden = false;
  ui = 0;
  stage.visible = false;
  resetInput();
  screenEl.focus({ preventScroll: true });
  captureMouse();
}
function inspectSlot(key = "opice") {
  const raw = readStored(key);
  if (raw === undefined) return { raw, problem: storageBlocked };
  if (raw === null) return { raw, problem: "Zatím není uložena žádná hra." };
  try {
    return { raw, data: parseSave(raw) };
  } catch (error) {
    return {
      raw,
      problem: saveReason(error) + " Vyber zálohu v Uložených hrách.",
    };
  }
}
function refreshSlot() {
  const slot = inspectSlot();
  $("resume").hidden = $("resume").disabled = !slot.data;
  $("resume").classList.toggle("primary", !!slot.data);
  $("newGame").classList.toggle("primary", !slot.data);
  $("newGame").textContent = slot.raw == null ? "▶︎ HRÁT" : "NOVÁ HRA";
  $("where").textContent = slot.data ? progressLine(slot.data) : "";
  const info = $("slotInfo");
  info.textContent =
    slot.raw === null || slot.data ? settingWarning : slot.problem;
  info.hidden = !info.textContent;
}
function freshPlayer() {
  return {
    x: 0,
    z: 17,
    y: height(0, 17),
    hp: 100,
    b: 0,
    xp: 0,
    score: 0,
    bag: [0, 12, 6, 3, 2],
    slot: 0,
    st: 100,
    heat: 0,
    q: [0, 0, 0, 0, 0],
    kills: 0,
    time: 0,
  };
}
function start(i, intro = false) {
  resetSmoothing();
  hudMode.reset();fightCombo.reset();lastHurtAt=lastHitAt=-99;
  waterFxSystem?.clear();
  const slot = i === 2 ? null : inspectSlot();
  if(i===0&&slot.raw!=null)return newAdventure();
  if (i === 1 && !slot.data) {
    refreshSlot();
    page(
      "Nelze pokračovat",
      "<p>" +
        escapeText(slot.problem) +
        "</p>" +
        btn("Nastavení", "page:Nastavení"),
    );
    return;
  }
  saveGeneration++;
  activeRaw = slot?.raw;
  const restored = slot?.data;
  free = i === 2;
  sessionOnly = i === 0 && slot.raw === undefined;
  saveError = false;
  saveProblem = "";
  savedAt = 0;
  p = i === 1 ? restored : freshPlayer();
  p.seals ??= Array(24).fill(false);
  p.destination ??= 5;
  chronicle.reset();
  side.reset();
  town.reset();
  lights.reset();
  trials.reset();
  p.visited ??= [true];
  gate = 0;
  moveX = moveZ = grace = buffer = 0;
  surf = glide = exhausted = false;
  waiting.clear();loot.forEach((a,j)=>{a.wait=p.timers?.[j]||0;if(a.wait)waiting.add(a)});
  animals.forEach((a) => {
    a.dead = a.fear = a.cool = a.stun = 0;resetGait(a);
    a.hp = 65 + a.k * 12;
    place(a.o, a.x, a.z);
    a.idle = null;a.settled = undefined;
  });
  for (let a of people) {
    a.fear = 0;
    a.hat.visible = true;
    place(a.o, a.x, a.z);
    // 4.2.8: nová hra začíná s čistou pamětí chování – stav (odpočinek, povídání) musí odpovídat poloze
    a.brain = null;
    a.yielding = false;
  }
  for(const a of shots){scene.remove(a.o);a.gone=true}
  shots.length=0;fx.clear();pose.land=pose.speed=pose.turn=0;pose.idle=pose.effort=pose.lookYaw=pose.lookPitch=pose.turnRate=0;pose.tailSide={x:0,v:0};pose.tailBack={x:0,v:0};pose.focus=null;pose.focusAt=0;mood.reset();startledAt=-99;pose.extra.headX=pose.extra.bodyY=pose.extra.bodyX=pose.extra.bodyZ=0;
  l = -1;
  evolve();
  savedAt = p.savedAt || 0;
  if (immortal || free) p.hp = maxHealth();
  yaw = p.yaw || 0;
  player.rotation.y = PI + yaw;
  pitch = views[view][2];
  first = view === 1;
  mode = "";
  attach = ride = null;
  vy = until = roar = special = cool = dash = 0;
  drift.set(0, 0, 0);
  ground = true;
  combat.reset();
  // 4.8.6: výcvik jen v nové hře a jen dokud ho hráč nedokončil nebo nepřeskočil
  tutorialEnd(false);
  if (i === 0 && readStored(TUTORIAL_KEY) !== "1") tutorialBegin();
  if (!intro) play();
  else {
    state = "play";
    stage.visible = false;
  }
  nearby();
  fitUnderRoof();
  resolveWalls();
  P.y = max(P.y, height(P.x, P.z));
  hud();
  camera(true);
  if (intro) return chronicle.intro();
  msg(
    free
      ? "Volný průzkum • bez ukládání"
      : sessionOnly
        ? storageBlocked
        : matchMedia("(pointer:coarse)").matches
          ? "Mapa • vyber ostrov　 Akce • mluvit a lézt"
          : lastGamepad.length
            ? "View • ostrovy　 X • akce　 Start • pauza"
            : "M • ostrovy　 E • akce　 H • návod",
  );
}
function btn(s, f) {
  return '<button data-action="' + f + '">' + s + "</button>";
}
function page(title, body = "") {
  clearBackupURL();
  if (title === "Návod") return openGuide();
  if (state === "play") {
    $("hud").hidden = true;
    state = "pause";
    save();
    resetInput();
    releaseMouse();
  }
  $("menu").hidden = $("sound").hidden = true;
  $("panel").hidden = false;releaseMouse();focusPanel(title);
  if (title === "Průvodce") {
    $("panel").innerHTML = body;
    $("panel").scrollTop = 0;
    return;
  }
  if (title === "Nastavení")
    body = settingsBody();
  if (title === "Rekordy") {
    const bestTime = storedNumber("surfTime", null, 0, 15);
    body =
      "<p>Nejvyšší skóre • " +
      storedNumber("best", 0, 0, 1e12) +
      "<br>Slalom • " +
      (bestTime === null ? "zatím bez času" : bestTime.toFixed(2) + " s") +
      "</p>";
  }
  if (title === "Pauza") {
    body =
      '<button class="primary resumePlay" data-action="play">▶︎ Zpět do hry</button><p id="saveState">' +
      saveStatus() +
      "</p>" +

      '<div class="pauseGrid">' +
      (free ? "" : btn("Uložit hru · U", "manualSave")) +
      '<button class="library" data-action="library">Uložené hry a zálohy</button></div><hr><div class="pauseGrid">' +
      btn("Výzvy a odměny","extras")+
      btn("Vesnice","townOpen")+
      (p.crowned&&!free?btn("Majáky","lightsOpen"):"")+
      btn(fullscreen.label(),"fullscreen")+
      btn("Režim focení","startPhoto")+
      btn("Vzhled opice","outfit")+
      (free ? "" : btn("Deník výpravy", "chronicle.book")) +
      ["Souostroví", "Mapa", "Inventář", "Návod", "Nastavení","Hudba"]
        .map((a) =>
          btn(
            a,
            a === "Souostroví" ? "atlas" : a==="Hudba"?"jukebox":"page:" + a,
          ),
        )
        .join("") +
      btn("Zpět do vesnice", "travel:0") +
      "</div><hr>" +
      btn("Hlavní menu", "home");
  }
  if (title === "Mapa")
    body =
      '<canvas id="map" width="510" height="460"></canvas><p>Žlutý kosočtverec • pečeti   Žlutá tečka • úkoly   Červená • šelmy (s bílým okrajem útočí)   Modrá • turisté</p>';
  if (title === "Inventář")
    // 4.8.4: batoh jako karty – co předmět dělá, kolik ho mám a kde ho vzít
    body =
      '<div id="bag">' +
      bagCards(p.bag, p.slot)
        .map((c) =>
          '<button class="item' + (c.empty ? " empty" : "") + '" data-action="selectSlot:' + c.index + '" aria-pressed="' + c.selected + '">' +
          "<kbd>" + c.key + "</kbd><b>" + c.name + '</b><strong class="n">' + (c.count === null ? "" : "× " + c.count) + "</strong>" +
          "<span>" + c.use + "</span><small>" + (c.empty ? "Nemáš. " : "") + c.source + "</small></button>")
        .join("") +
      '</div><div id="bagSummary"><p><b>' + forms[l] + "</b> · stupeň " + (l + 1) + " z 10 · odehráno " + playTime(p.time) + "</p>" +
      "<h3>Úkoly ve vesnici · " + p.q.filter((v) => v === 2).length + "/" + tasks.length + "</h3><ul>" +
      tasks
        .map((a, i) => '<li class="' + (p.q[i] === 2 ? "done" : p.q[i] ? "open" : "") + '">' + names[i] + " · " +
          (p.q[i] === 2 ? "✓ hotovo" : p.q[i] ? a : "promluv si s postavou") + "</li>")
        .join("") +
      "</ul></div>";
  $("panel").scrollTop = 0;
  $("panel").innerHTML =
    "<h2>" +
    escapeText(title === "Inventář" ? "Batoh" : title) + // 5.0.0: stejné jméno jako tlačítko v HUD
    "</h2>" +
    body +
    (title === "Pauza" || body.includes('class="confirmBox"')
      ? ""
      : "<hr>" +
        btn(
          state === "menu" ? "Zpět" : "Zpět do hry",
          state === "menu" ? "home" : "play",
        ));

  if($("backupFile"))bindBackup();
  if (title === "Mapa") map(true);

}
function pause() {
  if(photo){leavePhoto();return}if(cinema){endFilm();if($("track")){chronicle.hold();return}}
  if (state === "play") page("Pauza");
}
addEventListener("blur",pause);
let mouseLockDeadline = 0,
  // 4.2.3: první pohyb po zachycení kurzoru bývá v prohlížeči nesmyslně velký – zahodí se.
  skipLockMoves = 0,
  hadLock = false,
  mouseAim = false,
  retryClick = false,
  hintTimer;
function releaseMouse() {
  mouseLockDeadline = 0;
  hadLock = retryClick = false;
  clearTimeout(hintTimer);
  $("mouseNote").hidden = true;
  if (document.pointerLockElement === screenEl) document.exitPointerLock?.();
}
function mouseFallback() {
  mouseLockDeadline = 0;
  if (
    state !== "play" ||
    document.pointerLockElement ||
    !matchMedia("(pointer:fine)").matches
  )
    return;
  $("mouseNote").hidden = false;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => ($("mouseNote").hidden = true), 3500);
}
function lockGained() {
  hadLock = true;
  skipLockMoves = 1;
  $("mouseNote").hidden = true;
}
function captureMouse() {
  if (!matchMedia("(pointer:fine)").matches || document.pointerLockElement)
    return;
  if (!screenEl.requestPointerLock) return mouseFallback();
  try {
    mouseLockDeadline = performance.now() + 220;
    screenEl.requestPointerLock()?.catch(mouseFallback);
  } catch {
    mouseFallback();
  }
}
document.onpointerlockerror = mouseFallback;
document.onpointerlockchange = () => {
  mouseLockDeadline = 0;
  if (document.pointerLockElement === screenEl) {
    if (state !== "play") return releaseMouse();
    lockGained();
  } else if (hadLock) {
    hadLock = false;
    pause();
  }
};
function quest(i) {
  if (!p.q[i]) {
    p.q[i] = 1;
    if (i === 3) p.race = 45;
    if (i === 4) p.base = p.kills;
  }
  play();
  msg(tasks[i]);
}
function finish(i) {
  if (p.q[i] !== 1) return;
  p.q[i] = 2;
  reward(30, 50);
  msg(names[i] + " • splněno! +30 🍌");
  burst(P);
}
function interact() {
  if(side.nearbyAction(true))return;
  if(town.nearbyAction(true))return;
  if(trials.nearbyAction(true))return;
  if(lights.nearbyAction(true))return;
  if (chronicle.finalAction()) return;
  if (mode) {
    mode = "";
    attach = null;
    vy = grace = buffer = 0;
    ground = false;
    return;
  }
  if (P.distanceTo(chest.position) < 2.7 && !p.treasure) {
    p.treasure = true;
    reward(50, 90);
    burst(P, 38);
    msg("Poklad jeskyně • +50 🍌");
    return;
  }
  for (let a of trees)
    if (!a.palm && hypot(P.x - a.x - 3, P.z - a.z) < 1.25 && P.y < a.y + 5.9) {
      attach = a;
      mode = "vine";
      return;
    }
  let n = npcs.find((a) => dist(a, P) < 3 && abs(a.o.position.y - P.y) < 4);
  if (n) {
    let i = n.i;
    page(
      names[i],
      "<p>" +
        chronicle.dialogue(i) +
        "</p><p>" +
        (p.q[i] === 2 ? "Splněno!" : tasks[i]) +
        "</p>" +
        (i===0?side.mailButton():"")+
        (!p.q[i]
          ? btn("Přijmout úkol", "quest:" + i)
          : i === 2 && p.q[i] === 1 && p.xp >= 50
            ? btn("Koupit vyšší skok", "upgrade")
            : ""),
    );
    return;
  }
  let branch = platforms.find(
    (b) =>
      b.branch &&
      !ground &&
      vy < 2 &&
      abs(P.x - b.x) < b.w / 2 + 0.5 &&
      abs(P.z - b.z) < b.d / 2 + 0.5 &&
      P.y < b.y - 0.3 &&
      P.y > b.y - max(2.4, 2.1 * player.scale.x),
  );
  if (branch) {
    attach = branch;
    mode = "hang";
    return;
  }
  let a = people.find(
    (a) => !a.guard && dist(P, a.o.position) < 2.6 && a.fear <= 0,
  );
  if (a) {
    if (a.snack) {
      p.bag[4]++;
      prank("Svačina", 50);
    } else prank("Klobouk", 25);
    scare(a);
    return;
  }
  for (let a of trees)
    if (dist(a, P) < 2.1 && P.y < a.y + a.h + 0.1) {
      attach = a;
      mode = "climb";
      return;
    }
  if (height(P.x, P.z) > 4) mode = "rock";
}
function prank(name, n) {
  let bonus = t - last < 4 && combo !== name ? 2 : 1;
  last = t;
  combo = name;
  p.score += bonus * n;
  p.heat = min(5, p.heat + 0.67);
  msg(name + " +" + bonus * n + (bonus > 1 ? " • kombo!" : ""));
  tone(310, 0.29, 810);
}
function scare(a) {
  a.fear = 3;
  a.hat.visible = false;
  tone(630, 0.29, 1250, "triangle");
}
const combat=(()=>{
 const hud=document.createElement("section");
 hud.id="battleFX";hud.setAttribute("aria-live","polite");hud.hidden=true;
 hud.innerHTML='<div id="foe"><strong></strong><span></span><i><em></em><b></b></i></div><div id="victory"><small>✦ &nbsp; VÍTĚZSTVÍ &nbsp; ✦</small><strong></strong><span>+8 banánů　+20 XP　+4 kamínky　+1 kokos</span></div><div id="incoming"></div>';
 document.body.append(hud);
 const foe=$("foe"),winEl=$("victory"),incoming=$("incoming"),pos=V(),arc=new T.Mesh(new T.RingGeometry(.79,1,32,1,0,2.52),new T.MeshBasicMaterial({color:0xffe684,transparent:true,side:T.DoubleSide,depthWrite:false}));
 // Tapered swipe and short impact rays are drawn from reusable geometry.
 const points=arc.geometry.attributes.position;
 for(let j=0;j<=32;j++){
   const k=1-.145*Math.sin(j*PI/32);
   points.setXYZ(j,points.getX(j+33)*k,points.getY(j+33)*k,0);
 }
 arc.renderOrder=8;arc.material.depthTest=false;
 const rays=[],scheme=[0,1.3,1.86,2.4,3.55,4.6,5.25,5.85];
 for(const a of scheme){
   for(const [offset,len] of [[-.09,.33],[.016,.87],[.1,.38]])rays.push(cos(a+offset)*len,sin(a+offset)*len,0);
 }
 const burstGeo=new T.BufferGeometry();
 burstGeo.setAttribute("position",new T.Float32BufferAttribute(rays,3));
 const spark=new T.Mesh(burstGeo,new T.MeshBasicMaterial({color:0xffe576,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false}));
 spark.renderOrder=9;let impactAt=-1;
 scene.add(arc,spark);arc.visible=spark.visible=false;
 const labels=Array.from({length:8},()=>{
   const div=document.createElement("div");div.className="hitNumber";hud.append(div);div.hidden=true;
   return {div,start:-10,q:V()};
 });
 for(const a of animals)a.unit=a.o.scale.x;
 let cursor=0,enemy=null,showUntil=0,winTo=0,swingAt=-2,flip=1,sweep=false,critAt=-9;
 // 4.9.1: varování před útokem šelmy a pulz počítadla série
 const warn=document.createElement("div");warn.id="beastWarn";warn.textContent="!";warn.hidden=true;hud.append(warn);
 function comboPulse(n){
   const box=$("fightCombo");box.dataset.tier=comboTier(n);
   if(n>=2&&!reduceMotion.matches)box.animate([{transform:"scale(1.35)"},{transform:"scale(1)"}],220);
 }
 function reset(){
   impactAt=-1;spark.visible=arc.visible=false;hud.hidden=true;enemy=null;winTo=showUntil=0;swingAt=-2;
   for(const a of animals){a.flash=0;a.windup=0;a.posed=false;a.missedAt=-9;a.o.scale.setScalar(a.unit);a.o.rotation.z=0}
   for(const b of labels)b.start=-10;
 }
 function focus(a){
   enemy=a;showUntil=t+3.6;
   foe.firstChild.textContent=beasts[a.k];
   foe.children[1].textContent=Math.ceil(a.hp)+" / "+(65+a.k*12);
   foe.lastChild.lastChild.style.width=(100*a.hp/(65+a.k*12))+"%";
 }
 function swing(k,big=false){
   swingAt=t;flip*=-1;sweep=big;
   arc.material.color.setHex(k?0x9deffd:big?0xff822c:0xffea8a);
 }
 function hit(a,old,critical=false){
   a.flash=t+.26;focus(a);lastHitAt=t;const series=fightCombo.hit(t);critAt=critical?t:-9;
   comboPulse(series);
   spark.position.copy(a.o.position);spark.position.y+=a.k===7?1.83:1.04;impactAt=t;
   spark.material.color.setHex(critical?0xff7a2e:a.hp?0xffef99:0xffbb39);
   const v=labels[cursor++%labels.length];v.q.copy(a.o.position);v.q.y+=a.k===7?2.45:1.9;v.start=t;
   v.div.textContent="−"+Math.round(old-a.hp)+(critical?"!":"");v.div.classList.toggle("lastHit",!a.hp);v.div.classList.toggle("crit",critical);v.div.classList.remove("miss");
   foe.lastChild.firstChild.getAnimations().forEach(x=>x.cancel());foe.lastChild.firstChild.style.width=100*old/(65+12*a.k)+"%";
   foe.lastChild.firstChild.animate([{width:100*old/(65+12*a.k)+"%"},{width:100*a.hp/(65+12*a.k)+"%"}],{duration:420,fill:"forwards"});
   if(P.distanceTo(a.o.position)<4&&!aim)player.rotation.y=Math.atan2(a.o.position.x-P.x,a.o.position.z-P.z);
   tone(100,.1,37,"triangle",.09);buzz(24);
 }
 function win(a){
   winEl.children[1].textContent=beasts[a.k]+" poražen"+(a.k===3||a.k===7?"a":a.k===6?"o":"");
   // odměna naskakuje po štítcích (čísla odpovídají tomu, co damage() opravdu přičítá)
   winEl.lastChild.innerHTML=rewardChips({bananas:8,xp:20,stones:4,coconuts:1}).map((x,i)=>'<u class="chip" style="animation-delay:'+(.18+i*.16)+'s">'+x+"</u>").join("");
   if(notice<t+1.3)$("toast").textContent="";winTo=t+3;burst(a.o.position,38);tone(720,.46,1320);buzz(62);
   winEl.animate([{opacity:0,transform:"translate(-50%,18px) scale(.8)"},{opacity:1,transform:"translate(-50%,0) scale(1)"}],240);
 }
 function hurt(a){
   if(!immortal&&!free){lastHurtAt=t;incoming.animate([{opacity:.95},{opacity:0}],380);if(enemy!==a){focus(a);foe.lastChild.firstChild.style.width="0"}}
 }
 function frame(){
   hud.hidden=state!=="play";arc.visible=spark.visible=false;
   if(hud.hidden)return;
   const h=(t-impactAt)/.31;
   if(h>=0&&h<1){
      spark.visible=true;spark.quaternion.copy(cam.quaternion);spark.scale.setScalar((.44+.96*h)*(t-critAt<.4?1.7:1));
      spark.material.opacity=1-h*h;
   }
   const f=(t-swingAt)/.32;
   if(f>=0&&f<1){
     const u=sin(PI*f),y=player.rotation.y;
     const arm=player.limbs[flip>0?0:2];arm.rotation.x=-2.05*u;arm.rotation.z=flip*.6*u;
     arc.visible=true;arc.position.copy(P);arc.position.y+=bodySize*(1.15+.23*u);
     arc.rotation.set(PI/2-flip*.32,y,flip*(f-.5)*2.9-1.25,"YXZ");arc.rotation.z+=PI/2;
     if(first){
       arc.position.x-=sin(yaw)*1.25;arc.position.z-=cos(yaw)*1.25;
     }
     arc.scale.setScalar(sweep?1+4.8*f:(1.12+.66*u)*max(.97,player.scale.x));arc.material.opacity=.88*u;
   }
   foe.hidden=!enemy||showUntil<t||!!enemy.dead;
   if(!foe.hidden){foe.classList.toggle("low",enemy.hp<.3*(65+12*enemy.k));foe.classList.toggle("stunned",enemy.stun>0)}
   // vykřičník nad šelmou, která se právě chystá zaútočit
   let striker=null;for(const a of animals)if(a.windup&&!a.dead){striker=a;break}
   warn.hidden=!striker;
   if(striker){
     pos.copy(striker.o.position);pos.y+=striker.k===7?3.1:2.2;pos.project(cam);
     const on=abs(pos.x)<.95&&abs(pos.y)<.9&&abs(pos.z)<1;warn.hidden=!on;
     warn.style.left=(50+pos.x*50)+"%";warn.style.top=(50-pos.y*50)+"%";
   }
   winEl.hidden=t>winTo||!winTo;
   cam.updateMatrixWorld();
   if(!foe.hidden){
     pos.copy(enemy.o.position);pos.y+=enemy.k===7?3.5:2.55;pos.project(cam);
     const on=abs(pos.x)<.85&&abs(pos.y)<.72&&abs(pos.z)<1;
     foe.style.left=(on?clamp(50+pos.x*50,22,78):50)+"%";
     foe.style.top=(on?clamp(50-pos.y*50,24,71):28)+"%";
   }
   for(const v of labels){
     const f=(t-v.start)/.82;v.div.hidden=f>=1||f<0;if(v.div.hidden)continue;
     pos.copy(v.q).project(cam);const on=abs(pos.z)<1&&abs(pos.x)<.92;
     v.div.style.left=(on?clamp(50+50*pos.x,8,90):57)+"%";
     v.div.style.top=(on?clamp(50-50*pos.y,33,75):46)+"%";
     v.div.style.transform="translate(-50%,"+(-44*f)+"px) scale("+(1+.36*sin(f*PI))+")";
     v.div.style.opacity=min(1,(1-f)*3);
   }
 }
 // 5.0.0: výpad šelmy, kterému hráč uhnul – hráč má vidět, že to bylo minutí, ne že se nic nestalo
 function miss(a){
   const v=labels[cursor++%labels.length];v.q.copy(P);v.q.y+=bodySize*2.1;v.start=t;
   v.div.textContent="Vedle!";v.div.classList.remove("lastHit","crit");v.div.classList.add("miss");
   toneAt(a.o.position,620,.16,240,"sine",.04);
 }
 return {swing,hit,miss,win,hurt,frame,reset,engaged:()=>enemy&&t<showUntil-.9&&dist(P,enemy.o.position)<4};
})();

// 4.9.1: zásah šelmy na konci přípravy (stejná čísla jako dřív: 12 + 2 × druh)
function bite(a) {
  combat.hurt(a);
  if (immortal) return;
  const hit = Math.round((12 + a.k * 2) * (p.runs?.hard ? HARD.biteBoost : 1)); // 5.4.0: těžší svět
  p.hp = max(0, p.hp - hit);
  mood.set("hurt", t);
  tone(105, 0.44, 34, "sawtooth");
  msg(beasts[a.k] + " • −" + hit + " zdraví", 1.1);
  $("meters").animate([{ boxShadow: "0 0 0 5px #ff5947" }, { boxShadow: "0 0 0 0 transparent" }], 550);
}
// postoj šelmy: příprava útoku a reakce na zásah podle druhu; mění jen měřítko a náklon modelu
function beastPose(a, o) {
  let y = 1, xz = 1, z = 1;
  if (a.windup) { const w = windupPose(1 - (a.windup - t) / FIGHT.windup); y = w.y; xz = w.xz; z = w.z; }
  else if (a.flash > t) { const r = hitReaction(a.k, FIGHT.flash - (a.flash - t)); o.rotation.z += r.roll; y = r.y; xz = r.xz; z = r.z; }
  else if (a.stun > 0) { o.rotation.z += 0.09 * sin(t * 17); y = 0.94; }
  else if (!a.posed) return;
  a.posed = y !== 1 || xz !== 1 || z !== 1 || a.stun > 0;
  o.scale.set(a.unit * xz, a.unit * y, a.unit * xz * z);
}
function damage(a, n) {
  if(a.dead)return;
  // 4.9.1: každý třetí zásah v sérii je kritický (×1,5 a krátké omráčení)
  const critical=isCritical(nextSeries(fightCombo.state.count,fightCombo.state.last,t,HUD.comboWindow));
  const amount=hitDamage(n*(gift(1)?1.3:1),critical)/(p.runs?.hard?HARD.toughness:1),before=a.hp; // 5.4.0: těžší svět
  a.hp=max(0,a.hp-amount);combat.hit(a,before,critical);
  burst(a.o.position, critical?14:5);
  a.fear = max(0.45, a.fear);a.windup=0;
  if(critical&&a.hp>0){a.stun=max(a.stun||0,FIGHT.critStun);tone(880,.16,1500,"triangle",.1)}
  toneAt(a.o.position, 110, 0.2, 41, "square");
  if (a.hp <= 0) {
    a.dead = 28;
    p.kills++;
    p.bag[1] += 4;
    p.bag[3]++;
    reward(8, 20);
    if (p.runs?.hard) { reward(HARD.bonusBananas, HARD.bonusXp); msg("Těžší svět · +" + HARD.bonusBananas + " banány navíc", 2); }
    combat.win(a);
    action("win", 1.1);mood.set("joy",t);
  }
}
const targets=[...people,...animals,...cars];
const projectiles=Array.from({length:12},()=>{
 const models=[null,poly(scene,0x575361,0,0,0,.17,.17,.17),banana(scene,0,0,0),poly(scene,brown,0,0,0,.51,.51,.51)];
 for(let i=1;i<models.length;i++)scene.remove(models[i]);
 return {models,v:V(),gone:true};
});
function use() {
  if (t < cool) return;
  cool = t + 0.36;
  tutorialAttacks++;
  let k = p.slot;
  if (k && !p.bag[k]) {
    msg("Batoh je prázdný");
    return;
  }
  if (k) p.bag[k]--;
  if (k === 4) {
    reward(1);
    return;
  }
  action("hit");combat.swing(k);
  tone(160, 0.11, 60);
  if (k === 3 && ride) {
    prank("Kokos na střeše", 15);
    burst(P);
    return;
  }
  if (!k) {
    nearby();for (let a of animals)
      if (!a.dead && P.distanceTo(a.o.position) < 2.5 + l * 0.23 && !blockedHit(a.o.position))
        damage(a, (ground ? 1 : 2) * (10 + l * 10) * fistBoost(p.town)); // 5.3.0: dílna
    return;
  }
  const shot=projectiles.find(a=>a.gone);
  if(!shot){p.bag[k]++;return}
  const o=shot.o=shot.models[k];shot.k=k;shot.gone=false;scene.add(o);o.rotation.set(0,0,0);
  o.position.copy(P);
  o.position.y += 1.35 * bodySize;
  let v = shot.v.set(-sin(yaw), 0.24 - (view === 4 ? 0.22 : pitch), -cos(yaw))
    .normalize()
    .multiplyScalar(23);
  let target = targets
    .filter((a) => !a.dead && !(a.fear > 0) && dist(P, a.o.position) < 18)
    .find(
      (a) => aimProbe.copy(a.o.position).sub(P).normalize().dot(v) > 0.93 * 23,
    );
  if (target) {
    v.copy(target.o.position).sub(o.position);
    v.y += 1.2 + v.length() ** 2 * 0.017;
    v.normalize().multiplyScalar(23);
  }
  shots.push(shot);
}
function press(c) {
  if(cinema){endFilm();return}
  if (c === "Escape") {
    if (!$("panel").hidden && $("cancel")) return $("cancel").click();
    if (!$("panel").hidden && $("library")) return closeLibrary();
    if(state==="play")pause();else if(state==="pause")play();else home();
    return;
  }
  if (
    c === "KeyU" &&
    (state === "play" || (state === "pause" && $("saveState")))
  )
    return manualSave();
  if (state !== "play") return;
  keys[c] = 1;
  if (c === "KeyB" && !free) return chronicle.book();
  if (c === "KeyM") return atlas();
  if (c === "KeyK") return page("Nastavení");
  if(c==="KeyN")return side.open();
  if (c === "KeyV") {
    autoRun = !autoRun;
    msg(autoRun ? "Automatický běh" : "Ruční pohyb", 0.8);
  }
  if (c === "KeyS" || c === "ArrowDown") autoRun = false;
  if (c === "Tab") page("Inventář");
  if (c === "KeyC") chooseView((view + 1) % views.length);
  if (c === "Home") resetZoom();
  if (c === "KeyE") interact();
  if (c === "KeyF") collect(2.6);
  if (c.startsWith("Digit") && +c[5] >= 1 && +c[5] <= 5) p.slot = +c[5] - 1;
  if (c === "Use") use();
  if(c==="Space"&&side.jump())return;
  if (c === "Space") buffer = 0.16;
  if (c === "Space" && (ground || mode || grace > 0 || P.y < 0)) {
    buffer = grace = 0;
    let high = mode || P.y > height(P.x, P.z) + 2;
    vy = (high ? 10 : 9.75) + l * 0.26 + (p.q[2] === 2 ? 2 : 0);
    if (gift(6)) vy *= Math.sqrt(1.2);
    if (high && !mode) drift.set(moveX * 2, 0, moveZ * 2);
    if (mode === "vine")
      drift.set(moveX * 6.5, 0, 8.5 * cos(t * 2) + moveZ * 5.5);
    mode = "";
    attach = null;
    ride = null;
    ground = false;
    tone(220, 0.3, 580);buzz(19);
  }
  if (c === "KeyQ" && t >= roar) {
    roar = t + (gift(8) ? 2 : 4);
    action("roar", 1);
    roarSound();buzz(90);
    let n = 0;
    for (let a of people)
      if (dist(P, a.o.position) < 8 && !a.guard) {
        scare(a);
        n++;
      }
    if (n >= 2) prank("Poplach", 100);
    for (let a of animals)
      if (dist(P, a.o.position) < 5 + l) a.fear = 1 + l * 0.4;
  }
  if (c === "KeyG") {
    action("wave", 1);
    player.rotation.y = yaw;
    player.head.rotation.z = 0.27;
    let a = people.find(
      (a) => a.photo && a.fear <= 0 && dist(P, a.o.position) < 6,
    );
    if (a) {
      prank("Fotka", 30);
      scare(a);
    }
  }
  if (c === "KeyR" && t >= special) {
    special = t + 2;
    if (l < 5) dash = t + 0.23;
    else {
      burst(P, 26);
      action("hit");combat.swing(0,true);
      tone(100, 0.53, 22);
      for (let a of animals)
        if (!a.dead && P.distanceTo(a.o.position) < 6) damage(a, 45 + l * 13);
    }
  }
}
addEventListener("keydown",(e) => {
  if(e.code==="F3"){e.preventDefault();if(!e.repeat)diagnostics.toggle();return}
  if(photo){photoKey(e);return}
  if(cinema){e.preventDefault();if(!e.repeat)endFilm();return}
  if(contextLost||panelTab(e)||chronicle.key(e))return;
  if (e.target.matches?.("textarea,input")) {
    if (e.code === "Escape") e.target.blur();
    return;
  }
  if (guideVisible()) {
    if (e.code === "Escape" || e.code === "KeyH") {
      e.preventDefault();
      if (!e.repeat) closeGuide();
    } else if (e.code === "Tab") {
      const buttons = $("guide").querySelectorAll("button");
      const next = e.shiftKey ? buttons[buttons.length - 1] : buttons[0];
      if (
        document.activeElement ===
        (e.shiftKey ? buttons[0] : buttons[buttons.length - 1])
      ) {
        e.preventDefault();
        next.focus();
      }
    }
    return;
  }
  if (
    e.code === "KeyH" &&
    (state === "play" || $("panel").hidden || $("saveState"))
  ) {
    if (!e.repeat) openGuide();
    return;
  }
  if (state === "play" && (e.code === "Tab" || e.code === "Space"))
    e.preventDefault();
  if (
    e.code === "Tab" &&
    state !== "play" &&
    !(
      state === "pause" &&
      $("panel").querySelector("h2")?.textContent === "Inventář"
    )
  )
    return;
  if (
    state === "pause" &&
    ["KeyM", "Tab", "KeyK"].includes(e.code) &&
    !e.repeat
  ) {
    e.preventDefault();
    play();
    return;
  }
  if (!e.repeat) press(e.code);
});
addEventListener("keyup",(e) => (keys[e.code] = 0));
let pointer = null,
  px,
  py;
const screenEl = renderer.domElement;
screenEl.tabIndex = -1;
screenEl.oncontextmenu = (e) => e.preventDefault();
screenEl.onpointerdown = (e) => {
  if(cinema){endFilm();return}
  if (state !== "play") return;
  if (e.pointerType === "mouse") {
    if (e.button === 1) {
      e.preventDefault();
      openGuide();
      return;
    }
    if (!document.pointerLockElement) {
      const lockClick = !$("mouseNote").hidden && !retryClick;
      retryClick = true;
      captureMouse();
      if (lockClick && e.button === 0) return;
    }
    if (e.button === 2) aim = mouseAim = true;
    else if (e.button === 0) use();
    return;
  }
  if (pointer !== null) return;
  pointer = e.pointerId;
  px = e.clientX;
  py = e.clientY;
  screenEl.setPointerCapture(pointer);
};
addEventListener("pointermove",(e) => {
  if (state !== "play"||contextLost||cinema) return;
  const mouse = e.pointerType === "mouse";
  // Some browsers recenter the cursor before granting pointer lock.
  if (
    mouse &&
    !document.pointerLockElement &&
    performance.now() < mouseLockDeadline
  )
    return;
  // Browsers can deny re-lock immediately after Escape. Relative movement
  // remains usable over the whole game, including its non-modal HUD.
  if (!mouse && pointer !== e.pointerId) return;
  if (mouse && (document.pointerLockElement || hadLock)) {
    if (skipLockMoves > 0) { skipLockMoves--; return; }
    // Skok o stovky bodů za jediný pohyb je chyba prohlížeče, ne pohyb ruky.
    if (abs(e.movementX) > 350 || abs(e.movementY) > 350) return;
  }
  const dx = mouse ? e.movementX : e.clientX - px,
    dy = mouse ? e.movementY : e.clientY - py;
  const factor = sensitivity * (aim ? 0.52 : 1);
  yaw -= dx * 0.0036 * factor;
  pitch = clamp(pitch + dy * 0.0032 * factor * (invertY ? -1 : 1), -0.82, 1.18);
  if (!mouse) {
    px = e.clientX;
    py = e.clientY;
  }
});
// 4.2.3: kolečko nahoru přibližuje, dolů oddaluje – ve všech pěti pohledech i při míření.
// Krok je úměrný otočení kolečka, takže plynule funguje i touchpad.
let zoomBlocked=false,zoomReach=1;
function zoomCamera(steps){
  if(state!=="play"||!steps)return;
  const f=Math.exp(clamp(steps,-3,3)*.11);
  if(aim){aimFov=clamp(aimFov*f,20,60);storeSetting("aimFov",aimFov)}
  else if(first){firstFov=clamp(firstFov*f,35,95);storeSetting("firstFov",firstFov)}
  else{
    // 4.2.5: pod střechou nebo u stěny se číslo nemění, když se kamera nemůže pohnout.
    if(zoomBlocked&&f>1){msg(views[view][0]+" · dál oddálit nejde – překáží střecha nebo stěna",.9);return}
    // Přiblížení začne od skutečné vzdálenosti, takže je vidět hned.
    const from=zoomBlocked?min(zoom,max(.4,zoomReach)):zoom;
    zoom=clamp(from*f,.4,2.4);storeSetting("zoomFactor",zoom)
  }
  zoomNote();
  if ($("set1") && !$("panel").hidden) refreshSettings(); // 4.8.5: zaškrtnutí pohledu se v Nastavení hned překreslí
}
function resetZoom(){
  zoom=1;firstFov=76;aimFov=43;
  for(const [k,v] of [["zoomFactor",1],["firstFov",76],["aimFov",43]])storeSetting(k,v);
  zoomNote();
}
function zoomNote(){
  const n=x=>x.toFixed(2).replace(".",",");
  msg(aim?"Míření · přiblížení "+n(43/aimFov)+"× · "+Math.round(aimFov)+"°"
    :first?views[view][0]+" · přiblížení "+n(76/firstFov)+"× · "+Math.round(firstFov)+"°"
    :views[view][0]+" · přiblížení "+n(1/zoom)+"×",.9);
}
screenEl.onwheel = (e) => {
  if (state !== "play") return;
  e.preventDefault();
  const lines=e.deltaMode===1?e.deltaY*33:e.deltaMode===2?e.deltaY*400:e.deltaY;
  zoomCamera(lines/100);
};
function releasePointer(e) {
  if (e.pointerType === "mouse") aim = mouseAim = false;
  if (e.pointerId === pointer) pointer = null;
}
addEventListener("pointerup", releasePointer);
addEventListener("pointercancel", releasePointer);
screenEl.onlostpointercapture = releasePointer;
for (let [s, c] of Object.entries({
  Skok: "Space",
  Akce: "KeyE",
  Útok: "Use",
  Sběr: "KeyF",
  Řev: "KeyQ",
  "Spec.": "KeyR",
  Tvář: "KeyG",
  Pohled: "KeyC",
  Batoh: "Tab",
  Běh: "KeyV",
})) {
  let b = document.createElement("button");
  b.textContent = s;
  b.dataset.key = c; // 4.8.0: HUD umí zvýraznit tlačítko dostupné akce
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    press(c);
  };
  b.onlostpointercapture = () => (keys[c] = 0);
  $("keys").append(b);
}
let pad = $("pad");
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  pad.onpointermove(e);
};
pad.onpointermove = (e) => {
  if (!pad.hasPointerCapture(e.pointerId)) return;
  let a = pad.getBoundingClientRect();
  let x = (e.clientX - a.left - a.width / 2) / (a.width * 0.39),
    z = (a.top + a.height / 2 - e.clientY) / (a.height * 0.39);
  let d = max(1, hypot(x, z));
  joy =
    d === 1 && hypot(x, z) < 0.14
      ? [0, 0]
      : [(x / d) * min(d, 1.15), (z / d) * min(d, 1.15)];
  pad.firstChild.style.transform =
    "translate(" + (x / d) * 33 + "px," + (-z / d) * 33 + "px)";
};
pad.onlostpointercapture = () => {
  joy = [0, 0];
  pad.firstChild.style.transform = "";
};
function collect(r) {
  for (let a of lootNear(P))
    if (
      !a.wait &&
      abs(a.x - P.x) < r &&
      dist(a, P) < r &&
      abs(a.y - P.y) < 1.9
    ) {
      waiting.add(a);a.wait = a.k === 2 ? 90 : 23;buzz(14);
      if (a.k === 1) {
        const got = 3 + stoneBonus(p.town); // 5.3.0: dílna
        p.bag[1] += got;
        msg("+" + got + (got > 4 ? " kamínků" : " kamínky"));
        tone(355);
      } else {
        p.bag[2]++;
        reward(a.k === 2 ? 25 : 1, a.k === 2 ? 25 : 3);
        burst(P, 5);
      }
    }
}
const riderProbe = V(),
  rideLocal = V(),
  oldVehicle = V(),
  aimProbe = V();
// Solid steps have full-height walls. Thin platforms also need bottom and edge tests.
// Use a swept vertical interval so a jump only stops when it actually reaches a ceiling.
function platformContacts(old, floor, previousX, previousZ) {
  const radius = 0.36 * player.scale.x,
    head = 2.2 * bodySize;
  for(const a of localHuts){
    const top=roofTop(a,P.x,P.z);
    if(top===-Infinity)continue;
    const under=a.deck+((abs(P.z-a.z-2)<.5+radius&&abs(P.x-a.x)<2.5+radius)?3.435:3.70);
    if(old>=top-.20 && vy<=0)floor=max(floor,top);
    else if(old<under&&P.y+head>under){
      P.y=under-head-.001;
      vy=min(vy,0);
    }
  }
  for (const b of localFloors) {
    const hw = b.w / 2 + radius,
      hd = b.d / 2 + radius,
      dx = P.x - b.x,
      dz = P.z - b.z;
    if (abs(dx) >= hw || abs(dz) >= hd) continue;
    const bottom = b.y - b.h;
    if (old >= b.y - 0.18 && vy <= 0) {
      floor = max(floor, b.y);
      if (!ground && P.y < b.y + 0.5) {
        P.x = clamp(P.x, b.x - b.w / 2, b.x + b.w / 2);
        P.z = clamp(P.z, b.z - b.d / 2, b.z + b.d / 2);
      }
      continue;
    }
    if (b.solid || old >= b.y - 0.07) continue;
    if (old + head <= bottom + 0.001) {
      if (vy > 0 && P.y + head >= bottom) {
        P.y = bottom - head;
        vy = 0;
      }
      continue;
    }
    // A player leaving a branch or climbing onto the pier must be able to step up.
    if (ground && b.y - old <= (b.hut&&!b.hut.high?.58:.42) && vy <= 0) {
      floor = max(floor, b.y);
      continue;
    }
    if (abs(previousX - b.x) >= hw)
      P.x = b.x + Math.sign(previousX - b.x) * (hw + 0.001);
    else if (abs(previousZ - b.z) >= hd)
      P.z = b.z + Math.sign(previousZ - b.z) * (hd + 0.001);
    else if (!b.branch && floor + head <= bottom) {
      P.y = bottom - head;
      vy = min(0, vy);
    }
  }
  return floor;
}
function physics(dt) {
  nearby();
  lid.rotation.x = p.treasure ? -1.35 : 0;
  p.time += dt;
  p.heat = max(0, p.heat - dt * 0.063);
  if (mode) {
    ground = false;
    grace = 0;
  } else if (ground) grace = 0.115;
  else grace = max(0, grace - dt);
  if (buffer > 0 && ground) {
    let held = keys.Space;
    press("Space");
    keys.Space = held;
  }
  buffer = max(0, buffer - dt);
  yaw += ((keys.KeyJ || 0) - (keys.KeyL || 0)) * dt * 2.35;
  let x =
      (keys.KeyD || keys.ArrowRight || 0) -
      (keys.KeyA || keys.ArrowLeft || 0) +
      joy[0] +
      stickAxis[0],
    z =
      (keys.KeyW || keys.ArrowUp || +autoRun) -
      (keys.KeyS || keys.ArrowDown || 0) +
      joy[1] +
      stickAxis[1];
  x = clamp(x, -1, 1);
  z = clamp(z, -1, 1);
  if (p.st < 1) exhausted = true;
  if (p.st > 25) exhausted = false;
  let run =
    (keys.ShiftLeft || keys.ShiftRight || hypot(...joy) > 1) &&
    !exhausted &&
    !!(x || z);
  let speed = (run ? 10.3 : 6.25) + l * 0.28,
    d = max(1, hypot(x, z));
  let k = 1 - Math.exp(-dt * (ground ? 26 : 14));
  moveX += ((cos(yaw) * x - sin(yaw) * z) / d - moveX) * k;
  moveZ += ((-sin(yaw) * x - cos(yaw) * z) / d - moveZ) * k;
  let dx = abs(moveX) < 0.01 ? 0 : moveX,
    dz = abs(moveZ) < 0.01 ? 0 : moveZ;
  glide = !!(
    keys.Space &&
    !mode &&
    !ground &&
    vy < 0 &&
    (glide || vy < -10.3) &&
    P.y > max(0.45, height(P.x, P.z) + 0.48)
  );
  surf = false;
  if (mode === "climb" && z < 0 && P.y <= attach.y + 0.1) {
    mode = "";
    attach = null;
  }
  p.st = clamp(p.st + dt * (run ? (gift(4) ? -9 : -18) : 10), 0, 100);
  if (t < dash) {
    speed = 19;
    if (!(dx || dz)) {
      dx = cos(yaw);
      dz = -sin(yaw);
    }
  }
  if (dx || dz || aim) {
    let delta = (aim ? yaw + PI : Math.atan2(dx, dz)) - player.rotation.y;
    player.rotation.y +=
      Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * 17));
  }
  let a = attach,
    h = height(P.x, P.z);
  if (mode === "climb") {
    let f = Math.atan2(P.x - a.x, P.z - a.z) + x * dt * 2;
    P.x = a.x + sin(f) * (a.r + 0.42);
    P.z = a.z + cos(f) * (a.r + 0.42);
    player.rotation.y = f + PI;
    P.y = clamp(P.y + z * dt * 4, a.y, a.y + a.h);
    if (P.y >= a.y + a.h) {
      if (a.palm) {
        p.bag[3]++;
        msg("Kokos +1");
        vy = 5;
        drift.set(-sin(yaw) * 4, 0, -cos(yaw) * 4);
      }
      mode = "";
      finish(1);
      ground = !a.palm;
      if (!a.palm) vy = 0;
    }
  } else if (mode === "vine") {
    P.set(
      a.x + 3,
      a.y + 9 - 7 * cos(0.61 * sin(t * 2)) - 1.3 * player.scale.x,
      a.z + 7 * sin(0.61 * sin(t * 2)),
    );
    player.rotation.y = 0;
  } else if (mode === "hang") {
    P.y = a.y - 1.6 * player.scale.x;
    if (z > 0.2) {
      P.y = a.y;
      mode = "";
      ground = true;
      vy = 0;
    }
  } else {
    let swimming = h < -0.4 && P.y < 0;
    surf = h < -0.4 && P.y < 0.51 && vy <= 0 && hypot(P.x, P.z) > 72;
    if (surf) speed = (run ? 27 : 18) * (gift(5) ? 4 / 3 : 1);
    else if (swimming) speed = 3;
    if (glide) speed = 14;
    const previousX = P.x,
      previousZ = P.z;
    P.x = clamp(P.x + (dx * speed + drift.x) * dt, -320, 320);
    P.z = clamp(P.z + (dz * speed + drift.z) * dt, -320, 320);
    drift.multiplyScalar(1 - dt * 2);
    fitUnderRoof();
    resolveWalls(previousX, previousZ);
    if(pushOutOfCars())resolveWalls();
    let floor = max(surf ? 0.29 + 0.095 * sin(t * 4) : -0.39, height(P.x, P.z));
    if (mode === "rock") {
      P.y = max(floor, P.y + z * dt * 4);
      vy = 0;
      if (P.y > floor + 2 || floor < 3) mode = "";
    } else {
      let old = P.y;
      vy -= dt * 20;
      if(glide)vy=max(p.side.best[0]||p.side.best[1]?-1.16:gift(2)?-1.46:-2.2,vy);
      P.y += vy * dt;
      const wasRiding = ride;
      ride = null;
      floor = platformContacts(old, floor, previousX, previousZ);
      for (let w of localWalls)
        if (w.rock && old >= w.y + w.h - 0.08 && dist(P, w) < w.r && vy <= 0)
          floor = max(floor, w.y + w.h);
      for (let c of cars) {
        if(abs(c.o.position.x-P.x)>5||abs(c.o.position.z-P.z)>5)continue;
        let q = vehicleCoords(c.o,P,riderProbe);
        if (
          abs(q.x) < 1.34 &&
          abs(q.z + 0.3) < c.d / 2 &&
          old >= c.o.position.y + 2.01 &&
          vy <= 0
        ) {
          // 4.2.3: kdo už na střeše jede, zůstává na ní, i když vozidlo míjí okraj střechy domku.
          floor = c === wasRiding ? c.o.position.y + 2.2 : max(floor, c.o.position.y + 2.2);
          if (P.y <= floor + 0.1) ride = c;
        }
      }
      for (let b of mushrooms)
        if (vy < 0 && old >= b.y - 0.22 && P.y < b.y && dist(b, P) < b.r) {
          P.y = b.y;
          vy = 17;
          glide = false;
          tone(170, 0.42, 800);
          break;
        }
      ground = P.y <= floor + 0.01;
      if (ground) {
        if (vy < -7) {
          tone(120, 0.12, 55);pose.land=.35;if(P.y<.56&&floor<.48)fx.toss(1,17,P,.2);
          if (t >= until) action("land", 0.17);
        }
        vy = 0;
        P.y = floor;
      }
    }
  }
  if (ride) {
    p.ride = (p.ride || 0) + dt;
    if (p.ride >= 1) {
      p.ride--;
      prank("Jízda", 10);
    }
  }
  collect(p.side.pearls===2?3.7:gift(7)?2.4:1.02);
  expeditionStep();
  side.step(dt);
  town.step(dt);
  lights.step(dt);
  trials.step(dt);
  if (p.b >= 5) finish(0);
  if (p.q[3] === 1) {
    p.race -= dt;
    if (dist(P, npcs[0]) < 3) finish(3);
    else if (p.race <= 0) {
      p.q[3] = 0;
      msg("Čas vypršel!");
    }
  }
  if (p.kills - p.base >= 2) finish(4);
  if (immortal || free) p.hp = maxHealth();
  if (p.hp <= 0) {
    gate = 0;
    vy = moveX = moveZ = 0;
    attach = ride = null;
    P.set(0, height(0, 17), 17);
    p.hp = maxHealth();
    mode = "";
    p.score = max(0, p.score - 25);
    msg("Zpátky ve vesnici • −25 bodů");
  }
  p.hp = min(maxHealth(), p.hp + dt * (gift(3) ? 1.62 : 0.54));
  heroMotion(dt,hypot(dx,dz)*speed);
  if ((dx || dz) && t > checkpoint && (ground || mode)) {
    tone(P.y < 0 ? 390 : mode ? 175 : 95, 0.09, 43, "triangle", 0.026);
    checkpoint = t + 0.32;
  }
  for (let a of waiting) {
    a.wait = max(0, a.wait - dt);if(!a.wait)waiting.delete(a);
  }
  for (let a of npcs) {
    a.mark.visible = p.q[a.i] !== 2;
    a.mark.position.y = 2.86 + 0.13 * sin(t * 4);a.mark.scale.setScalar(dist(P,a)<7?1.38+.17*sin(t*5):1);
    animate(a.o, t);
    if (dist(P, a) < 9) a.o.rotation.y = Math.atan2(P.x - a.x, P.z - a.z);
  }
  for (let a of shots) {
    a.v.y -= 18 * dt;
    let q = a.o.position;
    let hit=false;
    const probes=max(1,Math.ceil(a.v.length()*dt/.11));
    const obstacles=spaceNear(q);
    for(let j=0;j<probes;j++){
      q.addScaledVector(a.v,dt/probes);
      if(obstacles.w.some(w=>intersectsWall(w,q,.045))||obstacles.b.some(b=>abs(q.x-b.x)<b.w/2&&abs(q.z-b.z)<b.d/2&&q.y<=b.y&&q.y>=b.y-b.h)){hit=true;break}
    }
    a.o.rotation.x += dt * 8;
    if(!hit)for (let b of targets)
      if (
        !b.dead &&
        dist(q, b.o.position) < (b.d ? 2 : 1) &&
        abs(q.y - b.o.position.y - 1) < 1.45
      ) {
        if (b.d) prank("Zásah auta", 15);
        else if (b.hat) {
          prank("Klobouk", 25);
          scare(b);
        } else {
          damage(b, 15 + l * 6 + a.k * 4);
          if (!b.dead && a.k === 2) {
            b.fear = 2.8;
            msg("Šelma uklouzla po slupce!", 1.3);
          }
          if (!b.dead && a.k === 3) {
            b.stun = b.cool = 3.2;
            b.fear = 0.2;
            msg("Omráčení kokosem!", 1.3);
          }
        }
        hit = true;
        break;
      }
    if (hit || q.y < max(0, height(q.x, q.z))) {
      scene.remove(a.o);
      a.gone = true;
    }
  }
  for(let i=shots.length-1;i>=0;i--)if(shots[i].gone)shots.splice(i,1);
}
// 4.2.6: sdílené překážky pro turisty a zvířata – vzniknou při prvním použití, až je svět postavený.
let obstacleWorld=null;
function obstacles(){
  return obstacleWorld||(obstacleWorld=createObstacles({walls:solidWalls,rocks,height,floorsNear:q=>spaceNear(q).b}));
}
const WATER_EDGE=.12,TOURIST_RADIUS=.36;
// 4.2.7: chování turistů, správců a zvířat v klidu (src/behavior.js)
let behaviorWorld=null;
// 4.3.0: nálady oblastí, obrysové světlo postav a kontaktní stíny (src/graphics.js)
let lookSystem=null;
function look(){return lookSystem??=(terrainDetail(),createLook({scene,sun,fill,skyUniforms,modelMaterial,realms,trees,rocks,height}))}
// 4.4.6: stopa za surfem a kruhy na hladině (jedna síť, kreslí se jen když je vidět)
let waterFxSystem=null;
function waterFx(){return waterFxSystem??=createWaterFx(scene,breeze)}
// 4.4.1: padající listí pod korunami stromů (jedno volání kreslení, pohyb ve vertex shaderu)
let leafSystem=null;
function fallingLeaves(){return leafSystem??=createFallingLeaves(scene)}
// 4.4.0: detail terénu (jen barvy vrcholů) – spouští se jednou, až svět zná stromy, kameny a brány
let terrainStats=null;
function terrainDetail(){return terrainStats??=detailTerrain({meshes:[{geometry:terrain,x:0,z:0},...outerTerrain.map(m=>({geometry:m.geometry,x:m.position.x,z:m.position.z}))],trees,rocks,height,
 paths:[...HOME_PATHS,...realms.slice(1).flatMap(a=>realmPaths(a,huts))]})}
function behavior(){
  return behaviorWorld||(behaviorWorld=createBehavior({height,blocked:obstacles().blocked,huts}));
}
const brainEnv={people,animals,dt:0,playerDistance:0,playerHeading:0};
// Turista a jedoucí vozidlo: v jízdním pruhu ustoupí ke krajnici (yieldMove=true, směr v yieldHeading),
// na krajnici pak stojí čelem k vozidlu, dokud neprojede (yieldMove=false). Bez té čekací zóny by
// turista s cílem za silnicí kmital mezi ústupem a návratem do pruhu.
let yieldHeading=0,yieldMove=false;
function yieldToCar(q,a){
  for(const c of cars){
    if(!(c.v>.03))continue;
    const o=c.o;
    if(abs(o.position.x-q.x)>12||abs(o.position.z-q.z)>12)continue;
    const l=vehicleCoords(o,q,carProbe);
    if(l.y>=CAR_ROOF||l.y<-2)continue;
    if(l.z<c.d/2-.6||l.z>c.d/2+2.5+c.v*17*1.6||abs(l.x)>CAR_HALF_WIDTH+1.9)continue;
    // kdo už ustupuje, jde až 40 cm za hranu pruhu, aby na jeho okraji nekmital
    if(abs(l.x)<CAR_HALF_WIDTH+(a.yielding?1.35:.95)){
      const side=l.x<0?-1:1,cy=cos(o.rotation.y),sy=sin(o.rotation.y);
      yieldHeading=Math.atan2(side*cy,-side*sy);yieldMove=true;
    }else{
      yieldHeading=Math.atan2(o.position.x-q.x,o.position.z-q.z);yieldMove=false;
    }
    a.yielding=yieldMove;
    return true;
  }
  a.yielding=false;
  return false;
}
// Vytlačí postavu z karoserie vozidla (stejný natočený kvádr jako pro hráče).
function pushActorOutOfCars(q,radius){
  let moved=false;
  for(const c of cars){
    const o=c.o;
    if(abs(o.position.x-q.x)>6||abs(o.position.z-q.z)>6)continue;
    const l=vehicleCoords(o,q,carProbe);
    if(l.y>=CAR_ROOF||l.y<-2)continue;
    const px=CAR_HALF_WIDTH+radius-abs(l.x),pz=c.d/2+radius-abs(l.z);
    if(px<=0||pz<=0)continue;
    if(px<pz)l.x+=(l.x<0?-1:1)*(px+.001);
    else l.z+=(l.z<0?-1:1)*(pz+.001);
    vehicleWorld(o,l,carWorld);
    q.x=carWorld.x;q.z=carWorld.z;moved=true;
  }
  return moved;
}
// Turista nebo zvíře stojí na silnici těsně před vozidlem.
function actorAhead(c){
  const o=c.o;
  for(const list of [people,animals])for(const a of list){
    const q=a.o.position;
    if(!(a.sim??a.o.visible)||abs(o.position.x-q.x)>8||abs(o.position.z-q.z)>8)continue;
    const l=vehicleCoords(o,q,carProbe);
    if(l.y<CAR_ROOF&&l.y>-2&&abs(l.x)<CAR_HALF_WIDTH+.75&&l.z>c.d/2-.3&&l.z<c.d/2+3)return true;
  }
  return false;
}
// 4.2.4: turisté se otáčejí plynule nejkratší cestou a rychlost mění postupně.
// 4.2.6: obcházejí kmeny, sloupky, zdi, velké kameny, vozidla i sebe navzájem, nelezou do vody
// a na nízkou podlahu altánu vystoupí, místo aby jí procházeli.
function walk(o, f, s, dt) {
  const u = o.userData,
    world = obstacles(),
    q = o.position;
  q.y = u.ground ?? q.y;
  if (s > 0) f = world.steer(q, f, TOURIST_RADIUS, u, dt, true);
  const turn = Math.atan2(sin(f - o.rotation.y), cos(f - o.rotation.y));
  o.rotation.y += clamp(turn * (1 - Math.exp(-dt * 10)), -dt * 7, dt * 7);
  u.pace = u.pace ?? s;
  u.pace += clamp(s - u.pace, -dt * 16, dt * 9);
  const px = q.x,
    pz = q.z;
  q.x += sin(o.rotation.y) * u.pace * dt;
  q.z += cos(o.rotation.y) * u.pace * dt;
  world.separate(q, TOURIST_RADIUS);
  pushActorOutOfCars(q, TOURIST_RADIUS);
  world.settle(q, px, pz, TOURIST_RADIUS);
  pushActorOutOfCars(q, TOURIST_RADIUS);
  // do vody turista nevstoupí; kdo v ní už stojí (stará pozice), smí jen směrem ven
  const depthNow = height(q.x, q.z);
  if (depthNow < WATER_EDGE && depthNow < height(px, pz)) {
    q.x = px;
    q.z = pz;
  }
  const floor = world.ground(q.x, q.z);
  u.ground = (u.ground ?? floor) + clamp(floor - (u.ground ?? floor), -dt * 5, dt * 5);
  q.y = u.ground;
}
// Fixed-step locomotion. Arrival and departure use distinct distances so
// crossing a waypoint by one physics step cannot invert the next step.
function resetGait(a){
 a.stride=a.pace=a.gait=0;
 a.returning=a.close=a.hunting=false;
 a.food=null;a.seek=0;
}
function wildlifeStep(a,heading,speed,dt){
 const o=a.o,q=o.position,world=obstacles(),radius=a.radius??(a.radius=clamp(.5*(a.unit||o.scale.x),.34,.8));
 if(speed>0)heading=world.steer(q,heading,radius,a,dt,false);
 const diff=heading-o.rotation.y;
 const turn=Math.atan2(sin(diff),cos(diff));
 const step=clamp(turn*(1-Math.exp(-dt*12)),-dt*5.6,dt*5.6);
 o.rotation.y+=step;
 const desired=speed*clamp(1.65*cos(turn),0,1);
 a.pace+=clamp(desired-a.pace,-dt*18,dt*10);
 const stride=a.pace*dt;
 const px=q.x,pz=q.z,py=q.y;
 q.x+=sin(o.rotation.y)*stride;
 q.z+=cos(o.rotation.y)*stride;
 // 4.2.6: zvířata respektují překážky, vozidla a ostatní postavy
 world.separate(q,radius);
 pushActorOutOfCars(q,radius);
 let floor=world.settle(q,px,pz,radius);
 if(pushActorOutOfCars(q,radius))floor=world.ground(q.x,q.z);
 q.y=py;
 q.y+=clamp(floor-q.y,-dt*6,dt*6);
 a.stride=(a.stride+stride*3.1)%(2*PI);
 a.gait+=(a.pace-a.gait)*(1-Math.exp(-dt*15));
 if(a.k!==7){
   o.rotation.z=.049*sin(a.stride*1.6)*min(1,a.gait*.38);
   o.rotation.x+=(clamp((q.y-floor)*.36,-.22,.22)+.032*sin(a.stride)*min(1,a.gait)-o.rotation.x)*min(1,dt*11);
   o.position.y+=.018*min(1,a.gait)*abs(sin(a.stride));
   return;
 }
 const head=o.head.rotation.y;
 animate(o,t,a.gait<.025?0:a.gait,"",a.stride);
 o.head.rotation.y=head+(o.head.rotation.y+step*.7-head)*(1-Math.exp(-dt*9));
 o.body.rotation.z+=(-step*.58-o.body.rotation.z)*(1-Math.exp(-dt*8));
}
for(const a of animals)resetGait(a);

// 4.4.5: kola se točí podle ujeté dráhy, přední se natáčejí do zatáčky, každé kolo stojí na terénu
// a karoserie se podle kol mírně naklání (a při brzdění předkloní). Kolize vozidla se nemění.
function carDetail(a,dt){
  const o=a.o,yaw=o.rotation.y;
  // skutečná rychlost z ujeté dráhy (silnice není přesný kruh)
  const moved=a.lastX===null?0:hypot(o.position.x-a.lastX,o.position.z-a.lastZ),speed=dt>0?moved/dt:0;
  a.lastX=o.position.x;a.lastZ=o.position.z;
  let turn=0;
  if(a.lastYaw!==null&&dt>0){let d=yaw-a.lastYaw;d-=Math.round(d/(2*PI))*2*PI;turn=d/dt}
  a.lastYaw=yaw;
  const k=1-Math.exp(-8*dt);
  a.steer+=(steerAngle(a.base,turn,speed)-a.steer)*k;
  const c=cos(yaw),s=sin(yaw);let hf=0,hb=0,hl=0,hr=0;
  for(const w of a.wheels){
    const wx=o.position.x+c*w.x+s*w.z,wz=o.position.z-s*w.x+c*w.z;
    w.lift=clamp(height(wx,wz)-o.position.y,-.3,.3);
    w.angle+=moved/WHEEL_R;
    if(w.front)hf+=w.lift/2;else hb+=w.lift/2;
    if(w.x<0)hl+=w.lift/2;else hr+=w.lift/2;
  }
  const accel=dt>0&&a.lastSpeed!==undefined?(speed-a.lastSpeed)/dt:0;a.lastSpeed=speed;
  // náklon je mírný (do 4°): karoserie má pérování, kola kopírují terén
  a.pitch+=(clamp(Math.atan2(hb-hf,a.base)*.5+clamp(-accel*.012,-.03,.03),-.07,.07)-a.pitch)*k;
  a.roll+=(clamp(Math.atan2(hr-hl,2*TRACK)*.5,-.07,.07)-a.roll)*k;
  a.shell.rotation.set(a.pitch,0,a.roll);
  a.shell.position.y=clamp((hf+hb)/2,-.12,.12);
}
function ai(dt, active) {
  for (let a of cars) {
    let q = a.o.position,
      old = oldVehicle.copy(q);
    const riding = active && ride === a;
    if (riding) vehicleCoords(a.o, P, rideLocal);
    if (active && playerAhead(a)) a.stop = max(a.stop, 0.35);
    // 4.2.6: vozidlo počká i na turistu nebo zvíře. Po 4 s se pomalu rozjede a postava mu ustoupí.
    if (actorAhead(a)) {
      a.patience = (a.patience || 0) + dt;
      if (a.patience < 4) a.stop = max(a.stop, 0.35);
    } else a.patience = 0;
    // 4.2.6: vozidla do sebe nenajíždějí – drží odstup od vozidla před sebou na okruhu (poloměr 17 m).
    for (const b of cars) {
      if (b === a) continue;
      let gap = (b.a - a.a) % (2 * PI);
      if (gap < 0) gap += 2 * PI;
      if (gap * 17 < (a.d + b.d) / 2 + 1.6) a.stop = max(a.stop, 0.2);
    }
    // 4.2.4: vozidlo se rozjíždí a brzdí plynule (dřív skokem z plné rychlosti na nulu).
    const cruising = (a.stop -= dt) < 0;
    a.v = (a.v ?? 0.21) + clamp((cruising ? 0.21 : 0) - (a.v ?? 0.21), -dt * 0.42, dt * 0.12);
    a.a += dt * a.v;
    if (cruising && animals.some((b) => dist(q, b.o.position) < 6) && a.stop < -8)
      a.stop = 2.7;
    // Bend the west side of the road around the porch. Face the actual tangent.
    const u=sin(a.a),v=cos(a.a),west=min(0,u);
    place(a.o,27+17*u+3.6*west**4,22+17*v);
    a.o.rotation.y=Math.atan2((17+14.4*west**3)*v,-17*u);
    carDetail(a,dt);
    // 4.2.3: na střeše drží hráč své místo i v zatáčce (otáčí se s vozidlem, ne jen posouvá).
    if (riding) {
      vehicleWorld(a.o, rideLocal, carWorld);
      P.x = carWorld.x;
      P.z = carWorld.z;
      P.y = carWorld.y;
    }
  }
  // 4.2.6: mřížka pohyblivých postav pro vzájemné oddělování
  const world = obstacles();
  world.begin();
  for (const a of people) world.insert(a.o.position, TOURIST_RADIUS);
  for (const a of animals) if (a.sim ?? a.o.visible) world.insert(a.o.position, a.radius ?? 0.5);
  people.forEach((a, i) => {
    let o = a.o,
      q = o.position,
      d = active ? dist(P, q) : 99,
      f = Math.atan2(a.x - q.x, a.z - q.z),
      s = 1,
      pose = "";
    a.fear -= dt;
    if (a.fear > 0) {
      a.hat.visible = a.fear > 2.3;
      a.hat.position.y = 2 + max(0, sin((3 - a.fear) * 4)) * 1.65;
      a.hat.rotation.z = sin((3 - a.fear) * 5);
      s = 4;
      f = Math.atan2(q.x - P.x, q.z - P.z);
    } else if (a.guard && active && p.heat > 1 && d < p.heat * 11) {
      f = Math.atan2(P.x - q.x, P.z - q.z);
      s = 3 + p.heat;
      if (d < 1.6 && abs(P.y - q.y) < 2) {
        P.x -= dt * 6;
        P.z -= dt * 4;
        p.heat = max(0, p.heat - dt);
        msg("Správce tě žene do džungle!", 0.4);
      }
    } else if (d < 5) {
      s = 0;
      f = Math.atan2(P.x - q.x, P.z - q.z);
    } else {
      // 4.2.7: procházka, zastavení, povídání, odpočinek pod altánem, focení zvířat; správci hlídkují
      brainEnv.dt = dt;
      const b = behavior().tourist(a, i, q, brainEnv);
      f = b.f;
      s = b.s;
      pose = b.pose;
    }
    // 4.2.7: turista ustoupí jedoucímu vozidlu ke krajnici (kromě chvíle, kdy sám utíká)
    if (a.fear <= 0) {
      if (yieldToCar(q, a)) {
        f = yieldHeading;
        s = yieldMove ? 2.4 : 0;
        pose = "";
      }
    }
    walk(o, f, s, dt);
    if (a.fear > 2.42) q.y += sin((3 - a.fear) * 5.4) * 1.3;
    if (a.fear <= 0) {
      a.hat.position.y = 2;
      a.hat.rotation.z = 0;
      if (a.fear < -5) a.hat.visible = true;
    }
    // paže: útěk, focení (hráče nebo zvířete), gestikulace při povídání, jinak švih podle rychlosti chůze
    const pace = min(1, abs(o.userData.pace ?? 1));
    a.arms[0].rotation.x =
      a.fear > 0 ? -2.8
      : d < 5 || pose === "photo" ? -2 + sin(t * 6) * 0.5
      : pose === "chat" ? -0.9 + sin(t * 4 + i) * 0.45
      : sin(t * 6) * 0.42 * pace;
  });
  animals.forEach((a, i) => {
    let o = a.o,
      q = o.position,
      d = active ? dist(P, q) : 100,
      r = dist(q, a),
      f = t * 0.45 + i,
      s = 1.2;
    a.dead = max(0, a.dead - dt);
    a.cool -= dt;
    a.stun = max(0, (a.stun || 0) - dt);
    a.fear -= dt;
    o.visible = a.dead <= 0;
    if (!o.visible) {
      if(a.dead>27.4){const f=(28-a.dead)/.6;o.rotation.z=1.48*T.MathUtils.smoothstep(f,0,.52);
        o.scale.setScalar(a.unit*(1-T.MathUtils.smoothstep(f,.45,1)*.99));}
      return;
    }
    if (d > 68 && i >= 24) {
      // 4.2.7: vzdálené zvíře se nesimuluje, ale nesmí zůstat stát v kameni nebo skále
      if (a.settled !== q.x + q.z) {
        const world = obstacles(), r = a.radius ?? (a.radius = clamp(.5 * (a.unit || o.scale.x), .34, .8));
        world.resolve(q, r);
        q.y = world.ground(q.x, q.z);
        a.settled = q.x + q.z;
      }
      return;
    }
    if (a.hp <= 0) {
      place(o, a.x, a.z);resetGait(a);o.scale.setScalar(a.unit);o.rotation.z=0;
      a.hp = 65 + a.k * 12;
    }
    let dir = active ? Math.atan2(P.x - q.x, P.z - q.z) : 0, calm = false;
    if (a.stun > 0) {
      a.windup = 0;
      wildlifeStep(a,o.rotation.y,0,dt);
      beastPose(a, o);
      return;
    }
    // 4.9.1: útok má přípravu – šelma se přikrčí a až po ní vyrazí; kdo uhne z dosahu, zásah nedostane
    if (a.windup) {
      if (a.fear > 0 || free || !active) a.windup = 0;
      else if (t >= a.windup) { a.windup = 0; if (lungeHits(d, P.y - q.y) && !blockedHit(q)) bite(a); else { a.missedAt = t; combat.miss(a); } }
    }
      a.returning=r>15||a.returning&&r>10;
      a.close=d<1.85||a.close&&d<2.10;
      a.hunting=d<8||a.hunting&&d<9;
    if (a.returning) {
      f = Math.atan2(a.x - q.x, a.z - q.z);
      s = 3;
    } else if (a.fear > 0 || (d < l * 1.5 && l >= 6)) {
      f = dir + PI;
      s = 5;
    } else if (d < 11 && !free) {
      f = dir;
      s = !a.hunting || abs(P.y - q.y) > 3 ? 0 : 3.85;
      if(a.close&&abs(P.y-q.y)<2.2)s=0;
      if (d < 1.85 && abs(P.y - q.y) < 2.2) {
        s = 0;
        if (a.cool <= 0 && !a.windup && !blockedHit(q)) {
          a.cool = FIGHT.cycle;
          a.windup = t + FIGHT.windup;
          toneAt(q, 210, FIGHT.windup, 420, "sawtooth", .06); // 5.0.0: je slyšet, z které strany šelma útočí
          startle();
        }
      }
      if (a.windup) s = 0;
    } else {
      // 4.2.7: klid podle druhu – odpočinek a toulání po území (dřív všichni kroužili stejně)
      brainEnv.dt = dt;brainEnv.playerDistance = d;brainEnv.playerHeading = dir;
      const m = behavior().animalIdle(a, i, q, brainEnv);
      f = m.f;
      s = m.s;
      calm = true;
    }
    // hledání jídla jako dřív (jen v klidu a jen v části cyklu)
    if (calm && cos(t * 0.35 + i) > 0.73) {
      if((a.seek??0)<=t||a.food?.wait){
        a.seek=t+.36+i%5*.03;
        a.food=lootNear(q).find(b=>!b.wait&&!b.k&&abs(q.x-b.x)<6&&abs(q.z-b.z)<6&&dist(q,b)<6);
      }
      const food=a.food;
      if(food){
       const gap=dist(q,food);
       if(gap<.65){s=0;f=o.rotation.y}
       else{f=Math.atan2(food.x-q.x,food.z-q.z);s=1.2}
      }
    }
    wildlifeStep(a,f,s,dt);
    beastPose(a, o);
  });
  pals.forEach((o, i) => {
    let a = trees[i],
      f = t * 0.67 + i;
    const h=sin(f*.5),climb=T.MathUtils.smoothstep(h,.33,.62);
    const x=a.x+T.MathUtils.lerp(2.1*cos(f),1,climb),z=a.z+2.1*sin(f)*(1-climb);
    place(o,x,z);
    o.position.y=T.MathUtils.lerp(o.position.y,a.y+max(0,h-.5)*12,climb);
    const turn=(climb>.65?-PI/2:f+PI/2)-o.rotation.y;
    o.rotation.y+=clamp(Math.atan2(sin(turn),cos(turn)),-dt*6,dt*6);
    animate(o,t,3+climb,climb>.64?"climb":"",t*9+i);
    if(climb<.2){
      if (active) {
        let b = lootNear(o.position).find(
          (b) =>
            !b.wait &&
            !b.k &&
            dist(o.position, b) < 0.55 &&
            abs(b.y - o.position.y) < 1,
        );
        if(b){b.wait=12;waiting.add(b)}
      }
    }
  });
}
const zones = [
  ["Vesnice", 0, 17],
  ["Plantáž", -16, 40],
  ["Safari", 29, 25],
  ["Savana", 48, 0],
  ["Chrám", -48, -16],
  ["Jeskyně", -51, 17],
  ["Gorilí hora", 6, -52],
  ["Přístav", 5, 68],
  ["Vodopády", -29, -40],
  ["Džungle", 19, -23],
  ["Pláž", 53, 46],
  ["Řeka", -29, 3],
];
// 4.8.3: značka severu pro mapy, které se neotáčejí (sever je nahoře)
function northMark(g, x, y) {
  g.save();
  g.translate(x, y);
  g.fillStyle = "#ff8a70"; g.strokeStyle = "#09303e"; g.lineWidth = 3; g.lineJoin = "round";
  g.beginPath(); g.moveTo(0, -17); g.lineTo(7, -5); g.lineTo(-7, -5); g.closePath(); g.stroke(); g.fill();
  g.font = "bold 17px L"; g.textAlign = "center"; g.textBaseline = "middle";
  g.strokeText("S", 0, 7); g.fillText("S", 0, 7);
  g.restore();
}
function map(big = false) {
  let c = $(big ? "map" : "radar"),
    g = c.getContext("2d"),
    w = c.width,
    h = c.height,
    s = big ? 2.28 : 2;
  g.fillStyle = "#14798a";
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  g.scale(s, s);
  let area = region(P.x, P.z);
  if (big) {
    g.translate(-area.x, -area.z);
  }
  if (!big) {
    g.rotate(yaw);
    g.translate(-P.x, -P.z);
  }
  function dot(q, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(q.x, q.z, r, 0, PI * 2);
    g.fill();
  }
  for (let a of realms.slice(1)) {
    dot(a, 91, "#" + a.base.toString(16).padStart(6, "0"));
    if (a.id === 5) dot(a, 29, "#14798a");
  }
  dot({ x: 0, z: 0 }, 78, "#508e47");
  dot({ x: 87, z: 22 }, 7, "#719749");
  dot({ x: -83, z: -17 }, 7, "#719749");
  for (let z = -40; z < 76; z++) dot({ x: river(z), z }, 3, "#14798a");
  // 4.8.2: značky se liší i tvarem, ne jen barvou; útočící šelma je větší a má bílý obrys
  g.lineJoin = "round";
  for (let a of realms.slice(1))
    for (let b of a.stones) if (!p.seals[b.index]) {
      g.fillStyle = "#ffe228"; g.strokeStyle = "#392210"; g.lineWidth = 0.7;
      g.beginPath(); g.moveTo(b.x, b.z - 3.3); g.lineTo(b.x + 2.5, b.z); g.lineTo(b.x, b.z + 3.3); g.lineTo(b.x - 2.5, b.z); g.closePath(); g.fill(); g.stroke();
    }
  for (let a of people) dot(a.o.position, 0.86, "#72eaff");
  for (let a of animals) if (!a.dead) {
    const angry = !free && a.hunting && !(a.fear > 0);
    if (angry) dot(a.o.position, 2.1, "#fff");
    dot(a.o.position, angry ? 1.55 : 1, "#ff5539");
  }
  for (let a of npcs) if (p.q[a.i] !== 2) { dot(a, 2.05, "#392210"); dot(a, 1.5, "#ffe32c"); }
  lights.mapMarks(g, dot); // 5.5.0: majáky a (s rozhlednou) úlomky čoček
  town.mapMarks(g, dot); // 5.3.0: stavitel a (s rozhlednou) nevykopané poklady
  dot(P, 1.75, "white");
  g.translate(P.x, P.z);
  g.rotate(-yaw);
  g.fillStyle = "white";
  g.fillRect(-0.44, -4, 0.88, 4);
  g.restore();
  if(!big){
    bearing(g,w,h,s);
    // sever na okraji otočné minimapy
    const n=northOnRadar(yaw),r=w/2-13;
    g.font="bold 17px L";g.textAlign="center";g.textBaseline="middle";g.lineWidth=4;g.lineJoin="round";
    g.strokeStyle="#09303e";g.fillStyle="#ff8a70";
    g.strokeText("S",w/2+n.x*r,h/2+n.y*r+1);g.fillText("S",w/2+n.x*r,h/2+n.y*r+1);
  }
  if (big) {
    // 4.8.3: cíl navigace a sever i na velké místní mapě
    const q = navGoal();
    if (q) {
      const x = w / 2 + (q.x - area.x) * s, y = h / 2 + (q.z - area.z) * s;
      if (x > 8 && x < w - 8 && y > 8 && y < h - 8) {
        g.strokeStyle = "#392210"; g.lineWidth = 4; g.fillStyle = "#ffdf4d";
        g.beginPath(); g.arc(x, y, 11, 0, PI * 2); g.stroke();
        g.strokeStyle = "#ffdf4d"; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 11, 0, PI * 2); g.stroke();
      }
    }
    northMark(g, w - 26, 30);
    g.font = "16px L";
    g.textAlign = "center";
    g.fillStyle = "white";
    g.shadowBlur = 4;
    g.shadowColor = "black";
    if (area.id) g.fillText(area.name, w / 2, 24);
    else
      for (let [n, x, z] of zones)
        g.fillText(n, w / 2 + x * s, h / 2 + z * s - 6);
  }
}
const hudContent = new Map();
// 4.6.0: HUD podle situace (průzkum / souboj / interakce). Text nabídky akce se skládá do hintBox
// a do stránky se vykreslí jednou na konci hud() jako klávesa + popis.
let hintRaw = "", hintShown = null, lastHurtAt = -99, lastHitAt = -99;
const hintBox = { get textContent() { return hintRaw; }, set textContent(v) { hintRaw = v || ""; } };
const hudMode = createHudMode(), fightCombo = createCombo();
function hudSituation() {
  const el = $("hud"), hint = $("hint");
  if (hintRaw !== hintShown) {
    hintShown = hintRaw;
    hint.innerHTML = promptHTML(hintRaw);
    hint.setAttribute("aria-label", hintRaw);
  }
  // nejbližší útočící zvíře v dosahu (ve volném průzkumu zvířata neútočí)
  let foe = null, best = HUD.dangerRange;
  if (!free) for (const a of animals) {
    if (!a.hunting || a.dead || a.fear > 0 || !a.o.visible) continue;
    const d = dist(a.o.position, P);
    if (d < best) { best = d; foe = a; }
  }
  const m = hudMode.update({ time: t, threat: !!foe, hurtAt: lastHurtAt, hitAt: lastHitAt, prompt: hintRaw,
    full: free || immortal || (p.hp >= maxHealth() - 0.5 && p.st >= 99), busy: !!mode || surf });
  if (el.dataset.mode !== m.mode) el.dataset.mode = m.mode;
  el.classList.toggle("calm", m.calm && hudOpts.calm);
  const n = fightCombo.shown(t);
  updateBox("fightCombo", n ? "<b>" + n + "×</b> série" : "");
  const arrow = $("danger");
  if (foe && m.mode === "combat") {
    const q = foe.o.position, a = dangerArrow(P.x, P.z, Math.atan2(P.x - cam.position.x, P.z - cam.position.z), q.x, q.z);
    arrow.hidden = !a.show;
    if (a.show) arrow.style.transform = "rotate(" + a.angle.toFixed(3) + "rad)";
  } else arrow.hidden = true;
}
// 4.8.6: interaktivní výcvik pro novou hru – krok se splní, až ho hráč opravdu udělá
const tutorial = createTutorial();
let tutorialAttacks = 0, tutorialJournal = 0, coachKey = "";
const tutorialSample = () => ({ time: t, yaw, x: P.x, z: P.z, ground, vy, bananas: p.b, attacks: tutorialAttacks, journal: tutorialJournal });
function tutorialBegin() { tutorialAttacks = tutorialJournal = 0; coachKey = ""; tutorial.start(tutorialSample()); }
function tutorialEnd(remember) {
  tutorial.stop();
  if (remember) writeStored(TUTORIAL_KEY, "1");
  $("coach").hidden = true;
  coachKey = "";
}
function tutorialHud() {
  if (!tutorial.running) return;
  const view = tutorial.update(tutorialSample());
  if (view.completed) return tutorialEnd(true);
  const text = stepText(view, lastGamepad.length ? 2 : matchMedia("(pointer:coarse)").matches ? 1 : 0);
  if (!text) return;
  const key = text.label + text.title + text.how;
  if (key === coachKey) return;
  coachKey = key;
  const el = $("coach");
  el.hidden = false;
  el.classList.toggle("final", !!view.final);
  el.innerHTML = "<b>" + text.label + "</b><span><strong>" + text.title + "</strong>" + (text.how ? " " + text.how : "") + "</span>" +
    (view.final ? "" : '<button data-action="tutorialSkip">Přeskočit</button>');
}
function updateBox(id, html) {
  if (hudContent.get(id) === html) return;
  $(id).innerHTML = html;
  hudContent.set(id, html);
}
// 5.5.2: řádek pod kompasem se za jeden průchod hud() přepisoval až třikrát (základ, nabídka, časovka), i když se
// nezměnil. Zápisy se teď jen pamatují a do stránky jde jednou na konci, a to jen při změně.
const routeBox = (() => {
  const el = document.getElementById("route"), write = Object.getOwnPropertyDescriptor(Node.prototype, "textContent");
  let wanted = write.get.call(el), shown = wanted, queued = false;
  const flush = () => { queued = false; if (wanted !== shown) { shown = wanted; write.set.call(el, wanted); } };
  Object.defineProperty(el, "textContent", {
    configurable: true,
    get: () => wanted,
    set: (v) => { wanted = String(v ?? ""); if (wanted !== shown && !queued) { queued = true; queueMicrotask(flush); } },
  });
  return { flush };
})();
let radarAt = 0;
// periodic = pravidelné volání z herní smyčky (10× za vteřinu); malá mapa se při něm kreslí jen 5× za vteřinu.
function hud(periodic = false) {
  compass();
  if (!periodic || t >= radarAt || radarAt > t + 1) { map(); radarAt = t + 0.19; } // druhá podmínka: čas hry začal znovu
  let n = npcs.find((a) => dist(a, P) < 3);
  hintBox.textContent =
    P.distanceTo(chest.position) < 2.7 && !p.treasure
      ? "E • otevřít poklad"
      : !mode &&
          trees.some(
            (a) =>
              !a.palm &&
              hypot(P.x - a.x - 3, P.z - a.z) < 1.25 &&
              P.y < a.y + 5.9,
          )
        ? "E • liána"
        : mode
          ? "W / S • lézt   E • pustit   Mezerník • skok"
          : n
            ? "E • " + names[n.i]
            : trees.some((a) => dist(a, P) < 2.1)
              ? "E • šplhat"
              : people.some((a) => dist(a.o.position, P) < 3)
                ? "E • ukrást   G • grimasa"
                : p.q[3] === 1
                  ? "Závod • " + Math.ceil(p.race) + " s"
                  : "";
  side.hint();
  town.hint();
  lights.hint();
  trials.hint();
  if (
    hintBox.textContent &&
    (matchMedia("(pointer:coarse)").matches || lastGamepad.length)
  ) {
    const touchMode = matchMedia("(pointer:coarse)").matches;
    const action = touchMode ? "Akce" : "X",
      jump = touchMode ? "Skok" : "A";
    hintBox.textContent = mode
      ? (mode === "vine"
          ? ""
          : (touchMode ? "Kruh" : "Levá páčka") + " ↑ ↓ • lézt　") +
        action +
        " • pustit　" +
        jump +
        " • odraz"
      : hintBox
          .textContent.replace(/^E •/, action + " •")
          .replace(
            "G • grimasa",
            (touchMode ? "Tvář" : "Kříž ↓") + " • grimasa",
          );
  }
  chronicle.hud();
  tutorialHud();
  if (t > notice && $("toast").firstChild) $("toast").textContent = "";
  updateBox(
    "stats",
    "<b>LV " +
      (l + 1) +
      " ・ " +
      forms[l] +
      "</b><br>★ " +
      p.score +
      "　" +
      p.xp +
      " XP<br>🍌 " +
      p.b +
      "　🪨 " +
      p.bag[1] +
      "<br>" +
      [0, 1, 2, 3, 4]
        .map(
          (i) =>
            '<span style="opacity:' + (p.heat > i ? 1 : 0.26) + '">🍌</span>',
        )
        .join(""),
  );
  let bar = (v, c) =>
    '<i><em style="width:' + 100 * v + "%;background:" + c + '"></em></i>';
  updateBox(
    "meters",
    (free || immortal ? "♥ ∞ " : "♥ Zdraví ") +
      (free||immortal?("Nesmrtelnost"):Math.ceil(p.hp) +
      " / " +
      maxHealth()) +
      bar(p.hp / maxHealth(), free || immortal ? "#64f8db" : "#ff6655") +
      "⚡ Výdrž" +
      bar(p.st / 100, "#62edbb") +
      "Evoluce • " +
      p.b +
      " / " +
      (levels[l + 1] || "MAX") +
      bar(
        l === 9 ? 1 : (p.b - levels[l]) / (levels[l + 1] - levels[l]),
        "#ffcd29",
      ),
  );
  updateBox(
    "items",
    "<b>" +
      (p.slot + 1) +
      " ・ " +
      gear[p.slot] +
      " " +
      (p.slot ? p.bag[p.slot] : "") +
      "</b><br>Q " +
      (roar > t ? Math.ceil(roar - t) : "Řev") +
      (matchMedia("(pointer:coarse)").matches
        ? "　Spec. "
        : lastGamepad.length
          ? "　B "
          : "　R ") +
      (special > t ? Math.ceil(special - t) : l >= 5 ? "Dupnutí" : "Úskok"),
  );
  hudSituation();
}

// The adventure state is stored inside the v2 snapshot. World objects are allocated once.
const side=(()=>{
 const routes=[
  {title:"Z vesnice na příboj",id:0,limit:29,x:0,z:25,legs:[[0,34,0],[0,44,1],[0,56,0],[-3,65,2],[-4,79,3],[-5,91,4],[-3,102,4]]},
  {title:"Perlový let",id:5,limit:20,x:0,z:145,legs:[[0,138,1],[0,132,2],[0,119,3],[1,110,4],[5,102,4]]}
 ];
 const digs=[
  [0,-15,21,"Za západním domkem hledej kříž v trávě."],
  [5,17,152,"Od jižního mola laguny se dej k východu."],
  [1,13,-156,"Od místa přistání vystoupej na východní úbočí sopky."],
  [3,161,13,"Za růžovým hájem na jih od přístavu."],
  [7,-155,-16,"Za první dunou směrem na severozápad."]
 ];
 const hats=["Bez doplňku","Kapitánská čepice","Maska sopky","Zlatá koruna","Čepice strážce majáku"]; // 4 = 5.5.2, za finále druhé kapitoly
 const kinds=["Proběhni","Skoč","Odrazový kruh","Drž skok · klouzej","Surfuj"];
 const villagers=[],things=[],treasures=[],shells=[],wear=[null];
 let pulseAt=0,waterJump=0,lastAir=0;
 const spots=[{x:-4,z:13},null,null];
 function fresh(data){
  const stats=data||{};
  return {best:[0,1].map(i=>stats.best?.[i]||0),dug:digs.map((_,i)=>stats.dug?.[i]===true),
   mail:stats.mail||0,seconds:stats.seconds||0,pearls:stats.pearls||0,pieces:stats.pieces||0,hat:stats.hat||0,
   track:stats.track??-1,gate:stats.gate||0,left:stats.left||0,goal:stats.goal??-1};
 }
 function validate(data,save,bad){
   const q=data.side;
   if(q===undefined){save.side=fresh();return}
   if(!q||typeof q!=="object"||Array.isArray(q))bad("výzvy");
   const value=(n,lo,hi,round=true)=>Number.isFinite(n)&&n>=lo&&n<=hi&&(!round||Number.isInteger(n));
   if(!Array.isArray(q.best)||q.best.length!==2||q.best.some((n,i)=>!value(n,0,routes[i].limit,false))||
      !Array.isArray(q.dug)||q.dug.length!==5||q.dug.some(n=>typeof n!=="boolean")||
      !value(q.mail,0,2)||!value(q.seconds,0,95,false)||!value(q.pearls,0,2)||!value(q.pieces,0,7)||
      !value(q.hat,0,4)||!value(q.goal,-1,9)||!value(q.track,-1,1)||!value(q.gate,0,6)||!value(q.left,0,29,false))bad("výzvy");
   if(q.track>=0&&(q.gate>=routes[q.track].legs.length||q.left>routes[q.track].limit||!q.left)||q.mail===1&&!q.seconds||q.pearls===2&&q.pieces!==7)bad("průběh výzvy");
   save.side=fresh(q);if(q.hat!==4&&!unlocked(save.side,q.hat))save.side.hat=0; // čepici 4 ověří parseSave, až zná stav majáků
 }
 function unlocked(s,i,done=!!p?.lights?.done){
  return !i||i===1&&s.best.some(Boolean)||i===2&&s.dug[2]||i===3&&s.dug.every(Boolean)||i===4&&done;
 }
 function mount(){
  const s=p.side;
  if(!s||!player)return;
  for(let i=1;i<wear.length;i++)wear[i].removeFromParent();
  if(player.diadem)player.diadem.visible=!s.hat;
  player.headwear=s.hat&&unlocked(s,s.hat)?wear[s.hat]:null;if(player.headwear){player.headwear.position.y=0;player.head.add(player.headwear)}
  outfitVisibility();
 }
 function buildHat(i){
   const g=new T.Group();
   if(i===1){
     mesh(g,rod,0x132c4e,0,.585,.06,.65,.16,.55);
     mesh(g,rod,0xfff6d2,0,.74,-.01,.71,.22,.59);
     ball(g,0x142946,0,.52,.52,.57,.062,.36);
     mesh(g,newGem,0xffc239,0,.704,.59,.133,.16,.061);
   }else if(i===2){
     for(const j of [-1,1]){
       poly(g,0x542139,j*.46,.06,.5,.176,.39,.18).rotation.z=-j*.33;
       mesh(g,cone,0xff742a,j*.52,.48,.32,.19,.68,.19).rotation.z=-j*.48;
       box(g,0xffc14c,j*.26,.26,.56,.47,.12,.15).rotation.z=j*.32;
     }
     mesh(g,newGem,0xfa391a,0,.36,.55,.18,.27,.12);
   }else if(i===4){
     mesh(g,rod,0xf1ede2,0,.56,0,.66,.2,.58);
     mesh(g,sphere,0xc4472e,0,.74,0,.6,.34,.53);
     mesh(g,rod,0xf1ede2,0,.84,0,.5,.07,.44);
     mesh(g,sphere,0xffe9a3,0,1.1,0,.13,.15,.13);
     mesh(g,newGem,0xffc239,0,.58,.57,.11,.13,.05);
   }else{
     mesh(g,rod,0xffb12a,0,.56,0,.63,.24,.56);
     for(let j=0;j<9;j++){
       const f=j*PI*2/9;
       mesh(g,cone,0xffdf44,sin(f)*.49,.733,cos(f)*.46,.17,.306,.17);
       mesh(g,newGem,0x15ced1,sin(f)*.61,.56,cos(f)*.56,.072,.095,.075);
     }
   }
   packParts(g,"wear"+i);wear.push(g);
 }
 for(let i=1;i<=4;i++)buildHat(i);
 function site(x,z,name,exact=false){
   for(let j=0;j<80;j++){
     const a=j*2.39,d=.54*Math.sqrt(j),u=x+cos(a)*d,v=z+sin(a)*d,y=height(u,v);
     if(!exact&&(y<.56||solidWalls.some(w=>abs(u-w.x)<(w.rx||w.r)+1.2&&abs(v-w.z)<(w.rz||w.r)+1.2)))continue;
     const o=group(scene,u,y,v);things.push(o);return {x:u,y,z:v,name,o};
   }
   throw Error("Volná plocha nenalezena "+name);
 }
 function icon(a,color){
   a.mark=put(a.o,new T.Mesh(newGem,color===0?glow:turquoise),0,2.7,0);a.mark.scale.set(.22,.38,.22);
 }
 const turquoise=new T.MeshBasicMaterial({color:0x42ffdb});
 const sunny=new T.MeshBasicMaterial({color:0xffe569});
 routes.forEach(r=>{
   r.start=site(r.x,r.z,r.title,true);
   const o=r.start.o;
   for(let j=0;j<3;j++)mesh(o,rod,j===1?0x187577:0x8e4828,0,.31+.53*j,0,.36,.52,.36);
   for(const s of [-1,1])box(o,0xffdc5d,s*.55,1.3,0,.77,.21,.23).rotation.z=s*.36;
   packParts(o,"trailPost");icon(r.start,0);
   put(o,new T.Mesh(ringGeo,sunny),0,1.95,0).scale.setScalar(.54);
   r.nodes=r.legs.map(([x,z,k],j)=>{
     const y=max(.27,height(x,z)),node={x,y,z,k,name:kinds[k]+" "+(j+1)+"/"+r.legs.length};
     const ring=put(scene,new T.Mesh(ringGeo,k===1||k===3?sunny:turquoise),x,y+(k===1?2.45:k===3?4.7:1.75),z);
     ring.scale.setScalar(k===3?2.9:1.76);ring.visible=false;node.ring=ring;
     if(k===2){ring.rotation.x=PI/2;ring.position.y=y+.16}
     return node;
   });
 });
 digs.forEach(([id,x,z])=>{
    const a=site(x,z,"Poklad · "+realms[id].name);
    for(const j of [-1,1])box(a.o,0xf5c070,0,.14,0,1.45,.12,.23).rotation.y=j*.82;
    packParts(a.o,"buried");icon(a,0);
    const chest=group(a.o);
    box(chest,0x904120,0,.31,0,1.36,.63,.81);
    box(chest,0xf5a523,0,.75,-.33,1.42,.65,.18).rotation.x=.32;
    box(chest,0xffdd35,0,.53,0,1.23,.31,.74);
    for(const j of [-1,1])box(chest,0xffce44,j*.45,.31,0,.095,.7,.87);
    packParts(chest,"found");a.chest=chest;treasures.push(a);
 });
 for(const [x,z,name,lvl] of [[-5,145,"Perla",1],[145,5,"Fotograf Tobi",2]]){
   const a=site(x,z,name);a.id=lvl;
   const o=monkey(lvl);a.o.add(o);o.rotation.y=lvl===1?PI:-1.64;
   mesh(o.head,rod,lvl===1?0x16b8c2:0xffae23,0,.54,0,.76,.14,.7);
   mesh(o.head,rod,0xffe7a5,0,.69,0,.49,.28,.47);
   a.actor=o;icon(a,1);villagers.push(a);spots[lvl]=a;
 }
 for(const [x,z] of [[151,9],[158,-5],[147,-12]]){
    const a=site(x,z,"Ztracený objektiv");
    mesh(a.o,rod,0x25445d,0,.92,0,.34,.54,.34).rotation.x=PI/2;
    mesh(a.o,rod,0x43efed,0,.92,.28,.29,.05,.29).rotation.x=PI/2;
    packParts(a.o,"lens");icon(a,1);shells.push(a);
 }
 const prize=banana(scene,0,0,0,true);packParts(prize,"goldPrize");prize.visible=false;
 let prizeEnd=0;
 const trailLight=put(scene,new T.Mesh(newGem,glow),0,0,0);trailLight.visible=false;
 const guideRing=put(scene,new T.Mesh(ringGeo,turquoise),0,0,0);guideRing.rotation.x=PI/2;guideRing.visible=false;
 function reset(){
   p.side??=fresh();prizeEnd=pulseAt=waterJump=lastAir=0;
   for(const r of routes)for(const n of r.nodes)n.ring.visible=false;
 }
 function endRace(){
   const s=p.side;s.track=-1;s.left=s.gate=0;gate=0;
 }
 function travelReset(){
   if(p.side.track>=0){endRace();msg("Stezka přerušena",2)}
 }
 function destination(){
   const s=p.side;
   if(s.track>=0)return routes[s.track].nodes[s.gate];
   if(s.goal===7)return s.mail===1?spots[1]:npcs[0];
   if(s.goal===8){
     if(s.pearls===1)for(let i=0;i<3;i++)if(!(s.pieces&(1<<i)))return shells[i];
     return spots[2];
   }
   if(s.goal<0||s.goal===9)return null;
   return s.goal<2?routes[s.goal].start:treasures[s.goal-2];
 }
 function flag(i){
   const s=p.side;
   if(i===9)endRace();
   s.goal=i===9?-1:i;gate=0;play();hud();
   const q=destination();msg(q?"Sleduj šipku · "+(q.name||"Děda Banán"):"Sleduj hlavní příběh");
 }
 function open(){
   const s=p.side;
   const link=(i,title,detail,done=false)=>'<article><div><b>'+title+'</b><span>'+detail+'</span></div>'+(done?'<em>✓</em>':btn(s.goal===i?"Sledovat ›":"Navigovat","flag:"+i))+'</article>';
   let body='<section id="extra"><p>Vyber cíl. Šipka nahoře tě k němu dovede.</p>'+btn(s.track>=0?"Ukončit časovku":"Sledovat hlavní příběh","flag:9")+'<h3>Opičí stezka</h3>';
   routes.forEach((r,i)=>{body+=link(i,r.title,realms[r.id].name+" · "+r.limit+" s · "+(s.best[i]?"Rekord "+s.best[i].toFixed(1)+" s":"Zlatý banán (+25)")+trials.medalText(i))});
   body+=trials.section();
   body+='<h3>Pomoc obyvatelům</h3>'+link(7,"Pošta přes moře",s.mail===1?"Doruč dopis Perle · "+Math.ceil(s.seconds)+" s":"Děda Banán · Opičí ostrov",s.mail===2)+link(8,"Ztracené objektivy","Tobi · Kvetoucí háj · "+[1,2,4].filter(i=>s.pieces&i).length+"/3",s.pearls===2);
   body+='<h3>Mapy pokladů · '+s.dug.filter(Boolean).length+'/5</h3>';
   digs.forEach(([id,,,hint],i)=>{body+=link(i+2,realms[id].name,hint,s.dug[i])});
   body+='<h3>Šatník</h3>';
   const requirements=["","Dokonči jednu stezku","Vykopej poklad na sopce","Vykopej všech pět pokladů","Rozsviť všech osm majáků (druhá kapitola)"];
   hats.forEach((name,i)=>{body+=unlocked(s,i)?btn((s.hat===i?"✓ ":"")+name,"wear:"+i):'<p><b>'+name+'</b> · '+requirements[i]+'</p>'});
   body+='<h3>Schopnosti</h3><p>'+(s.best.some(Boolean)?"✓ ":"")+"Delší klouzání · za časovku<br>"+(s.mail===2?"✓ ":"")+"Druhý odraz na vodě · za dopis<br>"+(s.pearls===2?"✓ ":"")+"Magnet na banány · za objektivy</p></section>";
   page("Výzvy a odměny",body);
 }
 function equip(i){
  if(!unlocked(p.side,i))return;
  p.side.hat=i;mount();save();open();$("panel").scrollTop=$("panel").scrollHeight;
 }
 function begin(i){
   const s=p.side,r=routes[i];
   if(dist(P,r.start)>3.6)return;
   s.track=i;s.gate=0;s.goal=-1;s.left=r.limit;gate=0;autoRun=false;moveX=moveZ=0;
   yaw=i===0?PI:0;pitch=.21;play();camera(true);film(r.title);hud();
 }
 function job(i){
   const s=p.side;
   if(i===0&&s.mail===0){s.mail=1;s.seconds=95;s.goal=7}
   else if(i===1&&s.mail===1){s.mail=2;s.seconds=0;s.goal=-1;reward(35,90);msg("Dopis předán · druhý odraz na vodě!",4);burst(P,35)}
   else if(i===2&&s.pearls===0){s.pearls=1;s.goal=8}
   else if(i===2&&s.pearls===1&&s.pieces===7){s.pearls=2;s.goal=-1;reward(45,100);burst(P,35);msg("Objektivy vráceny · magnet na banány!",4)}
   play();save();hud();
 }
 function mailButton(){
  return p.side.mail===0?btn("Doručit dopis Perle · 95 s","job:0"):p.side.mail===1?btn("Najít Perlu","flag:7"):"";
 }
 function near(a,r=2.6){return dist(P,a)<r&&abs(P.y-a.y)<3.2}
 function nearbyAction(act){
   if(mode)return "";
   const s=p.side;
   for(let i=0;i<routes.length;i++){
     const r=routes[i];
     if(!near(r.start)||s.track>=0)continue;
     if(act)page(r.title,"<p>"+r.limit+" sekund · "+r.nodes.length+" bran</p><p>Přes žlutou bránu skoč. Na vodorovném kruhu tě ostrov vymrští nahoru. Drž skok a klouzej do další brány. Pak skok pusť. Závěr projeď na surfu.</p>"+btn("Spustit časovku","race:"+i));
     return "Opičí stezka";
   }
   for(let i=0;i<5;i++){
    const a=treasures[i];if(s.dug[i]||!near(a))continue;
    if(act){
      s.dug[i]=true;if(s.goal===i+2)s.goal=-1;
      reward(25,60);burst(a.o.position,38);tone(660,.56,1120);
      msg(s.dug.every(Boolean)?"Všech pět truhel · zlatá koruna!":i===2?"Maska sopky odemčena!":"Poklad · +25 banánů · "+s.dug.filter(Boolean).length+"/5",4);save();
    }
    return "Vykopat poklad";
   }
   if(s.pearls===1)for(let i=0;i<3;i++)if(!(s.pieces&(1<<i))&&near(shells[i])){
    if(act){s.pieces|=1<<i;s.goal=8;tone(530,.26,900);msg(s.pieces===7?"Vrať objektivy Tobimu":"Objektiv nalezen");save()}
    return "Zvednout objektiv";
   }
   for(const a of villagers)if(near(a)){
     if(act){
       const text=a.id===1?["Děda Banán mi slíbil zprávu. Zastavíš se za ním ve vesnici?","To je dědova pečeť! Díky, naučím tě podruhé se odrazit od vlny.","Když se na surfu odrazíš, stiskni skok ještě jednou."][s.mail]:
       ["Vichr mi rozmetal brašnu po háji. Najdi tři objektivy a vyměním je za magnet na banány.",s.pieces===7?"Všechny tři! Teď můžu vyfotit úsvit. Tady máš magnet.":"Zkus jít za tyrkysovou září. Šipka tě vždy dovede k dalšímu objektivu.","Nové fotky už visí ve vesnici. Díky!"][s.pearls];
       const label=a.id===1?(s.mail===1?"Předat dopis":null):s.pearls===0?"Přijmout úkol":s.pearls===1&&s.pieces===7?"Vrátit objektivy":null;
       page(a.name,"<p>"+text+"</p>"+(label?btn(label,"job:"+a.id):""));
     }
     return a.name;
   }
   return "";
 }
 function step(dt){
   const s=p.side;
   if(s.mail===1){
     s.seconds=max(0,s.seconds-dt);
     if(!s.seconds){s.mail=0;msg("Dopis se nestihl doručit. Zkus to znovu u Dědy.",3)}
   }
   if(s.track>=0){
    const r=routes[s.track],n=r.nodes[s.gate];s.left=max(0,s.left-dt);
    if(!s.left){endRace();msg("Čas vypršel · vrať se k totemu");return}
    const d=dist(P,n);
    if(d<2.8&& (n.k!==1||!ground&&P.y>n.y+.52) && (n.k!==3||glide&&P.y>n.y+.3) && (n.k!==4||surf)){
     if(n.k===2){vy=16;mode="";ride=null;ground=glide=false;msg("Drž skok pro kluzák!",2)}
     tone(470+s.gate*80,.22,960);burst(P,9);s.gate++;
     if(s.gate===r.nodes.length){
       const time=max(.01,r.limit-s.left),firstWin=!s.best.some(Boolean);
       const done=s.track;s.best[s.track]=min(time,s.best[s.track]||Infinity);endRace();trials.finished(done,time);prizeEnd=t+2;reward(25,90);burst(P,36);save();
       msg("Cíl · "+time.toFixed(1)+" s · Zlatý banán (+25)"+(firstWin?" · čepice a delší skluz!":""),5);
     }
    }
   }
   if(s.goal>=2&&s.goal<7&&!s.dug[s.goal-2]){
     const a=treasures[s.goal-2],d=dist(P,a);
     if(d<36&&t>pulseAt){pulseAt=t+.19+d*.043;tone(960-d*13,.075,1150,"sine",.028)}
   }
   if(surf)waterJump=1;
   if(ground&&!surf)waterJump=0;
   if(!ground)lastAir+=dt;else lastAir=0;
 }
 function jump(){
   if(p.side.mail===2&&waterJump&&!ground&&lastAir>.08&&P.y>0&&height(P.x,P.z)<-.4&&!mode){
    waterJump=0;vy=10.4;buffer=0;glide=false;burst(P,14);tone(470,.28,850);return true;
   }
   return false;
 }
 function draw(eye){
   const active=state==="play",s=p?.side;
   const target=active?destination():null;
   prize.visible=active&&prizeEnd>t;
   if(prize.visible){
     prize.position.copy(P);prize.position.y+=player.scale.y*2.35+.46;
     prize.scale.setScalar(min(1.48,(prizeEnd-t)*3));prize.rotation.y=t*4;
   }
   for(const o of things)o.visible=active&&dist(o.position,eye)<56;
   for(const a of villagers)if(a.o.visible){
     animate(a.actor,t,0,dist(P,a)<5?"wave":"");const da=Math.atan2(P.x-a.x,P.z-a.z)-a.actor.rotation.y;a.actor.rotation.y+=Math.atan2(sin(da),cos(da))*(1-Math.exp(-7*frameTime));
     a.mark.position.y=2.9+.18*sin(4*t);a.mark.rotation.y=t*2;
   }
   for(let i=0;i<shells.length;i++){
    const a=shells[i];a.o.visible=a.o.visible&&s.pearls===1&&!(s.pieces&(1<<i));a.mark.position.y=1.6+.11*sin(t*4);
   }
   for(let i=0;i<treasures.length;i++){
    const a=treasures[i];if(!a.o.visible)continue;
    const d=dist(a,P);a.chest.visible=s.dug[i];a.o.visible=d<7||s.dug[i];
    a.mark.visible=!s.dug[i];a.mark.position.y=.9+.21*sin(t*5);
    a.mark.scale.setScalar(.19+.08*sin(t*max(3,12-d)));
   }
   for(let i=0;i<routes.length;i++){
     const r=routes[i];r.start.mark.position.y=1.95+.13*sin(t*4);
     for(let j=0;j<r.nodes.length;j++){
       const n=r.nodes[j];n.ring.visible=active&&s.track===i&&j>=s.gate&&j<=s.gate+1;
       if(n.ring.visible)n.ring.scale.setScalar(j===s.gate?(n.k===3?2.92:1.83)+.066*sin(t*6):1.24);
     }
   }
   trailLight.visible=!!(target&&dist(target,eye)<50);
   if(trailLight.visible)trailLight.position.set(target.x,(target.y??height(target.x,target.z))+3.4+.22*sin(t*4),target.z);
   guideRing.visible=false;
   if(active){
    let best=6;
    for(const a of npcs){const d=dist(P,a);if(d<best){best=d;guideRing.visible=true;guideRing.position.copy(a.o.position);guideRing.position.y+=.16}}
    guideRing.scale.setScalar(1.02+.1*sin(t*4));
   }
 }
 function hint(){
   const s=p.side,what=nearbyAction(false);
   if(what)hintBox.textContent="E • "+what;
   if(s.track>=0)$("route").textContent="Stezka · "+s.left.toFixed(1)+" s";
   else if(s.mail===1)$("route").textContent="Dopis · "+Math.ceil(s.seconds)+" s";
   else if(s.goal>=2&&s.goal<7)$("route").textContent="Poklady · "+s.dug.filter(Boolean).length+"/5";
 }
 function pointer(){return destination()}
 return {open,flag,equip,reset,validate,mount,begin,job,mailButton,nearbyAction,step,draw,hint,pointer,jump,travelReset,routes,spots,shells,treasures};
})();

// 5.3.0: Vesnice roste. Pravidla a ceny jsou v src/town.js; tady je jen svět, stránka a průvodce.
// Původní data světa se nemění: stavby jsou jeden sloučený model, stav je v p.town.
const town=(()=>{
 const ground=(x,z)=>height(x,z);
 const root=group(scene,0,0,0);let model=null,shown="";
 const builder={x:BUILDER.spot[0],z:BUILDER.spot[1],name:BUILDER.name};builder.y=ground(builder.x,builder.z);
 builder.o=group(scene,builder.x,builder.y,builder.z);
 builder.actor=monkey(2);builder.o.add(builder.actor);builder.actor.rotation.y=-1.3;
 mesh(builder.actor.head,rod,0xffc21a,0,.56,0,.66,.2,.6);mesh(builder.actor.head,rod,0xffc21a,0,.5,.34,.74,.06,.5);
 builder.mark=put(builder.o,new T.Mesh(newGem,new T.MeshBasicMaterial({color:0xffb52e})),0,2.9,0);builder.mark.scale.set(.22,.38,.22);
 const plots=BUILDINGS.map(b=>({x:b.plot[0],z:b.plot[1],y:ground(b.plot[0],b.plot[1])}));
 let goal=false,toastAt=0;
 // díly staveb; vše jde přímo do jedné skupiny (kvůli sloučení do jednoho modelu)
 const WOOD=0x9a6238,DARK=0x6b3f22,STRAW=0xe2b84f,STONE=0x8d8f94,RED=0xc4472e,LEAF=0x4f9a3d,CLOTH=0x2fa7b3;
 function part(g,c,q,x,y,z,w,h,d,rx=0,ry=0,rz=0){const o=mesh(root,g,c,q.x+x,q.y+y,q.z+z,w,h,d);o.rotation.set(rx,ry,rz);return o}
 function sitePile(q){ // staveniště: lešení, prkna, cedule
  for(const [dx,dz] of [[-1.2,-1],[1.2,-1],[-1.2,1],[1.2,1]])part(rod,WOOD,q,dx,1.3,dz,.09,2.6,.09);
  for(const dz of [-1,1])part(cube,DARK,q,0,2.1,dz,2.6,.1,.12);
  for(const dx of [-1.2,1.2])part(cube,DARK,q,dx,1.2,0,.12,.1,2.1);
  for(let i=0;i<4;i++)part(cube,i%2?WOOD:0xb37a48,q,.15*(i%2),.12+.14*i,.2,1.9-.2*i,.13,.5,0,.2*i,0);
  part(rod,DARK,q,-1.5,.55,1.45,.06,1.1,.06);part(cube,0xffd75a,q,-1.5,1.05,1.45,.75,.45,.06);
 }
 function workshop(q,lv){
  part(cube,WOOD,q,0,1,0,3,2,2.5);part(cube,DARK,q,0,.25,1.27,.9,1.5,.06);
  for(const s of [-1,1])part(cube,RED,q,s*.82,2.45,0,1.9,.14,2.9,0,0,-s*.55);
  part(cube,STONE,q,1.05,2.75,-.6,.42,1.1,.42);
  part(cube,0x3d3f45,q,-1.95,.45,.9,.6,.3,.34);part(cube,0x3d3f45,q,-1.95,.2,.9,.3,.4,.24);
  if(lv>1){part(cube,0xb37a48,q,2.1,.7,.2,1.3,1.4,1.9);part(cube,RED,q,2.1,1.5,.2,1.5,.12,2.1,0,0,-.18);
   part(rod,DARK,q,-1.9,.45,-.8,.34,.9,.34);part(cube,0xffd75a,q,0,2.05,1.3,1.1,.34,.06);part(rod,0xff8a2a,q,1.05,3.38,-.6,.16,.16,.16)}
 }
 function kitchen(q,lv){
  part(rod,0xe9d7ae,q,0,.9,0,1.5,1.8,1.5);part(cone,STRAW,q,0,2.5,0,2.05,1.5,2.05);part(cube,DARK,q,0,.7,1.5,.75,1.4,.08);
  part(rod,0x2f3036,q,-2,.35,.7,.42,.5,.42);part(rod,0xffb14a,q,-2,.63,.7,.34,.05,.34);
  for(const [dx,dz] of [[-2.35,.7],[-1.65,.45],[-1.9,1.05]])part(rod,DARK,q,dx,.5,dz,.04,1,.04,0,0,(dx+2)*.5);
  if(lv>1){part(rod,0xe9d7ae,q,1.9,.6,-.5,.9,1.2,.9);part(cone,STRAW,q,1.9,1.65,-.5,1.3,1,1.3);
   part(cube,WOOD,q,1.9,.55,1.1,1.3,.09,.7);for(const s of [-1,1])part(rod,DARK,q,1.9+s*.5,.27,1.1,.05,.55,.05);
   for(let i=0;i<3;i++)part(sphere,0xffd332,q,1.6+.3*i,.68,1.1,.13,.09,.2)}
 }
 function tower(q){
  for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]])part(rod,WOOD,q,dx*.92,2.6,dz*.92,.11,5.2,.11,dz*.06,0,-dx*.06);
  for(const y of [1.5,3.4])for(const dz of [-1,1])part(cube,DARK,q,0,y,dz*.98,2.1,.09,.09);
  for(const y of [1.5,3.4])for(const dx of [-1,1])part(cube,DARK,q,dx*.98,y,0,.09,.09,2.1);
  part(cube,WOOD,q,0,5.2,0,2.6,.16,2.6);
  for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]])part(rod,DARK,q,dx*1.2,6,dz*1.2,.06,1.5,.06);
  for(const dz of [-1,1])part(cube,DARK,q,0,5.9,dz*1.24,2.5,.08,.08);for(const dx of [-1,1])part(cube,DARK,q,dx*1.24,5.9,0,.08,.08,2.5);
  part(cone,RED,q,0,7.25,0,2.1,1.1,2.1);
  for(const s of [-1,1])part(cube,DARK,q,s*.28,2.6,1.2,.06,5.2,.06);for(let i=0;i<10;i++)part(cube,WOOD,q,0,.5+.5*i,1.2,.6,.06,.06);
  part(rod,DARK,q,0,8.2,0,.03,.9,.03);part(cube,CLOTH,q,.3,8.4,0,.6,.32,.03);
 }
 function nest(q,lv){
  part(rod,DARK,q,0,.9,0,.5,1.8,.5);part(rod,0x8a5a32,q,0,1.9,0,.95,.3,.95);part(rod,STRAW,q,0,2.02,0,.74,.16,.74);
  part(rod,WOOD,q,1.5,.9,.4,.06,1.8,.06);part(cube,WOOD,q,1.5,1.75,.4,.9,.07,.07);
  for(let i=0;i<5;i++)part(cone,LEAF,q,cos(i*1.26)*1.05,1.75,sin(i*1.26)*1.05,.3,.6,.12,0,-i*1.26,1.1);
  if(lv>1){for(const [dx,dz] of [[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]])part(rod,WOOD,q,dx,1.6,dz,.05,3.2,.05);
   part(cone,CLOTH,q,0,3.6,0,1.6,.9,1.6);for(let i=0;i<6;i++)part(cube,[RED,0xffd332,CLOTH][i%3],q,-1.1+.44*i,2.95,.95,.26,.3,.03,0,0,.08*(i%2?1:-1));
   part(sphere,0xffd332,q,1.5,.25,.9,.2,.14,.3);part(sphere,0xffd332,q,1.75,.25,.75,.2,.14,.3)}
 }
 const makers=[workshop,kitchen,tower,nest];
 function rebuild(){
  const key=(p?.town?.built||BUILDINGS.map(()=>0)).join("");
  if(key===shown&&model)return;
  if(model)root.remove(model);
  BUILDINGS.forEach((b,i)=>{const lv=+key[i];if(lv)makers[i](plots[i],lv);else sitePile(plots[i])});
  model=packParts(root,"town"+key);model.castShadow=true;model.receiveShadow=true;shown=key;
 }
 // průvodce Pírko: tělo jeden model, dvě křídla zvlášť
 const bird=group(scene,0,-50,0);bird.visible=false;
 {const b=group(bird);ball(b,0x2bb673,0,0,0,.2,.2,.3);ball(b,0xffd332,0,-.02,.09,.16,.15,.2);ball(b,0x2bb673,0,.16,.22,.15,.15,.15);
  mesh(b,cone,0xf0892b,0,.12,.38,.06,.16,.06).rotation.x=PI/2;mesh(b,cone,0xe83321,0,.02,-.36,.09,.34,.03).rotation.x=-PI/2;
  for(const s of [-1,1])ball(b,0x16181d,s*.08,.2,.31,.03,.03,.03);packParts(b,"guideBird")}
 const wings=[-1,1].map(s=>{const w=group(bird,s*.16,.06,0);mesh(w,cube,0x1f8fd6,s*.2,0,-.02,.4,.03,.24);return w});
 let peckCool=0,peckUntil=0,peckAt=null,tipShown=false;const birdPos=V(),want=V();
 function reset(){
  p.town??=freshTown();goal=false;peckCool=3;peckUntil=0;peckAt=null;toastAt=0;rebuild();
  bird.visible=false;birdPos.set(0,-999,0); // polohu si průvodce najde v prvním snímku (hráč tu ještě nemusí existovat)
 }
 function near(a,r=3){return dist(P,a)<r&&abs(P.y-a.y)<3.4}
 function row(i){
  const b=BUILDINGS[i],lv=p.town.built[i],next=nextLevel(p.town,i),miss=missing(p.town,i,p.b,p.bag);
  let out='<article><div><b>'+b.name+' · '+(lv?lv+". stupeň":"staveniště")+'</b><span>';
  if(lv)out+="✓ "+b.levels[lv-1].perk+(next?"<br>":"");
  if(next)out+=(lv?"Další stupeň: ":"")+next.perk+"<br>Cena: "+priceText(next)+(canBuild(p.town,i,p.b,p.bag)?"":" · "+missingText(miss));
  out+='</span></div>'+(next?canBuild(p.town,i,p.b,p.bag)?btn(lv?"Vylepšit":"Postavit","townBuild:"+i):'<em class="no">…</em>':'<em>✓</em>')+'</article>';
  return out;
 }
 function open(){
  const t=p.town;
  let body='<section id="extra" class="town"><p>Banány, které jsi nasbíral, tu můžeš utratit za stavby. Evoluce o ně nepřijde: počítá se z nasbíraných, ne ze zbylých.</p>'+
   '<p class="purse"><b>Rozpočet: '+budget(p.b,t)+' banánů</b> · kamínky '+p.bag[1]+' · kokosy '+p.bag[3]+' · postaveno '+builtCount(t)+" / "+totalLevels+'</p>';
  for(let i=0;i<BUILDINGS.length;i++)body+=row(i);
  body+=(near(builder,40)?"":btn(goal?"Zrušit navigaci ke staviteli":"Navigovat ke staviteli","townGo"))+'</section>';
  page("Vesnice",body);
 }
 function buy(i){
  const done=buildTown(p.town,i,p.b,p.bag);
  if(!done)return;
  p.town=done.town;p.bag=done.bag;rebuild();mount();
  const b=BUILDINGS[i],lv=p.town.built[i];
  tone(523,.3,1046,"triangle");burst(plots[i],40);
  if(b.id==="kitchen")p.hp=min(maxHealth(),p.hp+maxHealth()*.1);
  save();open();msg(b.name+" · "+(lv>1?"vylepšeno":"postaveno"),3);
 }
 function mount(){
  const g=guideOf(p.town);bird.visible=!!g&&state==="play";
 }
 function go(){goal=!goal;play();hud();msg(goal?"Sleduj šipku · "+builder.name:"Navigace ke staviteli zrušena")}
 function pointer(){return goal?builder:null}
 function nearbyAction(act){
  if(mode)return "";
  if(near(builder)||plots.some(q=>near(q,3.4))){
   if(act){goal=false;open()}
   return near(builder)?builder.name:"Stavba";
  }
  return "";
 }
 function hint(){
  const what=nearbyAction(false);
  if(what)hintBox.textContent="E • "+what;
 }
 function step(dt){
  if(goal&&near(builder,4))goal=false;
  // jednou za hru připomene, že je za co stavět
  if(!toastAt&&!builtCount(p.town)&&BUILDINGS.some((b,i)=>canBuild(p.town,i,p.b,p.bag))&&!cinema&&!tutorial.running){toastAt=t;msg("Stavitel Bambus ve vesnici má pro tebe práci · Pauza → Vesnice",5)}
  const g=guideOf(p.town);
  if(!g)return;
  peckCool=max(0,peckCool-dt);
  if(t<peckUntil)return;
  const list=[];for(const a of animals)list.push({d:dist(P,a.o.position),hunting:!!a.hunting&&!free,dead:!!a.dead,stunned:(a.stun||0)>0});
  const k=peckTarget(g,peckCool,list);
  if(k<0)return;
  const a=animals[k];peckAt=a;peckUntil=t+.45;peckCool=g.every;
  a.stun=max(a.stun||0,g.stun);a.windup=0;burst(a.o.position,10);toneAt(a.o.position,1250,.12,1700,"square");
  if(!tipShown){tipShown=true;msg("Pírko klovlo šelmu · je omráčená",2.5)}
 }
 function draw(eye){
  const active=state==="play";
  root.visible=active&&dist(plots[0],eye)<120;
  builder.o.visible=active&&dist(builder,eye)<56;
  if(builder.o.visible){
   animate(builder.actor,t,0,dist(P,builder)<5?"wave":"");
   const da=Math.atan2(P.x-builder.x,P.z-builder.z)-builder.actor.rotation.y;
   if(dist(P,builder)<9)builder.actor.rotation.y+=Math.atan2(sin(da),cos(da))*(1-Math.exp(-7*frameTime));
   builder.mark.position.y=2.9+.18*sin(4*t);builder.mark.rotation.y=t*2;
   builder.mark.visible=BUILDINGS.some((b,i)=>canBuild(p.town,i,p.b,p.bag));
  }
  const g=active&&guideOf(p.town);
  bird.visible=!!g&&!first;
  if(!g)return;
  const sc=player.scale.x;
  if(t<peckUntil&&peckAt){want.copy(peckAt.o.position);want.y+=1.2}
  else{const h=hoverSpot(t,sc);want.set(P.x+h.x,P.y+h.y,P.z+h.z)}
  if(birdPos.distanceTo(want)>40)birdPos.copy(want);
  birdPos.lerp(want,1-Math.exp(-(t<peckUntil?14:5)*frameTime));
  bird.position.copy(birdPos);
  const dx=want.x-birdPos.x,dz=want.z-birdPos.z;
  if(dx*dx+dz*dz>.0004)bird.rotation.y=Math.atan2(dx,dz);
  const flap=sin(t*22)*.75;wings[0].rotation.z=-flap;wings[1].rotation.z=flap;
  bird.scale.setScalar(.9+.25*min(2,sc));
 }
 function mapMarks(g,dot){
  dot(builder,2.05,"#392210");dot(builder,1.5,"#ffb52e");
  if(showsTreasures(p.town))side.treasures.forEach((a,i)=>{if(p.side.dug[i])return;
   g.fillStyle="#ffcf3a";g.strokeStyle="#392210";g.lineWidth=.7;g.beginPath();g.rect(a.x-2,a.z-2,4,4);g.fill();g.stroke();
   g.beginPath();g.moveTo(a.x-2,a.z-.4);g.lineTo(a.x+2,a.z-.4);g.stroke()});
 }
 return {open,buy,go,reset,mount,nearbyAction,hint,step,draw,pointer,mapMarks,builder,plots,bird,get model(){return model},get goal(){return goal}};
})();

// 5.5.0: druhá kapitola „Sklopená světla“ – majáky a úlomky čoček. Pravidla a rozmístění jsou v src/lights.js.
const lights=(()=>{
 const STONE=0x8d8f94,WHITE=0xf1ede2,DARK=0x3b3d45,ROOF=0xc4472e;
 const BANDS=[0xc4472e,0x3a8fd0,0xe07aa8,0xd0703a,0x22b8b0,0x8a55c8,0xe0a52e,0x6a6ad8]; // pruh podle ostrova
 const glow=new T.MeshBasicMaterial({color:0xffe9a3}),dim=new T.MeshBasicMaterial({color:0x59616e});
 const shardMat=new T.MeshBasicMaterial({color:0xbdf6ff}),flameMat=new T.MeshBasicMaterial({color:0xffb03a});
 const rayMat=new T.MeshBasicMaterial({color:0xbdf6ff,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,fog:false});
 const towers=LIGHT_ISLES.map((id,i)=>{
  const [x,z]=SITES[id].tower,y=height(x,z),a=realms[id],o=group(scene,x,y-.3,z),band=BANDS[i];
  mesh(o,rod,STONE,0,.5,0,1.65,1,1.65);
  [[1.3,WHITE],[1.15,band],[1,WHITE]].forEach(([r,c],k)=>mesh(o,rod,c,0,2.2+2.4*k,0,r,2.4,r));
  mesh(o,rod,STONE,0,8.3,0,1.5,.2,1.5);
  for(let k=0;k<8;k++)mesh(o,rod,DARK,cos(k*PI/4)*1.42,8.75,sin(k*PI/4)*1.42,.04,.7,.04);
  mesh(o,rod,DARK,0,9.1,0,1.46,.06,1.46);
  for(let k=0;k<4;k++)mesh(o,rod,DARK,cos(k*PI/2+.8)*.72,9.15,sin(k*PI/2+.8)*.72,.06,1.5,.06);
  mesh(o,cone,ROOF,0,10.4,0,1.15,1,1.15);mesh(o,sphere,DARK,0,11,0,.14,.14,.14);
  mesh(o,cube,DARK,0,1.2,1.62,.8,1.6,.12);
  packParts(o,"lightTower"+id);
  for(const m of o.children)if(m.isMesh){m.castShadow=true;m.receiveShadow=true}
  const lamp=put(o,new T.Mesh(rod,dim),0,9.15,0);lamp.scale.set(.6,1.3,.6);
  const shards=SITES[id].shards.map(([sx,sz])=>{const sy=height(sx,sz),m=put(scene,new T.Mesh(newGem,shardMat),sx,sy+.9,sz);m.scale.set(.34,.52,.15);m.visible=false;
   const ray=put(scene,new T.Mesh(rod,rayMat),sx,sy+3.4,sz);ray.scale.set(.07,5,.07);ray.visible=false; // sloupek světla, aby byl úlomek vidět z dálky
   return {x:sx,y:sy,z:sz,m,ray}});
  // 5.5.1: ohniště, odkud se k majáku nosí oheň v lucerně
  const [px,pz]=PITS[id],py=height(px,pz),po=group(scene,px,py,pz);
  for(let k=0;k<7;k++)mesh(po,sphere,k%2?STONE:0x74767c,cos(k*.9)*.62,.12,sin(k*.9)*.62,.2,.16,.2);
  for(let k=0;k<3;k++)mesh(po,rod,0x6b3f22,0,.2,0,.07,.9,.07).rotation.set(1.25,k*2.1,0);
  packParts(po,"lightPit");po.visible=false;
  const flame=put(po,new T.Mesh(cone,flameMat),0,.62,0);flame.scale.set(.26,.7,.26);
  return {id,i,x,y,z,o,lamp,shards,name:LIGHT_NAMES[id],realm:a,pit:{x:px,y:py,z:pz,o:po,flame,name:"Ohniště · "+LIGHT_NAMES[id]}};
 });
 // lucerna v ruce: jeden svítící díl, který se drží u hráče
 const lantern=put(scene,new T.Mesh(sphere,flameMat),0,-99,0);lantern.scale.set(.2,.26,.2);lantern.visible=false;
 // loď v přístavu po finále: nejbližší hlubší voda u domovského přistání
 const dock=(()=>{const s=realms[0].spawn;for(let d=18;d<120;d+=3)for(let k=0;k<24;k++){const x=s.x+sin(k*.262)*d,z=s.z+cos(k*.262)*d;
   if(height(x,z)<-.5&&[[4,0],[-4,0],[0,4],[0,-4]].every(([dx,dz])=>height(x+dx,z+dz)<-.3))return {x,z}}return {x:s.x,z:s.z+60}})();
 const ship=group(scene,dock.x,0,dock.z);
 mesh(ship,cube,0x7a4a2b,0,.45,0,1.9,.9,5.2);mesh(ship,cube,0x9a6238,0,.95,0,2.1,.12,5.4);mesh(ship,cube,0x7a4a2b,0,.6,3,1.2,.7,1.2).rotation.y=PI/4;
 mesh(ship,rod,0x5a3a22,0,3.4,-.3,.09,5,.09);mesh(ship,cube,0xf1ede2,0,3.6,.35,.06,3.2,2.6);mesh(ship,cube,0xc4472e,0,6.05,-.3,.05,.3,.7);
 mesh(ship,sphere,0xffe9a3,0,1.5,2.4,.16,.2,.16);
 packParts(ship,"harbourShip");ship.visible=false;
 // jeden sdílený paprsek: kreslí se jen v noci u nejbližšího majáku
 const beamGeo=new T.ConeGeometry(1,1,10,1,true);beamGeo.translate(0,-.5,0);beamGeo.rotateX(-PI/2);
 const beamMat=new T.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
 const beam=put(scene,new T.Mesh(beamGeo,beamMat),0,-99,0);beam.visible=false;beam.frustumCulled=false;beam.rotation.order="YXZ";
 let goal=-1,run=null,finaleAt=0;
 const active=()=>!free&&!!p?.crowned;
 const near=(a,r)=>dist(P,a)<r&&abs(P.y-a.y)<4.5;
 function reset(){p.lights??=freshLights();goal=-1;run=null;finaleAt=0;lantern.visible=false}
 function cancel(text){if(!run)return;run=null;lantern.visible=false;if(text){msg(text,4);tone(220,.3,110,"sawtooth")}}
 function open(){
  const s=p.lights;
  let body='<section id="extra" class="town lights">';
  if(!active())body+='<p>Osm majáků svítí vzhůru a přezáří hvězdy. Dokud se nevrátí koruna slunce, nikdo je nesklopí.</p>';
  else{
   body+='<p>Světla jste se Šerem obrátili k moři, jenže lampy po letech svícení vzhůru vyhasly. Na každém ostrově leží tři úlomky čočky. Posbírej je a maják rozsviť, ať lodě najdou přístav.</p>'+
    '<p class="purse"><b>Svítí '+litCount(s)+' / '+towers.length+' majáků</b>'+(showsTreasures(p.town)?" · rozhledna ukazuje úlomky na mapě":" · rozhledna ve vesnici by úlomky ukázala na mapě")+'</p>';
   for(const a of towers)body+='<article><div><b>'+a.name+'</b><span>'+a.realm.name+' · '+(canLight(s,a.i)?"Čočka je celá · dones oheň z ohniště ("+lanternLimit(a.id)+" s)":lightStatus(s,a.i))+'</span></div>'+
    (s.lit[a.i]?'<em>✓</em>':btn(goal===a.i?"Zrušit navigaci":"Navigovat","lightGo:"+a.i))+'</article>';
   if(s.done)body+='<p><b>Všech osm majáků svítí k moři.</b> Lodě nacházejí přístav a nad vesnicí svítí Severka.</p>'+btn("Přehrát finále","lightsEnding");
   else if(allLit(s))body+='<p><b>Všech osm majáků svítí k moři.</b></p>';
  }
  page("Majáky",body+'</section>');
 }
 function go(i){goal=goal===i?-1:i;play();hud();msg(goal<0?"Navigace k majáku zrušena":"Sleduj šipku · "+towers[i].name)}
 function pointer(){return run?towers[run.i]:goal<0?null:canLight(p.lights,goal)?towers[goal].pit:towers[goal]}
 function atPit(){return towers.find(a=>!p.lights.lit[a.i]&&near(a.pit,LANTERN.reach))}
 function at(){return towers.find(a=>near(a,TOWER.reach))}
 function lightNow(a){
  const time=run?t-run.t0:0;run=null;lantern.visible=false;
  p.lights=lightUp(p.lights,a.i);if(goal===a.i)goal=-1;
  reward(LIGHT_REWARD.light,LIGHT_REWARD.xpLight);burst({x:a.x,y:a.y+9,z:a.z},50);tone(392,.5,1175,"triangle");
  save();msg(a.name+" svítí k moři · "+litCount(p.lights)+" / "+towers.length+(time?" · "+time.toFixed(1)+" s":""),5);
  if(finaleDue(p.lights))finaleAt=t+3;
 }
 function take(a){
  if(trials.run)return msg("Nejdřív dokonči časovku.",3);
  run={i:a.i,t0:t,limit:lanternLimit(a.id)};goal=-1;tone(660,.2,990,"triangle");burst({x:a.pit.x,y:a.pit.y+.8,z:a.pit.z},16);
  msg("Dones oheň k majáku · "+run.limit+" s · do vody s ním nesmíš",5);
 }
 function nearbyAction(act){
  if(mode||free)return "";
  const s=p.lights,pit=active()&&!run?atPit():null;
  if(pit){
   const can=canLight(s,pit.i);
   if(act){if(can)take(pit);else msg("Oheň je k ničemu, dokud není čočka celá · "+lightStatus(s,pit.i),4)}
   return can?"Vzít lucernu":"Ohniště";
  }
  const a=at();
  if(!a)return "";
  const can=active()&&canLight(s,a.i);
  if(act){
   if(!p.crowned)msg("Světlo míří vzhůru. Na dveřích je zobákem vyryto: „Sklopte světla k vlnám.“",5);
   else if(can){goal=a.i;msg("Čočka je celá, chybí oheň · vezmi lucernu u ohniště (šipka)",5)}
   else if(s.lit[a.i])msg(a.name+" svítí k moři.",3);
   else msg(a.name+" · "+lightStatus(s,a.i)+(showsTreasures(p.town)?" · podívej se na mapu":""),4);
  }
  return "Maják";
 }
 function hint(){const what=nearbyAction(false);if(what)hintBox.textContent="E • "+what;
  if(run){const a=towers[run.i];$("route").textContent="Lucerna · "+max(0,run.limit-(t-run.t0)).toFixed(1)+" s · maják "+Math.round(dist(P,a))+" m"}}
 function step(){
  if(!active())return;
  const s=p.lights;
  if(!s.told&&!cinema&&!tutorial.running){p.lights={...s,told:true};msg("Lampy majáků vyhasly · Pauza → Majáky",6);save();return}
  if(finaleAt&&t>finaleAt&&state==="play"&&!cinema){finaleAt=0;const next=finishLights(p.lights);if(next){p.lights=next;reward(LANTERN.finale,LANTERN.finaleXp);save();chronicle.harbour();return}}
  if(!finaleAt&&finaleDue(s))finaleAt=t+3; // i pro hru, kde všech osm svítí už z 5.5.0
  if(s.done&&P.y<2.2){ // 5.5.2: lodí se nedá proplout (trup 2,2 × 5,6 m)
   const dx=P.x-dock.x,dz=P.z-dock.z,ox=1.9-abs(dx),oz=3.6-abs(dz);
   if(ox>0&&oz>0){if(ox<oz)P.x+=Math.sign(dx||1)*ox;else P.z+=Math.sign(dz||1)*oz}
  }
  if(run){
   const a=towers[run.i];
   if(trials.run||s.lit[a.i])cancel();
   else if(lanternWet(height(P.x,P.z),P.y,surf))cancel("Lucerna zhasla ve vodě · vrať se k ohništi");
   else if(t-run.t0>run.limit)cancel("Lucerna dohořela · vrať se k ohništi");
   else if(near(a,TOWER.reach))lightNow(a);
  }
  if(goal>=0&&(s.lit[goal]||(!canLight(s,goal)&&near(towers[goal],TOWER.reach))))goal=-1;
  for(const a of towers){
   if(s.lit[a.i]||abs(P.x-a.realm.x)>130||abs(P.z-a.realm.z)>130)continue;
   a.shards.forEach((q,k)=>{
    if(hasShard(p.lights,a.i,k)||dist(P,q)>SHARD_REACH||abs(P.y-q.y)>3)return;
    const next=takeShard(p.lights,a.i,k);if(!next)return;
    p.lights=next;reward(LIGHT_REWARD.shard,LIGHT_REWARD.xpShard);burst({x:q.x,y:q.y+.9,z:q.z},22);toneAt(q,1320,.25,1980,"triangle");
    const n=shardCount(next,a.i);save();
    msg(n===SHARDS?"Čočka je celá · dones ji k majáku ("+a.name+")":"Úlomek čočky "+n+" / "+SHARDS+" · "+a.name,4);
   });
  }
 }
 function draw(eye){
  const on=state==="play",s=p?.lights,night=skyUniforms.night.value;
  // Věž se kreslí do 100 m: z domovské vesnice tak nepřidá žádné volání kreslení (rozpočet hlídají testy); paprsek o kus dál.
  let best=null,bestD=130;
  for(const a of towers){
   const d=Math.hypot(a.x-eye.x,a.z-eye.z);
   a.o.visible=on&&d<100;
   const kind=s?beamOf(s,a.i,!!p.crowned&&!free):"up";
   a.kind=kind;a.lamp.material=kind==="dark"?dim:glow;
   if(on&&kind!=="dark"&&d<bestD){best=a;bestD=d}
   const pd=Math.hypot(a.pit.x-eye.x,a.pit.z-eye.z);
   a.pit.o.visible=on&&active()&&!s.lit[a.i]&&pd<100;
   if(a.pit.o.visible){a.pit.flame.scale.y=.7+.14*sin(t*9+a.i);a.pit.flame.position.y=.3+a.pit.flame.scale.y/2}
   const show=on&&active()&&!s.lit[a.i]&&d<170;
   a.shards.forEach((q,k)=>{q.m.visible=q.ray.visible=show&&!hasShard(s,a.i,k);if(q.m.visible){q.m.position.y=q.y+.9+.14*sin(t*2.4+k*2);q.m.rotation.y=t*1.6+k}});
  }
  lantern.visible=on&&!!run&&!first;
  if(lantern.visible){const sc=player.scale.x;lantern.position.set(P.x+cos(yaw)*.8*sc,P.y+1.15*sc+.05*sin(t*8),P.z-sin(yaw)*.8*sc)}
  const done=!!s?.done&&!free;
  skyUniforms.polaris.value=done?1:0;
  ship.visible=on&&done&&Math.hypot(dock.x-eye.x,dock.z-eye.z)<110;
  if(ship.visible){ship.position.y=-.25+.08*sin(t*1.3);ship.rotation.z=.03*sin(t*1.1)}
  beam.visible=!!best&&night>.12;
  if(!beam.visible)return;
  beam.position.set(best.x,best.y+8.85,best.z);beamMat.opacity=.17*night;
  if(best.kind==="up"){beam.rotation.set(-PI/2,0,0);beam.scale.set(7,7,70)}
  else{beam.rotation.set(.1,beamYaw([best.x,best.z],best.realm,t,best.i),0);beam.scale.set(5,5,60)}
 }
 function mapMarks(g,dot){
  for(const a of towers){
   const lit=p.lights?.lit[a.i];
   g.fillStyle=!p.crowned||lit?"#fff3b0":"#8b93a3";g.strokeStyle="#392210";g.lineWidth=.7;
   g.beginPath();g.moveTo(a.x,a.z-3.2);g.lineTo(a.x+2,a.z+2.2);g.lineTo(a.x-2,a.z+2.2);g.closePath();g.fill();g.stroke();
   if(active()&&!lit&&canLight(p.lights,a.i)){dot(a.pit,1.7,"#392210");dot(a.pit,1.2,"#ffb03a")}
   if(active()&&!lit&&showsTreasures(p.town))a.shards.forEach((q,k)=>{if(!hasShard(p.lights,a.i,k)){dot(q,1.5,"#392210");dot(q,1,"#bdf6ff")}});
  }
 }
 return {open,go,reset,cancel,nearbyAction,hint,step,draw,pointer,mapMarks,towers,active,dock,ship,get goal(){return goal},get run(){return run}};
})();

// 5.4.0: Výzvy – časovka na každém ostrově, medaile, denní výzva, těžší svět. Pravidla jsou v src/trials.js.
// Pořadí tratí: 0 a 1 jsou původní ruční (modul side), 2–8 nové podle ostrovů 1, 2, 3, 4, 6, 7, 8.
const trials=(()=>{
 const ISLES=[1,2,3,4,6,7,8];
 // překážky se předem vyberou jen z okolí místa přistání, aby hledání při startu nezdržovalo
 const worldNear=a=>{
  const near=q=>abs(q.x-a.spawn.x)<80&&abs(q.z-a.spawn.z)<80,ws=solidWalls.filter(near),ts=trees.filter(near);
  return {height,blocked:(x,z,r)=>{
   for(const w of ws)if(abs(x-w.x)<(w.rx||w.r)+r&&abs(z-w.z)<(w.rz||w.r)+r)return true;
   for(const q of ts)if(abs(x-q.x)<r+.7&&abs(z-q.z)<r+.7)return true;
   return false}};
 };
 const ringMat=new T.MeshBasicMaterial({color:0x42ffdb}),surfMat=new T.MeshBasicMaterial({color:0xffe569}),postMark=new T.MeshBasicMaterial({color:0x42ffdb});
 const tracks=[];
 // místa, kde už klávesa E něco dělá: totem k nim nesmí být blíž než 6,5 m
 const busy=[...side.spots,...side.treasures,...side.shells,...side.routes.map(r=>r.start),...npcs,town.builder,...town.plots,...realms.flatMap(a=>a.stones||[])];
 ISLES.forEach((id,k)=>{
  const a=realms[id],world=worldNear(a),blocked=world.blocked;
  // start: nejbližší schůdné místo u přistání ostrova
  let start=null;
  for(let j=0;j<160&&!start;j++){const f=j*2.39,d=2.5+.35*Math.sqrt(j)*2,x=a.spawn.x+cos(f)*d,z=a.spawn.z+sin(f)*d;if(height(x,z)>.8&&!blocked(x,z,2.2)&&!loot.some(q=>hypot(q.x-x,q.z-z)<2)&&!busy.some(q=>q&&hypot(q.x-x,q.z-z)<6.5))start={x,z}}
  // strmé ostrovy (stolové hory) potřebují povolit vyšší schod mezi sousedními metry
  const found=start&&(findTrack(start,a,world)||findTrack(start,a,world,{...ROUTE,climb:1.2}));
  if(!found)return; // ostrov bez schůdné trati (test hlídá, že se to nestane)
  const gates=found.gates;
  start.y=height(start.x,start.z);start.name=TRACK_NAMES[id];
  const times=PAR[id]?timesFromPar(PAR[id]):{par:0,limit:99,silver:0,gold:0};
  const o=group(scene,start.x,start.y,start.z);
  for(let j=0;j<3;j++)mesh(o,rod,j===1?0x1c6f9a:0x8e4828,0,.31+.53*j,0,.36,.52,.36);
  for(const s of [-1,1])box(o,0x42ffdb,s*.55,1.3,0,.77,.21,.23).rotation.z=s*.36;
  packParts(o,"trialPost540");
  const mark=put(o,new T.Mesh(newGem,postMark),0,2.5,0);mark.scale.set(.22,.38,.22);
  const nodes=gates.map(([x,z,kind],j)=>{
   const y=max(.27,height(x,z)),ring=put(scene,new T.Mesh(ringGeo,kind===4?surfMat:ringMat),x,y+1.75,z);
   ring.scale.setScalar(1.76);ring.visible=false;
   return {x,y,z,kind,ring,name:(kind===4?"Surfuj":"Proběhni")+" "+(j+1)+"/"+gates.length};
  });
  tracks.push({id,index:tracks.length+2,slot:tracks.length,title:TRACK_NAMES[id],start,o,mark,nodes,gates,path:found.path,...times});
 });
 let run=null,goal=-1,medalToday=false;
 const all=()=>[...side.routes.map((r,i)=>({title:r.title,index:i,...timesFromLimit(r.limit)})),...tracks];
 const today=()=>dayKey(new Date());
 const challenge=()=>dailyFor(p.runs.day,all().map(a=>a.title));
 function counter(c){return c.type==="beasts"?p.kills:c.type==="bananas"?p.b:0}
 function rollDay(){
  const r=p.runs,key=today();
  if(r.day===key)return;
  // nový den: řada pokračuje jen po splnění včerejší výzvy
  if(!(r.done&&isNextDay(r.day,key))&&!(r.lastDone&&isNextDay(r.lastDone,key)))r.streak=0;
  r.day=key;r.done=false;medalToday=false;r.base=counter(dailyFor(key,all().map(a=>a.title)));
 }
 function reset(){p.runs??=freshRuns();run=null;goal=-1;medalToday=false;for(const a of tracks)for(const n of a.nodes)n.ring.visible=false;rollDay()}
 function cancel(text){if(!run)return;for(const n of run.track.nodes)n.ring.visible=false;run=null;if(text)msg(text,2)}
 function award(index,time,track){
  const r=p.runs,got=medalFor(time,track),had=r.medals[index]||0;
  if(got>had){const gain=medalGain(had,got);r.medals[index]=got;reward(gain,gain);return got}
  return 0;
 }
 // dojetí původní ruční trati (volá modul side)
 function finished(index,time){
  const track=all()[index],got=award(index,time,track);
  if(medalFor(time,track)>0&&challenge().type==="medal"&&challenge().track===index)medalToday=true;
  if(got)msg(MEDAL_ICONS[got]+" "+MEDALS[got]+" · "+track.title,4);
  save();
 }
 function begin(k){
  const a=tracks[k];
  if(!a||run||p.side.track>=0||dist(P,a.start)>3.8)return;
  run={track:a,gate:0,left:a.limit};goal=-1;autoRun=false;moveX=moveZ=0;
  play();film(a.title);hud();tone(523,.2,784);
 }
 function near(a,r=2.8){return dist(P,a)<r&&abs(P.y-a.y)<3.4}
 function nearbyAction(act){
  if(mode||run||p.side.track>=0)return "";
  for(const a of tracks)if(near(a.start)){
   if(act){
    const m=p.runs.medals[a.index]||0,best=p.runs.best[a.slot];
    page(a.title,"<p>"+realms[a.id].name+" · limit "+a.limit+" s · "+a.nodes.length+" bran</p><p>Proběhni tyrkysovými branami. Poslední, žlutou bránu projeď na surfu.</p>"+
     "<p>🥉 dojeď v limitu · 🥈 do "+a.silver.toFixed(1)+" s · 🥇 do "+a.gold.toFixed(1)+" s</p>"+
     (best?"<p>Rekord "+best.toFixed(1)+" s"+(m?" · "+MEDAL_ICONS[m]+" "+MEDALS[m]:"")+"</p>":"")+btn("Spustit časovku","trialStart:"+a.slot));
   }
   return "Časovka · "+a.title;
  }
  return "";
 }
 function hint(){
  const what=nearbyAction(false);
  if(what)hintBox.textContent="E • "+what;
  if(run)$("route").textContent="Časovka · "+run.left.toFixed(1)+" s · brána "+(run.gate+1)+"/"+run.track.nodes.length;
 }
 function step(dt){
  rollDay();
  // denní výzva
  const r=p.runs,c=challenge();
  if(!r.done){
   const now=c.type==="medal"?(medalToday?1:0):counter(c);
   if(dailyProgress(c,c.type==="medal"?0:r.base,now)>=c.target){
    r.done=true;r.streak=(r.lastDone&&isNextDay(r.lastDone,r.day)?r.streak:0)+1;r.lastDone=r.day;
    const gain=dailyReward(r.streak);reward(gain,gain);r.base=counter(c);
    msg("Denní výzva splněna · +"+gain+" banánů"+(r.streak>1?" · "+r.streak+". den v řadě":""),5);tone(660,.4,1320,"triangle");burst(P,30);save();
   }
  }
  if(goal>=0&&near(tracks[goal].start,4))goal=-1;
  if(!run)return;
  const a=run.track,n=a.nodes[run.gate];
  run.left=max(0,run.left-dt);
  if(!run.left){cancel("Čas vypršel · vrať se k totemu");return}
  if(dist(P,n)<ROUTE.reach&&(n.kind!==4||surf)){
   tone(470+run.gate*80,.22,960);burst(P,9);run.gate++;
   if(run.gate===a.nodes.length){
    const time=max(.01,a.limit-run.left),slot=a.slot;
    p.runs.best[slot]=min(time,p.runs.best[slot]||Infinity);
    const got=award(a.index,time,a);
    if(c.type==="medal"&&c.track===a.index)medalToday=true;
    cancel();burst(P,36);
    msg("Cíl · "+time.toFixed(1)+" s"+(got?" · "+MEDAL_ICONS[got]+" "+MEDALS[got]+" (+"+medalGain(0,got)+" banánů celkem)":" · "+(MEDALS[p.runs.medals[a.index]]||"")),5);save();
   }
  }
 }
 function draw(eye){
  const active=state==="play";
  for(const a of tracks){
   a.o.visible=active&&dist(a.start,eye)<56;
   if(a.o.visible){a.mark.position.y=2.5+.13*sin(t*4);a.mark.rotation.y=t*2}
   for(let j=0;j<a.nodes.length;j++){
    const n=a.nodes[j];n.ring.visible=active&&!!run&&run.track===a&&j>=run.gate&&j<=run.gate+1;
    if(n.ring.visible){n.ring.scale.setScalar(j===run.gate?1.83+.066*sin(t*6):1.24);n.ring.rotation.y=Math.atan2(P.x-n.x,P.z-n.z)}
   }
  }
 }
 function pointer(){return run?run.track.nodes[run.gate]:goal>=0?tracks[goal].start:null}
 function go(k){goal=goal===k?-1:k;play();hud();msg(goal>=0?"Sleduj šipku · "+tracks[k].title:"Navigace zrušena")}
 function toggleHard(){if(!p.crowned)return;p.runs.hard=!p.runs.hard;save();side.open();msg(p.runs.hard?"Těžší svět zapnut":"Těžší svět vypnut",3)}
 function medalText(index){const m=p.runs.medals[index]||0;return m?" · "+MEDAL_ICONS[m]+" "+MEDALS[m]:""}
 // část stránky „Výzvy a odměny“
 function section(){
  const r=p.runs,c=challenge();
  const now=c.type==="medal"?(medalToday||r.done?1:0):dailyProgress(c,r.base,counter(c));
  let body='<h3>Denní výzva</h3><article><div><b>'+c.text+'</b><span>'+(r.done?"Splněno · zítra přijde další":"Postup "+now+" / "+c.target+" · odměna "+dailyReward((r.lastDone&&isNextDay(r.lastDone,r.day)?r.streak:0)+1)+" banánů")+
   (r.streak?" · dní v řadě: "+r.streak:"")+'</span></div>'+(r.done?"<em>✓</em>":"")+'</article>';
  body+='<h3>Časovky na ostrovech · medaile '+r.medals.filter(Boolean).length+' / '+all().length+'</h3>';
  for(const a of tracks){
   const best=r.best[a.slot],m=r.medals[a.index]||0;
   body+='<article><div><b>'+a.title+'</b><span>'+realms[a.id].name+" · limit "+a.limit+" s · 🥇 do "+a.gold.toFixed(1)+" s"+(best?" · rekord "+best.toFixed(1)+" s":"")+(m?" · "+MEDAL_ICONS[m]+" "+MEDALS[m]:"")+'</span></div>'+
    btn(goal===a.slot?"Sledovat ›":"Navigovat","trialGo:"+a.slot)+'</article>';
  }
  if(run)body+=btn("Ukončit časovku","trialStop");
  if(p.crowned)body+='<h3>Těžší svět</h3><article><div><b>'+(r.hard?"Zapnuto":"Vypnuto")+'</b><span>Šelmy vydrží o polovinu víc a koušou o polovinu silněji. Za každou poraženou jsou 4 banány navíc.</span></div>'+btn(r.hard?"Vypnout":"Zapnout","hardWorld")+'</article>';
  return body;
 }
 return {reset,cancel,finished,begin,nearbyAction,hint,step,draw,pointer,go,toggleHard,medalText,section,tracks,all,challenge,get run(){return run},set medalToday(v){medalToday=v}};
})();

let sample = 0,
  frames = 0;
let prev = performance.now(),
  acc = 0,
  ui = 0;
// 4.2.4: plynulý pohyb na displejích 30–240 Hz.
// Fyzika a AI běží dál v pevném kroku 60 Hz. Těsně před vykreslením se hráč, turisté, zvířata
// a vozidla posunou na mezipolohu mezi posledními dvěma kroky (poloha i natočení nejkratší cestou)
// a hned po vykreslení se vrátí na skutečnou polohu z fyziky. Herní logika tak interpolaci nevidí.
const smoothObjects=[...people.map(a=>a.o),...animals.map(a=>a.o),...cars.map(a=>a.o)];
const SMOOTH_N=smoothObjects.length+1,
  smoothPrev=new Float64Array(SMOOTH_N*4),
  smoothCur=new Float64Array(SMOOTH_N*4),
  smoothShown=new Float64Array(SMOOTH_N*4);
let smoothPlayer=null,smoothApplied=false,smoothReset=true;
const smoothTarget=i=>i?smoothObjects[i-1]:player;
function smoothRecord(buf){
  for(let i=0;i<SMOOTH_N;i++){const o=smoothTarget(i),j=i*4;if(!o)continue;buf[j]=o.position.x;buf[j+1]=o.position.y;buf[j+2]=o.position.z;buf[j+3]=o.rotation.y}
}
// Po teleportu, načtení, cestě na jiný ostrov nebo evoluci se mezipoloha nepočítá.
function resetSmoothing(){smoothReset=true}
function applySmoothing(alpha){
  if(smoothReset||smoothPlayer!==player){smoothRecord(smoothPrev);smoothPlayer=player;smoothReset=false}
  for(let i=0;i<SMOOTH_N;i++){
    const o=smoothTarget(i),j=i*4;
    // V hlavní nabídce ještě žádný hráč není.
    if(!o){smoothShown[j]=NaN;continue}
    const q=o.position;
    const cx=q.x,cy=q.y,cz=q.z,cr=o.rotation.y;
    smoothCur[j]=cx;smoothCur[j+1]=cy;smoothCur[j+2]=cz;smoothCur[j+3]=cr;
    const px=smoothPrev[j],py=smoothPrev[j+1],pz=smoothPrev[j+2],pr=smoothPrev[j+3];
    if(abs(cx-px)+abs(cy-py)+abs(cz-pz)>4){smoothShown[j]=NaN;continue}
    q.set(px+(cx-px)*alpha,py+(cy-py)*alpha,pz+(cz-pz)*alpha);
    o.rotation.y=pr+Math.atan2(sin(cr-pr),cos(cr-pr))*alpha;
    smoothShown[j]=q.x;smoothShown[j+1]=q.y;smoothShown[j+2]=q.z;smoothShown[j+3]=o.rotation.y;
  }
  smoothApplied=true;
}
function restoreSmoothing(){
  if(!smoothApplied)return;
  smoothApplied=false;
  for(let i=0;i<SMOOTH_N;i++){
    const o=smoothTarget(i),j=i*4;
    if(!o||Number.isNaN(smoothShown[j]))continue;
    const q=o.position;
    // Pokud mezitím polohu změnil jiný kód, jeho změna platí.
    if(q.x===smoothShown[j]&&q.y===smoothShown[j+1]&&q.z===smoothShown[j+2])q.set(smoothCur[j],smoothCur[j+1],smoothCur[j+2]);
    if(o.rotation.y===smoothShown[j+3])o.rotation.y=smoothCur[j+3];
  }
}
// 4.7.0: promítne parametry úrovně grafiky do hry. Volá se jen při změně (ne každý snímek).
let qualityApplied = 0;
function applyQuality() {
  qualityDirty = false;
  qualityApplied++;
  size();
  if (sun.shadow.mapSize.x !== qp.shadowSize) {
    sun.shadow.mapSize.set(qp.shadowSize, qp.shadowSize);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.needsUpdate = true;
  }
  water.material.uniforms.detail.value = qp.water;
  // hustota podrostu: z každé dávky drobného listí se kreslí jen část instancí (koruny stromů zůstávají)
  for (const m of clusters)
    if (m.userData.fine && m.material === foliageMaterial) {
      m.userData.full ??= m.count;
      m.count = max(1, Math.ceil(m.userData.full * qp.plants));
    }
  look().contact.visible = qp.cosmetics;
  wheelMesh.castShadow = qp.cosmetics;
  if (!qp.cosmetics) waterFxSystem?.clear();
}
function frame(now) {
  if(hiddenTab)return;
  if(contextLost){prev=now;nextFrame();return}
  diagnostics.frameStart(now - prev);
  const workStart = performance.now(); let workRender = 0, workHud = 0, workShadow = false; // 5.4.1: čas kódu hry v tomto snímku
  // 4.7.0: regulátor grafiky měří skutečný čas snímku; jen když hra běží (ne nabídka, pauza, film, fotorežim)
  graphics.frame((now - prev) / 1000, state === "play" && !cinema && !photo && !chronicle.visible());
  if (qualityDirty) applyQuality();
  if (outfitView.actor && outfitOpen()) outfitDraw(clamp((now - prev) / 1000, 0, .12)); // 4.8.1: náhled vzhledu se otáčí
  let dt = clamp((now - prev) / 1000,0,.12);
  prev = now;
  frameTime = dt;
  if(photo){photoFrame(dt);nextFrame();return}
  if(cinema){
    cinema.f+=dt/cinema.duration;
    if(cinema.f>=1)endFilm();
  }
  readPad(dt);
  chronicle.frame(dt);
  if (state !== "pause" && (state === "play" || $("panel").hidden)) {
    t += dt;
    if(!cinema)acc+=dt;
    sample += dt;
    frames++;
    if (sample > 2.4) {
      // 4.7.0: dřívější ubírání rozlišení nahradil regulátor grafiky (graphics.frame níže)
      frames = sample = 0;
    }
    let steps=0;const aiStart=performance.now();
    while (acc >= 1 / 60) {
      if(cinema)break;
      smoothRecord(smoothPrev);
      ai(1 / 60, state === "play");
      if (state === "play") physics(1 / 60);
      acc -= 1 / 60;
      steps++;
    }
    diagnostics.steps(steps,performance.now()-aiStart);
    applySmoothing(cinema?1:clamp(acc*60,0,1));
    placeWheels();
    if (state === "menu") {
      let f = 0.26 * sin(t * 0.17);
      cam.position.set(33 + sin(f) * 37, 14 + sin(t * 0.24), 57);
      cam.lookAt(6, 7, -24);
      stage.scale.setScalar(cam.aspect < 1.14 ? 0.59 : 1);
      stage.position
        .set(
          cam.aspect > 1.14 ? -3.36 * min(cam.aspect / 1.6, 1.3) : 0,
          cam.aspect < 1.14 ? 0.68 : -2.14,
          -6.8,
        )
        .applyQuaternion(cam.quaternion)
        .add(cam.position);
      stage.rotation.y =
        Math.atan2(
          cam.position.x - stage.position.x,
          cam.position.z - stage.position.z,
        ) + 0.21;
      animate(hero, t, 0, "wave");
      if (hero.eyes) { hero.eyes.scale.y = max(.08, blink(t, 3)); faceUpdate(hero); }
      hero.head.rotation.y = -0.12 + sin(t) * 0.12;
    } else {
      camera(false);
      waypointMark();
      if (!cinema&&t > ui) {
        const hudStart = performance.now();
        hud(true);
        workHud = performance.now() - hudStart;
        ui = t + 0.1;
      }
    }
    for (let a of trees)
      if (a.vine) {
        a.vine.position.z = a.z + 4 * sin(0.61 * sin(t * 2));
        a.vine.position.y = a.y + 9 - 4 * cos(0.61 * sin(t * 2));
        a.vine.rotation.x = -0.61 * sin(t * 2);
      }
    clouds.forEach((o) => {
      o.position.x += dt * 1.6;
      if (o.position.x > 430) o.position.x = -430;
    });
    const bay=region(cam.position.x,cam.position.z);
    birds.forEach((o,i)=>{
      const a=i/6|0,angle=t*(.22+a*.024)+a*1.72+(i%6)*.099;
      const r=13+a*3+(i%3)*1.5;
      o.position.set((bay.id?bay.spawn.x:4)+r*sin(angle),9+a*2+.34*(i%3)+sin(t+i)*.37,(bay.id?bay.spawn.z:73)+r*cos(angle));
      o.rotation.y=angle+PI/2;o.rotation.z=-.16;
      const flap=.56*sin(t*7+i);
      o.children[0].rotation.z=-flap;o.children[1].rotation.z=flap;
    });
    let eye = state === "menu" ? cam.position : P;
    spray.forEach((o, j) => (o.position.y = 8.5 - ((j * 0.59 + t * 5) % 8.5)));
    for (let m of fronds) m.position.x = 0.085 * sin(t * 1.65 + m.id);
    for (let a of actors) {
      const q = a.o.position,
        d = dist(q, eye);
      a.o.visible = (!a.dead||a.dead>27.4) && d < (a.d ? 68 : qp.actors);
      // 4.7.0: simulace postav má pevný dosah (52 m jako dřív) a nezávisí na úrovni grafiky
      a.sim = (!a.dead||a.dead>27.4) && d < (a.d ? 68 : 52);
      a.shadow.visible = a.o.visible && d < 26;
      if (a.shadow.visible) moveShadow(a.shadow, q);
    }
    playerShadow.visible = false;
    if (state === "play") {
      moveShadow(playerShadow, P);
      playerShadow.scale.setScalar(0.52 * player.scale.x);
    }
    combat.frame();
    drawCrowd();
    drawLoot(eye, state === "menu", t);
    atmosphere(eye);
    chronicle.world();lightCycle();fx.update(dt);
    {const q=state==="play"?P:eye;look().apply(q.x,q.z,dt,water.material.uniforms.fogAmount);
     const w=look().moodAt(q.x,q.z);fallingLeaves().update(q.x,q.y,q.z,t,dt,qp.cosmetics?w.jungle:0,qp.cosmetics?w.blossom:0,skyUniforms.night.value,renderer.domElement.height);
     // v nabídce hráč ještě neexistuje – efekt jen doznívá
     if(state==="play"&&qp.cosmetics)waterFx().update(dt,P.x,P.z,surf?2:P.y<0&&height(P.x,P.z)<-.2?1:0,skyUniforms.night.value);else waterFx().update(dt,0,0,0,skyUniforms.night.value)}
    details(eye);
    weather(eye);
    side.draw(eye);
    town.draw(eye);
    lights.draw(eye);
    trials.draw(eye);
    renderSeq++;
    workShadow = sun.shadow.needsUpdate; // 5.4.4: v tomto snímku se překresluje stínová mapa
    const renderStart = performance.now();
    postFx.render(); // 5.1.0: při vypnutém zpracování obrazu kreslí přímo jako dřív
    workRender = performance.now() - renderStart;
    restoreSmoothing();
    diagnostics.rendered();
  }
  chronicle.advance();
  diagnostics.work(performance.now() - workStart, workRender, workHud, (workHud > 0 ? 1 : 0) | (workShadow ? 2 : 0));
  // 5.4.4: zpráva se doručí až poté, co prohlížeč po tomto snímku přepočítá a překreslí stránku
  afterStamp = performance.now(); afterPort.postMessage(0);
  nextFrame();
}
$("load").hidden = true;
$("sound").textContent = silent ? "Zvuk ×" : "Zvuk ✓";
home();
if (readStored(journalKey))
  withSaveLock(refreshSlot, (problem) => {
    $("slotInfo").textContent = problem;
    $("slotInfo").hidden = false;
  });
nextFrame();
// Save schema v2 is shared by the browser slot and portable Base64 codes.
function invalidSave(detail) {
  const error = new Error(detail);
  error.saveDetail = detail;
  throw error;
}
function saveReason(error) {
  return error?.saveDetail || "Data pozice nelze zpracovat.";
}
function checkedSave(candidate) {
  // JSON converts non-finite numbers to null, which some legacy fields allow.
  const raw = JSON.stringify(candidate, (key, value) => {
    if (typeof value === "number" && !Number.isFinite(value))
      invalidSave("Pozice obsahuje neplatné číslo.");
    return value;
  });
  parseSave(raw);
  return raw;
}
function parseSave(raw) {
  if (typeof raw !== "string" || raw.length > 200000)
    invalidSave("Neplatná délka uložené pozice.");
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    invalidSave("Soubor s uloženou hrou je poškozený.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    invalidSave("Neplatný formát uložené pozice.");
  if (![undefined, 1, 2].includes(data.v))
    invalidSave("Nepodporovaná verze uložené pozice.");
  // Only developer-defined labels and numeric indices reach a diagnostic.
  const bad = (field) =>
    invalidSave("Chybná hodnota v pozici (" + field + ").");
  const num = (field, n, lo = 0, hi = 1e12, whole = false) => {
    if (
      !Number.isFinite(n) ||
      n < lo ||
      n > hi ||
      (whole && !Number.isSafeInteger(n))
    )
      bad(field);
    return n;
  };
  const list = (field, count, hi) => {
    const a = data[field];
    if (!Array.isArray(a) || a.length !== count) bad(field);
    return a.map((x, i) => num(field + "[" + i + "]", x, 0, hi, true));
  };
  const flags = (field, arr, n) => {
    if (
      !Array.isArray(arr) ||
      arr.length > n ||
      arr.some((x) => x != null && typeof x !== "boolean")
    )
      bad(field);
    return Array.from({ length: n }, (_, i) => arr[i] === true);
  };
  const s = {
    v: 2,
    x: num("x", data.x, -325, 325),
    y: num("y", data.y, -15, 200),
    z: num("z", data.z, -325, 325),
    yaw: num("směr", data.yaw ?? 0, -1e9, 1e9),
    b: num("banány", data.b, 0, 1e9, true),
    xp: num("XP", data.xp),
    score: num("skóre", data.score),
    st: num("výdrž", data.st, 0, 100),
    hp: num("zdraví", data.hp, 0, 1800), // 5.3.0: kuchyně zvyšuje zdraví až o 20 %
    bag: list("bag", 5, 1e9),
    slot: num("předmět", data.slot, 0, 4, true),
    heat: num("hledanost", data.heat, 0, 5),
    q: list("q", 5, 2),
    kills: num("poražené šelmy", data.kills),
    time: num("herní čas", data.time),
    treasure: data.treasure === true,
    seals: flags("pečeti", data.seals ?? [], 24),
    visited: flags("navštívené ostrovy", data.visited ?? [true], 9),
    destination: num("cíl", data.destination ?? 5, 0, 8, true),
    savedAt: num("čas uložení", data.savedAt ?? 0, 0, 1e15),
  };
  if(typeof data.gameVersion==="string"&&/^\d{1,3}\.\d{1,3}(?:\.\d{1,3})?$/.test(data.gameVersion))s.gameVersion=data.gameVersion;
  if(typeof data.backupName==="string")s.backupName=cleanName(data.backupName);
  chronicle.validate(data, s, bad, flags);
  side.validate(data,s,bad);
  s.town = readTown(data.town, s.b, bad); // 5.3.0
  s.runs = readRuns(data.runs, bad); // 5.4.0
  s.lights = readLights(data.lights, s.crowned, bad); // 5.5.0
  if (s.side.hat === 4 && !s.lights.done) s.side.hat = 0; // 5.5.2: čepice strážce majáku jen po finále
  if (data.timers !== undefined) {
    if (!Array.isArray(data.timers) || data.timers.length > 10000)
      bad("časovače");
    s.timers = data.timers.map((x, i) => num("časovač " + i, x, 0, 1000));
  }
  if (data.race !== undefined || s.q[3] === 1)
    s.race = num("čas závodu", data.race, -1, 46);
  if (data.base !== undefined || s.q[4] === 1)
    s.base = num("začátek úkolu", data.base);
  if (data.ride !== undefined) s.ride = num("jízda", data.ride, 0, 2);
  return s;
}
function backupControls() {
  return (
    '<details id="backup"><summary>Přenos přes kód</summary><p>Kód přenese automaticky uloženou hru. Uschovej si ho jako text. Pro přenos vlož kód do stejného pole v jiném prohlížeči.</p>' +
    '<textarea id="backupText" rows="3" maxlength="270000" spellcheck="false" aria-label="Kód uložené hry" placeholder="Sem vlož kód zálohy"></textarea>' +
    btn("Exportovat", "exportCode") +
    btn("Kopírovat", "copyCode") +
    btn("Importovat", "previewCode") +
    (readStored("opiceBeforeImport")
      ? btn("Předchozí pozice", "previousBackup")
      : "") +
    '<p id="backupStatus" role="status"></p></details>'
  );
}
function exportCode() {
  const slot = inspectSlot();
  if (!slot.data) {
    $("backupStatus").textContent = slot.problem;
    return;
  }
  try {
    const input = $("backupText");
    input.value = saveCode(slot.data);
    input.select();
    $("backupStatus").textContent =
      "Kód uložené hry je připraven ke zkopírování.";
  } catch {
    $("backupStatus").textContent = "Tuto pozici nelze exportovat.";
  }
}
async function copyCode() {
  const input = $("backupText"),
    status = $("backupStatus");
  if (!input.value) exportCode();
  if (!input.value) return;
  input.select();
  try {
    await navigator.clipboard.writeText(input.value);
    status.textContent = "Zkopírováno.";
  } catch {
    status.textContent = "Kód je označený. Použij Kopírovat nebo Ctrl+C.";
  }
}
function previousBackup() {
  try {
    $("backupText").value = saveCode(parseSave(readStored("opiceBeforeImport")));
    $("backupStatus").textContent =
      "V poli je kód z doby před posledním importem. Obnovíš ho tlačítkem Importovat.";
  } catch {
    $("backupStatus").textContent = "Předchozí pozici nelze načíst.";
  }
}
function applyBackup(
  raw,
  status,
  expected = readStored("opice"),
  source = null,
  fresh = false,
) {
  const fail = (problem) => {
    status.textContent = problem;
  };
  const generation = saveGeneration;
  return withSaveLock(() => {
    if (
      generation !== saveGeneration ||
      status.isConnected === false ||
      ($("panel").hidden && status.nodeType)
    )
      return;
    const previous = inspectSlot();
    if (previous.raw === undefined) return fail(storageBlocked);
    if (
      previous.raw !== expected ||
      (source && readStored(source.key) !== source.raw)
    )
      return fail("Pozice se změnila. Otevři výběr znovu.");
    try {
      parseSave(raw);
    } catch (error) {
      return fail(saveReason(error));
    }
    const problem = swapSave(previous, raw);
    if (problem) return fail("Hra se neuložila. " + problem);
    start(1, fresh);
    if (!fresh && state === "play")
      msg("Záloha načtena • " + p.b + " banánů", 3);
  }, fail);
}

// Each manual position is a separate, validated snapshot. Loading copies
// the selected data into the active slot and keeps the snapshot intact.
const saveKeys = [
  "opice",
  "opiceManual1",
  "opiceManual2",
  "opiceManual3",
  "opiceBeforeImport",
];
const saveLabels = [
  "Automatické uložení",
  "Záloha 1",
  "Záloha 2",
  "Záloha 3",
  "Předchozí pozice",
];
function progressLine(data) {
  return (
    region(data.x, data.z).name +
    " · " +
    (data.seals || []).filter(Boolean).length +
    "/24 pečetí" +
    (data.crowned
      ? " · Koruna"
      : data.guardians?.some(Boolean)
        ? " · " + data.guardians.filter(Boolean).length + "/8 strážců"
        : "")
  );
}
function summaryLine(data, stamp = 0) {
  const age = stamp ? ageText(data.savedAt, stamp) : "";
  const date = data.savedAt
    ? new Date(data.savedAt).toLocaleString("cs-CZ", {
        day: "numeric",
        month: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "Bez data";
  return (
    "<strong>" +
    escapeText(progressLine(data)) +
    "</strong><span>Banány " +
    escapeText(data.b) +
    "　Skóre " +
    escapeText(data.score) +
    "</span><span>" +
    escapeText(forms[levelFor(Number(data.b) || 0, levels)] + (Number(data.time) > 0 ? " · odehráno " + playTime(data.time) : "")) +
    "</span><span>" +
    escapeText((age ? age + " · " : "") + date) + (data.gameVersion?" · v"+escapeText(data.gameVersion):"") +
    "</span>"
  );
}
function confirmChoice(title, description, label, run, cancel = library) {
  page(
    title,
    '<div class="confirmBox">' +
      description +
      '<p role="status" id="confirmStatus"></p><button id="accept" class="primary">' +
      label +
      '</button><button id="cancel">Zrušit</button></div>',
  );
  $("accept").addEventListener("click",() => run($("confirmStatus")));
  $("cancel").addEventListener("click",cancel);
  $("cancel").focus({ preventScroll: true });
}
function newAdventure() {
  const current = inspectSlot();
  if (current.raw == null) return start(0, true);
  confirmChoice(
    "Nová hra",
    (current.data ? summaryLine(current.data) : "") +
      "<p>Nahradíš automatické uložení. Ruční zálohy zůstanou zachované.</p>",
    "Začít znovu",
    (status) => {
      const raw = checkedSave({ ...freshPlayer(), v: 2, gameVersion:GAME_VERSION, savedAt: Date.now() });
      return applyBackup(raw, status, current.raw, null, true);
    },
    home,
  );
}
function closeLibrary() {
  if (state === "pause") page("Pauza");
  else home();
}
function library(message = "") {
  const playing = state === "pause" && !free;
  let cards = "";
  // 4.8.4: která pozice je nejnovější a jak je stará
  const slots = saveKeys.map((key) => inspectSlot(key)), stamp = Date.now();
  const newest = newestIndex(slots.map((a) => a.data?.savedAt));
  saveKeys.forEach((key, i) => {
    const slot = slots[i];
    if (i === 4 && slot.raw == null) return;
    let actions = "";
    if (slot.data)
      actions += btn(i ? "Načíst" : "Pokračovat", "selectBackup:" + i);
    if (i >= 1 && i <= 3 && playing && !sessionOnly && slot.raw !== undefined)
      actions += btn(
        slot.raw === null ? "Uložit sem" : "Přepsat",
        "storeBackup:" + i,
      );
    if(i>0&&i<4&&slot.data)actions+=btn("Přejmenovat","renameBackup:"+i);
    cards +=
      '<article id="save' +
      i +
      '"><div><b>' +
      escapeText(slot.data?.backupName&&i>0&&i<4?slot.data.backupName:saveLabels[i]) +
      "</b>" +
      (slot.data && i === newest && slots.filter((a) => a.data).length > 1 ? '<em class="newest">nejnovější</em>' : "") +
      (slot.data
        ? summaryLine(slot.data, stamp)
        : "<span>" +
          (slot.raw === null ? "Prázdné místo" : escapeText(slot.problem)) +
          "</span>") +
      '</div><div class="slotActions">' +
      actions +
      "</div></article>";
  });
  page(
    "Uložené hry a zálohy",
    '<div id="library"><p id="libraryStatus" role="status"></p>' +
      cards +
      '<details id="transfer"><summary>Přenést hru do jiného zařízení</summary><p>Ulož si kopii rozehrané hry nebo otevři dřívější zálohu.</p>'+
      (playing||inspectSlot().data?backupAnchor():"")+
      '<input id="loadFile" type="file" accept=".txt,.json,.ostrov" hidden><button data-action="loadFile">Načíst ze souboru</button></details>'+
      backupControls() +
      "</div>",
  );
  $("libraryStatus").textContent =
    message ||
    (staleGame() ? conflictText : "") ||
    (playing
      ? "Vyber místo pro zálohu nebo načti uloženou hru."
      : "Ruční zálohu vytvoříš v pauze během běžné hry.");
  const back = document.createElement("button");
  back.className = "backLibrary";
  back.textContent = "‹ Zpět";
  back.addEventListener("click",closeLibrary);
  $("panel").querySelector("h2").prepend(back);
  $("loadFile").addEventListener("change",readBackup);
}
function cleanName(value){
 return Array.from(value.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu," ").trim().replace(/\s+/g," ")).slice(0,32).join("");
}
function renameBackup(i){
 if(![1,2,3].includes(i))return;
 const key=saveKeys[i],slot=inspectSlot(key);
 if(!slot.data)return library(slot.problem);
 confirmChoice("Přejmenovat zálohu",'<label class="saveName">Název zálohy<input maxlength="32" autocomplete="off" id="editName" placeholder="Třeba Výprava za perlami"></label>',"Uložit název",status=>{
  const name=cleanName($("editName").value);
  if(!name){status.textContent="Zadej název zálohy.";return}
  withSaveLock(()=>{
    if(!status.isConnected||$("panel").hidden)return;
    if(readStored(key)!==slot.raw){status.textContent="Záloha se změnila. Otevři ji znovu.";return}
    const problem=writeStored(key,checkedSave({...slot.data,backupName:name}));
    if(problem){status.textContent=problem;return}
    library("Nový název je uložený.");
  },error=>{status.textContent=error});
 });
 const input=$("editName");input.value=slot.data.backupName||saveLabels[i];
 input.focus();input.select();
 input.onkeydown=e=>{
   if(e.key==="Enter"||e.key==="Escape"){e.preventDefault();e.stopPropagation();$(e.key==="Enter"?"accept":"cancel").click()}
 };
}

function storeBackup(i) {
  if (state !== "pause" || free || sessionOnly || i < 1 || i > 3) return;
  const key = saveKeys[i],
    old = inspectSlot(key);
  function commit(status) {
    const fail = (problem) => {
      status.textContent = problem;
    };
    const generation = saveGeneration;
    return withSaveLock(() => {
      if (
        generation !== saveGeneration ||
        state !== "pause" ||
        !status.isConnected ||
        $("panel").hidden
      )
        return;
      if (old.raw === undefined || readStored(key) !== old.raw)
        return fail("Záloha se změnila. Otevři výběr znovu.");
      let raw;
      try {
        raw = snapshot();
      } catch (error) {
        return fail(saveReason(error));
      }
      const copy=JSON.parse(raw);
      copy.backupName=old.data?.backupName||saveLabels[i];
      const problem = writeStored(key, checkedSave(copy));
      if (problem) return fail(problem);
      if (!staleGame()) commitSave(raw);
      library(
        saveLabels[i] +
          " je uložená." +
          (staleGame()
            ? " Automatické uložení z jiné karty zůstalo zachované."
            : saveError
              ? " " + saveProblem
              : ""),
      );
    }, fail);
  }
  if (old.raw === null) return commit($("libraryStatus"));
  confirmChoice(
    "Přepsat zálohu " + i + "?",
    (old.data ? summaryLine(old.data) : "") +
      "<p>Tuto zálohu nahradíš aktuální hrou.</p>",
    "Přepsat",
    commit,
  );
}
function selectBackup(i) {
  const slot = inspectSlot(saveKeys[i]);
  if (!slot.data) return library(slot.problem);
  if (!i && state === "menu") return start(1);
  if (!i && !free && !saveError && !staleGame()) return play();
  previewSave(slot.data, slot.data.backupName||saveLabels[i], { key: saveKeys[i], raw: slot.raw });
}
function previewSave(data, name, source = null) {
  const raw = checkedSave(data),
    old = readStored("opice");
  const opening = source?.key === "opice";
  const warning =
    state === "pause" && (saveError || free || sessionOnly || staleGame())
      ? " Neuložený postup se ztratí."
      : "";
  confirmChoice(
    name,
    summaryLine(data) +
      (opening
        ? "<p>Otevřeš automaticky uloženou hru."
        : "<p>Načtením nahradíš automatické uložení. Dosavadní platnou hru najdeš jako Předchozí pozici.") +
      warning +
      "</p>",
    "Načíst hru",
    (status) => {
      if (old !== readStored("opice")) {
        status.textContent = "Uložená hra se změnila. Otevři výběr znovu.";
        return;
      }
      if (opening) return start(1);
      return applyBackup(raw, status, old, source);
    },
  );
}
function saveCode(data){
 return btoa(JSON.stringify(data).replace(/[\u0080-\uffff]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0")));
}
function decodeInput(value) {
  const text = value.trim();
  return parseSave(text.startsWith("{") ? text : atob(text));
}
function previewCode() {
  try {
    previewSave(decodeInput($("backupText").value), "Záloha z kódu");
  } catch (error) {
    $("backupStatus").textContent =
      error.saveDetail || "Kód zálohy není platný.";
  }
}
async function readBackup() {
  const file = this.files[0];
  this.value = "";
  if (!file) return;
  if (file.size > 270000) {
    $("libraryStatus").textContent = "Soubor je příliš velký.";
    return;
  }
  try {
    const data = decodeInput(await file.text());
    if (this === $("loadFile") && !$("panel").hidden)
      previewSave(data, "Záloha ze souboru");
  } catch (error) {
    if (this === $("loadFile"))
      $("libraryStatus").textContent =
        error.saveDetail ||
        "Neplatná záloha. Vyber uloženou pozici z Opičího ostrova.";
  }
}

function clearBackupURL(){
  if(!backupURL)return;
  const old=backupURL;backupURL=null;
  setTimeout(()=>URL.revokeObjectURL(old),30000);
}
function backupAnchor(){
 return '<div class="backupRow"><a id="backupFile" download>Uložit kopii do počítače</a><p role="status" id="fileStatus"></p></div>';
}
function bindBackup(){
  clearBackupURL();
  const link=$("backupFile"),status=$("fileStatus");
  link.removeAttribute("href");link.onclick=null;
  let raw;
  try{
    const live=state==="pause"&&!free;
    const data=live?parseSave(snapshot()):inspectSlot().data;
    if(!data)throw Error();
    raw=checkedSave({...data,gameVersion:GAME_VERSION});
    const stamp=new Date(),date=new Date(stamp.getTime()-stamp.getTimezoneOffset()*60000).toISOString().slice(0,19).replaceAll(":","-").replace("T","_");
    link.download="Opici-ostrov-"+GAME_VERSION+"-pozice-"+date+".json";

    backupURL=URL.createObjectURL(new Blob([raw],{type:"application/json"}));
    link.href=backupURL;
    link.onclick=()=>{status.textContent="Kopii hledej ve stažených souborech (Ctrl+J)."};
  }catch{
    status.textContent="Kopii nelze vytvořit. Zkus přenos přes kód.";
  }
}
// Controls are listed in keyboard, touch and standard gamepad order.
const guideSections = [
  [
    "Začátek",
    "První minuta",
    "Vrať slunce ostrovům. Jdi za šipkou k první pečeti. Na moři se automaticky zapne surf. Ve vesnici si můžeš promluvit s Dědou Banánem.",
    [
      ["Deník výpravy", "B", "Deník", "Start → Deník"],
      ["Pohyb", "W A S D / šipky", "Levý kruh", "Levá páčka"],
      ["Rozhlédnout se", "Myš / J a L", "Táhni po scéně", "Pravá páčka"],
      ["Skok", "Mezerník", "Skok", "A"],
      ["Mluvit nebo se chytit", "E", "Akce", "X"],
      ["Sebrat předměty v okolí", "F", "Sběr", "Kříž ↑"],
      ["Batoh a přehled úkolů", "Tab", "Batoh", "Stisk levé páčky"],
    ],
  ],
  [
    "Pohyb",
    "Běh a kamera",
    "Pro přesný skok zkus pohled Za zády. Když ti strom zakrývá cestu, přepni na pohled Z výšky. Auto, které zakryje výhled, se zprůhlední. Na střechu auta vyskoč a nech se svézt.",
    [
      [
        "Sprint za cenu výdrže",
        "Drž Shift při pohybu",
        "Táhni za okraj kruhu",
        "Drž LB při pohybu",
      ],
      ["Automatický běh", "V zapne i vypne", "Běh zapne i vypne", "—"],
      ["Střídat pět pohledů", "C", "Pohled", "Y"],
      [
        "Přiblížit / oddálit kameru",
        "Kolečko nahoru / dolů",
        "Pauza → Nastavení",
        "Stisk pravé páčky",
      ],
      ["Výchozí přiblížení", "Home", "Pauza → Nastavení", "—"],
      ["Nastavení kamery a citlivosti", "K", "Pauza → Nastavení", "Stisk pravé páčky"],
      ["Pauza", "Esc", "Pauza", "Start"],
    ],
  ],
  [
    "Šplhání",
    "Ze země do korun",
    "Přijdi těsně ke kmeni, chyť se a lez nahoru. Na větvi se rozběhni k další. Při klesání se chyť pod její hranou.",
    [
      ["Chytit se nebo pustit", "E", "Akce", "X"],
      ["Lézt nahoru a dolů", "W / S", "Kruh ↑ ↓", "Levá páčka ↑ ↓"],
      ["Otočit se kolem kmene", "A / D", "Kruh ← →", "Levá páčka ← →"],
      ["Vyšvihnout se z visu", "W", "Kruh ↑", "Levá páčka ↑"],
      ["Odrazit se z liány", "Mezerník", "Skok", "A"],
      ["Plachtit při delším pádu", "Drž mezerník", "Drž Skok", "Drž A"],
    ],
  ],
  [
    "Ostrovy",
    "Najdi 24 pečetí",
    "Získej tři pečeti na každém ostrově a v deníku vyzvi strážce. Po osmi vítězstvích se vrať do vesnice za Šerem. Volný průzkum je bez příběhu.",
    [
      ["Dráha v souboji", "← → / 1 2 3", "Klepni na dráhu", "Kříž ← →"],
      ["Otevřít souostroví", "M", "Mapa", "View"],
      ["Vybrat ostrov", "Klikni na ostrov", "Klepni na ostrov", "Kříž ← →"],
      ["Ukázat směr k cíli", "Navigovat"],
      ["Přesunout se na odemčený ostrov", "Cestovat"],
      ["Vyjet na surfu", "Vstup do moře"],
      ["Slalom od jižního mola", "8 bran za 15 s"],
    ],
  ],
  [
    "Předměty",
    "Co máš v batohu",
    "Pořadí v batohu je pěst, kamínek, slupka, kokos a banán. Vyber banán a použij ho jako svačinu. Zlatý banán v krajině přidá 25 banánů.",
    [
      ["Vybrat předmět", "1 až 5", "Batoh → předmět", "Kříž ← →"],
      ["Použít vybraný předmět", "Levé tlačítko", "Útok", "RT"],
      ["Mířit", "Drž pravé tlačítko", "—", "Drž LT"],
      ["Zahnat zvířata řevem", "Q", "Řev", "RB"],
      ["Úskok, od 6. úrovně dupnutí", "R", "Spec.", "B"],
      ["Udělat grimasu", "G", "Tvář", "Kříž ↓"],
    ],
  ],
  [
    "Ukládání",
    "Jak se vrátit ke hře",
    "Hra si postup pamatuje automaticky. V pauze otevři Uložené hry a zálohy. Zvol Uložit sem a zálohu si pojmenuj. Volný průzkum se neukládá.",
    [
      [
        "Uložit aktuální postup",
        "U",
        "Pauza → Uložit hru",
        "Start → Uložit hru",
      ],
      ["Změnit název", "Uložené hry a zálohy → Přejmenovat"],
      ["Vytvořit vlastní zálohu", "Záloha 1–3 → Uložit sem"],
      ["Obnovit zálohu", "Načíst → Načíst hru"],
      ["Přenést pozici", "Přenést hru → Načíst ze souboru"],
      ["Změnit nesmrtelnost", "K", "Pauza → Nastavení", "Stisk pravé páčky"],
      [
        "Když se zasekneš",
        "Esc → Zpět do vesnice",
        "Pauza → Zpět do vesnice",
        "Start → Zpět do vesnice",
      ],
    ],
  ],
  ["Souboje","Pěst, zásah a vítězství","Při švihu se ukáže oblouk. Číslo znamená zásah. Sleduj ukazatel zdraví šelmy. Po vítězství získáš 8 banánů a 20 zkušeností.",[
   ["Vybrat pěst","1","Batoh → Pěst","Kříž ← →"],["Udeřit zblízka","Levé tlačítko","Útok","RT"],
   ["Aréna · chyť slunce, uhni trnům","← / →","Klepni na dráhu","Kříž ← →"],
   ["Vlna přes dvě dráhy","Mezerník před dopadem","Skok ↑","A před dopadem"],
   ["Zlaté kombo","Chyť tři slunce v řadě"]]],
  ["Výzvy","Opičí stezka a poklady","V deníku vyber Výzvy a mapy pokladů. Zvol Navigovat a jdi za šipkou. U kříže pípání zrychlí. U Dědy přijmi dopis pro Perlu. Tobimu v háji najdi tři objektivy.",[
   ["Výzvy a šatník","N","Pauza → Výzvy a odměny","Start → Výzvy a odměny"],
   ["Oslovit, vykopat nebo spustit stezku","E","Akce","X"],
   ["Žlutá brána","Skoč těsně před ní"],
   ["Odrazový kruh","Drž skok až po další bránu"],
   ["Přistání na surfu","Pusť skok a jeď dál"],
   ["Druhý odraz na vodě","Po doručení dopisu skoč znovu ve vzduchu"]]],
  ["Focení","Zastav čas a vyber záběr","V pauze vyber Režim focení. Snímek se uloží bez ukazatelů. Po skrytí lišty ji vrátíš kliknutím.",[
   ["Otáčet","Táhni myší","Táhni prstem"],["Přiblížit","Kolečko","+ / −"],["Pohyb a výška","WASD a E / Q","Táhni pro oblet"],
   ["Skrýt lištu","H","Skrýt lištu"],["Uložit snímek","P","Uložit snímek"],["Zpět do pauzy","Esc","Pauza"],["Přeskočit film","Mezerník","Přeskočit"]]],

  ["Co dál","Vesnice, výzvy a majáky","Vedle hlavního příběhu můžeš stavět vesnici, sbírat medaile na tratích a po korunovaci opravit osm majáků. Všechno najdeš v pauze.",[
   ["Vesnice: stavby a jejich výhody","Esc → Vesnice","Pauza → Vesnice","Start → Vesnice"],
   ["Tratě, medaile a denní výzva","Esc → Výzvy a odměny","Pauza → Výzvy a odměny","Start → Výzvy a odměny"],
   ["Majáky (po korunovaci)","Esc → Majáky","Pauza → Majáky","Start → Majáky"],
   ["Úlomek čočky","Doběhni k němu","Doběhni k němu","Doběhni k němu"],
   ["Lucerna od ohniště","E u ohniště, pak běž","Akce u ohniště, pak běž","X u ohniště, pak běž"],
   ["Cestování mezi ostrovy","Esc → Souostroví","Pauza → Souostroví","Start → Souostroví"]]],
];
let guideDevice = null;
function guideVisible() {
  return !$("panel").hidden && !!$("guide");
}
function closeGuide() {
  if (!guideVisible()) return;
  const from = $("guide").dataset.from;
  if (from === "menu") {
    home();
    $("guideHome").focus({ preventScroll: true });
  } else if (from === "pause") {
    page("Pauza");
    $("panel").querySelector(".resumePlay").focus({ preventScroll: true });
  } else play();
}
function guideTopic(i, device) {
  if (device !== undefined) guideDevice = device;
  const root = $("guide"),
    [, heading, tip, rows] = guideSections[i];
  root.dataset.topic = i;
  root
    .querySelectorAll("[data-section]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", Number(b.dataset.section) === i),
    );
  root
    .querySelectorAll("[data-device]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", Number(b.dataset.device) === guideDevice),
    );
  const help =
    guideDevice === 0
      ? "H nebo stisk kolečka otevře návod. Esc pozastaví hru. Kliknutím do scény znovu zachytíš myš."
      : guideDevice === 1
        ? "Pohyb ovládej vlevo. Druhým prstem můžeš současně otáčet kamerou."
        : "V nabídce listuj křížem nahoru a dolů. A potvrdí výběr.";
  $("guidePage").innerHTML =
    "<h3>" +
    heading +
    "</h3><p>" +
    tip +
    "</p><dl>" +
    rows
      .map(([action, ...choices]) => {
        const key = choices[guideDevice] ?? choices[0];
        if (key === "—") return "";
        return (
          "<div><dt>" +
          action +
          "</dt><dd>" +
          (choices.length === 1 ? key : "<kbd>" + key + "</kbd>") +
          "</dd></div>"
        );
      })
      .join("") +
    "</dl>" +
    (i < 2 ? '<p class="guideTip">' + help + "</p>" : "");
  $("guideBody").scrollTop = 0;
}
function openGuide() {
  if (guideVisible()) return;
  const from = state;
  if (guideDevice === null)
    guideDevice = lastGamepad.length
      ? 2
      : matchMedia("(pointer:coarse)").matches
        ? 1
        : 0;
  const firstSection = from === "play" ? (mode || glide ? 2 : surf ? 3 : 0) : 0;
  const back =
    from === "play"
      ? "Zpět do hry"
      : from === "pause"
        ? "Zpět do pauzy"
        : "Zpět do menu";
  // page() performs the same input reset, save and pointer release as pause.
  page(
    "Průvodce",
    '<section id="guide" data-from="' +
      from +
      '" role="region" aria-labelledby="guideTitle">' +
      '<header><h2 id="guideTitle">Návod</h2><button id="guideBack" class="primary" data-action="closeGuide">‹ ' +
      back +
      "</button></header>" +
      '<div id="guideBody"><div class="guideDevices" role="group" aria-label="Ovládání">' +
      ["Klávesnice a myš", "Dotyk", "Gamepad"]
        .map(
          (device, i) =>
            '<button data-device="' +
            i +
            "\" data-action=\"guideDevice:" +
            i +
            '">' +
            device +
            "</button>",
        )
        .join("") +
      '</div><div class="guideTopics" role="group" aria-label="Téma návodu">' +
      guideSections
        .map(
          ([label], i) =>
            '<button data-section="' +
            i +
            '" data-action="guideTopic:' +
            i +
            '">' +
            label +
            "</button>",
        )
        .join("") +
      '</div><div id="guidePage" aria-live="polite"></div>' +
      (from !== "menu" && !free ? '<p class="guideExtra"><button data-action="tutorialRestart">Spustit výcvik znovu</button></p>' : "") +
      "</div></section>",
  );
  guideTopic(firstSection);
  $("guideBack").focus({ preventScroll: true });
}

// Fixed action table. No code is interpreted from markup or save files.
const actions=new Map(Object.entries({
 extras:side.open,flag:side.flag,job:side.job,wear:side.equip,race:side.begin,
 trialGo:i=>trials.go(i),trialStart:i=>trials.begin(i),trialStop:()=>{trials.cancel("Časovka ukončena");play()},hardWorld:()=>trials.toggleHard(),
 lightsOpen:()=>lights.open(),lightsEnding:()=>chronicle.harbour(),lightGo:i=>lights.go(+i),
 townOpen:()=>town.open(),townBuild:i=>town.buy(i),townGo:()=>town.go(),
 startPhoto,start,newAdventure,library,page,mute,atlas,openGuide,pause,play,home,travel,
 fullscreen:()=>fullscreen.toggle(),
 jukebox:()=>score.show(),song:i=>score.choose(i),switchSong:()=>score.toggle(),
 manualSave,chooseView,toggleLife,quest,exportCode,copyCode,previewCode,previousBackup,
 renameBackup,selectBackup,storeBackup,closeGuide,guideTopic,
 guideDevice:i=>guideTopic(Number($("guide").dataset.topic),i),
 loadFile:()=>$("loadFile").click(),
 selectSlot:i=>{p.slot=i;play()},
 destination:i=>{side.travelReset();p.side.goal=-1;p.destination=i;play()},
 upgrade:()=>{p.xp-=50;play();finish(2)},
 invert:()=>{invertY=!invertY;storeSetting("flip",+invertY);refreshSettings()},
 soundSetting:()=>{mute();refreshSettings()},
 tutorialSkip:()=>tutorialEnd(true),
 tutorialRestart:()=>{closeGuide();if(state==="pause")play();if(state==="play"&&!free)tutorialBegin();hud()},
 settingsJump:i=>$("set"+i)?.scrollIntoView({block:"start",behavior:reduceMotion.matches?"auto":"smooth"}),
 resetZoomSetting:()=>{resetZoom();refreshSettings()},
 hudOption:i=>{const o=HUD_OPTIONS[i];if(!o)return;hudOpts[o[0]]=!hudOpts[o[0]];storeSetting(o[1],hudOpts[o[0]]?"1":"0");applyHudOptions();refreshSettings()},
 diagnostics:()=>diagnostics.toggle(),
 outfit:code=>{if(code===undefined)return outfitPage();const next=applyChoice(outfit,code);if(next)setOutfit(next)},
 outfitRandom:()=>setOutfit(randomLook()),outfitReset:()=>setOutfit(DEFAULT_LOOK),
 graphics:i=>{const m=MODES[i];if(!m)return;graphics.setMode(m);writeStored("opiceGrafika",m);refreshSettings()},
 haptics:()=>{haptics=!haptics;storeSetting("haptics",+haptics);buzz(28);refreshSettings()}
}));
for(const key of ["leap","book","depart","exit","navigate","challenge","visit","ending","village","closeBook","hold","fight","lane"])
 actions.set("chronicle."+key,chronicle[key]);
document.addEventListener("click",e=>{
 const el=e.target.closest?.("[data-action]");
 if(!el||el.closest("[hidden]")||contextLost)return;
 const [name,value]=el.dataset.action.split(":");
 const fn=actions.get(name);
 if(!fn)return;
 if(name==="start"||name==="newAdventure")fullscreen.auto(); // 5.5.4: dotyk na HRÁT přepne telefon na celou obrazovku
 if(value===undefined)fn();
 else if(value==="true")fn(true);
 else if(/^\d+$/.test(value))fn(Number(value));
 else if(name==="page")fn(value);
});
document.addEventListener("input",e=>{
 const el=e.target,val=Number(el.value);
 if(!Number.isFinite(val))return;
 switch(el.dataset.setting){
  case "songVolume":case "effectsVolume":score.setVolume(el.dataset.setting,val);break;
  case "lookSpeed":sensitivity=val;break;
  case "zoomFactor":zoom=clamp(val,.4,2.4);break;
  case "firstFov":firstFov=clamp(val,35,95);break;
  case "aimFov":aimFov=clamp(val,20,60);break;
  case "ambience":volume=val;$("volumeNumber").textContent=Math.round(volume*100)+" %";mixSea();break;
  default:return;
 }
 {const out=$(el.dataset.setting+"Number");if(out&&["lookSpeed","zoomFactor"].includes(el.dataset.setting))out.textContent=timesText(val);else if(out&&["firstFov","aimFov"].includes(el.dataset.setting))out.textContent=fovText(val)}
 storeSetting(el.dataset.setting,val);
},true);
// 5.5.4: celá obrazovka. Android a počítač ji umí přímo; iPhone jen když hra běží z ikony na ploše.
const fullscreen=(()=>{
 const root=document.documentElement;
 const enter=root.requestFullscreen||root.webkitRequestFullscreen,leave=document.exitFullscreen||document.webkitExitFullscreen;
 const supported=()=>!!enter&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)&&!/iPhone|iPod/.test(navigator.userAgent);
 const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 const standalone=()=>navigator.standalone===true||matchMedia("(display-mode: fullscreen),(display-mode: standalone)").matches;
 const wanted=()=>readStored("opiceCelaObrazovka")!=="0";
 const state=()=>({supported:supported(),active:active(),standalone:standalone()});
 function go(){try{const r=enter.call(root,{navigationUI:"hide"});r?.catch?.(()=>{})}catch{}}
 // při spuštění hry dotykem: jen na dotykovém zařízení a jen pokud to hráč nevypnul
 function auto(){if(wanted()&&supported()&&!active()&&!standalone()&&matchMedia("(pointer: coarse)").matches)go()}
 function toggle(){
  const plan=fullscreenPlan(state());
  if(plan==="exit"){writeStored("opiceCelaObrazovka","0");try{leave.call(document)?.catch?.(()=>{})}catch{}}
  else if(plan==="enter"){writeStored("opiceCelaObrazovka","1");go()}
  else if(plan==="already")msg("Hra už běží přes celou obrazovku.",3);
  else help();
  return plan;
 }
 function help(){
  page("Celá obrazovka",'<section id="extra" class="town"><p>iPhone neumí přepnout stránku na celou obrazovku tlačítkem. Jde to přes ikonu na ploše:</p>'+
   '<article><div><b>1. V Safari klepni na Sdílet</b><span>čtvereček se šipkou nahoru, dole na liště</span></div></article>'+
   '<article><div><b>2. Vyber „Přidat na plochu“</b><span>v nabídce níž; potvrď Přidat</span></div></article>'+
   '<article><div><b>3. Hru spouštěj z ikony Opičí ostrov</b><span>poběží bez lišt prohlížeče</span></div></article>'+
   '<p>Uložená hra se do verze z ikony nepřenese sama. Vezmi si ji přes Uložené hry a zálohy → kód zálohy.</p></section>');
 }
 const label=()=>active()?"Ukončit celou obrazovku":"Celá obrazovka";
 const relabel=()=>{for(const b of document.querySelectorAll('[data-action="fullscreen"]'))b.textContent=b.id==="fullscreenHome"?label().toUpperCase():label()};
 for(const type of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(type,relabel);
 return {toggle,auto,state,label,help};
})();
function focusPanel(title){
 const el=$("panel");
 el.setAttribute("aria-label",title);
 el.focus({preventScroll:true});
}
function panelTab(e){
 if(e.code!=="Tab"||$("panel").hidden)return false;
 const root=$("duelPause")&&!$("duelPause").hidden?$("duelPause"):$("panel");
 const available=[...root.querySelectorAll("button,input,textarea,summary,a[href],[tabindex]")].filter(
   a=>!a.disabled&&a.tabIndex>=0&&a.getClientRects().length&&getComputedStyle(a).visibility==="visible");
 const i=available.indexOf(document.activeElement);
 e.preventDefault();
 const j=i<0?(e.shiftKey?available.length-1:0):(i+(e.shiftKey?-1:1)+available.length)%available.length;
 (available[j]||root).focus();
 return true;
}
function escapeText(value){
 const el=document.createElement("span");el.textContent=String(value);return el.innerHTML;
}
let contextLost=false;
screenEl.addEventListener("webglcontextlost",e=>{
 e.preventDefault();contextLost=true;
 pause();releaseMouse();resetInput();
 if($("track")&&chronicle.visible()&&$("duelPause").hidden)chronicle.hold();
 $("restore").hidden=false;
 $("restore").focus();
 mixSea();
});
screenEl.addEventListener("webglcontextrestored",()=>{
 // Three.js rebuilds its renderer and programs first. Keep game objects and
 // the original CPU buffers, including the coast texture and instance data.
 size(true);renderer.shadowMap.type=T.PCFShadowMap;qualityDirty=true;
 prev=performance.now();acc=0;
 renderer.render(scene,cam);
 contextLost=false;$("restore").hidden=true;
 if(!$("panel").hidden)($("carry")&&!$("duelPause").hidden?$("carry"):$("panel")).focus();
});
function arrive(){
 if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
 $("veil").animate?.([{opacity:1},{opacity:.95,offset:.12},{opacity:0}],{duration:570,easing:"ease-out"});
}
let haptics=readStored("haptics")!=="0",lastBuzz=-100;
function buzz(ms){
 const now=performance.now();
 if(!haptics||!navigator.vibrate||now-lastBuzz<50||!matchMedia("(pointer:coarse)").matches)return;
 lastBuzz=now;
 try{navigator.vibrate(ms)}catch{ /* The browser may disable haptics. */ }
}
let volume=storedNumber("ambience",.38,0,1),oceanMix,shoreGain,windGain;
function buildSea(){
 if(oceanMix||!audio)return;
 const data=audio.createBuffer(1,6*audio.sampleRate,audio.sampleRate),arr=data.getChannelData(0);
 for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
 oceanMix=audio.createGain();oceanMix.gain.value=0;oceanMix.connect(audio.destination);
 function layer(cutoff,hz,rate){
  const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),level=audio.createGain(),pulse=audio.createGain();
  const osc=audio.createOscillator(),amp=audio.createGain();
  filter.type="lowpass";filter.frequency.value=cutoff;filter.Q.value=.4;
  level.gain.value=0;pulse.gain.value=.56;amp.gain.value=.39;
  osc.frequency.value=hz;osc.connect(amp).connect(pulse.gain);
  n.buffer=data;n.loop=true;n.playbackRate.value=rate;
  n.connect(filter).connect(pulse).connect(level).connect(oceanMix);
  n.start();osc.start();return level.gain;
 }
 shoreGain=layer(1130,.162,1);windGain=layer(420,.081,.72);
 mixSea();
}
function mixSea(){
 if(!oceanMix)return;
 const now=audio.currentTime,active=state==="play"&&!contextLost&&!silent&&!document.hidden;
 oceanMix.gain.setTargetAtTime(active?volume:0,now,.095);
 const near=P?clamp(1.03-P.y*.47,0,1):0;
 shoreGain.setTargetAtTime(.022+.53*near,now,.51);
 windGain.setTargetAtTime(.19+.13*(1-near),now,.46);
}
setInterval(()=>{if(!document.hidden){score.sync();mixSea()}},180);
function soundControls(){
 return score.sliders()+'<label class="mixer"><span>Moře a vítr</span><input aria-label="Moře a vítr" data-setting="ambience" type="range" min="0" max="1" step=".01" value="'+volume+'"><output id="volumeNumber">'+Math.round(volume*100)+' %</output></label>'+
 (navigator.vibrate&&matchMedia("(pointer:coarse)").matches?btn("Vibrace • "+(haptics?"zapnuté":"vypnuté"),"haptics"):"");
}
function bearing(g,w,h,s){
 const goal=navGoal(); // 4.8.2: stejný cíl jako text navigace (dřív šipka ignorovala cíl vedlejší výzvy)
 if(!goal)return;
 const angle=yaw-Math.atan2(P.x-goal.x,P.z-goal.z),d=dist(P,goal);
 g.save();g.translate(w/2,h/2);g.rotate(angle);g.translate(0,-clamp(d*s,17,w/2-17));
 g.fillStyle="#ffdf4d";g.lineWidth=4;g.lineJoin="round";g.strokeStyle="#392210";
 g.beginPath();g.moveTo(0,-12);g.lineTo(9,8);g.lineTo(0,4);g.lineTo(-9,8);g.closePath();g.stroke();g.fill();g.restore();
}
