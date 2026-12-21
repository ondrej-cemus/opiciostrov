// Kontrola hotových buildů tak, jak je dostane hráč: web (dist/ přes server) a offline soubor (dist-single/ z disku).
// Hra tu běží s normálními snímky prohlížeče, bez testovacího přístupu dovnitř.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const SINGLE = "file://" + path.resolve("dist-single/index.html");
const TARGETS = { web: "/", offline: SINGLE };

const AUDIO_HOOK = `window.__audio=[];const d=BaseAudioContext.prototype.decodeAudioData;
BaseAudioContext.prototype.decodeAudioData=function(buf,ok,no){return d.call(this,buf,b=>{window.__audio.push("ok");ok&&ok(b)},e=>{window.__audio.push("fail");no&&no(e)})};`;

async function open(page, url) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.addInitScript(AUDIO_HOOK);
  await page.goto(url);
  await expect(page.locator("#menu")).toBeVisible({ timeout: 60_000 });
  return errors;
}

for (const [name, url] of Object.entries(TARGETS)) {
  test(name + ": verze, nová hra, pohyb, hudba a uložení", async ({ page }) => {
    const errors = await open(page, url);
    expect(await page.title()).toContain(pkg.version);
    await expect(page.locator("#subtitle")).toContainText(pkg.version);
    await page.locator("#newGame").click();
    await page.getByText("Vyrazit do laguny").click();
    await expect(page.locator("#hud")).toBeVisible();
    await page.mouse.click(400, 250);
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(2500);
    await page.keyboard.up("KeyW");
    await expect.poll(() => page.evaluate("window.__audio"), { timeout: 30_000 }).toContain("ok");
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate("(()=>{try{return JSON.parse(localStorage.opice).gameVersion}catch{return null}})()")).toBe(pkg.version);
    await page.reload();
    await expect(page.locator("#resume")).toBeVisible({ timeout: 60_000 });
    await page.locator("#resume").click();
    await expect(page.locator("#hud")).toBeVisible();
    expect(errors).toEqual([]);
  });

  for (const [file, score] of [["pozice-4.0.json", 400], ["pozice-4.1.1.json", 411]]) {
    test(name + ": import " + file, async ({ page }) => {
      const errors = await open(page, url);
      await page.click("#menu [data-action=library]");
      await page.click("#transfer summary");
      await page.setInputFiles("#loadFile", "tests/saves/" + file);
      await page.click("#accept");
      await expect(page.locator("#hud")).toBeVisible();
      await expect(page.locator("#stats")).toContainText("★ " + score);
      expect(errors).toEqual([]);
    });
  }
}

test("web: hudba se po výpadku sítě sama načte znovu", async ({ page }) => {
  let calls = 0;
  await page.route("**/samples-*.mp3", (route) => (++calls === 1 ? route.fulfill({ status: 503, body: "" }) : route.continue()));
  const errors = await open(page, "/");
  await page.mouse.click(400, 250);
  await expect.poll(() => calls, { timeout: 15_000 }).toBeGreaterThanOrEqual(1);
  await expect.poll(() => page.evaluate("window.__audio"), { timeout: 30_000 }).toContain("ok");
  expect(calls).toBeGreaterThanOrEqual(2);
  expect(errors.filter((e) => !e.includes("503"))).toEqual([]);
});

test("obsah buildů: CNAME jen u webu", async () => {
  expect(fs.readFileSync("dist/CNAME", "utf8").trim()).toBe("opiciostrov.cz");
  expect(fs.existsSync("dist-single/CNAME")).toBe(false);
  expect(fs.readdirSync("dist-single")).toEqual(["index.html"]);
});
