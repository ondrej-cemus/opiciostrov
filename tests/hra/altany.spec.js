// 4.4.4: domky a altány – ozdoby nesmí překážet v chůzi ani zavřít předměty; lavička a bedny kolidují.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { hutParts, hutColliders } from "../../src/huts.js";

test("díly altánu nechávají volný prostor pro chůzi a jsou při každém výpočtu stejné", () => {
  const hut = { x: 10, z: -4, y: 2, deck: 2.4 },
    parts = hutParts(hut, 0);
  expect(parts).toEqual(hutParts(hut, 0));
  // prostor, kde hráč chodí: 1,7 m od středu, od 10 cm do 2,9 m nad podlahou (lavička je až za ním)
  const inWalkSpace = parts.filter((q) => {
    if (q.kind === "stick") {
      for (let t = 0; t <= 1; t += 0.1) {
        const x = q.from[0] + (q.to[0] - q.from[0]) * t, y = q.from[1] + (q.to[1] - q.from[1]) * t, z = q.from[2] + (q.to[2] - q.from[2]) * t;
        if (Math.abs(x - hut.x) < 1.7 && Math.abs(z - hut.z) < 1.7 && y > hut.deck + 0.1 && y < hut.deck + 2.9) return true;
      }
      return false;
    }
    return Math.abs(q.x - hut.x) < 1.7 && Math.abs(q.z - hut.z) < 1.7 && q.y + Math.abs(q.h) / 2 > hut.deck + 0.1 && q.y - Math.abs(q.h) / 2 < hut.deck + 2.9;
  });
  expect(inWalkSpace, "díl v prostoru pro chůzi").toEqual([]);
  // lavička, bedny a sud stojí mimo osy průchodu altánem (osa ± 1,2 m musí zůstat volná i pro velkou gorilu)
  for (const c of hutColliders(hut, 0, () => 2, true, true)) {
    const rx = c.rx ?? c.r, rz = c.rz ?? c.r;
    expect(Math.abs(c.x - hut.x) - rx, c.hutPart + " mimo osu Z").toBeGreaterThan(1.2);
    expect(Math.abs(c.z - hut.z) - rz, c.hutPart + " mimo osu X").toBeGreaterThan(1.2);
  }
});

test("altány ve hře: data světa beze změny, lavičkou, bednami ani sudem se neprojde, nic nezavírají", async ({ page }) => {
  test.setTimeout(300_000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const extra=sideWalls.filter(a=>a.hutPart),draw=renderer.render;
    const pen=(q,a)=>a.r?a.r-hypot(a.x-q.x,a.z-q.z):min(a.rx-abs(a.x-q.x),a.rz-abs(a.z-q.z));
    const lootIn=loot.filter(q=>extra.some(a=>pen(q,a)>-.6)).length;
    P.set(0,height(0,17),17);nearby();camera(true);
    renderer.info.autoReset=false;renderer.info.reset();fallingLeaves().points.visible=false;renderer.render(scene,cam);
    const calls=renderer.info.render.calls,tris=renderer.info.render.triangles;renderer.info.autoReset=true;
    renderer.render=()=>{};
    let tried=0,through=0,worst=9;
    for(const a of extra)for(let d=0;d<4;d++){const f=d*PI/2+.4,sx=a.x+sin(f)*2.4,sz=a.z+cos(f)*2.4;
      P.set(sx,height(sx,sz),sz);vy=0;ground=true;mode="";ride=null;nearby();
      if(localWalls.some(w=>w!==a&&hypot(w.x-sx,w.z-sz)<(w.r||max(w.rx,w.rz))+.7)||abs(height(sx,sz)-height(a.x,a.z))>.8)continue;
      yaw=Math.atan2(a.x-sx,a.z-sz)+PI;keys.KeyW=1;let deep=-9;
      for(let i=0;i<90;i++){tick(prev+16);if(P.y<a.y+a.h-.3)deep=max(deep,pen(P,a))}
      keys.KeyW=0;tried++;worst=min(worst,-deep);if(deep>.05)through++}
    renderer.render=draw;
    const kinds={};for(const a of extra)kinds[a.hutPart]=(kinds[a.hutPart]||0)+1;
    return {altanu:huts.length,dilu:hutStats.parts,lavicek:hutStats.benches,beden:hutStats.crates,kolize:kinds,predmetuUKolize:lootIn,pokusu:tried,pruchodu:through,nejblizKPovrchuM:+worst.toFixed(2),zdi:walls.length,plosin:platforms.length,volani:calls,trojuhelniku:tris}}`);
  console.log("altány 4.4.4:", JSON.stringify(r));
  test.info().annotations.push({ type: "altány 4.4.4", description: JSON.stringify(r) });
  expect(r.altanu).toBe(10);
  expect([r.zdi, r.plosin], "původní zdi a plošiny beze změny").toEqual([1625, 323]);
  expect(r.lavicek + r.beden, "aspoň část přízemních altánů má lavičku nebo bedny").toBeGreaterThanOrEqual(6);
  expect(r.predmetuUKolize, "sbíraný předmět do 60 cm od lavičky, bedny nebo sudu").toBe(0);
  expect(r.pokusu).toBeGreaterThanOrEqual(15);
  expect(r.pruchodu, "hráč prošel lavičkou, bednou nebo sudem").toBe(0);
  // 4.4.5: rozpočet zvýšen o 2 – kola vozidel jsou nově samostatná instancovaná síť (kreslení + stín)
  expect(r.volani, "volání kreslení ve vesnici (4.4.3: 272, od 4.4.5: 274)").toBeLessThanOrEqual(274);
  noErrors(errors);
});
