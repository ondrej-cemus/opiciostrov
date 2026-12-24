// 4.8.5: nastavení ve skupinách, volby HUD a rozšířený režim focení
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { PHOTO, clampFov, stepFov, panDelta } from "../../src/photo.js";

test("focení: ohnisko drží meze a posun tažením je kolmý na směr pohledu", () => {
  expect(clampFov(5)).toBe(PHOTO.fovMin);
  expect(clampFov(500)).toBe(PHOTO.fovMax);
  expect(clampFov(NaN)).toBe(PHOTO.fovDefault);
  expect(stepFov(52, 1)).toBe(58);
  expect(stepFov(52, -1)).toBe(46);
  expect(stepFov(PHOTO.fovMax, 1)).toBe(PHOTO.fovMax);
  expect(stepFov(PHOTO.fovMin, -1)).toBe(PHOTO.fovMin);
  for (const [yaw, pitch] of [[0, 0], [1.1, 0.4], [-2.3, 1.2], [3, -0.9]]) {
    const dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    for (const [dx, dy] of [[40, 0], [0, 40], [-25, 13]]) {
      const m = panDelta(yaw, pitch, dx, dy, 10);
      expect(Math.abs(m.x * dir[0] + m.y * dir[1] + m.z * dir[2]), "posun nemění vzdálenost od kamery").toBeLessThan(1e-9);
    }
    expect(panDelta(yaw, pitch, 40, 0, 10).y, "vodorovné tažení nemění výšku").toBeCloseTo(0, 12);
  }
  // obraz jede s prstem: při yaw 0 je „vpravo“ +x, tažení doprava posune cíl doleva (−x); tažení dolů zvedne cíl
  expect(panDelta(0, 0, 50, 0, 10).x).toBeLessThan(0);
  expect(panDelta(0, 0, 0, 50, 10).y).toBeGreaterThan(0);
  const near = panDelta(0.3, 0.2, 30, 10, 5), far = panDelta(0.3, 0.2, 30, 10, 20);
  expect(far.x / near.x).toBeCloseTo(4, 9);
});

test("nastavení: čtyři skupiny, hodnoty u posuvníků, volby HUD se projeví a přežijí nové načtení", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16);pause();page('Nastavení')}");
  await expect(page.locator("#panel .setGroup h3")).toHaveText(["Hra", "Kamera", "Zvuk", "Grafika"]);
  await expect(page.locator("#panel .setNav button")).toHaveText(["Hra", "Kamera", "Zvuk", "Grafika"]);
  // posuvník ukazuje hodnotu a mění ji při tažení
  await expect(page.locator("#firstFovNumber")).toHaveText("76°");
  await page.locator('#panel [data-setting="firstFov"]').fill("88");
  await expect(page.locator("#firstFovNumber")).toHaveText("88°");
  await expect(page.locator("#lookSpeedNumber")).toHaveText("1,00×");
  expect(await ev("firstFov")).toBe(88);
  // výchozí vzdálenost a zorné pole
  await page.click('#panel [data-action="resetZoomSetting"]');
  await expect(page.locator("#firstFovNumber")).toHaveText("76°");
  // změna volby dole na stránce nevrátí hráče nahoru
  const [before, after] = await ev("()=>{$('panel').scrollTop=180;const a=$('panel').scrollTop;actions.get('graphics')(0);return [a,$('panel').scrollTop]}");
  expect(before, "stránka nastavení se dá posouvat").toBeGreaterThan(50);
  expect(Math.abs(after - before), "stránka neskočila nahoru").toBeLessThan(2);
  // přepnutí pohledu se v Nastavení hned zaškrtne
  await page.locator('#panel [data-action="chooseView:2"]').click({ force: true });
  await expect(page.locator('#panel [data-action="chooseView:2"]')).toContainText("✓");
  // volby HUD: vypnu všechny tři
  for (const i of [0, 1, 2]) await page.locator('#panel [data-action="hudOption:' + i + '"]').click({ force: true });
  await expect(page.locator('#panel [data-action="hudOption:1"]')).toContainText("vypnuto");
  const off = await ev(`async()=>{
    renderer.render=()=>{}; // kreslení se tu nevyhodnocuje (viz hud.spec.js)
    const N=await import("/src/navigation.js");play();P.set(10,height(10,20),20);vy=0;ground=true;nearby();
    const g=navGoal();yaw=-N.bearingTo(P.x,P.z,g.x,g.z);camera(true);cam.updateMatrixWorld();waypointMark();
    p.hp=health[l];p.st=100;for(let i=0;i<360;i++)tick(prev+16);
    return {waypoint:$("waypoint").hidden,compass:getComputedStyle($("compass")).display,calm:$("hud").classList.contains("calm"),stored:[localStorage.getItem("hudWaypoint"),localStorage.getItem("hudCompass"),localStorage.getItem("hudCalm")]}}`);
  expect(off).toEqual({ waypoint: true, compass: "none", calm: false, stored: ["0", "0", "0"] });
  // nové načtení: čekám na hru samotnou (ne na událost load, která je na pomalém CI stroji nespolehlivá)
  await page.reload({ waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100, timeout: 120000 });
  const again = await page.evaluate(() => window.__inspect("()=>({...hudOpts,noCompass:$('hud').classList.contains('noCompass')})"));
  expect(again).toEqual({ waypoint: false, compass: false, calm: false, noCompass: true });
  noErrors(errors);
});

