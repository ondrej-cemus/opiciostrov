// 4.4.6 – detailní prostředí 6/6: voda. Stopa za surfem a plavcem a kruhy na hladině při vstupu do vody.
// Jedna síť = jedno volání kreslení, a jen když je co kreslit. Moře samotné se o nic nezpomalí
// (žádná smyčka přes stopu v shaderu moře).
import * as T from "three";

export const WAKE = { samples: 28, rings: 8, surfLife: 3.4, swimLife: 1.7 };
// Šířka stopy v metrech podle stáří (0–1): úzká u prkna, rozšiřuje se do V.
export const wakeHalfWidth = (age01, surf) => (surf ? 0.34 : 0.22) + (surf ? 2.3 : 1.1) * Math.sqrt(age01);
export const ringRadius = (age01, strength) => 0.35 + strength * 2.6 * (1 - (1 - age01) * (1 - age01));

export function createWaterFx(scene, clock) {
  const S = WAKE.samples,
    R = WAKE.rings,
    V = S * 2 + R * 4,
    pos = new Float32Array(V * 3),
    data = new Float32Array(V * 4), // u, v, průhlednost, druh (0 stopa, 1 kruh)
    index = [];
  for (let i = 0; i < S - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  for (let k = 0; k < R; k++) {
    const b = S * 2 + k * 4;
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute("data", new T.BufferAttribute(data, 4).setUsage(T.DynamicDrawUsage));
  g.setIndex(index);
  const uniforms = { clock, light: { value: 1 } };
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `uniform float clock;attribute vec4 data;varying vec4 vData;varying vec2 vWorld;
      void main(){vData=data;vec3 p=position;vWorld=p.xz;
        // stejná vlna jako hladina moře, o 5 cm výš, aby stopa ležela na vodě
        p.y=.115*sin(dot(p.xz,vec2(.31,.18))+clock*1.35)+.078*cos(p.z*.45-clock*1.1)+.05;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float clock,light;varying vec4 vData;varying vec2 vWorld;
      void main(){
        float churn=sin(vWorld.x*5.3+clock*2.1+sin(vWorld.y*3.7))*sin(vWorld.y*4.9-clock*1.7+sin(vWorld.x*2.9));
        float a;
        if(vData.w<.5){
          float e=abs(vData.x); // 0 střed stopy, 1 okraj
          a=(smoothstep(.5,.82,e)*(1.-smoothstep(.9,1.,e))+.5*(1.-smoothstep(.0,.6,e))*smoothstep(-.3,.5,churn))*vData.z;
        }else{
          float r=length(vData.xy); // kruh: tenký prstenec u okraje
          a=smoothstep(.62,.8,r)*(1.-smoothstep(.88,1.,r))*(.75+.25*churn)*vData.z;
        }
        if(a<.02)discard;
        gl_FragColor=vec4(vec3(.91,1.,1.)*light,a*.9);
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = -1;
  scene.add(mesh);

  // kruhová fronta vzorků stopy a kruhů
  const trail = [],
    rings = [];
  let lastX = 0,
    lastZ = 0,
    has = false,
    ringClock = 0,
    sampleClock = 0;
  function ripple(x, z, strength = 1) {
    if (rings.length >= R) rings.shift();
    rings.push({ x, z, age: 0, life: 1.1 + 0.5 * strength, strength });
  }
  // inWater: 0 není ve vodě, 1 plave, 2 surfuje
  function update(dt, x, z, inWater, night) {
    for (const s of trail) s.age += dt;
    while (trail.length && trail[0].age > trail[0].life) trail.shift();
    for (const r of rings) r.age += dt;
    while (rings.length && rings[0].age > rings[0].life) rings.shift();
    if (inWater) {
      const moved = has ? Math.hypot(x - lastX, z - lastZ) : 0;
      if (!has || moved > 40) {
        // první krok ve vodě nebo teleport: stopa začíná znovu
        if (moved > 40) trail.length = 0;
        lastX = x;
        lastZ = z;
        has = true;
      } else if (moved > 0.3 && (sampleClock += dt) >= (inWater === 2 ? WAKE.surfLife : WAKE.swimLife) / (S - 3)) {
        // vzorky se berou podle času, aby celá stopa stihla doznít dřív, než dojdou (žádný useknutý konec)
        sampleClock = 0;
        if (trail.length >= S - 1) trail.shift();
        trail.push({ x: lastX, z: lastZ, dx: (x - lastX) / moved, dz: (z - lastZ) / moved, age: 0, life: inWater === 2 ? WAKE.surfLife : WAKE.swimLife, surf: inWater === 2 });
        lastX = x;
        lastZ = z;
      }
      // plavec, který stojí na místě, dělá občas kruh
      ringClock += dt;
      if (inWater === 1 && ringClock > 0.9) {
        ringClock = 0;
        ripple(x, z, 0.45);
      }
    } else has = false;
    mesh.visible = trail.length > 0 || rings.length > 0;
    if (!mesh.visible) return;
    uniforms.light.value = 1 - 0.45 * night;
    // stopa: od nejstaršího vzorku k hráči (poslední bod je u hráče, nulové stáří)
    let n = 0;
    const put = (px, pz, dx, dz, age01, surf, head) => {
      const w = wakeHalfWidth(age01, surf),
        alpha = (1 - age01) * (1 - age01) * (head ? 0.55 : 1) * (surf ? 1 : 0.7);
      for (const s of [-1, 1]) {
        pos[n * 3] = px - dz * w * s;
        pos[n * 3 + 1] = 0;
        pos[n * 3 + 2] = pz + dx * w * s;
        data[n * 4] = s;
        data[n * 4 + 1] = age01;
        data[n * 4 + 2] = alpha;
        data[n * 4 + 3] = 0;
        n++;
      }
    };
    for (const s of trail) put(s.x, s.z, s.dx, s.dz, s.age / s.life, s.surf, false);
    if (trail.length && inWater) {
      const s = trail[trail.length - 1];
      put(x, z, s.dx, s.dz, 0, s.surf, true);
    }
    // nevyužité vzorky se složí do posledního bodu (nulová plocha, nic nekreslí)
    const lx = n ? pos[(n - 1) * 3] : 0,
      lz = n ? pos[(n - 1) * 3 + 2] : 0;
    for (; n < S * 2; n++) {
      pos[n * 3] = lx;
      pos[n * 3 + 1] = 0;
      pos[n * 3 + 2] = lz;
      data[n * 4 + 2] = 0;
      data[n * 4 + 3] = 0;
    }
    for (let k = 0; k < R; k++) {
      const r = rings[k],
        a01 = r ? r.age / r.life : 1,
        rad = r ? ringRadius(a01, r.strength) : 0,
        alpha = r ? (1 - a01) * Math.min(1, 0.55 + 0.45 * r.strength) : 0;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v]) => {
        pos[n * 3] = (r ? r.x : 0) + u * rad;
        pos[n * 3 + 1] = 0;
        pos[n * 3 + 2] = (r ? r.z : 0) + v * rad;
        data[n * 4] = u;
        data[n * 4 + 1] = v;
        data[n * 4 + 2] = alpha;
        data[n * 4 + 3] = 1;
        n++;
      });
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.data.needsUpdate = true;
  }
  function clear() {
    trail.length = rings.length = 0;
    has = false;
    mesh.visible = false;
  }
  return { update, ripple, clear, mesh, trail, rings };
}
