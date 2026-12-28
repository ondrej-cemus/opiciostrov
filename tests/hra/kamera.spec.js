// 4.2.3: zoom kolečkem ve všech pohledech, při míření, Home, C, K, uložení, popisek,
// otočení kamery po pauze a po zachycení kurzoru, fotorežim, kamera nad terénem v krajních polohách.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

async function playing(page) {
  const g = await openGame(page);
  await g.ev("()=>{localStorage.clear();start(2);renderer.setSize(200,120,false);view=0;pitch=views[0][2];zoom=1;firstFov=76;aimFov=43;aim=false;tick(prev+16)}");
  await page.mouse.move(400, 300);
  return g;
}
const wheel = async (page, n, dy) => { for (let i = 0; i < n; i++) await page.mouse.wheel(0, dy); };

test("kolečko přibližuje a oddaluje ve všech pěti pohledech v rozsazích", async ({ page }) => {
  const { ev, errors } = await playing(page);
  const out = [];
  for (let v = 0; v < 5; v++) {
    await ev("v=>{view=v;first=v===1;pitch=views[v][2];zoom=1;firstFov=76;tick(prev+16)}", v);
    const before = await ev("first?firstFov:zoom");
    await wheel(page, 3, -100);
    const closer = await ev("first?firstFov:zoom");
    const note = await ev('$("toast").textContent');
    await wheel(page, 6, 100);
    const farther = await ev("first?firstFov:zoom");
    await wheel(page, 60, -100);
    const min = await ev("first?firstFov:zoom");
    await wheel(page, 80, 100);
    const max = await ev("first?firstFov:zoom");
    out.push({ v, before, closer, farther, min, max, note });
    expect(closer, "pohled " + v + ": kolečko nahoru přibližuje").toBeLessThan(before);
    expect(farther, "pohled " + v + ": kolečko dolů oddaluje").toBeGreaterThan(before);
    expect(note).toContain(await ev("views[" + v + "][0]"));
    expect(note).toContain("×");
    if (v === 1) { expect(min).toBe(35); expect(max).toBe(95); }
    else { expect(min).toBeCloseTo(0.4, 6); expect(max).toBeCloseTo(2.4, 6); }
  }
  test.info().annotations.push({ type: "zoom", description: JSON.stringify(out) });
  // zoom se do kamery promítne plynule: vzdálenost i zorné pole se k cíli přibližují po snímcích
  const smooth = await ev(`()=>{view=0;first=false;zoom=1;pitch=.45;P.set(0,height(0,60),60);yaw=0;nearby();camera(true);const d0=camLength;zoom=2;const steps=[];for(let i=0;i<40;i++){tick(prev+16);steps.push(camLength)}
   view=1;first=true;firstFov=40;const f=[];for(let i=0;i<40;i++){tick(prev+16);f.push(cam.fov)}
   let monotonic=steps.every((x,i)=>!i||x>=steps[i-1]-1e-9);
   return {d0,first:steps[0],last:steps[39],monotonic,fov0:f[0],fovLast:f[39]}}`);
  test.info().annotations.push({ type: "plynulost zoomu", description: JSON.stringify(smooth) });
  expect(smooth.monotonic, "vzdálenost roste plynule bez skoků zpět").toBe(true);
  expect(smooth.first, "první snímek ještě není u cíle").toBeLessThan(smooth.last);
  expect(smooth.last).toBeGreaterThan(smooth.d0 * 1.5);
  expect(smooth.fov0).toBeGreaterThan(smooth.fovLast);
  expect(smooth.fovLast).toBeLessThan(42);
  noErrors(errors);
});

