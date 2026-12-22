// 4.2.8: skoky kamery. Měří, o kolik se kamera za jeden snímek (60 Hz) pohne navíc proti hráči,
// když rameno kamery míjí kmeny, sloupky a stěny při chůzi i při otáčení pohledu.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

const MEASURE = `()=>{
  const dt=1/60,res={};
  // hráč stojí na terénu, nebo na podlaze altánu, pokud je nad ní (stejně jako ve hře)
  const put=(x,z)=>{let y=height(x,z);for(const h of huts)if(!h.high&&abs(x-h.x)<2.5&&abs(z-h.z)<2.5)y=max(y,h.deck);P.set(x,y,z);ground=true;vy=0;mode="";ride=null;nearby();fitUnderRoof()};
  const sampleTrees=[];{const near=trees.filter(a=>hypot(a.x,a.z)<70&&height(a.x,a.z)>1.5);for(let i=0;i<24&&i<near.length;i++)sampleTrees.push(near[Math.floor(i*near.length/24)])}
  const tr0=trees.reduce((m,a)=>hypot(a.x,a.z-11.5)<hypot(m.x,m.z-11.5)?a:m,trees[0]);sampleTrees.push(tr0);
  function run(name,steps,move){
    let worst=0,big=0,frames=0,where=null;const last=V(),lastP=V();
    move(0);camera(true);for(let i=0;i<5;i++){frameTime=dt;camera(false)}last.copy(cam.position);lastP.copy(P);
    for(let i=1;i<=steps;i++){move(i);frameTime=dt;camera(false);
      const jump=cam.position.distanceTo(last)-P.distanceTo(lastP)-yawStep*camLength; // pohyb kamery navíc proti hráči (schod na podlahu altánu se započítá hráči)
      if(jump>worst){worst=jump;where=[+P.x.toFixed(1),+P.z.toFixed(1),view]}
      if(jump>.5)big++;frames++;last.copy(cam.position);lastP.copy(P)}
    const e=res[name]??={nejhorsiM:0,skokuNad50cm:0,snimku:0,kde:null};
    if(worst>e.nejhorsiM){e.nejhorsiM=+worst.toFixed(2);e.kde=where}
    e.skokuNad50cm+=big;e.snimku+=frames;
  }
  let yawStep=0;zoom=1;
  for(const v of [0,2,3,4]){view=v;first=false;pitch=views[v][2];
    // A) chůze kolem stromu: kmen přejde přes rameno kamery
    for(const a of sampleTrees)for(const side of [-1,1])for(const skew of [.25,.6]){
      const dir=1.1;yaw=dir+PI+side*skew;yawStep=0;
      run("chůze kolem stromů",150,i=>{const s=-7.5+i*.1;put(a.x+sin(dir)*s+cos(dir)*side*1.1,a.z+cos(dir)*s-sin(dir)*side*1.1)});
    }
    // B) otáčení pohledu vedle stromu
    for(const a of sampleTrees){put(a.x+1.6,a.z+.4);yawStep=2*dt;
      run("otáčení u stromů",190,i=>{yaw=i*2*dt});}
    // C) průchod altány a kolem nich
    for(const h of huts.filter(h=>!h.high))for(const ang of [0,PI/2,PI/4])for(const off of [0,1.4,3.2]){
      yaw=ang+PI;yawStep=0;
      run("chůze u altánů",200,i=>{const s=-10+i*.1;put(h.x+sin(ang)*s+cos(ang)*off,h.z+cos(ang)*s-sin(ang)*off)});
      put(h.x+cos(ang)*off,h.z-sin(ang)*off);yawStep=2*dt;
      run("otáčení u altánů",190,i=>{yaw=i*2*dt});
    }
  }
  view=0;pitch=views[0][2];yawStep=0;
  return res}`;

test("kamera u stromů a altánů neskáče", async ({ page }) => {
  test.setTimeout(600_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);renderer.setSize(64,36,false);tick(prev+16)}");
  const r = await ev(MEASURE);
  console.log("skoky kamery:", JSON.stringify(r));
  test.info().annotations.push({ type: "skoky kamery", description: JSON.stringify(r) });
  for (const k of Object.keys(r)) {
    expect(r[k].nejhorsiM, k + ": největší skok kamery za snímek (m)").toBeLessThan(0.75);
    expect(r[k].skokuNad50cm / r[k].snimku, k + ": podíl snímků se skokem nad 50 cm").toBeLessThan(0.002);
  }
  noErrors(errors);
});

