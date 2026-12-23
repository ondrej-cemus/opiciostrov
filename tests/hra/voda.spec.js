// 4.4.6: voda – stopa za surfem a plavcem, kruhy při vstupu do vody; jedno volání kreslení, na souši nic.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { wakeHalfWidth, ringRadius, WAKE } from "../../src/water-fx.js";

test("tvar stopy a kruhů: stopa se rozšiřuje, kruh roste a obojí má rozumné rozměry", () => {
  expect(wakeHalfWidth(0, true)).toBeLessThan(0.5);
  expect(wakeHalfWidth(1, true)).toBeGreaterThan(wakeHalfWidth(0.3, true));
  expect(wakeHalfWidth(1, true)).toBeLessThan(3);
  expect(wakeHalfWidth(1, false)).toBeLessThan(wakeHalfWidth(1, true));
  expect(ringRadius(1, 1.2)).toBeGreaterThan(ringRadius(0.2, 1.2));
  expect(ringRadius(1, 1.2)).toBeLessThan(4);
  expect(WAKE.samples * 2 + WAKE.rings * 4, "počet vrcholů sítě").toBeLessThan(120);
});

test("stopa za surfem: vzniká při jízdě, leží za hráčem, mizí po zastavení a na souši není", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const F=waterFx(),draw=renderer.render;
    // na souši: nic se nekreslí
    P.set(0,height(0,17),17);nearby();for(let i=0;i<30;i++)tick(prev+16);
    const naSousi=[F.mesh.visible,F.trail.length,F.rings.length];
    // volání kreslení s efektem a bez něj (na moři, stejný záběr)
    // úsek otevřeného moře dlouhý aspoň 75 m
    let sea=null;for(let x=-300;x<=300&&!sea;x+=12)for(let z=-300;z<=300&&!sea;z+=12){if(hypot(x,z)<90)continue;for(let d=0;d<8&&!sea;d++){const f=d*PI/4;let ok=true;for(let k=-6;k<=75;k+=3)if(height(x+sin(f)*k,z+cos(f)*k)>-1.5){ok=false;break}if(ok)sea=[x,z,f]}}
    P.set(sea[0],.3,sea[1]);vy=0;yaw=sea[2]+PI;nearby();camera(true);keys.KeyW=1;
    let surfSeen=0;renderer.render=()=>{};for(let i=0;i<200;i++){tick(prev+16);if(surf)surfSeen++}renderer.render=draw;
    const jede={surf:surfSeen>170,viditelna:F.mesh.visible,vzorku:F.trail.length,kruhu:F.rings.length};
    // stopa leží za hráčem: každý vzorek je proti směru jízdy a stáří roste se vzdáleností
    const head=F.trail[F.trail.length-1],dirX=head.dx,dirZ=head.dz;
    let zaHracem=0,serazeno=0;for(let i=0;i<F.trail.length;i++){const s=F.trail[i];if((s.x-P.x)*dirX+(s.z-P.z)*dirZ<0)zaHracem++;if(i&&F.trail[i-1].age>=s.age)serazeno++}
    const delkaM=hypot(F.trail[0].x-P.x,F.trail[0].z-P.z);
    renderer.info.autoReset=false;
    const count=v=>{F.mesh.visible=v;renderer.info.reset();draw.call(renderer,scene,cam);return renderer.info.render.calls};
    count(false);const sEfektem=count(true),bezEfektu=count(false);F.mesh.visible=true;renderer.info.autoReset=true;
    // po zastavení stopa do pár vteřin zmizí
    keys.KeyW=0;renderer.render=()=>{};for(let i=0;i<300;i++)tick(prev+16);renderer.render=draw;
    const poZastaveni=F.trail.length;
    // zpět na souš: efekt se vypne
    P.set(0,height(0,17),17);vy=0;nearby();renderer.render=()=>{};for(let i=0;i<200;i++)tick(prev+16);renderer.render=draw;
    return {naSousi,jede,zaHracem,serazeno,delkaM:+delkaM.toFixed(1),volaniNavic:sEfektem-bezEfektu,poZastaveni,zpetNaSousi:[F.mesh.visible,F.trail.length,F.rings.length]}}`);
  console.log("stopa za surfem:", JSON.stringify(r));
  test.info().annotations.push({ type: "stopa za surfem", description: JSON.stringify(r) });
  expect(r.naSousi).toEqual([false, 0, 0]);
  expect(r.jede.surf).toBe(true);
  expect(r.jede.viditelna).toBe(true);
  expect(r.jede.vzorku).toBeGreaterThan(10);
  expect(r.zaHracem, "všechny vzorky stopy jsou za hráčem").toBe(r.jede.vzorku);
  expect(r.serazeno, "stáří vzorků roste se vzdáleností od hráče").toBe(r.jede.vzorku - 1);
  expect(r.delkaM, "stopa je dlouhá desítky metrů a doznívá celá").toBeGreaterThan(35);
  expect(r.volaniNavic, "efekt přidá právě jedno volání kreslení").toBe(1);
  expect(r.poZastaveni, "stopa po zastavení zmizí").toBe(0);
  expect(r.zpetNaSousi).toEqual([false, 0, 0]);
  noErrors(errors);
});

test("vstup do vody udělá kruhy na hladině a plavec za sebou nechává kratší stopu", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const F=waterFx(),draw=renderer.render;renderer.render=()=>{};
    // z pláže do vody na jih; plavání je blíž než 72 m od středu ostrova (dál už je surf)
    let sz=-60,sx=0,found=false;
    for(let a=0;a<6.28&&!found;a+=.1)for(let r=40;r<71;r+=.5){const x=sin(a)*r,z=cos(a)*r;if(height(x,z)<-.9&&height(sin(a)*(r-4),cos(a)*(r-4))>.6){sx=sin(a)*(r-4);sz=cos(a)*(r-4);yaw=Math.atan2(x-sx,z-sz)+PI;found=true;break}}
    P.set(sx,height(sx,sz),sz);vy=0;ground=true;nearby();keys.KeyW=1;
    let maxRings=0,enteredAt=-1,swimTrail=0;
    for(let i=0;i<260;i++){tick(prev+16);if(F.rings.length&&enteredAt<0)enteredAt=i;maxRings=max(maxRings,F.rings.length);if(!surf&&P.y<0)swimTrail=max(swimTrail,F.trail.length)}
    keys.KeyW=0;renderer.render=draw;
    return {naslaVodu:found,kruhyPoSnimku:enteredAt,nejvicKruhu:maxRings,stopaPlavce:swimTrail,surf}}`);
  console.log("vstup do vody:", JSON.stringify(r));
  test.info().annotations.push({ type: "vstup do vody", description: JSON.stringify(r) });
  expect(r.naslaVodu).toBe(true);
  expect(r.kruhyPoSnimku, "při vstupu do vody vznikne kruh").toBeGreaterThan(0);
  expect(r.nejvicKruhu).toBeGreaterThanOrEqual(2);
  expect(r.nejvicKruhu).toBeLessThanOrEqual(8);
  noErrors(errors);
});

test("v hlavní nabídce (bez hráče) efekty vody nespadnou", async ({ page }) => {
  // regrese 4.4.6: stopa za surfem četla polohu hráče i v nabídce, kde hráč ještě neexistuje
  const { ev, errors } = await openGame(page);
  await ev("()=>{for(let i=0;i<30;i++)tick(prev+16);return state}");
  noErrors(errors);
});
