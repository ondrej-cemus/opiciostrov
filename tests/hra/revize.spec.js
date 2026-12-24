// 5.0.0: závěrečná revize – věci, které předchozí etapy nehlídaly
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { placeSound, SPACE } from "../../src/sound-space.js";

test("prostorový zvuk: strana podle směru pohledu, hlasitost podle vzdálenosti", () => {
  // dívám se na sever (−z): zdroj na východě (+x) je vpravo, na západě vlevo, před nosem uprostřed
  expect(placeSound(0, 0, 0, -1, 10, 0).pan).toBeCloseTo(1, 9);
  expect(placeSound(0, 0, 0, -1, -10, 0).pan).toBeCloseTo(-1, 9);
  expect(placeSound(0, 0, 0, -1, 0, -10).pan).toBeCloseTo(0, 9);
  // po otočení na východ je sever vlevo
  expect(placeSound(0, 0, 1, 0, 0, -10).pan).toBeCloseTo(-1, 9);
  // délka směrového vektoru nehraje roli; zdroj přímo v posluchači nemá stranu
  expect(placeSound(0, 0, 0, -7, 10, 0).pan).toBeCloseTo(1, 9);
  expect(placeSound(3, 3, 0, -1, 3, 3)).toEqual({ pan: 0, gain: 1 });
  // blízko naplno, s dálkou slábne, nikdy úplně nezmizí; těsně u posluchače se strana zjemní
  expect(placeSound(0, 0, 0, -1, 0, -SPACE.near).gain).toBe(1);
  let last = 1;
  for (let d = SPACE.near; d <= 80; d += 2) { const g = placeSound(0, 0, 0, -1, 0, -d).gain; expect(g).toBeLessThanOrEqual(last); expect(g).toBeGreaterThanOrEqual(SPACE.minGain); last = g; }
  expect(placeSound(0, 0, 0, -1, 0, -200).gain).toBe(SPACE.minGain);
  expect(Math.abs(placeSound(0, 0, 0, -1, 1, 0).pan)).toBeLessThan(0.3);
});

