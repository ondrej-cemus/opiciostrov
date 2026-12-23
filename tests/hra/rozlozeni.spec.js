// Převzato z layouts.py: prvky HUDu se na 25 velikostech obrazovky (dotyk i myš) nepřekrývají a nevyčnívají.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

const SIZES = [[320,568],[360,640],[390,844],[412,915],[540,720],[600,1024],[768,1024],[820,1180],[1024,768],[1280,720],[1920,1080],[3440,1440],[568,320],[640,360],[667,375],[740,360],[844,390],[915,412],[800,500],[1024,512],[680,530],[480,800],[360,740],[320,480],[480,320]];

for (const touch of [true, false]) {
  test("HUD bez překryvů – " + (touch ? "dotyk" : "myš a klávesnice"), async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: touch, viewport: { width: 960, height: 620 } });
    const page = await context.newPage();
    const { ev, errors } = await openGame(page);
    await page.locator("#newGame").click();
    await page.locator("#depart").click();
    await ev('()=>{tick(prev+20);$("mouseNote").hidden=true;$("hint").textContent="E • šplhat";$("toast").textContent="Druhá pečeť v laguně · Nad poslední pečetí hledej masku."}');
    const problems = [];
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      const overlap = await page.evaluate(() => {
        const a = [...document.querySelectorAll("#stats,#items,#meters,#route,#nav,#compass,#coach,#objective,#radar,#quickGuide,#touchBar,#keys,#pad,#toast,#hint,#mouseNote")].map((e) => [e.id, e.getBoundingClientRect()]).filter((o) => o[1].width), errors = [];
        a.forEach(([id, r], j) => {
          if (r.left < -0.2 || r.right > innerWidth + 0.2 || r.top < -0.2 || r.bottom > innerHeight + 0.2) errors.push(id + " clipped");
          for (const [key, b] of a.slice(j + 1)) if (Math.min(b.right, r.right) - Math.max(b.left, r.left) > 0.2 && Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 0.2) errors.push(id + " " + key);
        });
        return errors;
      });
      if (overlap.length) problems.push(w + "×" + h + ": " + overlap.join(", "));
    }
    test.info().annotations.push({ type: "překryvy", description: problems.join(" | ") || "žádné" });
    expect(problems).toEqual([]);
    noErrors(errors);
    await context.close();
  });
}
