// 4.2.7: chování turistů, správců, zvířat a ustupování vozidlům.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("turisté během tří minut střídají činnosti, povídají si tváří v tvář a nikdo neuvázne", async ({ page }) => {
  test.setTimeout(600_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);P.set(-60,height(-60,-60),-60);nearby()}");
  const r = await ev(`()=>{
    const seen=people.map(()=>({})),travel=people.map(()=>0),last=people.map(a=>a.o.position.clone());
    let chatSamples=0,chatFacing=0,restSamples=0,restUnderRoof=0,photoSamples=0,onRoadStanding=0,samples=0,inWater=0,maxHome=0;
    for(let i=0;i<10800;i++){
      t+=1/60;ai(1/60,true);
      people.forEach((a,k)=>{travel[k]+=last[k].distanceTo(a.o.position);last[k].copy(a.o.position)});
      if(i%15)continue;
      people.forEach((a,k)=>{const b=a.brain;if(!b)return;const q=a.o.position;samples++;
        seen[k][b.state]=1;maxHome=max(maxHome,hypot(q.x-a.x,q.z-a.z));
        if(height(q.x,q.z)<.1)inWater++;
        if(b.state==="chat"&&b.mate){chatSamples++;const m=b.mate.o.position,want=Math.atan2(m.x-q.x,m.z-q.z),df=Math.atan2(sin(want-a.o.rotation.y),cos(want-a.o.rotation.y));if(abs(df)<.5&&hypot(m.x-q.x,m.z-q.z)<2.6)chatFacing++}
        if(b.state==="rest"){restSamples++;if(huts.some(h=>!h.high&&hypot(h.x-q.x,h.z-q.z)<3.2))restUnderRoof++}
        if(b.state==="photo")photoSamples++;
      });
    }
    const tourists=people.map((a,k)=>k).filter(k=>!people[k].guard);
    const guards=people.map((a,k)=>k).filter(k=>people[k].guard);
    return {
      turistu:tourists.length,
      stavuNaTuristuMin:Math.min(...tourists.map(k=>Object.keys(seen[k]).length)),
      vsechnyStavy:[...new Set(tourists.flatMap(k=>Object.keys(seen[k])))].sort(),
      drahaMinM:+Math.min(...tourists.map(k=>travel[k])).toFixed(1),drahaMaxM:+Math.max(...tourists.map(k=>travel[k])).toFixed(1),
      uvaznuti:tourists.reduce((n,k)=>n+(people[k].brain.stuck||0),0),
      chatSamples,chatFacingPct:chatSamples?Math.round(100*chatFacing/chatSamples):0,
      restSamples,restUnderRoofPct:restSamples?Math.round(100*restUnderRoof/restSamples):0,
      photoSamples,inWater,maxOdDomovaM:+maxHome.toFixed(1),
      spravci:guards.map(k=>({obchuzek:people[k].brain.visited.patrol||0,kontrol:people[k].brain.visited.inspect||0,draha:+travel[k].toFixed(0)}))
    }}`);
  console.log("turisté 3 min:", JSON.stringify(r));
  test.info().annotations.push({ type: "turisté 3 min", description: JSON.stringify(r) });
  expect(r.stavuNaTuristuMin, "každý turista vystřídal aspoň 2 činnosti").toBeGreaterThanOrEqual(2);
  for (const s of ["chat", "pause", "photo", "rest", "stroll"]) expect(r.vsechnyStavy, "činnost " + s).toContain(s);
  expect(r.drahaMinM, "každý turista se prošel").toBeGreaterThan(8);
  expect(r.chatFacingPct, "při povídání stojí proti sobě").toBeGreaterThan(85);
  expect(r.restUnderRoofPct, "odpočinek je pod střechou altánu").toBeGreaterThan(90);
  expect(r.inWater).toBe(0);
  expect(r.maxOdDomovaM, "turisté se nerozutečou z vesnice").toBeLessThan(22);
  for (const g of r.spravci) { expect(g.kontrol, "správce se na obchůzce rozhlíží").toBeGreaterThan(3); expect(g.draha).toBeGreaterThan(20); }
  noErrors(errors);
});

