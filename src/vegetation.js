// 4.4.1 – detailní prostředí 2/6: stromy a rostliny.
// Vše je jen ozdoba bez kolizí. Polohy a tvary se počítají z deterministického šumu (hash),
// společný generátor náhody (rand) se nečerpá, takže rozložení světa i uložené pozice zůstávají.
import * as T from "three";
import { noise } from "./terrain-detail.js";

export function hash(x, z, salt = 0) {
  let n = (Math.imul(Math.round(x * 16) + salt * 7919, 374761393) + Math.imul(Math.round(z * 16) - salt * 104729, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

// ---------- doplňky stromů (volá se ze stavby stromu, díly vstoupí do stávajících dávek) ----------
// Vrací popis dílů: {kind:"rod"|"cone"|"clump"|"knot", color, x,y,z, w,h,d, rotY?}
const CROWN = [0x087355, 0x20a45b, 0x84cd3b, 0x5fb82e, 0x0f8a60, 0xa3d94a];
const BARK = [0x5e3322, 0x6a3a26, 0x54301f];
export function treeExtras(a) {
  const out = [],
    { x, z, y, h, r } = a;
  if (a.palm) {
    // kroužky na kmeni a rozšířená pata – palma už nevypadá jako hladká tyč
    const rings = 3 + Math.floor(hash(x, z, 1) * 3);
    for (let i = 0; i < rings; i++) {
      const f = (i + 0.6 + 0.3 * hash(x, z, 10 + i)) / (rings + 0.6);
      out.push({ kind: "rod", fine: false, color: BARK[i % 3], x, y: y + h * f, z, w: r * (1.24 - 0.12 * f), h: 0.13, d: r * (1.24 - 0.12 * f) });
    }
    out.push({ kind: "rod", fine: false, color: BARK[1], x, y: y + 0.2, z, w: r * 1.55, h: 0.8, d: r * 1.55 });
    out.push({ kind: "rod", fine: false, color: BARK[0], x, y: y + 0.75, z, w: r * 1.28, h: 0.5, d: r * 1.28 });
  } else {
    // nepravidelná koruna: čtyři menší trsy v různé výšce, vzdálenosti a barvě
    const turn = hash(x, z, 2) * 6.283;
    for (let i = 0; i < 4; i++) {
      const f = turn + i * 1.571 + (hash(x, z, 20 + i) - 0.5) * 0.9,
        d = 3.3 + hash(x, z, 30 + i) * 1.3,
        s = 1.55 + hash(x, z, 40 + i) * 0.85;
      out.push({ kind: "clump", color: CROWN[Math.floor(hash(x, z, 50 + i) * CROWN.length)], x: x + Math.cos(f) * d, y: y + h + 3.7 + hash(x, z, 60 + i) * 1.3, z: z + Math.sin(f) * d, w: s, h: s * 0.62, d: s * 0.92, rotY: f });
    }
    // vrcholový trs
    out.push({ kind: "clump", color: CROWN[Math.floor(hash(x, z, 70) * CROWN.length)], x: x + (hash(x, z, 71) - 0.5), y: y + h + 5.2 + hash(x, z, 72) * 0.5, z: z + (hash(x, z, 73) - 0.5), w: 2.3, h: 1.25, d: 2.1, rotY: turn });
    // suky na kmeni
    for (let i = 0; i < 2; i++) {
      const f = turn + 2.1 + i * 2.6;
      out.push({ kind: "knot", color: BARK[2], x: x + Math.cos(f) * r * 0.86, y: y + 2 + i * 1.7 + hash(x, z, 80 + i), z: z + Math.sin(f) * r * 0.86, w: 0.24, h: 0.3, d: 0.24 });
    }
  }
  return out;
}

// ---------- podrost: kapradiny, květiny a keříky na všech ostrovech ----------
// barvy podle ostrova: [kapradina tmavá, kapradina světlá, keřík, ...květy]
export const FLORA = [
  [0x1f8a4a, 0x5fbf3a, 0x2f9a52, 0xff6fa8, 0xffffff, 0xffd23e],
  [0x6a4a3a, 0x8a5a3a, 0x5a3a32, 0xff7a2e, 0xffc13e],
  [0x8fc7c9, 0xcfeef2, 0x9fd0d6, 0xffffff, 0xbfe3ff],
  [0x3fae62, 0x8fd45a, 0xf2a3c2, 0xff9ac8, 0xffe1ef, 0xff5f9e],
  [0x9a8a3a, 0xc9b04a, 0x8a7a34, 0xffb347, 0xff6a3a],
  [0x16a06a, 0x5fd08a, 0x1fae7a, 0xfff2a8, 0xff8ad0, 0x7ff0ff],
  [0x5a4aa0, 0x8a6ad0, 0x6a50b0, 0xb6f0ff, 0xff8af0],
  [0xb89a4a, 0xd8c06a, 0xa88a3a, 0xffe07a, 0xffffff],
  [0x4a6ab0, 0x7a9ae0, 0x5a70c0, 0xd0c0ff, 0x9ff0ff],
];
export const STEP = 5.5;
// ctx: { height, realms, near(x,z) → vzdálenost k nejbližšímu kmeni/objektu, blocked(x,z) → true = sem ne }
// Vrací [{type:"fern"|"flowers"|"bush", x,z,y, realm, size, seed}]
export function undergrowth(ctx) {
  const out = [];
  ctx.realms.forEach((a, id) => {
    for (let gx = -96; gx <= 96; gx += STEP)
      for (let gz = -96; gz <= 96; gz += STEP) {
        const x = a.x + gx + (hash(a.x + gx, a.z + gz, 3) - 0.5) * STEP * 0.9,
          z = a.z + gz + (hash(a.x + gx, a.z + gz, 4) - 0.5) * STEP * 0.9,
          y = ctx.height(x, z);
        if (y < 1.75) continue;
        const e = 0.7,
          slope = Math.hypot(ctx.height(x + e, z) - ctx.height(x - e, z), ctx.height(x, z + e) - ctx.height(x, z - e)) / (2 * e);
        if (slope > 0.7 || ctx.blocked(x, z)) continue;
        const d = ctx.near(x, z),
          pick = hash(x, z, 5),
          patch = noise(x * 0.06 + 3.1, z * 0.06 - 7.7); // rostliny rostou ve skupinách, ne rovnoměrně
        let type = "";
        if (d < 0.9) continue;
        if (d < 4.6) type = pick < 0.62 ? "fern" : pick < 0.74 ? "bush" : "";
        else if (patch > 0.52) type = pick < 0.5 ? "flowers" : pick < 0.62 ? "bush" : pick < 0.72 ? "fern" : "";
        if (type) out.push({ type, x, z, y, realm: id, size: 0.8 + hash(x, z, 6) * 0.7, seed: hash(x, z, 7) });
      }
  });
  return out;
}
// Díly jedné rostliny (stejný formát jako treeExtras; kind "blade" = list kapradiny se směrem dir).
export function plantParts(p) {
  const c = FLORA[p.realm],
    out = [],
    { x, z, y, size: s, seed } = p;
  if (p.type === "fern") {
    const n = 5 + Math.floor(seed * 3);
    for (let i = 0; i < n; i++) {
      const f = seed * 6.283 + (i / n) * 6.283,
        len = (0.55 + 0.3 * hash(x, z, 90 + i)) * s,
        lean = 0.95 + 0.35 * hash(x, z, 100 + i);
      out.push({ kind: "blade", color: c[i % 2], x, y: y - 0.03, z, w: 0.11 * s, h: len / 2, d: 0.035 * s, dir: [Math.cos(f) * lean, 1, Math.sin(f) * lean] });
    }
  } else if (p.type === "flowers") {
    const n = 3 + Math.floor(seed * 3),
      petal = c[3 + Math.floor(hash(x, z, 110) * (c.length - 3))];
    for (let i = 0; i < n; i++) {
      const f = seed * 9 + i * 2.4,
        d = 0.15 + 0.5 * hash(x, z, 120 + i),
        fx = x + Math.cos(f) * d,
        fz = z + Math.sin(f) * d,
        hgt = (0.26 + 0.2 * hash(x, z, 130 + i)) * s;
      out.push({ kind: "bloom", color: 0x3f9a3a, x: fx, y: y + hgt / 2 - 0.02, z: fz, w: 0.028, h: hgt / 2, d: 0.028 });
      out.push({ kind: "bloom", color: petal, x: fx, y: y + hgt + 0.02, z: fz, w: 0.11 * s, h: 0.07 * s, d: 0.11 * s });
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const f = seed * 6.283 + i * 2.094,
        k = (0.42 + 0.2 * hash(x, z, 140 + i)) * s;
      out.push({ kind: "bloom", color: i === 1 ? c[1] : c[2], x: x + Math.cos(f) * 0.3 * s, y: y + k * 0.75, z: z + Math.sin(f) * 0.3 * s, w: k, h: k * 0.85, d: k * 0.95 });
    }
  }
  return out;
}

// ---------- padající listí ----------
// Jedno volání kreslení (body), pohyb počítá vertex shader; listí padá jen tam, kde je koruna stromů.
export function createFallingLeaves(scene, count = 56) {
  const seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seed[i * 3] = hash(i, 1, 201);
    seed[i * 3 + 1] = hash(i, 2, 202);
    seed[i * 3 + 2] = hash(i, 3, 203);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("seed", new T.BufferAttribute(seed, 3));
  const uniforms = { time: { value: 0 }, focus: { value: new T.Vector3() }, amount: { value: 0 }, light: { value: 1 }, colorA: { value: new T.Color(0x9fd23e) }, colorB: { value: new T.Color(0xe8a530) }, size: { value: 1 } };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time,amount,size;uniform vec3 focus;attribute vec3 seed;varying float vFade;varying float vSpin;varying float vMix;
    void main(){
      float fall=.7+.6*seed.z;
      vec3 p;
      p.xz=mod(seed.xz*34.+vec2(.5*time+1.3*sin(time*.6+seed.y*6.3),.35*time)-focus.xz,34.)-17.;
      p.y=10.-mod(seed.y*13.+time*fall,13.);
      p.xz+=.5*vec2(sin(time*1.7+seed.x*20.),cos(time*1.3+seed.z*20.));
      vFade=amount*smoothstep(17.,12.,length(p.xz))*smoothstep(-3.,-1.5,p.y)*smoothstep(10.,8.5,p.y)*step(seed.x,.25+.75*amount);
      vSpin=time*(1.5+2.*seed.x)+seed.z*6.3;vMix=seed.y;
      vec4 mv=viewMatrix*vec4(p+focus,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=size*(.6+.6*seed.z)/max(.5,-mv.z);
    }`,
    fragmentShader: `uniform vec3 colorA,colorB;uniform float light;varying float vFade;varying float vSpin;varying float vMix;
    void main(){
      vec2 q=gl_PointCoord-.5;float c=cos(vSpin),s=sin(vSpin);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
      float leaf=1.-smoothstep(.16,.22,length(q*vec2(1.,2.1+.9*sin(vSpin*.7))));
      if(leaf*vFade<.03)discard;
      gl_FragColor=vec4(mix(colorA,colorB,vMix)*light,leaf*vFade*.92);
      #include <colorspace_fragment>
    }`,
  });
  const points = new T.Points(g, material);
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = 3;
  scene.add(points);
  let smoothAmount = 0;
  const green = [new T.Color(0x9fd23e), new T.Color(0xe8a530)],
    pink = [new T.Color(0xffb7d5), new T.Color(0xfff0f6)];
  // jungle/blossom: váhy oblastí 0–1; pixelHeight: výška kreslicí plochy v pixelech
  function update(x, y, z, time, dt, jungle, blossom, night, pixelHeight) {
    const want = Math.min(1, Math.max(jungle, blossom));
    smoothAmount += (want - smoothAmount) * Math.min(1, dt * 1.2);
    points.visible = smoothAmount > 0.02;
    if (!points.visible) return;
    uniforms.time.value = time;
    uniforms.focus.value.set(x, y, z);
    uniforms.amount.value = smoothAmount;
    uniforms.light.value = 1 - 0.45 * night;
    uniforms.size.value = pixelHeight * 0.55;
    const pal = blossom > jungle ? pink : green;
    uniforms.colorA.value.copy(pal[0]);
    uniforms.colorB.value.copy(pal[1]);
  }
  return { update, points, uniforms, count, amount: () => smoothAmount };
}
