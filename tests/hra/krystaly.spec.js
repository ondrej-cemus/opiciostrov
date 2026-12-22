// 4.4.3: krajní hroty krystalů (Křišťálový hřbet) a čedičových věží (Sopka Křikloun) mají kolizi.
// Hlášeno snímkem z telefonu: opice stála uvnitř krajního krystalu.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("do krajního hrotu krystalu ani čedičové věže se nedá vejít ze žádné strany", async ({ page }) => {
  test.setTimeout(600_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const spikes=sideWalls.filter(a=>a.side),by={1:0,8:0};for(const a of spikes)by[region(a.x,a.z).id]++;
    // test měří jen fyziku: kreslení se po dobu chůze vypíná (softwarové kreslení těchto ostrovů je v CI velmi pomalé)
    const draw=renderer.render;renderer.render=()=>{};
    // u 40 hrotů (obou ostrovů) zkusíme dojít do středu ze čtyř směrů
    const step=max(1,Math.floor(spikes.length/40));let tried=0,inside=0,worst=9,stuck=0;
    for(let n=0;n<spikes.length;n+=step){const a=spikes[n];
      for(let d=0;d<4;d++){const f=d*PI/2+n,sx=a.x+sin(f)*2.6,sz=a.z+cos(f)*2.6;
        if(height(sx,sz)<1.2||abs(height(sx,sz)-height(a.x,a.z))>1.2)continue;
        // start nesmí být v jiné překážce
        P.set(sx,height(sx,sz),sz);vy=0;ground=true;mode="";ride=null;nearby();
        if(localWalls.some(w=>w!==a&&hypot(w.x-sx,w.z-sz)<(w.r||max(w.rx,w.rz))+.6))continue;
        yaw=Math.atan2(a.x-sx,a.z-sz)+PI;keys.KeyW=1;
        let deep=9;for(let i=0;i<100;i++){tick(prev+16);if(P.y<a.y+a.h-.3)deep=min(deep,hypot(P.x-a.x,P.z-a.z)-a.r)}
        keys.KeyW=0;tried++;
        worst=min(worst,deep);if(deep<-.05)inside++;}}
    renderer.render=draw;
    return {hrotuNaSopce:by[1],hrotuKrystalu:by[8],vynechano:sideSkipped.length,pokusu:tried,pruchodu:inside,nejblizKPovrchuM:+worst.toFixed(2),zdi:walls.length}}`);
  console.log("krajní hroty:", JSON.stringify(r));
  test.info().annotations.push({ type: "krajní hroty", description: JSON.stringify(r) });
  expect(r.hrotuKrystalu).toBeGreaterThan(20);
  expect(r.hrotuNaSopce).toBeGreaterThan(20);
  expect(r.pokusu).toBeGreaterThan(80);
  expect(r.pruchodu, "hráč během chůze vnikl do hrotu").toBe(0);
  expect(r.zdi, "původní zdi beze změny").toBe(1625);
  noErrors(errors);
});

test("nové kolize nic nezavřely: předměty, brány, přistání, zvířata ani turisté nejsou uvnitř hrotu", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const inSide=(q,pad)=>sideWalls.some(a=>a.r?hypot(a.x-q.x,a.z-q.z)<a.r+pad:abs(a.x-q.x)<a.rx+pad&&abs(a.z-q.z)<a.rz+pad&&q.y!==undefined&&abs((q.y??0)-a.y)<2);
    let animalsIn=0;
    // zvířata a turisté na obou ostrovech: minuta života, nikdo nesmí zůstat uvnitř hrotu
    for(const id of [1,8]){const s=realms[id].spawn;P.set(s.x,height(s.x,s.z),s.z);nearby();for(let i=0;i<1800;i++){t+=1/60;ai(1/60,true)}
      animalsIn+=animals.filter(a=>region(a.x,a.z).id===id&&a.o.visible!==false&&inSide(a,-.15)).length+people.filter(a=>region(a.x,a.z).id===id&&inSide(a,-.15)).length}
    return {predmetuUvnitr:loot.filter(q=>inSide(q,.6)).length,branUvnitr:relics.filter(q=>inSide(q,1.5)).length,pristaniUvnitr:realms.filter(a=>inSide(a.spawn,1.5)).length,postavUvnitr:animalsIn,hrotu:sideWalls.filter(a=>a.side).length}}`);
  console.log("nové kolize:", JSON.stringify(r));
  test.info().annotations.push({ type: "nové kolize", description: JSON.stringify(r) });
  expect(r.predmetuUvnitr).toBe(0);
  expect(r.branUvnitr).toBe(0);
  expect(r.pristaniUvnitr).toBe(0);
  expect(r.postavUvnitr).toBe(0);
  noErrors(errors);
});