test("turista ustoupí jedoucímu vozidlu a vozidla jezdí plynuleji než ve 4.2.6", async ({ page }) => {
  test.setTimeout(600_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);P.set(-60,height(-60,-60),-60);nearby()}");
  const r = await ev(`()=>{
    // turista stojí na silnici 6 m před jedoucím autem
    const c=cars[1],a=people.find(x=>!x.guard),q=a.o.position,L=V();
    cars.forEach((x,k)=>{x.a=(k-1)*1.257;x.stop=-20;x.v=.21});ai(0,true);
    vehicleWorld(c.o,L.set(0,0,c.d/2+6),carWorld);q.set(carWorld.x,height(carWorld.x,carWorld.z),carWorld.z);a.o.userData.ground=q.y;a.fear=0;
    if(a.brain){a.brain.state="pause";a.brain.timer=60;a.brain.mate=null}
    let minGap=Infinity,stopped=0,left=-1;const a0=c.a;
    for(let i=0;i<360;i++){t+=1/60;ai(1/60,true);const l=vehicleCoords(c.o,q,L);
      if(abs(l.x)<1.15+.36&&l.z>0)minGap=min(minGap,l.z-c.d/2-.36);
      if(left<0&&abs(l.x)>=1.15+.36)left=i;
      if(c.v<.02)stopped++}
    // minuta provozu bez hráče: jak daleko dojede nejpomalejší vozidlo
    const s0=cars.map(x=>x.a);for(let i=0;i<3600;i++){t+=1/60;ai(1/60,true)}
    return {uhnulPoKrocich:left,nejmensiOdstupM:+minGap.toFixed(2),autoStaloKroku:stopped,
      nejpomalejsiAutoZaMinutuM:+(17*Math.min(...cars.map((x,k)=>x.a-s0[k]))).toFixed(1)}}`);
  console.log("ustupování:", JSON.stringify(r));
  test.info().annotations.push({ type: "ustupování", description: JSON.stringify(r) });
  expect(r.uhnulPoKrocich, "turista opustil jízdní pruh").toBeGreaterThan(-1);
  expect(r.uhnulPoKrocich).toBeLessThan(150);
  expect(r.nejmensiOdstupM, "vozidlo se turisty nedotklo").toBeGreaterThan(0);
  expect(r.autoStaloKroku, "vozidlo kvůli němu nemuselo zastavit").toBeLessThan(30);
  expect(r.nejpomalejsiAutoZaMinutuM, "provoz je plynulejší než ve 4.2.6 (93 m)").toBeGreaterThan(110);
  noErrors(errors);
});

test("zvířata v klidu odpočívají i se toulají podle druhu, drží se území a nestojí v překážkách", async ({ page }) => {
  test.setTimeout(600_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2)}");
  const r = await ev(`()=>{
    const world=obstacles();
    // hráč stojí 30 m od prvních zvířat: simulují se, ale neloví
    P.set(12,height(12,8),8);nearby();
    const near=animals.map((a,k)=>k).filter(k=>animals[k].o.visible&&dist(P,animals[k].o.position)<60);
    const rest=near.map(()=>0),roam=near.map(()=>0);let maxRange=0,n=0;
    for(let i=0;i<7200;i++){t+=1/60;ai(1/60,true);if(i%10)continue;n++;
      near.forEach((k,j)=>{const a=animals[k];if(dist(P,a.o.position)<12)return;if(a.idle?.mode==="rest")rest[j]++;else if(a.idle?.mode==="roam")roam[j]++;maxRange=max(maxRange,hypot(a.o.position.x-a.x,a.o.position.z-a.z))})}
    const byKind={};near.forEach((k,j)=>{const a=animals[k],e=(byKind[beasts[a.k]]??={rest:0,roam:0});e.rest+=rest[j];e.roam+=roam[j]});
    for(const k in byKind){const e=byKind[k];e.odpocinekPct=Math.round(100*e.rest/max(1,e.rest+e.roam));delete e.rest;delete e.roam}
    // přesun hráče daleko: vzdálená zvířata se nesmí zaseknout v překážce
    P.set(-60,height(-60,-60),-60);nearby();for(let i=0;i<5;i++){t+=1/60;ai(1/60,true)}
    let blocked=0;for(const a of animals){if(!a.o.visible)continue;const q=a.o.position;if(world.blocked(q.x,q.z,(a.radius??.45)-.05,q.y))blocked++}
    return {sledovano:near.length,byKind,maxOdDomovaM:+maxRange.toFixed(1),zviratVPrekazce:blocked,celkemZvirat:animals.length}}`);
  console.log("zvířata:", JSON.stringify(r));
  test.info().annotations.push({ type: "zvířata", description: JSON.stringify(r) });
  expect(r.sledovano).toBeGreaterThan(5);
  expect(r.maxOdDomovaM, "zvířata se drží svého území").toBeLessThan(17);
  expect(r.zviratVPrekazce, "žádné zvíře nestojí v kameni nebo skále").toBe(0);
  if (r.byKind["Lev"] && r.byKind["Hyena"]) expect(r.byKind["Lev"].odpocinekPct, "lev odpočívá víc než hyena").toBeGreaterThan(r.byKind["Hyena"].odpocinekPct);
  noErrors(errors);
});

