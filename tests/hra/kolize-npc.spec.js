// 4.2.6: kolize turistů a zvířat se statickými překážkami, vozidly a mezi sebou.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

// Kontrola průniků psaná nezávisle na herním systému překážek (přímo nad walls a rocks),
// aby šla pustit i na starší verzi pro srovnání před/po.
const CHECKER = `
  const R_T=.36;
  const overlapStatic=(q,R)=>{let worst=0;
    for(const w of walls){ if(w.hut)continue; if(abs(w.x-q.x)>6||abs(w.z-q.z)>6)continue;
      if(q.y+1.4<w.y||q.y+.25>w.y+w.h)continue;
      let pen;
      if(w.rx){const dx=abs(q.x-w.x)-w.rx,dz=abs(q.z-w.z)-w.rz;pen=dx>0||dz>0?R-hypot(max(dx,0),max(dz,0)):R+min(-dx,-dz)}
      else pen=w.r+R-hypot(q.x-w.x,q.z-w.z);
      if(pen>worst)worst=pen}
    if(typeof rocks!=="undefined")for(const s of rocks){ if(abs(s.x-q.x)>3||abs(s.z-q.z)>3)continue;
      if(q.y+.25>s.y+s.h)continue;
      const pen=s.r+R-hypot(q.x-s.x,q.z-s.z); if(pen>worst)worst=pen}
    return worst};
`;

test("více než 1 000 scénářů: turista ani zvíře neprojde překážkou a dojde k cíli za ní", async ({ page }) => {
  test.setTimeout(600_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);P.set(-60,height(-60,-60),-60);nearby()}");
  const r = await ev(`()=>{${CHECKER}
    const world=obstacles();
    // vzorek překážek všech druhů na souši, mimo silnici
    const byKind={};
    for(const o of world.all){
      if(height(o.x,o.z)<1.4||abs(hypot(o.x-27,o.z-22)-17)<6)continue;
      if(o.y0>height(o.x,o.z)+.5||o.y1<height(o.x,o.z)+.4)continue;
      (byKind[o.kind]??=[]).push(o);
    }
    const sample=[];
    for(const k in byKind){const a=byKind[k],n=k==="rock"?18:k==="tree"?18:k==="box"?14:10;for(let i=0;i<n&&i<a.length;i++)sample.push(a[Math.floor(i*a.length/n)])}
    const tourist=people[0],beast=animals[0];
    beast.o.visible=true;beast.dead=0;
    let runs=0,skipped=0,through=0,arrived=0,worst=0;const fails=[],kinds={};
    for(const o of sample)for(let k=0;k<8;k++)for(const mode of ["chůze","útěk","zvíře"]){
      const ang=k*PI/4,size=(o.r??max(o.rx,o.rz)),D=size+2.5;
      const sx=o.x+sin(ang)*D,sz=o.z+cos(ang)*D,tx=o.x-sin(ang)*D,tz=o.z-cos(ang)*D;
      const R=mode==="zvíře"?(beast.radius??.5):R_T;
      const clear=(x,z)=>height(x,z)>.6&&!world.blocked(x,z,R+.15,world.ground(x,z),true);
      if(!clear(sx,sz)||!clear(tx,tz)){skipped++;continue}
      runs++;kinds[o.kind]=(kinds[o.kind]||0)+1;
      world.begin();
      const actor=mode==="zvíře"?beast:tourist,q=actor.o.position;
      q.set(sx,world.ground(sx,sz),sz);actor.o.rotation.y=Math.atan2(tx-sx,tz-sz);
      actor.o.userData.pace=0;actor.o.userData.ground=q.y;actor.o.userData.hold=0;actor.o.userData.side=0;
      actor.pace=0;actor.hold=0;actor.side=0;
      const speed=mode==="chůze"?1:mode==="útěk"?4:3.85;
      let pen=0,ok=false;
      for(let i=0;i<(mode==="chůze"?2400:600);i++){
        const f=Math.atan2(tx-q.x,tz-q.z);
        if(mode==="zvíře")wildlifeStep(actor,f,speed,1/60);else walk(actor.o,f,speed,1/60);
        pen=max(pen,overlapStatic(q,R));
        if(hypot(tx-q.x,tz-q.z)<.7){ok=true;break}
      }
      worst=max(worst,pen);
      if(pen>.03){through++;if(fails.filter(f=>f[0]==="průnik").length<10)fails.push(["průnik",o.kind,+o.x.toFixed(1),+o.z.toFixed(1),k,mode,+pen.toFixed(2)])}
      if(ok)arrived++;else fails.push(["nedošel",o.kind,+o.x.toFixed(1),+o.z.toFixed(1),k,mode,+hypot(tx-q.x,tz-q.z).toFixed(1)]);
    }
    return {runs,skipped,kinds,through,arrived,worst:+worst.toFixed(3),fails}
  }`);
  console.log("kolize NPC:", JSON.stringify(r));
  test.info().annotations.push({ type: "kolize NPC", description: JSON.stringify(r) });
  expect(r.runs).toBeGreaterThanOrEqual(1000);
  expect(r.through, "průchodů pevnou překážkou").toBe(0);
  expect(r.arrived / r.runs, "podíl postav, které došly k cíli za překážkou").toBeGreaterThan(0.97);
  noErrors(errors);
});

