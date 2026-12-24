// Společné pomocníky pro herní testy (převzaté z původního common.py ve větvi codex-zdroje).
import { expect } from "@playwright/test";

// Otevře hru na vývojovém serveru s ručním krokováním snímků:
// hra kreslí jen při zavolání window.tick(čas), takže testy jsou deterministické.
// grafika: úroveň vynucená adresou. Výchozí „high“ = vzhled, na který jsou psané starší testy
// (v CI běží softwarové kreslení, kde by režim Automaticky zvolil Nízkou).
export async function openGame(page, { init = "", manualFrames = true, grafika = "high" } = {}) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    (manualFrames ? "window.raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.tick=f;" : "") +
      'Element.prototype.requestPointerLock=()=>Promise.reject(Error("test"));' +
      init,
  );
  // Od 4.9.0: čeká se na hru samotnou (window.__inspect), ne na událost „load“. Ta se na vytíženém stroji občas
  // zpozdila přes 60 s, i když hra dávno běžela; skutečně zaseknutou hru odhalí čekání na __inspect níže.
  const t0 = Date.now();
  await page.goto(grafika ? "/?grafika=" + grafika : "/", { waitUntil: "domcontentloaded", timeout: 120000 });
  const t1 = Date.now();
  await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100, timeout: 120000 });
  if (Date.now() - t0 > 20000) console.log("POZOR: pomalé otevření hry – navigace " + (t1 - t0) + " ms, start hry " + (Date.now() - t1) + " ms");
  const state = await page.evaluate(() => document.readyState);
  if (state !== "complete") console.log("POZOR: hra běží, ale stránka ještě nedokončila načítání (readyState " + state + ")");
  await expect(page.locator("#menu")).toBeVisible();
  const ev = (source, arg = null) => page.evaluate(([s, a]) => window.__inspect(s, a), [source, arg]);
  const check = async (source) => expect(await ev(source), source).toBeTruthy();
  return { ev, check, errors };
}

export function noErrors(errors) {
  expect(errors, "chyby JavaScriptu na stránce").toEqual([]);
}
