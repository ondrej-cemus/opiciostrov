import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("hra se načte a testovací přístup funguje", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  expect(await ev("GAME_VERSION")).toMatch(/^\d+\.\d+\.\d+$/);
  expect(await ev("state")).toBe("menu");
  await ev("()=>{start(2);keys={};quality=3;view=0;tick(prev+16)}");
  expect(await ev("state")).toBe("play");
  noErrors(errors);
});
