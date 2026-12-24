// 4.9.0: živá opice – mrkání, pohled, dýchání, přenášení váhy, ocas a šála
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { ALIVE, hash, blink, pickFocus, lookAngles, idleGlance, eyeOffset, weightShift, breathRate, breathScale, nextEffort, spring, tailTargets, scarfFlutter } from "../../src/alive.js";

test("mrkání: krátké, pravidelně se vrací, většinu času jsou oči otevřené", () => {
  let closed = 0, blinks = 0, was = 1, n = 0;
  for (let t = 0; t < 120; t += 1 / 60) {
    const b = blink(t);
    expect(b).toBeGreaterThanOrEqual(0);
    expect(b).toBeLessThanOrEqual(1);
    if (b < 0.5) closed++;
    if (b < 0.5 && was >= 0.5) blinks++;
    was = b; n++;
  }
  expect(closed / n, "oči zavřené jen zlomek času").toBeLessThan(0.05);
  expect(blinks, "za 2 minuty desítky mrknutí").toBeGreaterThan(25);
  expect(blinks).toBeLessThan(70);
  expect(blink(5.123)).toBe(blink(5.123)); // deterministické
  expect(hash(1)).not.toBe(hash(2));
});

test("pohled: přednost má útočící šelma, hlava se otáčí jen v mezích a za záda se nedívá", () => {
  const list = [
    { x: 2, y: 0, z: 0, priority: 1, range: 4.5, id: "banán" },
    { x: 0, y: 0, z: 6, priority: 3, range: 7, id: "postava" },
    { x: -10, y: 0, z: 0, priority: 4, range: 16, id: "šelma" },
    { x: 0, y: 0, z: 30, priority: 4, range: 16, id: "daleko" },
  ];
  expect(pickFocus(0, 0, list).id).toBe("šelma");
  expect(pickFocus(0, 0, list.slice(0, 2)).id).toBe("postava");
  expect(pickFocus(0, 0, list.slice(0, 1)).id).toBe("banán");
  expect(pickFocus(0, 0, list.slice(3))).toBeNull();
  // tělo míří na +z (bodyYaw 0): cíl vpravo (+x) = kladné natočení, nahoře = záporný sklon
  const front = lookAngles(0, 1, 0, 0, 0, 1, 5), right = lookAngles(0, 1, 0, 0, 5, 1, 5), up = lookAngles(0, 1, 0, 0, 0, 6, 5);
  expect(front.yaw).toBeCloseTo(0, 9);
  expect(front.pitch).toBeCloseTo(0, 9);
  expect(right.yaw).toBeCloseTo(Math.PI / 4, 9);
  expect(up.pitch).toBeLessThan(0);
  expect(lookAngles(0, 1, 0, 0, 5, 1, 0.01).yaw, "do strany jen po mez").toBe(ALIVE.lookYaw);
  expect(lookAngles(0, 1, 0, 0, 0, 1, -5), "za záda ne").toBeNull();
  expect(lookAngles(0, 1, 0, Math.PI, 0, 1, -5).yaw, "po otočení těla ano").toBeCloseTo(0, 9);
  const e = eyeOffset(ALIVE.lookYaw, -ALIVE.lookPitch);
  expect(e).toEqual({ x: ALIVE.eyeX, y: ALIVE.eyeY });
  for (let t = 0; t < 60; t += 0.5) { const g = idleGlance(t); expect(Math.abs(g.x)).toBeLessThanOrEqual(ALIVE.eyeX); expect(Math.abs(g.y)).toBeLessThanOrEqual(ALIVE.eyeY); }
});