test("samostatný zoom při míření, Home vrátí výchozí, nastavení přežije obnovení stránky", async ({ page }) => {
  const { ev, errors } = await playing(page);
  await ev("()=>{view=0;first=false;aim=true}");
  await wheel(page, 4, -100);
  const [aimFov, zoomDuringAim] = await ev("[aimFov,zoom]");
  expect(aimFov).toBeLessThan(43);
  expect(zoomDuringAim, "míření nemění běžný zoom").toBe(1);
  expect(await ev('$("toast").textContent')).toContain("Míření");
  await ev("aim=false");
  await wheel(page, 5, 100);
  await ev("()=>{view=1;first=true}");
  await wheel(page, 5, -100);
  const saved = await ev("[zoom,firstFov,aimFov]");
  await page.reload();
  await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100 });
  expect(await ev("[zoom,firstFov,aimFov]"), "po obnovení stránky").toEqual(saved);
  await ev("()=>{start(2);tick(prev+16)}");
  await page.keyboard.press("Home");
  expect(await ev("[zoom,firstFov,aimFov]")).toEqual([1, 76, 43]);
  noErrors(errors);
});

test("C přepíná pohledy, K otevře nastavení", async ({ page }) => {
  const { ev, errors } = await playing(page);
  const seen = [];
  for (let i = 0; i < 5; i++) { await page.keyboard.press("c"); seen.push(await ev("view")); }
  expect(seen, "5.6.1: pohled z očí (1) je v pořadí až poslední").toEqual([2, 3, 4, 1, 0]);
  await page.keyboard.press("k");
  await expect(page.locator("#panel")).toBeVisible();
  await expect(page.locator('#panel [data-setting="firstFov"]')).toBeVisible();
  await expect(page.locator('#panel [data-setting="zoomFactor"]')).toHaveAttribute("max", "2.4");
  noErrors(errors);
});

test("po pauze a po zachycení kurzoru se kamera sama neotočí", async ({ page }) => {
  const { ev, errors } = await playing(page);
  const y0 = await ev("yaw");
  await page.keyboard.press("Escape");
  await page.locator(".resumePlay").click();
  await ev("tick(prev+16)");
  expect(await ev("yaw"), "návrat z pauzy").toBe(y0);
  const move = (mx) => page.evaluate((x) => window.dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse", movementX: x, movementY: 0 })), mx);
  await ev("lockGained()");
  await move(900);
  expect(await ev("yaw"), "první pohyb po zachycení kurzoru se zahodí").toBe(y0);
  await move(600);
  expect(await ev("yaw"), "nesmyslný skok se zahodí").toBe(y0);
  await move(40);
  const y1 = await ev("yaw");
  expect(y1).toBeCloseTo(y0 - 40 * 0.0036 * (await ev("sensitivity")), 6);
  await ev("hadLock=false");
  noErrors(errors);
});

test("kamera zůstává nad terénem a mimo stěny ve všech pohledech i v krajním zoomu", async ({ page }) => {
  const { ev, errors } = await playing(page);
  const r = await ev(`()=>{let n=0;
   for(const z of [.4,1,2.4])for(const fov of [35,95])for(let v=0;v<5;v++){
     zoom=z;firstFov=fov;view=v;pitch=views[v][2];
     for(const [x,zz] of [[7,40],[7,22],[0,11],[27,22],[-4,13]])for(let j=0;j<8;j++){
       yaw=j*PI/4;P.set(x,height(x,zz),zz);nearby();fitUnderRoof();camera(true);
       if(!Number.isFinite(cam.position.y)||cam.position.y<cameraFloor(cam.position.x,cam.position.z)+.17)throw Error("kamera pod terénem "+[v,z,x,zz,j]);
       n++;
     }
   }
   zoom=1;firstFov=76;return n}`);
  expect(r).toBe(3 * 2 * 5 * 5 * 8);
  noErrors(errors);
});

test("fotorežim: kolečko mění jen fotokameru, ne herní zoom", async ({ page }) => {
  const { ev, errors } = await playing(page);
  await page.keyboard.press("Escape");
  await page.click("[data-action=startPhoto]");
  const before = await ev("[photo.zoom,zoom]");
  await page.mouse.move(400, 300);
  await wheel(page, 3, 100);
  const after = await ev("[photo.zoom,zoom]");
  expect(after[0]).toBeGreaterThan(before[0]);
  expect(after[1]).toBe(before[1]);
  await page.keyboard.press("Escape");
  noErrors(errors);
});
