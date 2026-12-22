// 4.2.4: plynulost pohybu při 30–240 Hz.
// Hra kreslí snímky přesně v rytmu daného displeje a test zaznamenává SKUTEČNĚ VYKRESLENÉ polohy
// (v okamžiku volání renderer.render) hráče, vozidel, turistů a zvířat.
// Akceptace: méně než 2 % opakovaných poloh, žádné zpětné kroky, stejná rychlost při všech frekvencích.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

const RATES = [30, 60, 75, 90, 120, 144, 165, 240];

const MEASURE = `hz=>{
  const L=V(),seconds=1.5;
  // výchozí stav pro všechny frekvence stejný: hráč jde rovně po pláži, vozidla jedou
  P.set(7,height(7,40),40);yaw=PI;ground=true;vy=0;mode="";drift.set(0,0,0);ride=null;nearby();if(typeof resetSmoothing==="function")resetSmoothing();
  for(const c of cars){c.stop=-1;c.v=.21}
  keys={KeyW:1};
  for(let i=0;i<Math.round(hz*.5);i++)tick(prev+1000/hz);
  const track=[player,...cars.map(c=>c.o),...people.map(a=>a.o),...animals.map(a=>a.o)];
  const shots=track.map(()=>[]);
  const render=renderer.render;
  renderer.render=function(s,c){track.forEach((o,k)=>shots[k].push(o.position.x,o.position.z));return render.call(this,s,c)};
  const physicsStart=P.clone();
  const frames=Math.round(hz*seconds);
  for(let i=0;i<frames;i++)tick(prev+1000/hz);
  renderer.render=render;keys={};
  const physicsEnd=P.clone();
  // Opakovaná poloha = snímek, ve kterém se objekt nepohnul, ačkoli se pohnul v nejbližších snímcích
  // před ním i po něm (do vzdálenosti jednoho kroku fyziky). Skutečné zastavení (turista stojí,
  // auto čeká) se za chybu nepočítá, jen jeho okraje.
  const w=Math.ceil(hz/60);
  function analyse(a){
    const d=[];let dist=0,back=0,dx0=0,dz0=0;
    for(let i=2;i<a.length;i+=2){
      const dx=a[i]-a[i-2],dz=a[i+1]-a[i-1],m=Math.hypot(dx,dz);d.push(m);dist+=m;
      if(m>1e-7&&(dx0||dz0)&&dx*dx0+dz*dz0<-1e-9*Math.hypot(dx0,dz0)*m)back++;
      if(m>1e-7){dx0=dx;dz0=dz}
    }
    // Pohyb pod 0,2 mm za snímek (drobné odstrčení sousedem) se bere jako stání, ne jako pohyb.
    let repeated=0,moving=0;const EPS=2e-4;
    for(let i=0;i<d.length;i++){
      if(d[i]>EPS)moving++;
      else{
        let before=false,after=false;
        for(let k=1;k<=w;k++){if(d[i-k]>EPS)before=true;if(d[i+k]>EPS)after=true}
        if(before&&after)repeated++;
      }
    }
    return {repeated,frames:Math.max(1,moving+repeated),moving,back,dist}
  }
  const all=shots.map(analyse);
  // 4.2.6: vozidla čekají na turisty a na sebe navzájem – měří se to, které během měření ujelo nejdál
  const carRes=all.slice(1,1+cars.length).sort((a,b)=>b.dist-a.dist)[0];
  const res=[all[0],carRes,...all.slice(1+cars.length)];
  const npc=res.slice(2).filter(r=>r.dist>.05);
  const worstNpc=npc.reduce((m,r)=>Math.max(m,r.repeated/r.frames),0);
  return {
    hrac:{opakovane:+(100*res[0].repeated/res[0].frames).toFixed(2),zpet:res[0].back,rychlost:+(res[0].dist/seconds).toFixed(3)},
    auto:{opakovane:+(100*res[1].repeated/res[1].frames).toFixed(2),zpet:res[1].back,urazil:+res[1].dist.toFixed(2)},
    npcPohyblivych:npc.length,
    npcNejhorsiOpakovane:+(100*worstNpc).toFixed(2),
    npcZpet:npc.reduce((n,r)=>n+r.back,0),
    fyzikaUrazilaM:+physicsStart.distanceTo(physicsEnd).toFixed(3)
  }
}`;

