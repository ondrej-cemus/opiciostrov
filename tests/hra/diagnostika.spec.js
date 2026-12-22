// 4.2.4: diagnostický panel F3.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("F3 otevře diagnostiku s vyplněnými hodnotami a kopírováním", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);renderer.setSize(160,90,false);for(let i=0;i<30;i++)tick(prev+1000/144)}");
  await page.keyboard.press("F3");
  await expect(page.locator("#diagnostics")).toBeVisible();
  for (let i = 0; i < 60; i++) await ev("tick(prev+1000/144)");
  const s = await ev("diagnostics.stats()");
  test.info().annotations.push({ type: "diagnostika", description: JSON.stringify(s) });
  expect(s.fps).toBeGreaterThan(100);
  expect(s.fps).toBeLessThan(200);
  expect(s.p95Ms).toBeGreaterThan(0);
  expect(s.p99Ms).toBeGreaterThanOrEqual(s.p95Ms);
  expect(s.drawCalls).toBeGreaterThan(10);
  expect(s.trojuhelniky).toBeGreaterThan(1000);
  expect(s.aktivniNpc).toBeGreaterThan(0);
  expect(s.krokyFyzikyPosledniSnimek).toBeLessThanOrEqual(1);
  expect(s.gpu.length).toBeGreaterThan(2);
  expect(s.akcelerace).toContain("softwarové");
  await page.waitForTimeout(300);
  await expect(page.locator("#diagnostics pre")).toContainText("P95");
  await page.click("#diagnostics .copy");
  await expect(page.locator("#diagnostics .copy")).toHaveText("Zkopírováno ✓");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Opičí ostrov");
  await page.keyboard.press("F3");
  await expect(page.locator("#diagnostics")).toBeHidden();
  await ev("()=>{pause();page('Nastavení')}");
  await page.getByRole("button", { name: "Diagnostika výkonu (F3)" }).click();
  await expect(page.locator("#diagnostics")).toBeVisible();
  // dotykové zařízení: zavřít tlačítkem v panelu i opakovaným tlačítkem v Nastavení, bez F3
  await page.locator("#diagnostics .close").click();
  await expect(page.locator("#diagnostics")).toBeHidden();
  await page.getByRole("button", { name: "Diagnostika výkonu (F3)" }).click();
  await expect(page.locator("#diagnostics")).toBeVisible();
  await page.getByRole("button", { name: "Diagnostika výkonu (F3)" }).click();
  await expect(page.locator("#diagnostics")).toBeHidden();
  noErrors(errors);
});
