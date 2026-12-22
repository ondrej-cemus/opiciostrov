// 4.4.0 (část 1): detail terénu mění jen barvy – výšky, kolize a rozložení světa zůstávají.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("detail terénu: výšky beze změny, pěšiny jen na souši, stejný výsledek při každém spuštění", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const measure = `()=>{
    const st=terrainDetail(),all=[{g:terrain,x:0,z:0},...outerTerrain.map(m=>({g:m.geometry,x:m.position.x,z:m.position.z}))];
    let touched=0,sum=0,hash=0,bad=0,n=0;
    for(const m of all){const p=m.g.attributes.position,c=m.g.attributes.color;touched+=p.version;
      for(let i=0;i<p.count;i++){n++;
        const r=c.getX(i),g=c.getY(i),b=c.getZ(i);if(!(r>=0&&g>=0&&b>=0&&r<=1.3&&g<=1.3&&b<=1.3))bad++;
        hash=(hash*31+Math.round(r*255)*65536+Math.round(g*255)*256+Math.round(b*255))>>>0;sum+=r+g+b}}
    return {...st,vrcholu:n,zmenPoloh:touched,spatnychBarev:bad,otiskBarev:hash,prumer:+(sum/n/3).toFixed(4)}}`;
  const a = await ev(measure);
  // pěšiny: každý obarvený bod leží na souši; pěšina z vesnice na pláž je opravdu světlejší než tráva vedle
  const trail = await ev(`()=>{
    const colorAt=(x,z)=>{const p=terrain.attributes.position,c=terrain.attributes.color;let best=1e9,k=0;for(let i=0;i<p.count;i++){const d=hypot(p.getX(i)-x,p.getZ(i)-z);if(d<best){best=d;k=i}}return [c.getX(k),c.getY(k),c.getZ(k)]};
    const on=colorAt(0,44),off=colorAt(9,44);
    return {naPesine:on.map(v=>+v.toFixed(2)),vedle:off.map(v=>+v.toFixed(2)),cervenejsi:on[0]-on[1]>off[0]-off[1]+.15}}`);
  console.log("detail terénu:", JSON.stringify(a), JSON.stringify(trail));
  test.info().annotations.push({ type: "detail terénu", description: JSON.stringify({ ...a, ...trail }) });
  expect(a.zmenPoloh, "detail nesmí zapsat do poloh vrcholů (jen do barev)").toBe(0);
  expect(a.spatnychBarev).toBe(0);
  expect(a.trails).toBeGreaterThan(10);
  expect(a.onTrail).toBeGreaterThan(500);
  expect(a.underPlants).toBeGreaterThan(1000);
  expect(a.wet).toBeGreaterThan(1000);
  expect(trail.cervenejsi, "pěšina je hlinitá, tráva vedle zelená").toBe(true);
  // druhé načtení stránky musí dát naprosto stejné barvy (žádná náhoda, žádný zásah do společného generátoru)
  await page.reload();
  await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100 });
  await ev("()=>{start(2);tick(prev+16)}");
  const b = await ev(measure);
  expect(b.otiskBarev, "barvy terénu jsou při každém spuštění stejné").toBe(a.otiskBarev);
  noErrors(errors);
});
