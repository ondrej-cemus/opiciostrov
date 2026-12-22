import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("hra se načte a testovací přístup funguje", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  expect(await ev("GAME_VERSION")).toMatch(/^\d+\.\d+\.\d+$/);
  expect(await ev("state")).toBe("menu");
  // 4.2.4: hlavní nabídka musí běžet i bez hráče (regrese: interpolace sahala na neexistujícího hráče)
  await ev("()=>{for(let i=0;i<30;i++)tick(prev+1000/144)}");
  await ev("()=>{start(2);keys={};quality=3;view=0;tick(prev+16)}");
  expect(await ev("state")).toBe("play");
  noErrors(errors);
});
