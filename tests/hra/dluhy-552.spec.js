// 5.5.2: čepice za finále, pevná loď, téma „Co dál“ v návodu a úspornější přepis ukazatelů.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

const crowned = "localStorage.setItem('opiceVycvik','1');start(0);renderer.render=()=>{};immortal=true;p.seals.fill(true);p.guardians.fill(true);p.crowned=true;p.lights.told=true;";

test("čepice strážce majáku: jen po finále, přežije uložení a bez finále se při načtení sundá", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`()=>{${crowned}const out={};
    side.equip(4);out.lockedHat=p.side.hat;side.open();out.lockedText=$("panel").textContent.includes("Rozsviť všech osm majáků");play();
    p.lights.shards.fill(7);p.lights.lit.fill(true);p.lights.done=true;
    side.equip(4);out.hat=p.side.hat;out.worn=!!player.headwear&&player.headwear.parent===player.head;play();
    const raw=snapshot();out.kept=parseSave(raw).side.hat;
    const bad=JSON.parse(raw);bad.lights.done=false;out.dropped=parseSave(JSON.stringify(bad)).side.hat;
    const five=JSON.parse(raw);five.side.hat=5;try{parseSave(JSON.stringify(five));out.five="prošlo"}catch{out.five="odmítnuto"}
    return JSON.stringify(out)}`));
  expect(r.lockedHat, "před finále čepici nasadit nejde").toBe(0);
  expect(r.lockedText, "Šatník říká, za co čepice je").toBe(true);
  expect(r.hat).toBe(4);
  expect(r.worn, "čepice sedí na hlavě").toBe(true);
  expect(r.kept, "uložení čepici zachová").toBe(4);
  expect(r.dropped, "bez finále se čepice při načtení sundá").toBe(0);
  expect(r.five, "neexistující čepice se odmítne").toBe("odmítnuto");
  noErrors(errors);
});

test("loď v přístavu je po finále pevná; před finále tam žádná překážka není", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`()=>{${crowned}const out={},d=lights.dock,inside=()=>Math.abs(P.x-d.x)<1.85&&Math.abs(P.z-d.z)<3.55;
    P.set(d.x+.4,0,d.z+1);vy=0;for(let i=0;i<3;i++)tick(prev+16);out.before=inside();
    p.lights.shards.fill(7);p.lights.lit.fill(true);p.lights.done=true;
    P.set(d.x+.4,0,d.z+1);vy=0;for(let i=0;i<3;i++)tick(prev+16);out.after=inside();
    P.set(d.x-1.2,0,d.z-3.2);vy=0;for(let i=0;i<3;i++)tick(prev+16);out.corner=inside();
    P.set(d.x+.4,6,d.z+1);vy=0;tick(prev+16);out.above=Math.abs(P.x-d.x)<1.85; // vysoko nad lodí se nic neděje
    return JSON.stringify(out)}`));
  expect(r.before, "bez finále loď není, nic nevytlačuje").toBe(true);
  expect(r.after, "po finále loď hráče vytlačí").toBe(false);
  expect(r.corner).toBe(false);
  expect(r.above).toBe(true);
  noErrors(errors);
});

test("návod má téma „Co dál“ s vesnicí, výzvami a majáky", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.setItem('opiceVycvik','1');start(0);openGuide()}");
  await page.getByRole("button", { name: "Co dál" }).click();
  const text = await page.locator("#guidePage").textContent();
  for (const word of ["Vesnice", "Výzvy a odměny", "Majáky", "Lucerna od ohniště", "Souostroví"]) expect(text).toContain(word);
  noErrors(errors);
});

test("ukazatele: stejný text se do stránky nezapisuje znovu a malá mapa se kreslí nejvýš 5× za vteřinu", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`async()=>{localStorage.setItem('opiceVycvik','1');start(0);renderer.render=()=>{};immortal=true;
    for(let i=0;i<30;i++)tick(prev+16.7);await Promise.resolve();
    const out={},el=$("route"),nav=$("nav");let route=0,title=0,radar=0;
    const mo=new MutationObserver(list=>{for(const m of list){if(m.target===el||m.target.parentNode===el)route++;if(m.type==="attributes"&&m.attributeName==="title")title++}});
    mo.observe(el,{childList:true,characterData:true,subtree:true});mo.observe(nav,{attributes:true});
    const g=$("radar").getContext("2d"),fill=g.fillRect;g.fillRect=function(...a){if(a[2]===$("radar").width)radar++;return fill.apply(this,a)};
    // stojící opice: 2 vteřiny hry
    for(let i=0;i<120;i++)tick(prev+16.7);await new Promise(r=>setTimeout(r,0));
    out.routeIdle=route;out.titleIdle=title;out.radarIdle=radar;out.text=el.textContent;out.dom=[...el.childNodes].map(n=>n.nodeValue).join("");
    // změna textu se projeví (surf mění první slovo)
    radar=0;hud();hud();out.radarDirect=radar;
    el.textContent="zkouška";out.readBack=el.textContent;await Promise.resolve();await new Promise(r=>setTimeout(r,0));out.domAfter=[...el.childNodes].map(n=>n.nodeValue).join("");out.routeAfter=route;
    g.fillRect=fill;mo.disconnect();return JSON.stringify(out)}`));
  expect(r.routeIdle, "řádek pod kompasem se při stání nepřepisuje").toBe(0);
  expect(r.titleIdle, "popisek navigace se nepřepisuje").toBe(0);
  expect(r.radarIdle, "malá mapa: nejvýš 5 překreslení za vteřinu").toBeLessThanOrEqual(11);
  expect(r.radarIdle, "malá mapa se dál kreslí").toBeGreaterThanOrEqual(8);
  expect(r.text.length).toBeGreaterThan(3);
  expect(r.dom, "ve stránce je totéž, co hra vrací").toBe(r.text);
  expect(r.radarDirect, "přímé volání kreslí mapu hned").toBe(2);
  expect(r.readBack).toBe("zkouška");
  expect(r.domAfter, "změna se do stránky dostane").toBe("zkouška");
  expect(r.routeAfter).toBeGreaterThan(0);
  noErrors(errors);
});