// Hlášeno po 4.9.0: hlava opice se zlomila dolů. Tento test prochází všechny druhy pohybu a hlídá, že klouby
// zůstanou v rozumných mezích a čísla konečná – zachytí i příští chybu stejného druhu.
test("póza opice zůstává v mezích při chůzi, běhu, skoku, plavání, dřepu pod střechou, mávání a emocích", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    renderer.render=()=>{};immortal=true;
    const lim={headX:0,headY:0,headZ:0,bodyX:0,bodyZ:0,bodyYmin:9,bodyYmax:0,bodyXpos:0,limb:0,finite:true},phases={};
    const scan=()=>{const h=player.head.rotation,b=player.body;
      lim.headX=Math.max(lim.headX,Math.abs(h.x));lim.headY=Math.max(lim.headY,Math.abs(h.y));lim.headZ=Math.max(lim.headZ,Math.abs(h.z));
      lim.bodyX=Math.max(lim.bodyX,Math.abs(b.rotation.x));lim.bodyZ=Math.max(lim.bodyZ,Math.abs(b.rotation.z));
      lim.bodyYmin=Math.min(lim.bodyYmin,b.position.y);lim.bodyYmax=Math.max(lim.bodyYmax,b.position.y);lim.bodyXpos=Math.max(lim.bodyXpos,Math.abs(b.position.x));
      for(const a of player.limbs){lim.limb=Math.max(lim.limb,Math.abs(a.rotation.x),Math.abs(a.rotation.z))}
      for(const v of [h.x,h.y,h.z,b.rotation.x,b.rotation.z,b.position.y,player.eyes.scale.y,player.expr.brow,player.mouth.scale.x,player.mouth.scale.y,player.tail.rotation.x,player.tail.rotation.z])if(!Number.isFinite(v))lim.finite=false};
    const run=(name,frames,ms,each)=>{const before=JSON.stringify(lim);for(let i=0;i<frames;i++){if(each)each(i);tick(prev+ms);scan()}phases[name]=+lim.headX.toFixed(2)};
    P.set(4,height(4,30),30);vy=0;ground=true;yaw=2.6;nearby();
    run("stání",240,16.7);
    keys.KeyW=1;run("chůze",240,16.7);
    keys.ShiftLeft=1;run("běh",300,6.94);delete keys.ShiftLeft;
    run("skoky",300,16.7,i=>{if(i%45===0)press("Space")});
    keys.KeyA=1;run("zatáčení",240,4.17);delete keys.KeyA;delete keys.KeyW;
    run("mávání",120,16.7,i=>{if(i===5)press("KeyG")});
    run("úlek",120,16.7,i=>{if(i===5){startledAt=-99;mood.set("startle",t)}});
    run("bolest a radost",200,16.7,i=>{if(i===5)mood.set("hurt",t);if(i===60)mood.set("joy",t)});
    // voda: plavání v řece
    const rz=20,rx=-29+4*Math.sin(rz*.09);let swam=0;
    P.set(rx,-.6,rz);vy=0;ground=false;nearby();keys.KeyW=1;run("plavání",240,16.7,()=>{if(P.y<0&&!surf)swam++;P.x=rx;P.z=rz});delete keys.KeyW;
    P.set(4,height(4,30),30);vy=0;ground=true;nearby();run("návrat na břeh",120,16.7);
    // dřep: největší forma pod střechou altánu se přikrčí
    const hut=huts.find(b=>b.x===7&&b.z===22);p.b=levels[9];evolve();P.set(7,hut.deck,22);vy=0;ground=true;nearby();fitUnderRoof();let ducked=0;
    run("dřep pod střechou",180,16.7,()=>{if(duck>.5)ducked++});
    return {swam,ducked,lim:Object.fromEntries(Object.entries(lim).map(([k,v])=>[k,typeof v==="number"?+v.toFixed(3):v])),phases}}`);
  console.log("Póza opice:", JSON.stringify(r));
  expect(r.swam, "opice opravdu plavala").toBeGreaterThan(100);
  expect(r.ducked, "opice se opravdu přikrčila").toBeGreaterThan(100);
  expect(r.lim.finite, "žádné NaN ani nekonečno").toBe(true);
  expect(r.lim.headX, "sklon hlavy (dřep −1,18 je největší dovolený)").toBeLessThanOrEqual(1.25);
  expect(r.lim.headY, "otočení hlavy do strany").toBeLessThanOrEqual(1.0);
  expect(r.lim.headZ, "úklon hlavy").toBeLessThanOrEqual(0.4);
  expect(r.lim.bodyX, "předklon těla (dřep 1,225, plavání 0,91)").toBeLessThanOrEqual(1.45);
  expect(r.lim.bodyZ, "náklon těla do strany").toBeLessThanOrEqual(0.5);
  expect(r.lim.bodyYmin, "tělo se nepropadá").toBeGreaterThan(0.45);
  expect(r.lim.bodyYmax, "tělo nevyletí z nohou").toBeLessThan(1.15);
  expect(r.lim.bodyXpos, "přenášení váhy je jen pár centimetrů").toBeLessThan(0.05);
  expect(r.lim.limb, "paže a nohy se neprotočí").toBeLessThanOrEqual(3.2);
  // mimo dřep a plavání se hlava nesklápí víc, než dovoluje pohled
  for (const phase of ["stání", "chůze", "běh", "skoky", "zatáčení", "úlek", "bolest a radost"]) expect(r.phases[phase], phase).toBeLessThanOrEqual(0.45);
  noErrors(errors);
});

test("minutí: když hráč výpadu uhne, objeví se „Vedle!“ a zdraví se nezmění", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    renderer.render=()=>{};
    const a=animals.find(b=>!b.dead);for(const b of animals)if(b!==a){b.o.position.set(300,0,300);b.x=300;b.z=300}
    immortal=false;free=false;P.set(-40,height(-40,-30),-30);vy=0;ground=true;yaw=0;nearby();p.hp=health[l];
    a.o.position.set(P.x+1.2,height(P.x+1.2,P.z),P.z);a.x=a.o.position.x;a.z=a.o.position.z;a.fear=0;a.stun=0;a.hunting=true;a.close=true;a.cool=0;a.windup=0;
    let n=0;while(!a.windup&&n++<60)tick(prev+16);
    const hp=p.hp;P.x-=7;nearby();let label="";for(let i=0;i<40;i++){tick(prev+16);const m=document.querySelector(".hitNumber.miss:not([hidden])");if(m)label=m.textContent}
    return {label,hurt:hp-p.hp>1,missedAt:a.missedAt>0}}`);
  expect(r).toEqual({ label: "Vedle!", hurt: false, missedAt: true });
  noErrors(errors);
});