test("dech, váha, ocas a šála: v klidu jemné, při běhu výraznější, pružina se ustálí", () => {
  expect(Math.abs(weightShift(3, 0.5).x) + Math.abs(weightShift(3, 0.5).roll)).toBe(0);
  let maxShift = 0;
  for (let t = 0; t < 20; t += 0.1) maxShift = Math.max(maxShift, Math.abs(weightShift(t, 10).x));
  expect(maxShift).toBeGreaterThan(ALIVE.shift * 0.9);
  expect(maxShift).toBeLessThanOrEqual(ALIVE.shift + 1e-9);
  expect(breathRate(1)).toBeGreaterThan(breathRate(0) * 2);
  expect(breathScale(Math.PI / 2, 1).z - 1).toBeGreaterThan((breathScale(Math.PI / 2, 0).z - 1) * 1.8);
  expect(breathScale(Math.PI / 2, 1).z, "i zadýchaný hrudník se zvětší nejvýš o pár procent").toBeLessThan(1.04);
  let effort = 0;
  for (let i = 0; i < 600; i++) effort = nextEffort(effort, 10, 1 / 60);
  expect(effort).toBe(1);
  for (let i = 0; i < 300; i++) effort = nextEffort(effort, 0, 1 / 60);
  expect(effort).toBeGreaterThan(0.1);          // odeznívá pomalu
  for (let i = 0; i < 600; i++) effort = nextEffort(effort, 0, 1 / 60);
  expect(effort).toBe(0);
  expect(nextEffort(0, 4, 1)).toBe(0);           // chůze nezadýchá
  // pružina: ustálí se na cíli, nepřestřelí víc než o čtvrtinu a nerozkmitá se ani při dlouhém snímku
  for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.1, 0.5]) {
    let s = { x: 0, v: 0 }, peak = 0;
    for (let time = 0; time < 4; time += dt) { s = spring(s, 1, dt); peak = Math.max(peak, s.x); expect(Number.isFinite(s.x)).toBe(true); }
    expect(Math.abs(s.x - 1), "dt " + dt).toBeLessThan(0.02);
    expect(peak, "dt " + dt).toBeLessThan(1.3);
  }
  const still = tailTargets(0, 0, 0), run = tailTargets(0, 9, 0), turn = tailTargets(4, 3, 0);
  expect(Math.abs(still.side) + Math.abs(still.back)).toBe(0);
  expect(still.wag).toBe(0.52);
  expect(run.back).toBeLessThan(-0.3);
  expect(run.wag).toBeLessThan(still.wag);
  expect(turn.side).toBeLessThan(0);
  expect(tailTargets(-4, 3, 0).side).toBeGreaterThan(0);
  expect(Math.abs(tailTargets(100, 100, -100).side)).toBeLessThanOrEqual(0.75);
  expect(Math.abs(scarfFlutter(1, 0, 0).wave)).toBeLessThan(0.04);
  expect(scarfFlutter(1, 9, 0).lift).toBeCloseTo(-0.55, 9);
});