test("správce pronásleduje hráče při neplechu, po ztrátě zájmu se vrátí na obchůzku", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2)}");
  const r = await ev(`()=>{
    const g=people.find(a=>a.guard),q=g.o.position;
    // hráč 14 m od správce, neplecha (heat 3)
    P.set(g.x+14,0,g.z);P.y=height(P.x,P.z);nearby();p.heat=3;
    const d0=dist(P,q);let dMin=d0;
    for(let i=0;i<240;i++){p.heat=3;t+=1/60;ai(1/60,true);dMin=min(dMin,dist(P,q))}
    // zájem opadl a hráč odešel
    p.heat=0;P.set(-60,height(-60,-60),-60);nearby();
    for(let i=0;i<1500;i++){t+=1/60;ai(1/60,true)}
    return {d0:+d0.toFixed(1),dMin:+dMin.toFixed(1),odDomovaM:+hypot(q.x-g.x,q.z-g.z).toFixed(1),stav:g.brain.state}}`);
  test.info().annotations.push({ type: "správce", description: JSON.stringify(r) });
  expect(r.dMin, "správce se k hráči přiblížil").toBeLessThan(r.d0 - 6);
  expect(r.odDomovaM, "po 25 s je zpět na obchůzce u stanoviště").toBeLessThan(8);
  expect(["patrol", "inspect"]).toContain(r.stav);
  noErrors(errors);
});

test("nová hra bez načtení stránky začíná s čistou pamětí chování turistů a zvířat", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);P.set(-60,height(-60,-60),-60);nearby()}");
  const r = await ev(`()=>{
    // dvě minuty života vesnice: turisté odpočívají, povídají si, zvířata se toulají
    let busy=0;
    for(let i=0;i<7200;i++){t+=1/60;ai(1/60,true);
      if(i>600&&i%30===0){busy=people.filter(a=>!a.guard&&a.brain&&(a.brain.state==="rest"||a.brain.state==="chat"||a.brain.mate)).length;if(busy>=3)break}}
    const hadBrains=people.filter(a=>a.brain).length,hadIdle=animals.filter(a=>a.idle).length;
    start(2);
    const left={brains:people.filter(a=>a.brain).length,idle:animals.filter(a=>a.idle).length,yielding:people.filter(a=>a.yielding).length};
    P.set(-60,height(-60,-60),-60);nearby();t+=1/60;ai(1/60,true);
    // po prvním kroku nové hry nesmí nikdo „odpočívat“ ani „povídat si“ na místě narození
    const stale=people.filter(a=>!a.guard&&a.brain&&(a.brain.state==="rest"||a.brain.state==="chat"||a.brain.mate)).length;
    return {busy,hadBrains,hadIdle,left,stale}}`);
  console.log("nová hra – paměť chování:", JSON.stringify(r));
  expect(r.busy, "před novou hrou někdo odpočíval nebo si povídal").toBeGreaterThanOrEqual(3);
  expect(r.hadBrains).toBeGreaterThan(0);
  expect(r.left).toEqual({ brains: 0, idle: 0, yielding: 0 });
  expect(r.stale, "po startu nové hry nikdo nepokračuje ve starém odpočinku ani rozhovoru").toBe(0);
  noErrors(errors);
});
