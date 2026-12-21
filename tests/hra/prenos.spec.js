// Převzato z transfer.py: import pozice 4.1.1 přes nabídku, návod, výzvy a klobouk po obnovení.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("import pozice 4.1.1 přes nabídku a obnovení výzev", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { ev, check, errors } = await openGame(page);
  await page.click("#menu [data-action=library]");
  await page.click("#transfer summary");
  await page.setInputFiles("#loadFile", "tests/saves/pozice-4.1.1.json");
  await page.click("#accept");
  await page.waitForFunction(() => document.querySelector("#hud").hidden == false, null, { polling: 100 });
  await check("p.score===411&&p.side.track===-1");
  await ev("openGuide()");
  for (const name of ["Výzvy", "Souboje", "Focení", "Ukládání"]) {
    await page.locator(".guideTopics").getByText(name, { exact: true }).click();
    await expect(page.locator("#guidePage h3").first()).toBeVisible();
  }
  await page.click("#guideBack");
  await ev("()=>{p.side.best=[11.6,15.2];p.side.hat=1;p.side.track=1;p.side.gate=2;p.side.left=12.4;p.side.mail=1;p.side.seconds=50;localStorage.opice=snapshot();start(1);pause();library()}");
  await check("p.side.gate===2&&p.side.hat===1&&p.side.seconds===50&&player.headwear.parent===player.head");
  expect(await page.locator("#panel").innerText()).not.toContain("JSON");
  const [a, b] = await ev('[$("library").scrollWidth-$("library").clientWidth,$("panel").scrollWidth-$("panel").clientWidth]');
  expect(a).toBeLessThanOrEqual(1);
  expect(b).toBeLessThanOrEqual(1);
  noErrors(errors);
});