test("minuta života vesnice: žádné průniky do překážek, postavy se nepřekrývají, nikdo neuvázne", async ({ page }) => {
  test.setTimeout(600_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2)}");
  const r = await ev(`()=>{${CHECKER}
    // hráč prochází vesnicí kolem altánů a autobusu, aby turisté reagovali
    let staticHits=0,pairHits=0,samples=0,worstStatic=0,worstPair=0,inCar=0;const L=V();const carStart=cars.map(c=>c.a);
    const startPos=people.map(a=>a.o.position.clone()),travel=people.map(()=>0),last=people.map(a=>a.o.position.clone());
    for(let i=0;i<3600;i++){
      const ang=i/3600*2*PI;P.set(8+sin(ang)*14,0,24+cos(ang)*10);P.y=height(P.x,P.z);nearby();
      if(i===1200)for(const a of people)a.fear=3;
      t+=1/60;ai(1/60,true);
      people.forEach((a,k)=>{travel[k]+=last[k].distanceTo(a.o.position);last[k].copy(a.o.position)});
      if(i%6)continue;
      // jen postavy, které hra právě simuluje (vzdálená zvířata stojí na místě, dokud se hráč nepřiblíží)
      const movers=[...people.map(a=>[a.o.position,R_T,a.fear>0]),...animals.filter(a=>a.o.visible&&dist(P,a.o.position)<60).map(a=>[a.o.position,a.radius??.45,false])];
      for(const [q,R,hop] of movers){
        samples++;
        if(!hop){const pen=overlapStatic(q,R);if(pen>.04){staticHits++;worstStatic=max(worstStatic,pen)}}
        for(const c of cars){const l=vehicleCoords(c.o,q,L);if(l.y<1.9&&l.y>-1&&abs(l.x)<1.15+R-.15&&abs(l.z)<c.d/2+R-.15)inCar++}
      }
      for(let a=0;a<movers.length;a++)for(let b=a+1;b<movers.length;b++){
        const pen=movers[a][1]+movers[b][1]-hypot(movers[a][0].x-movers[b][0].x,movers[a][0].z-movers[b][0].z);
        if(pen>.2&&abs(movers[a][0].y-movers[b][0].y)<1.2){pairHits++;worstPair=max(worstPair,pen)}
      }
    }
    return {samples,staticHits,worstStatic:+worstStatic.toFixed(2),pairHits,worstPair:+worstPair.toFixed(2),inCar,
      nejmensiDrahaTuristy:+Math.min(...travel).toFixed(1),nejmensiDrahaAutaM:+(17*Math.min(...cars.map((c,k)=>c.a-carStart[k]))).toFixed(1)}
  }`);
  console.log("vesnice 60 s:", JSON.stringify(r));
  test.info().annotations.push({ type: "vesnice 60 s", description: JSON.stringify(r) });
  expect(r.staticHits, "vzorků s postavou v pevné překážce").toBe(0);
  expect(r.inCar, "vzorků s postavou v karoserii").toBe(0);
  expect(r.nejmensiDrahaAutaM, "každé vozidlo za minutu ujelo aspoň 20 m (žádná zácpa)").toBeGreaterThan(20);
  expect(r.pairHits / r.samples, "podíl vzorků s výrazným překryvem dvou postav").toBeLessThan(0.01);
  noErrors(errors);
});