test("batoh se jmenuje stejně v HUD i na obrazovce; náhled vzhledu mrká", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<4;i++)tick(prev+16);page('Inventář')}");
  await expect(page.locator("#panel h2")).toHaveText("Batoh");
  const eyes = await ev(`()=>{actions.get("outfit")();const real=performance.now;let min=1,max=0;for(let ms=0;ms<12000;ms+=50){performance.now=()=>ms;outfitDraw(0);const y=outfitView.actor.eyes.scale.y;min=Math.min(min,y);max=Math.max(max,y)}performance.now=real;return {min:+min.toFixed(2),max}}`);
  expect(eyes.min, "náhled za 12 s aspoň jednou mrkne").toBeLessThan(0.6);
  expect(eyes.max).toBe(1);
  noErrors(errors);
});

// Dlouhodobá stabilita: 10 minut herního času s pohybem, skoky, údery a změnou vzhledu. Hlídá, že nepřibývají
// objekty ve scéně, geometrie a textury na GPU, shadery ani prvky stránky (únik by se projevil trvalým růstem).
// Test běží ve vlastním prohlížeči: v CI po něm sdílený prohlížeč dvakrát po sobě 4 minuty neotevřel další
// stránku (lokálně se to neprojevilo, příčina NEZJIŠTĚNA). Vlastní prohlížeč se na konci zavře a ostatní testy neovlivní.
test("dlouhý běh: 10 minut hry bez růstu počtu objektů, geometrií, shaderů a prvků stránky", async ({ playwright }) => {
  test.setTimeout(300_000);
  const browser = await playwright.chromium.launch({ channel: "chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--js-flags=--expose-gc"] });
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:5199/", viewport: { width: 800, height: 500 } });
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    immortal=true;const draw=renderer.render.bind(renderer);
    // 5.1.0: halda se čte až po úklidu paměti – měří se, co hra opravdu drží, ne kdy zrovna proběhl úklid
    const count=()=>{renderer.render=draw;tick(prev+33);tick(prev+33);if(globalThis.gc){gc();gc()}let objects=0;scene.traverse(()=>objects++);
      const m=renderer.info.memory,out={objects,geometries:m.geometries,textures:m.textures,programs:renderer.info.programs.length,dom:document.querySelectorAll("*").length,shots:shots.length,baked:bakedModels.size,heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,gc:!!globalThis.gc};
      renderer.render=()=>{};return out};
    P.set(4,height(4,30),30);vy=0;ground=true;nearby();
    // zahřátí: první minuta vytvoří vše, co se tvoří líně (efekty, doplňky, náhledy)
    const play=(seconds)=>{const n=Math.round(seconds*30);for(let i=0;i<n;i++){
      keys.KeyW=1;if(i%240<60)keys.KeyA=1;else delete keys.KeyA;
      if(i%95===0)press("Space");if(i%140===0){cool=0;use()}
      if(i%900===0){setOutfit(randomLook(()=>((i*7919)%1000)/1000))}
      if(i%1500===700){P.set(4,height(4,30),30);vy=0;ground=true;nearby()}
      tick(prev+33.3)}keys={}};
    play(60);const start=count(),t0=t;
    play(300);const mid=count();
    play(300);const end=count();
    setOutfit(DEFAULT_LOOK);
    return {start,mid,end,gameMinutes:+((t-t0)/60).toFixed(1),hp:p.hp>0,state}}`);
  console.log("Dlouhý běh:", JSON.stringify(r));
  expect(r.gameMinutes).toBeGreaterThanOrEqual(9.9);
  expect(r.state).toBe("play");
  for (const k of ["objects", "programs", "dom", "textures"]) {
    expect(r.end[k] - r.mid[k], k + ": druhých 5 minut nepřidá nic").toBeLessThanOrEqual(k === "dom" ? 6 : 2);
  }
  // geometrie doplňků vzhledu se ukládají podle volby (nejvýš 170 kombinací), jinak nic nepřibývá
  expect(r.end.geometries - r.start.geometries, "geometrie: jen nové doplňky vzhledu").toBeLessThanOrEqual(r.end.baked - r.start.baked + 2);
  expect(r.end.shots, "vystřelené předměty se uklízejí").toBeLessThan(13);
  expect(r.end.gc, "úklid paměti je v testu k dispozici").toBe(true);
  if (r.start.heap !== null) expect(r.end.heap - r.mid.heap, "halda JS po úklidu za druhých 5 minut (MB)").toBeLessThan(8);
  noErrors(errors);
  const closing = Date.now();
  await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 60000))]);
  console.log("Dlouhý běh: zavření prohlížeče trvalo " + (Date.now() - closing) + " ms");
});
