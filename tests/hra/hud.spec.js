// 4.6.0: HUD podle situace – čisté výpočty.
import { test, expect } from "@playwright/test";
import { createHudMode, createCombo, dangerArrow, parsePrompt, promptHTML, placeLabel, HUD } from "../../src/hud-mode.js";

const base = { time: 100, threat: false, hurtAt: -99, hitAt: -99, prompt: "", full: true, busy: false };

test("režim HUD: průzkum, interakce, souboj a klid", () => {
  const h = createHudMode();
  expect(h.update({ ...base }).mode).toBe("explore");
  expect(h.state.calm, "po startu se ukazatele hned schovají (dlouho se nic nedělo)").toBe(true);
  expect(h.update({ ...base, prompt: "E • šplhat" }).mode).toBe("interact");
  // souboj má přednost před nabídkou akce
  expect(h.update({ ...base, time: 101, threat: true, prompt: "E • šplhat" }).mode).toBe("combat");
  expect(h.state.calm).toBe(false);
  // po ohrožení bojový HUD ještě chvíli drží, pak zmizí
  expect(h.update({ ...base, time: 101 + HUD.combatHold - 0.1 }).mode).toBe("combat");
  expect(h.update({ ...base, time: 101 + HUD.combatHold + 0.1 }).mode).toBe("explore");
  expect(h.state.calm, "hned po souboji ukazatele ještě zůstávají").toBe(false);
  expect(h.update({ ...base, time: 101 + HUD.combatHold + HUD.calmAfter + 0.2 }).calm).toBe(true);
  // zranění nebo vlastní zásah přepne do souboje i bez zvířete v dosahu
  expect(h.update({ ...base, time: 200, hurtAt: 199.5 }).mode).toBe("combat");
  const h2 = createHudMode();
  expect(h2.update({ ...base, time: 300, hitAt: 299.2 }).mode).toBe("combat");
  // neplné zdraví nebo výdrž: ukazatele zůstávají vidět
  const h3 = createHudMode();
  expect(h3.update({ ...base, full: false }).calm).toBe(false);
  expect(h3.update({ ...base, time: 100 + HUD.calmAfter - 0.1 }).calm).toBe(false);
  expect(h3.update({ ...base, time: 100 + HUD.calmAfter + 0.1 }).calm).toBe(true);
});

test("série zásahů se počítá jen v časovém okně a ukazuje se od dvou", () => {
  const c = createCombo();
  expect(c.hit(10)).toBe(1);
  expect(c.shown(10.1)).toBe(0);
  expect(c.hit(11)).toBe(2);
  expect(c.shown(11.5)).toBe(2);
  expect(c.hit(11 + HUD.comboWindow)).toBe(3);
  expect(c.shown(11 + 2 * HUD.comboWindow + 0.1), "po vypršení okna zmizí").toBe(0);
  expect(c.hit(30), "po pauze začíná znovu").toBe(1);
});

test("šipka nebezpečí: před hráčem se neukazuje, vpravo míří vpravo, za zády dolů", () => {
  // kamera hledí k +Z (yaw 0)
  expect(dangerArrow(0, 0, 0, 0, 8).show, "přímo vpředu").toBe(false);
  expect(dangerArrow(0, 0, 0, 3, 8).show, "mírně stranou, v záběru").toBe(false);
  const behind = dangerArrow(0, 0, 0, 0, -6);
  expect(behind.show).toBe(true);
  expect(Math.abs(Math.abs(behind.angle) - Math.PI)).toBeLessThan(1e-6);
  // nepřítel na +X; pro kameru hledící k +Z je +X vlevo (Three.js je pravotočivý) → šipka doleva (záporný úhel)
  const left = dangerArrow(0, 0, 0, 8, 0);
  expect(left.show).toBe(true);
  expect(left.angle).toBeCloseTo(-Math.PI / 2, 5);
  expect(dangerArrow(0, 0, 0, -8, 0).angle).toBeCloseTo(Math.PI / 2, 5);
  // otočení kamery o 90° udělá z boku předek
  expect(dangerArrow(0, 0, Math.PI / 2, 8, 0).show).toBe(false);
});

test("nabídka akce: klávesa + stručný popis, česká diakritika a bezpečný výstup", () => {
  expect(parsePrompt("E • otevřít poklad")).toEqual([{ keys: ["E"], label: "otevřít poklad" }]);
  expect(parsePrompt("W / S • lézt   E • pustit   Mezerník • skok")).toEqual([
    { keys: ["W", "S"], label: "lézt" },
    { keys: ["E"], label: "pustit" },
    { keys: ["Mezerník"], label: "skok" },
  ]);
  expect(parsePrompt("E • ukrást   G • grimasa").map((a) => a.label)).toEqual(["ukrást", "grimasa"]);
  expect(parsePrompt("Akce • pustit　Skok • odraz").length, "i s plnou mezerou z dotykového režimu").toBe(2);
  expect(parsePrompt("Závod • 12 s")).toEqual([{ keys: ["Závod"], label: "12 s" }]);
  expect(parsePrompt("")).toEqual([]);
  expect(promptHTML("E • šplhat")).toBe("<span><kbd>E</kbd><em>šplhat</em></span>");
  expect(promptHTML('E • <img src=x onerror="1">')).not.toContain("<img");
});

