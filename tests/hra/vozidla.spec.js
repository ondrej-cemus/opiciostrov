// 4.2.3: kolize s vozidly, zastavení před hráčem, střecha, jízda v zatáčce a zprůhlednění pro kameru.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("240 kombinací: hráč neprojde karoserií (10 velikostí × 8 směrů × 3 vozidla)", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("start(2)");
  const r = await ev(`()=>{
  const fails=[];let runs=0,maxInside=0;
  const local=V();
  // tři situace: autobus na rovince, auto na rovince, auto v zatáčce (jiné natočení)
  const setups=[[0,0.4],[1,2.0],[3,4.3]];
  for(let n=0;n<10;n++){
    p.b=levels[n];evolve();
    const r=.37*player.scale.x;
    for(const [ci,angle] of setups){
      const c=cars[ci];c.a=angle;c.stop=99;ai(0,false);
      for(let k=0;k<8;k++){
        runs++;
        const dir=k*PI/4,o=c.o,ex=CAR_HALF_WIDTH+r+2.5,ez=c.d/2+r+2.5;
        // start mimo vozidlo ve směru dir (v místních souřadnicích), pak běh přímo do středu vozidla
        const lx=sin(dir)*ex,lz=cos(dir)*ez;
        vehicleWorld(o,local.set(lx,0,lz),carWorld);
        P.set(carWorld.x,height(carWorld.x,carWorld.z),carWorld.z);
        ground=true;vy=moveX=moveZ=0;mode="";drift.set(0,0,0);ride=null;attach=null;keys={KeyW:1};
        let worst=0;
        for(let j=0;j<150;j++){
          yaw=Math.atan2(P.x-o.position.x,P.z-o.position.z);
          t+=1/60;physics(1/60);
          const l=vehicleCoords(o,P,local);
          if(l.y<CAR_ROOF){
            const inside=min(CAR_HALF_WIDTH+r-abs(l.x),c.d/2+r-abs(l.z));
            if(inside>worst)worst=inside;
          }
        }
        keys={};
        maxInside=max(maxInside,worst);
        if(worst>.02)fails.push([n,ci,k,+worst.toFixed(3)]);
      }
    }
  }
  return {runs,fails,maxInside:+maxInside.toFixed(4)};
}`);
  test.info().annotations.push({ type: "výsledek", description: JSON.stringify(r) });
  expect(r.runs).toBe(240);
  expect(r.fails).toEqual([]);
  noErrors(errors);
});

test("vozidlo zastaví před hráčem a po uvolnění cesty pokračuje", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("start(2)");
  const r = await ev(`()=>{
  const c=cars[1],l=V();c.a=2;c.stop=0;ai(0,true);
  p.b=levels[3];evolve();
  vehicleWorld(c.o,l.set(0,0,c.d/2+.37*player.scale.x+1.2),carWorld);
  P.set(carWorld.x,height(carWorld.x,carWorld.z),carWorld.z);ride=null;ground=true;keys={};
  // 4.2.4: vozidlo brzdí plynule – musí zastavit dřív, než se hráče dotkne
  let gap=Infinity;for(let i=0;i<180;i++){t+=1/60;ai(1/60,true);physics(1/60);gap=Math.min(gap,vehicleCoords(c.o,P,l).z-c.d/2-.37*player.scale.x)}
  const a0=c.a;for(let i=0;i<60;i++){t+=1/60;ai(1/60,true);physics(1/60)}
  const stopped=c.a-a0;
  P.set(c.o.position.x+30,height(c.o.position.x+30,c.o.position.z),c.o.position.z);
  const a1=c.a;for(let i=0;i<180;i++){t+=1/60;ai(1/60,true);physics(1/60)}
  return {stopped,moved:c.a-a1,gap}
}`);
  expect(r.stopped, "stojí, když je hráč před ním").toBeLessThan(1e-9);
  expect(r.gap, "zastavilo před hráčem, nedotklo se ho").toBeGreaterThan(0.2);
  expect(r.moved, "po uvolnění jede dál").toBeGreaterThan(0.3);
  noErrors(errors);
});

