// 4.4.1: stromy a rostliny – ozdoby bez kolizí, bez nových volání kreslení, nic nezakrývá sbírané předměty.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { plantParts, treeExtras } from "../../src/vegetation.js";

test("doplňky stromů a díly rostlin jsou při každém výpočtu stejné a mají rozumné rozměry", () => {
  const palm = { x: 12.5, z: -40.25, y: 2, h: 7, r: 0.25, palm: true },
    oak = { x: -22, z: 31, y: 2.4, h: 6, r: 0.63, palm: false };
  expect(treeExtras(palm)).toEqual(treeExtras(palm));
  expect(treeExtras(oak)).toEqual(treeExtras(oak));
  // palma: kroužky a pata nepřesahují kolizní poloměr kmene o víc než 20 cm
  for (const q of treeExtras(palm)) expect(q.w - palm.r, "přesah ozdoby palmy přes kolizi").toBeLessThanOrEqual(0.2);
  // koruna: trsy jsou nad hlavou hráče stojícího na větvi (větev je ve výšce y+h, hráč měří do 1,7 m)
  for (const q of treeExtras(oak).filter((q) => q.kind === "clump")) expect(q.y - q.h - (oak.y + oak.h), "spodek trsu nad větví").toBeGreaterThan(1.7);
  const fern = plantParts({ type: "fern", x: 3, z: 4, y: 2, realm: 0, size: 1.5, seed: 0.5 });
  expect(Math.max(...fern.map((q) => q.h)), "kapradina je nízká").toBeLessThan(1.4);
});

test("podrost: neroste na pěšinách, silnici, u předmětů, bran ani ve vodě; kolize beze změny", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const trail=[...HOME_PATHS,...realms.slice(1).flatMap(a=>realmPaths(a,huts))].flatMap(samplePath);
    let uPredmetu=0,uBrany=0,uPristani=0,veVode=0,naSilnici=0,naPesine=0,uAltanu=0,vKmeni=0;
    for(const [x,z] of plantStats.spots){
      if(loot.some(a=>hypot(a.x-x,a.z-z)<1.5))uPredmetu++;
      for(const a of realms){if(hypot(a.spawn.x-x,a.spawn.z-z)<5)uPristani++;if(a.stones.some(b=>hypot(b.x-x,b.z-z)<5))uBrany++}
      if(height(x,z)<1.75)veVode++;
      if(abs(hypot(x-27,z-22)-17)<4.2)naSilnici++;
      if(trail.some(q=>hypot(q[0]-x,q[1]-z)<2.1))naPesine++;
      if(huts.some(a=>hypot(a.x-x,a.z-z)<7.5))uAltanu++;
      if(trees.some(a=>hypot(a.x-x,a.z-z)<a.r+.9))vKmeni++}
    P.set(0,height(0,17),17);nearby();camera(true);
    renderer.info.autoReset=false;renderer.info.reset();fallingLeaves().points.visible=false;renderer.render(scene,cam);
    const calls=renderer.info.render.calls,tris=renderer.info.render.triangles;renderer.info.autoReset=true;
    const by=[0,0,0,0,0,0,0,0,0];for(const [x,z] of plantStats.spots)by[region(x,z).id]++;
    return {kapradin:plantStats.ferns,kvetin:plantStats.flowers,keriku:plantStats.bushes,dilu:plantStats.parts,diluStromu:plantStats.treeParts,poOstrovech:by,
      uPredmetu,uBrany,uPristani,veVode,naSilnici,naPesine,uAltanu,vKmeni,volani:calls,trojuhelniku:tris,stromu:trees.length,zdi:walls.length,plosin:platforms.length}}`);
  console.log("vegetace:", JSON.stringify(r));
  test.info().annotations.push({ type: "vegetace", description: JSON.stringify(r) });
  expect(r.kapradin).toBeGreaterThan(300);
  expect(r.kvetin).toBeGreaterThan(300);
  expect(r.keriku).toBeGreaterThan(100);
  for (const n of r.poOstrovech) expect(n, "každý ostrov má podrost").toBeGreaterThan(60);
  for (const k of ["uPredmetu", "uBrany", "uPristani", "veVode", "naSilnici", "naPesine", "uAltanu", "vKmeni"]) expect(r[k], k).toBe(0);
  // ozdoby nepřidaly žádnou kolizi: počty stromů, zdí a plošin jsou stejné jako ve 4.4.0
  expect([r.stromu, r.zdi, r.plosin]).toEqual([350, 1625, 323]);
  expect(r.volani, "volání kreslení ve vesnici (4.4.0: 272)").toBeLessThanOrEqual(285);
  noErrors(errors);
});

test("padající listí: v džungli a Kvetoucím háji padá, na pláži a na moři ne", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const L=look(),F=fallingLeaves(),run=(x,z)=>{for(let i=0;i<360;i++){const w=L.moodAt(x,z);F.update(x,height(x,z),z,i/60,1/60,w.jungle,w.blossom,0,720)}return [+F.amount().toFixed(2),F.points.visible]};
    let jx=0,jz=0,best=0;for(const a of trees){if(hypot(a.x,a.z)>90)continue;const w=L.moodAt(a.x+1,a.z+1).jungle;if(w>best){best=w;jx=a.x+1;jz=a.z+1}}
    const b=realms[3];
    return {dzungle:run(jx,jz),haj:run(b.spawn.x+12,b.spawn.z),more:run(105,105),sopka:run(realms[1].spawn.x,realms[1].spawn.z),listu:F.count}}`);
  console.log("padající listí:", JSON.stringify(r));
  test.info().annotations.push({ type: "padající listí", description: JSON.stringify(r) });
  expect(r.dzungle[1]).toBe(true);
  expect(r.dzungle[0]).toBeGreaterThan(0.3);
  expect(r.haj[1]).toBe(true);
  expect(r.more[1]).toBe(false);
  expect(r.sopka[1]).toBe(false);
  noErrors(errors);
});
