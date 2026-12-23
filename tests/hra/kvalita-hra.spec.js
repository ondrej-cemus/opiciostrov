// 4.7.0: úrovně grafiky ve hře – mění jen vzhled, ne fyziku; regulátor reaguje na skutečné časy snímků.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { LEVELS } from "../../src/quality.js";

test("každá úroveň se promítne do rozlišení, stínů, dohledu, podrostu a efektů", async ({ page }) => {
  test.setTimeout(300_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const out={};
    for(const m of ["low","medium","high","ultra"]){
      graphics.setMode(m);P.set(0,height(0,17),17);nearby();camera(true);tick(prev+16);tick(prev+16);
      const fine=clusters.filter(c=>c.userData.fine&&c.material===foliageMaterial),full=fine.reduce((n,c)=>n+c.userData.full,0),shown=fine.reduce((n,c)=>n+c.count,0);
      renderer.info.autoReset=false;renderer.info.reset();fallingLeaves().points.visible=false;renderer.render(scene,cam);
      out[m]={dpr:+renderer.getPixelRatio().toFixed(2),stin:sun.shadow.mapSize.x,stinKazdy:qp.shadowEvery,dohled:qp.range,mlha:+(1.04/scene.fog.density).toFixed(0),
        podrost:+(shown/full).toFixed(2),voda:water.material.uniforms.detail.value,kontaktniStiny:look().contact.visible,stinyKol:wheelMesh.castShadow,
        volani:renderer.info.render.calls,trojuhelniku:renderer.info.render.triangles,popis:graphics.describe()};
      renderer.info.autoReset=true}
    return out}`);
  console.log("úrovně grafiky:", JSON.stringify(r));
  test.info().annotations.push({ type: "úrovně grafiky", description: JSON.stringify(r) });
  for (const m of ["low", "medium", "high", "ultra"]) {
    const L = LEVELS[m];
    expect(r[m].dpr, m + " DPR").toBeLessThanOrEqual(L.dprCap + 0.001);
    expect(r[m].stin).toBe(L.shadowSize);
    expect(r[m].dohled).toBe(L.range);
    expect(Math.abs(r[m].podrost - L.plants), m + " podrost").toBeLessThan(0.08);
    expect(r[m].voda).toBe(L.water);
    expect(r[m].kontaktniStiny).toBe(L.cosmetics);
  }
  // nižší úroveň = méně práce pro grafiku
  expect(r.low.trojuhelniku).toBeLessThan(r.medium.trojuhelniku);
  expect(r.medium.trojuhelniku).toBeLessThan(r.high.trojuhelniku);
  expect(r.high.trojuhelniku).toBeLessThanOrEqual(r.ultra.trojuhelniku);
  expect(r.low.volani).toBeLessThan(r.high.volani);
  noErrors(errors);
});

test("fyzika, kolize a chování světa jsou na všech úrovních stejné", async ({ page }) => {
  test.setTimeout(300_000);
  // každá úroveň v čerstvě načtené stránce, stejný vstup: běh vesnicí, skoky, zatáčky
  const run = async (mode) => {
    const { ev, errors } = await openGame(page, { grafika: mode });
    const out = await ev(`()=>{
      localStorage.clear();start(2);tick(prev+16);
      P.set(0,height(0,17),17);vy=0;ground=true;yaw=.6;nearby();
      const draw=renderer.render;renderer.render=()=>{};
      for(let i=0;i<420;i++){keys.KeyW=1;keys.ShiftLeft=i>60&&i<300?1:0;keys.Space=i%90===45?1:0;if(i===200)yaw=2.2;if(i===320)yaw=-1.1;tick(prev+16)}
      keys.KeyW=keys.ShiftLeft=keys.Space=0;renderer.render=draw;
      const r=v=>+v.toFixed(4);
      return {uroven:qp.level,hrac:[r(P.x),r(P.y),r(P.z)],auta:cars.map(c=>[r(c.o.position.x),r(c.o.position.z)]),turiste:people.slice(0,6).map(a=>[r(a.o.position.x),r(a.o.position.z)]),zvirata:animals.slice(0,6).map(a=>[r(a.o.position.x),r(a.o.position.z)]),
        predmetu:loot.filter(a=>!a.wait).length,zdi:walls.length,plosin:platforms.length,kolize:[CAR_HALF_WIDTH,CAR_ROOF]}}`);
    noErrors(errors);
    return out;
  };
  const low = await run("low"), high = await run("high"), ultra = await run("ultra");
  console.log("fyzika napříč úrovněmi:", JSON.stringify({ low: low.hrac, high: high.hrac, ultra: ultra.hrac, turistaLow: low.turiste[0], turistaUltra: ultra.turiste[0] }));
  for (const k of Object.keys(low)) if (JSON.stringify(low[k]) !== JSON.stringify(ultra[k])) console.log("ROZDÍL", k, JSON.stringify(low[k]), JSON.stringify(ultra[k]));
  expect([low.uroven, high.uroven, ultra.uroven]).toEqual(["low", "high", "ultra"]);
  expect({ ...low, uroven: 0 }).toEqual({ ...ultra, uroven: 0 });
  expect({ ...high, uroven: 0 }).toEqual({ ...ultra, uroven: 0 });
});

test("důležité věci zůstávají vidět i na Nízké: předměty, brány, blízké postavy, koruny stromů", async ({ page }) => {
  const { ev, errors } = await openGame(page, { grafika: "low" });
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    P.set(0,height(0,17),17);nearby();camera(true);for(let i=0;i<4;i++)tick(prev+16);
    const near=(q,d)=>hypot(q.x-P.x,q.z-P.z)<d;
    const crowns=clusters.filter(c=>!c.userData.fine&&c.material===foliageMaterial&&dist(c.boundingSphere.center,P)<60);
    return {uroven:qp.level,predmetuBlizko:loot.filter(a=>!a.wait&&hypot(a.x-cam.position.x,a.z-cam.position.z)<29).length,predmetuViditelnych:lootMeshes.reduce((n,m)=>n+m.count,0),
      postavBlizko:actors.filter(a=>near(a.o.position,30)&&!a.dead).length,postavViditelnych:actors.filter(a=>near(a.o.position,30)&&!a.dead&&a.o.visible).length,
      korunBlizko:crowns.length,korunViditelnych:crowns.filter(c=>c.visible&&c.count===(c.userData.full??c.count)).length,dohled:qp.range}}`);
  console.log("Nízká úroveň – čitelnost:", JSON.stringify(r));
  expect(r.uroven).toBe("low");
  expect(r.predmetuBlizko).toBeGreaterThan(5);
  expect(r.predmetuViditelnych, "kreslí se všechny předměty do 29 m od kamery").toBeGreaterThanOrEqual(r.predmetuBlizko);
  expect(r.postavViditelnych).toBe(r.postavBlizko);
  expect(r.korunViditelnych).toBe(r.korunBlizko);
  noErrors(errors);
});