test("plynulost pohybu při 30–240 Hz (vykreslené polohy)", async ({ page }) => {
  test.setTimeout(900_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);renderer.setSize(96,54,false);tick(prev+16)}");
  const results = {};
  for (const hz of RATES) results[hz] = await ev(MEASURE, hz);
  console.log("Plynulost (vykreslené polohy):");
  console.table(Object.fromEntries(RATES.map((h) => [h + " Hz", {
    "hráč opak. %": results[h].hrac.opakovane, "hráč zpět": results[h].hrac.zpet, "hráč m/s": results[h].hrac.rychlost,
    "auto opak. %": results[h].auto.opakovane, "NPC nejhorší opak. %": results[h].npcNejhorsiOpakovane, "NPC zpět": results[h].npcZpet,
  }])));
  test.info().annotations.push({ type: "plynulost", description: JSON.stringify(results) });
  const base = results[60].hrac.rychlost;
  for (const hz of RATES) {
    const r = results[hz];
    expect(r.hrac.opakovane, hz + " Hz: opakované polohy hráče").toBeLessThan(2);
    expect(r.hrac.zpet, hz + " Hz: zpětné kroky hráče").toBe(0);
    expect(r.auto.opakovane, hz + " Hz: opakované polohy vozidla").toBeLessThan(2);
    expect(r.auto.zpet, hz + " Hz: zpětné kroky vozidla").toBe(0);
    expect(r.auto.urazil, hz + " Hz: vozidlo během měření jelo").toBeGreaterThan(1);
    expect(r.npcNejhorsiOpakovane, hz + " Hz: nejhorší NPC").toBeLessThan(2);
    expect(Math.abs(r.hrac.rychlost - base) / base, hz + " Hz: stejná rychlost jako při 60 Hz").toBeLessThan(0.03);
  }
  noErrors(errors);
});

test("fyzika nezávisí na obnovovací frekvenci (skok a pohyb jsou totožné při 60 a 144 Hz)", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);renderer.setSize(96,54,false);tick(prev+16)}");
  // Skok na místě (bez pohybu vpřed, aby výšku neovlivnil sklon terénu) a samostatně chůze vpřed.
  const run = (hz) => ev(`hz=>{
    P.set(7,height(7,40),40);yaw=PI;ground=true;surf=false;glide=false;vy=buffer=grace=0;mode="";drift.set(0,0,0);ride=null;nearby();if(typeof resetSmoothing==="function")resetSmoothing();acc=0;
    keys={};let apex=-Infinity;const y0=P.y;
    for(let i=0;i<Math.round(hz*1.2);i++){if(i===Math.round(hz*.2)){press("Space");keys.Space=0}tick(prev+1000/hz);apex=Math.max(apex,P.y-y0)}
    return {apex:+apex.toFixed(4)}
  }`, hz);
  const walk = (hz) => ev(`hz=>{
    P.set(7,height(7,40),40);yaw=PI;ground=true;surf=false;glide=false;vy=buffer=grace=0;mode="";drift.set(0,0,0);ride=null;nearby();resetSmoothing();acc=0;moveX=moveZ=0;
    const start=P.clone();keys={KeyW:1};
    for(let i=0;i<Math.round(hz*1.5);i++)tick(prev+1000/hz);
    keys={};return +start.distanceTo(P).toFixed(3)
  }`, hz);
  const a = await run(60), b = await run(144);
  a.walked = await walk(60); b.walked = await walk(144);
  test.info().annotations.push({ type: "fyzika 60 vs 144 Hz", description: JSON.stringify({ a, b }) });
  expect(Math.abs(a.apex - b.apex), "výška skoku").toBeLessThan(0.005);
  // dráha se smí lišit nejvýš o jeden krok fyziky (≈ 0,11 m)
  expect(Math.abs(a.walked - b.walked), "uražená dráha za 1,5 s").toBeLessThan(0.12);
  noErrors(errors);
});