test("přepnutí pohledu je plynulý přechod, ne střih, a skončí ve stejné poloze jako dřív", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);renderer.setSize(64,36,false);tick(prev+16)}");
  const r = await ev(`()=>{
    const dt=1/60,out=[];
    P.set(0,height(0,60),60);yaw=.4;ground=true;nearby();zoom=1;view=0;first=false;pitch=views[0][2];camera(true);
    for(const [from,to] of [[0,2],[2,3],[3,4],[4,0],[0,4],[4,2],[0,1],[1,0],[2,1],[4,1],[1,3]]){
      view=from;first=false;pitch=views[from][2];camera(true);
      const last=cam.position.clone(),begin=cam.position.clone();let worst=0;
      chooseView(to);worst=max(worst,cam.position.distanceTo(last));last.copy(cam.position);
      for(let i=0;i<150;i++){frameTime=dt;camera(false);worst=max(worst,cam.position.distanceTo(last));last.copy(cam.position)}
      const eased=cam.position.clone();camera(true);
      out.push({z:views[from][0],na:views[to][0],celkemM:+begin.distanceTo(cam.position).toFixed(1),nejvetsiKrokM:+worst.toFixed(2),odchylkaOdCileM:+eased.distanceTo(cam.position).toFixed(3)});
    }
    return out}`);
  test.info().annotations.push({ type: "přepnutí pohledu", description: JSON.stringify(r) });
  console.log("přepnutí pohledu:", JSON.stringify(r));
  for (const x of r) {
    // dřív kamera přeskočila celou vzdálenost v jediném snímku; teď nejvýš pětinu (nebo 0,75 m u krátkých přechodů)
    expect(x.nejvetsiKrokM, x.z + " → " + x.na + ": největší krok kamery za snímek").toBeLessThan(Math.max(0.75, 0.2 * x.celkemM));
    expect(x.odchylkaOdCileM, x.z + " → " + x.na + ": po 2,5 s je kamera na cílovém místě").toBeLessThan(0.05);
  }
  noErrors(errors);
});

test("hráč stojící za kmenem: kamera se do půl sekundy plynule přesune před kmen", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);renderer.setSize(64,36,false);tick(prev+16)}");
  const r = await ev(`()=>{
    const dt=1/60,a=trees.reduce((m,a)=>hypot(a.x,a.z-11.5)<hypot(m.x,m.z-11.5)?a:m,trees[0]);
    view=0;first=false;pitch=views[0][2];zoom=1;yaw=0;
    // nejdřív volné místo, pak hráč popojde tak, že kmen je přesně mezi ním a kamerou
    P.set(a.x+6,height(a.x+6,a.z-2.2),a.z-2.2);nearby();camera(true);
    P.set(a.x,height(a.x,a.z-2.2),a.z-2.2);nearby();
    const last=cam.position.clone();let worst=0,moved=-1;
    const behind=()=>cam.position.z>a.z+a.r; // kamera je za kmenem (kmen mezi ní a hráčem)
    for(let i=0;i<10;i++){frameTime=dt;camera(false);last.copy(cam.position)}
    const startedBehind=behind();
    for(let i=0;i<90;i++){frameTime=dt;camera(false);worst=max(worst,cam.position.distanceTo(last));last.copy(cam.position);if(moved<0&&!behind())moved=i}
    return {startedBehind,predKmenemPoSnimcich:moved,nejvetsiKrokM:+worst.toFixed(2),delkaRamene:+camLength.toFixed(2)}}`);
  test.info().annotations.push({ type: "za kmenem", description: JSON.stringify(r) });
  console.log("za kmenem:", JSON.stringify(r));
  expect(r.startedBehind, "kmen je zpočátku mezi kamerou a hráčem").toBe(true);
  expect(r.predKmenemPoSnimcich, "kamera se přesunula před kmen").toBeGreaterThan(-1);
  expect(r.predKmenemPoSnimcich).toBeLessThan(45);
  expect(r.nejvetsiKrokM, "bez skoku").toBeLessThan(0.75);
  noErrors(errors);
});