test("popisek místa v diagnostice: vesnice je souš, pauza není nabídka", () => {
  const at = (o) => placeLabel({ state: "play", region: "Opičí ostrov", surf: false, y: 2, ground: 2, x: 0.4, z: 17.2, ...o });
  expect(at({})).toBe("Opičí ostrov · souš · X 0 Z 17");
  expect(at({ ground: 0.6, y: 0.6 })).toBe("Opičí ostrov · u vody · X 0 Z 17");
  expect(at({ ground: -1.5, y: -0.4 })).toBe("Opičí ostrov · ve vodě · X 0 Z 17");
  expect(at({ surf: true, ground: -4, y: 0.3, region: "Kvetoucí háj" })).toBe("Kvetoucí háj · surf · X 0 Z 17");
  expect(at({ state: "pause" })).toBe("pauza · Opičí ostrov · souš · X 0 Z 17");
  expect(at({ state: "menu" })).toBe("nabídka");
});

// ---------- ve hře ----------
import { openGame, noErrors } from "../helpers.js";

test("ve hře: nabídka akce je klávesa + popis; v klidu ukazatele ustoupí, při zranění se vrátí", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    // kreslení se v tomto testu nevyhodnocuje; stovky softwarově kreslených snímků by zahltily GPU proces a zdržely další test
    renderer.render=()=>{};
    const el=$("hud"),op=id=>+getComputedStyle($(id)).opacity;
    const settle=()=>{for(const id of ["meters","items","stats"])$(id).getAnimations().forEach(a=>a.finish())};
    // u stromu: nabídka „šplhat“
    const tr=trees.find(a=>!a.palm&&hypot(a.x,a.z)<60);P.set(tr.x+1.4,height(tr.x+1.4,tr.z),tr.z);vy=0;ground=true;nearby();
    for(let i=0;i<12;i++)tick(prev+16);
    const prompt={mode:el.dataset.mode,html:$("hint").innerHTML,text:$("hint").textContent,label:$("hint").getAttribute("aria-label"),keyVisible:!!$("hint").querySelector("kbd")&&$("hint").offsetWidth>0};
    // volné místo bez akce a bez zvířat, plné zdraví → klid
    P.set(0,height(0,17),17);nearby();p.hp=health[l];p.st=100;
    for(let i=0;i<360;i++)tick(prev+16);settle();
    const calm={mode:el.dataset.mode,calm:el.classList.contains("calm"),meters:op("meters"),items:op("items"),hint:$("hint").innerHTML};
    // zranění: ukazatele jsou hned zpět a zvýrazněné
    p.hp=health[l]*.5;lastHurtAt=t;for(let i=0;i<8;i++)tick(prev+16);settle();
    const hurt={mode:el.dataset.mode,calm:el.classList.contains("calm"),meters:op("meters")};
    return {prompt,calm,hurt}}`);
  console.log("HUD ve hře:", JSON.stringify(r));
  expect(r.prompt.mode).toBe("interact");
  expect(r.prompt.html).toBe("<span><kbd>E</kbd><em>šplhat</em></span>");
  expect(r.prompt.label).toBe("E • šplhat");
  expect(r.prompt.keyVisible).toBe(true);
  expect(r.calm).toMatchObject({ mode: "explore", calm: true, meters: 0, hint: "" });
  expect(r.calm.items).toBeLessThan(0.5);
  expect(r.hurt).toMatchObject({ mode: "combat", calm: false, meters: 1 });
  noErrors(errors);
});

test("ve hře: útočící zvíře za zády ukáže šipku správným směrem, zásahy počítají sérii; obtížnost beze změny", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    const el=$("hud");
    P.set(-40,height(-40,-30),-30);vy=0;ground=true;yaw=0;nearby();camera(true);
    const a=animals.find(b=>!b.dead);
    // zvíře 6 m vpravo od pohledu kamery (mimo záběr za bokem) – postavíme ho podle skutečné kamery
    const look=Math.atan2(P.x-cam.position.x,P.z-cam.position.z),side=look-PI/2-.5;
    const put=()=>{a.o.position.set(P.x+sin(side)*6,0,P.z+cos(side)*6);a.o.position.y=height(a.o.position.x,a.o.position.z);a.x=a.o.position.x;a.z=a.o.position.z;a.hunting=true;a.fear=0;a.o.visible=true};
    put();hud();
    const ndc=a.o.position.clone().project(cam);
    const m=/rotate\\(([-\\d.]+)rad\\)/.exec($("danger").style.transform);
    const arrow={hidden:$("danger").hidden,angle:m?+m[1]:null,enemyScreenX:+ndc.x.toFixed(2),enemyBehindCamera:ndc.z>1,mode:el.dataset.mode};
    // tři zásahy rychle po sobě → série 3; herní čísla (zdraví zvířete, poškození) se nemění
    const hp0=a.hp,full=65+a.k*12;
    for(let i=0;i<3;i++){const old=a.hp;a.hp=max(1,a.hp-10);combat.hit(a,old);t+=.5;hud()}
    const combo=$("fightCombo").textContent;
    t+=5;hud();
    return {arrow,combo,comboAfter:$("fightCombo").textContent,full,hpDrop:hp0-a.hp,free,immortal}}`);
  console.log("HUD souboj:", JSON.stringify(r));
  expect(r.arrow.mode).toBe("combat");
  expect(r.arrow.hidden, "nepřítel mimo záběr → šipka je vidět").toBe(false);
  // šipka míří na tu stranu obrazovky, kde nepřítel je (nebo by byl, kdyby se kamera otočila)
  expect(Math.sign(r.arrow.angle), "strana šipky = strana nepřítele").toBe(r.arrow.enemyBehindCamera ? -Math.sign(r.arrow.enemyScreenX) : Math.sign(r.arrow.enemyScreenX));
  expect(r.combo).toBe("3× série");
  expect(r.comboAfter, "série po vypršení zmizí").toBe("");
  expect(r.hpDrop, "ukazatel série nepřidává poškození").toBe(30);
  noErrors(errors);
});