test("režim Automaticky ve hře: pomalé snímky uberou efekty dřív než rozlišení, po zrychlení se vše vrátí", async ({ page }) => {
  test.setTimeout(300_000);
  const { ev, errors } = await openGame(page, { grafika: "auto" });
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const draw=renderer.render;renderer.render=()=>{};
    const start=[qp.level,qp.pressure];
    const range0=qp.range;let firstRes=-1,firstFx=-1;
    // 30 s při 40 FPS (25 ms na snímek)
    for(let i=0;i<1200;i++){tick(prev+25);if(firstFx<0&&qp.range<range0)firstFx=i;if(firstRes<0&&qp.resolution<1)firstRes=i}
    const slow={level:qp.level,pressure:qp.pressure,resolution:+qp.resolution.toFixed(2),dpr:+renderer.getPixelRatio().toFixed(2)};
    // nabídka a pauza se neměří: 20 s „pomalých“ snímků v pauze nic nezmění
    pause();for(let i=0;i<400;i++)tick(prev+50);const paused=[qp.level,qp.pressure];play();
    // 90 s při 60 FPS
    let resBackAt=-1;for(let i=0;i<5400;i++){tick(prev+16.667);if(resBackAt<0&&qp.resolution===1)resBackAt=i}
    renderer.render=draw;
    return {start,slow,paused,efektyUbranyPoS:+(firstFx*.025).toFixed(1),rozliseniUbranoPoS:firstRes<0?null:+(firstRes*.025).toFixed(1),rozliseniZpetPoS:+(resBackAt/60).toFixed(1),konec:[qp.level,qp.pressure,qp.resolution],uplatneni:qualityApplied}}`);
  console.log("Automaticky ve hře:", JSON.stringify(r));
  test.info().annotations.push({ type: "Automaticky ve hře", description: JSON.stringify(r) });
  expect(r.start, "softwarové kreslení začíná na Nízké").toEqual(["low", 0]);
  expect(r.slow.pressure).toBeGreaterThan(0);
  expect(r.efektyUbranyPoS, "nejdřív se ubírají vzdálené dekorace").toBeGreaterThan(0);
  if (r.rozliseniUbranoPoS !== null) expect(r.rozliseniUbranoPoS, "rozlišení až po efektech").toBeGreaterThan(r.efektyUbranyPoS);
  expect(r.paused, "v pauze se nic nemění").toEqual([r.slow.level, r.slow.pressure]);
  expect(r.rozliseniZpetPoS, "plné rozlišení je zpět do 10 s").toBeLessThan(10);
  expect(r.konec[1], "po 90 s plynulého běhu není nic ubráno").toBe(0);
  expect(r.konec[2]).toBe(1);
  expect(r.uplatneni, "parametry se přepočítávají jen při změně, ne každý snímek").toBeLessThan(60);
  noErrors(errors);
});

test("nastavení: volba úrovně se uloží, přežije načtení stránky a nezasahuje do uložených pozic", async ({ page }) => {
  const { ev, errors } = await openGame(page, { grafika: "" });
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const before = await ev("()=>Object.keys(localStorage).sort()");
  const html = await ev('()=>{pause();page("Nastavení");return $("panel").innerHTML}');
  for (const label of ["Grafika", "Automaticky (doporučeno)", "Pokročilé – ruční úroveň", "Nízká", "Střední", "Vysoká", "Ultra"]) expect(html, label).toContain(label);
  await page.locator("#panel details summary").click({ force: true });
  await page.locator('#panel [data-action="graphics:2"]').click({ force: true });
  const after = await ev('()=>({mode:graphics.mode,level:qp.level,stored:localStorage.getItem("opiceGrafika"),keys:Object.keys(localStorage).sort(),checked:$("panel").innerHTML.includes("✓ Střední")})');
  expect(after).toMatchObject({ mode: "medium", level: "medium", stored: "medium", checked: true });
  expect(after.keys.filter((k) => !before.includes(k)), "přibyl jen klíč grafiky").toEqual(["opiceGrafika"]);
  await page.reload();
  await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100 });
  expect(await ev("()=>[graphics.mode,qp.level]")).toEqual(["medium", "medium"]);
  noErrors(errors);
});
