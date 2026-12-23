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
  await page.goto(grafika ? "/?grafika=" + grafika : "/");
  await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100 });
  await expect(page.locator("#menu")).toBeVisible();
  const ev = (source, arg = null) => page.evaluate(([s, a]) => window.__inspect(s, a), [source, arg]);
  const check = async (source) => expect(await ev(source), source).toBeTruthy();
  return { ev, check, errors };
}

export function noErrors(errors) {
  expect(errors, "chyby JavaScriptu na stránce").toEqual([]);
}