test("režim focení: ohnisko, posun tažením, skrytí opice a mřížka; po odchodu je vše zpět", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16);pause();startPhoto();tick(prev+16)}");
  await expect(page.locator("#picFov")).toHaveText("Ohnisko 52°");
  await page.click("#picTele");
  await page.click("#picTele");
  await expect(page.locator("#picFov")).toHaveText("Ohnisko 40°");
  await ev("()=>tick(prev+16)");
  expect(await ev("cam.fov")).toBe(40);
  // skrytí opice
  await page.click("#picMonkey");
  await expect(page.locator("#picMonkey")).toHaveText("Opice: skrytá");
  await ev("()=>tick(prev+16)");
  expect(await ev("player.visible")).toBe(false);
  // tažení: nejdřív otáčí, po přepnutí posouvá cíl a neotáčí
  const box = await page.locator("#studio").boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height * 0.42;
  const drag = async () => { await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 80, cy, { steps: 4 }); await page.mouse.up(); };
  const read = () => ev("()=>({yaw:photo.yaw,x:photoTarget.x,z:photoTarget.z,y:photoTarget.y})");
  const a = await read(); await drag(); const b = await read();
  expect(b.yaw).not.toBeCloseTo(a.yaw, 3);
  expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(1e-6);
  await page.click("#picDrag");
  await expect(page.locator("#picDrag")).toHaveText("Tažení: posouvá");
  await drag(); const c = await read();
  expect(c.yaw).toBeCloseTo(b.yaw, 9);
  expect(Math.hypot(c.x - b.x, c.z - b.z)).toBeGreaterThan(0.3);
  expect(c.y).toBeCloseTo(b.y, 6);
  // výška tlačítkem (držení)
  await page.locator("#picUp").dispatchEvent("pointerdown", { pointerId: 7 });
  await ev("()=>{for(let i=0;i<20;i++)tick(prev+16)}");
  await page.locator("#picUp").dispatchEvent("pointerup", { pointerId: 7 });
  const d = await read();
  expect(d.y).toBeGreaterThan(c.y + 0.5);
  await ev("()=>{for(let i=0;i<10;i++)tick(prev+16)}");
  expect((await read()).y, "po puštění tlačítka kamera nestoupá").toBeCloseTo(d.y, 6);
  // mřížka je jen na obrazovce, snímek ji neobsahuje (kreslí ji CSS panelu, ne plátno)
  await page.click("#picGrid");
  expect(await ev("$('studio').classList.contains('grid')")).toBe(true);
  // odchod: opice je zpět, kamera hry má zase své zorné pole
  await page.click("#leavePic");
  const out = await ev("()=>{play();for(let i=0;i<5;i++)tick(prev+16);return {photo:photo===null,visible:player.visible,fov:cam.fov,studio:!!$('studio')}}");
  expect(out.photo).toBe(true);
  expect(out.visible).toBe(true);
  expect(out.studio).toBe(false);
  expect(out.fov, "herní kamera nepřevzala ohnisko z focení").not.toBe(40);
  noErrors(errors);
});