test("na střechu jde vyskočit ve všech 10 velikostech, svézt se v zatáčce a seskočit", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("start(2)");
  const r = await ev(`()=>{
  const out=[],l=V();
  for(let n=0;n<10;n++){
    p.b=levels[n];evolve();
    const c=cars[0],o=c.o;c.a=.4;c.stop=99;ai(0,false);
    const r=.37*player.scale.x;
    vehicleWorld(o,l.set(CAR_HALF_WIDTH+r+.4,0,-.3),carWorld);
    P.set(carWorld.x,height(carWorld.x,carWorld.z),carWorld.z);
    ground=true;vy=0;mode="";ride=null;drift.set(0,0,0);keys={KeyW:1};
    let onRoof=false;
    for(let j=0;j<150&&!onRoof;j++){
      yaw=Math.atan2(P.x-o.position.x,P.z-(o.position.z));
      if(j===2)press("Space");
      t+=1/60;physics(1/60);
      if(ride===c&&ground)onRoof=true;
    }
    keys={};
    out.push(onRoof);
  }
  // jízda: hráč na střeše, vozidlo projede zatáčku, místní poloha na střeše se nesmí rozjet
  p.b=levels[4];evolve();
  // ostatní vozidla rozestavit po okruhu, aby testované mělo volnou cestu (od 4.2.6 drží odstup)
  cars.forEach((x,k)=>{x.a=(k-1)*1.257;x.stop=-20});
  const c=cars[1],o=c.o;c.a=0;c.stop=-20;ai(0,true);
  P.copy(vehicleWorld(o,l.set(.3,2.2,.2),carWorld));ground=true;vy=buffer=grace=0;ride=c;keys={};
  for(let i=0;i<3;i++){t+=1/60;ai(1/60,true);physics(1/60)}
  const start=vehicleCoords(o,P,V()),turn0=o.rotation.y;let drift2=0,stayed=true;
  let lost=null;for(let i=0;i<360;i++){t+=1/60;ai(1/60,true);physics(1/60);const q=vehicleCoords(o,P,l);drift2=max(drift2,hypot(q.x-start.x,q.z-start.z));if(ride!==c&&stayed){stayed=false;lost=[i,ground,glide,mode,vy,q.x,q.y,q.z,start.x,start.y,start.z]}}
  const turned=abs(Math.atan2(sin(o.rotation.y-turn0),cos(o.rotation.y-turn0)));
  // seskok
  keys={KeyD:1};press("Space");let off=false;
  for(let i=0;i<150;i++){if(i===3)keys.Space=0;t+=1/60;ai(1/60,true);physics(1/60);if(ground&&!ride&&P.y<o.position.y+1)off=true}
  keys={};
  return {roof:out,drift:+drift2.toFixed(3),turned:+turned.toFixed(2),stayed,off,lost}
}`);
  test.info().annotations.push({ type: "střecha a jízda", description: JSON.stringify(r) });
  expect(r.roof, "výskok na střechu pro velikosti 1–10").toEqual(Array(10).fill(true));
  expect(r.turned, "vozidlo opravdu zatáčelo").toBeGreaterThan(0.3);
  expect(r.stayed, "hráč zůstal na střeše").toBe(true);
  expect(r.drift, "posun po střeše během zatáčky (m)").toBeLessThan(0.05);
  expect(r.off, "seskok ze střechy").toBe(true);
  noErrors(errors);
});

test("vozidlo, které zakryje kameru, zprůhlední a kamera se k hráči neskokově nepřitáhne", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);renderer.setSize(200,120,false);tick(prev+16)}");
  const r = await ev(`()=>{
  const c=cars[0],o=c.o,l=V();c.a=.4;c.stop=99;ai(0,false);
  p.b=levels[0];evolve();view=0;pitch=.12;zoom=1;
  // hráč těsně za vozidlem, kamera za hráčem míří přes vozidlo
  vehicleWorld(o,l.set(0,0,-(c.d/2+1.2)),carWorld);
  P.set(carWorld.x,height(carWorld.x,carWorld.z),carWorld.z);ground=true;ride=null;
  yaw=Math.atan2(o.position.x-P.x,o.position.z-P.z);
  nearby();camera(true);
  for(let i=0;i<30;i++){frameTime=1/60;camera(false)}
  const opacity=c.mat.opacity,dist=cam.position.distanceTo(P);
  // jiné vozidlo daleko zůstává neprůhledné
  return {opacity,other:cars[2].mat.opacity,dist,camLength}
}`);
  test.info().annotations.push({ type: "průhlednost", description: JSON.stringify(r) });
  expect(r.opacity).toBeLessThan(0.5);
  expect(r.other).toBe(1);
  expect(r.camLength, "kamera zůstala v plné vzdálenosti").toBeGreaterThan(4.5);
  noErrors(errors);
});