test("ve hře: opice mrká, dívá se na šelmu, dýchá a nic z toho nemění pohyb ani opice ve světě", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    const out={};
    // kreslení se v tomto testu nevyhodnocuje; stovky softwarově kreslených snímků by zahltily GPU proces a zdržely další test
    renderer.render=()=>{};
    P.set(-40,height(-40,-30),-30);vy=0;ground=true;yaw=0;nearby();
    for(const a of animals){a.o.position.set(300,0,300)}
    for(let i=0;i<10;i++)tick(prev+16);
    out.rig={eyes:!!player.face,chest:!!player.chest,npcEyes:!!(npcs[0].actor&&npcs[0].actor.face)};
    // mrkání a dech během 8 vteřin stání
    let minEye=1,maxEye=0,minChest=9,maxChest=0,maxShift=0;const p0=[P.x,P.z];
    for(let i=0;i<480;i++){tick(prev+16);minEye=Math.min(minEye,player.eyes.scale.y);maxEye=Math.max(maxEye,player.eyes.scale.y);minChest=Math.min(minChest,player.chest.scale.z);maxChest=Math.max(maxChest,player.chest.scale.z);maxShift=Math.max(maxShift,Math.abs(player.body.position.x))}
    out.idle={minEye:+minEye.toFixed(2),maxEye,chest:+(maxChest-minChest).toFixed(4),shift:+maxShift.toFixed(4),moved:Math.hypot(P.x-p0[0],P.z-p0[1])};
    // šelma vpravo od opice: hlava i oči se k ní otočí
    const a=animals.find(b=>!b.dead),ry=player.rotation.y,rx=Math.cos(ry),rz=-Math.sin(ry);   // vpravo od těla
    const put=()=>{a.o.position.set(P.x+Math.sin(ry)*4+rx*4,height(P.x,P.z),P.z+Math.cos(ry)*4+rz*4);a.x=a.o.position.x;a.z=a.o.position.z;a.o.visible=true;a.hunting=false;a.fear=5};
    put();pose.focusAt=0;for(let i=0;i<60;i++){put();tick(prev+16)}
    const exp=Math.atan2(a.o.position.x-P.x,a.o.position.z-P.z)-player.rotation.y;
    out.look={head:+player.head.rotation.y.toFixed(2),expected:+Math.atan2(Math.sin(exp),Math.cos(exp)).toFixed(2),eye:+(player.eyes.position.x).toFixed(3)};
    // šelma pryč: hlava se vrátí
    a.o.position.set(300,0,300);pose.focusAt=0;for(let i=0;i<120;i++)tick(prev+16);
    out.back=+Math.abs(player.head.rotation.y).toFixed(2);
    return out}`);
  console.log("Živá opice:", JSON.stringify(r));
  expect(r.rig).toEqual({ eyes: true, chest: true, npcEyes: false });
  expect(r.idle.minEye, "za 8 s aspoň jednou mrkla").toBeLessThan(0.3);
  expect(r.idle.maxEye).toBe(1);
  expect(r.idle.chest, "hrudník dýchá").toBeGreaterThan(0.01);
  expect(r.idle.chest).toBeLessThan(0.08);
  expect(r.idle.shift, "po chvíli stání přenáší váhu").toBeGreaterThan(0.01);
  expect(r.idle.moved, "oživení opicí nehýbe po světě").toBeLessThan(0.01);
  expect(Math.sign(r.look.head)).toBe(Math.sign(r.look.expected));
  expect(Math.abs(r.look.head)).toBeGreaterThan(0.4);
  expect(Math.sign(r.look.eye)).toBe(Math.sign(r.look.expected));
  expect(r.back, "bez cíle se hlava vrátí").toBeLessThan(0.35);
  noErrors(errors);
});

// 4.9.2: hlášená chyba – hlava se při pohledu na banán na zemi sklopila několikanásobně víc, než měla.
// Přídavky (pohled, poskok, záklon, váha) se každý snímek přičítaly k vyhlazované póze; čím víc snímků za vteřinu, tím hůř.
test("ve hře: sklon hlavy a pohyb těla zůstávají v mezích při 30, 60, 144 i 240 snímcích za vteřinu", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    renderer.render=()=>{};
    P.set(-40,height(-40,-30),-30);vy=0;ground=true;yaw=0;nearby();
    for(const a of animals){a.o.position.set(300,0,300);a.x=300;a.z=300}
    const a=animals.find(b=>!b.dead),out=[];
    for(const ms of [33.3,16.7,6.94,4.17]){
      // cíl na zemi těsně před opicí (jako banán): největší sklon dolů
      const put=()=>{const ry=player.rotation.y;a.o.position.set(P.x+Math.sin(ry)*1.2,height(P.x,P.z)-1.5,P.z+Math.cos(ry)*1.2);a.o.visible=true;a.hunting=false;a.fear=5;a.windup=0};
      pose.focusAt=0;mood.reset();let maxHead=0,maxY=0,minY=9,maxRoll=0,maxLean=0;const n=Math.round(6000/ms);
      for(let i=0;i<n;i++){put();if(i===Math.round(n/2)){startledAt=-99;mood.set("startle",t)}tick(prev+ms);
        maxHead=Math.max(maxHead,Math.abs(player.head.rotation.x));maxY=Math.max(maxY,player.body.position.y);minY=Math.min(minY,player.body.position.y);
        maxRoll=Math.max(maxRoll,Math.abs(player.body.rotation.z));maxLean=Math.max(maxLean,Math.abs(player.body.rotation.x))}
      out.push({fps:Math.round(1000/ms),head:+maxHead.toFixed(3),y:[+minY.toFixed(3),+maxY.toFixed(3)],roll:+maxRoll.toFixed(3),lean:+maxLean.toFixed(3)});
    }
    a.o.position.set(300,0,300);
    return out}`);
  console.log("Sklon hlavy:", JSON.stringify(r));
  for (const m of r) {
    expect(m.head, m.fps + " Hz: hlava se nesklopí víc, než je mez pohledu").toBeLessThanOrEqual(ALIVE.lookPitch + 0.02);
    expect(m.head, m.fps + " Hz: na cíl u země se opravdu dívá dolů").toBeGreaterThan(ALIVE.lookPitch * 0.8);
    expect(m.y[1], m.fps + " Hz: poskok při úleku je malý").toBeLessThan(1.02);
    expect(m.y[0], m.fps + " Hz").toBeGreaterThan(0.75);
    expect(m.roll, m.fps + " Hz: náklon do strany").toBeLessThan(0.09);
    expect(m.lean, m.fps + " Hz: záklon").toBeLessThan(0.22);
  }
  // nezávislost na snímkové frekvenci: největší sklon hlavy se mezi 30 a 240 Hz liší nejvýš o setiny
  expect(Math.max(...r.map((m) => m.head)) - Math.min(...r.map((m) => m.head))).toBeLessThan(0.03);
  noErrors(errors);
});
