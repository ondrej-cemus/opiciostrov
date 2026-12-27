// 5.5.4: celá obrazovka na telefonu – tlačítko, automaticky při startu dotykem, návod pro iPhone, ikona na plochu.
import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { openGame, noErrors } from "../helpers.js";
import { fullscreenPlan } from "../../src/hud-mode.js";

test("rozhodnutí: zapnout, vypnout, už běží, nebo návod na plochu; soubory pro ikonu na ploše jsou v pořádku", () => {
  expect(fullscreenPlan({ supported: true, active: false, standalone: false })).toBe("enter");
  expect(fullscreenPlan({ supported: true, active: true, standalone: false })).toBe("exit");
  expect(fullscreenPlan({ supported: false, active: false, standalone: false }), "iPhone v Safari").toBe("homescreen");
  expect(fullscreenPlan({ supported: false, active: false, standalone: true }), "iPhone z ikony na ploše").toBe("already");
  expect(fullscreenPlan({ supported: true, active: false, standalone: true })).toBe("already");
  const root = new URL("../../", import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL("public/manifest.webmanifest", root), "utf8"));
  expect(manifest.display).toBe("fullscreen");
  expect(manifest.start_url).toBe("./");
  for (const icon of manifest.icons) expect(existsSync(new URL("public/" + icon.src, root)), icon.src).toBe(true);
  const html = readFileSync(new URL("index.html", root), "utf8");
  expect(html).toContain('rel="manifest" href="manifest.webmanifest"');
  expect(html).toContain('rel="apple-touch-icon" href="ikona-180.png"');
  expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
  expect(existsSync(new URL("public/ikona-180.png", root))).toBe(true);
});

test("telefon: HRÁT přepne na celou obrazovku, tlačítko v pauze ji ukončí a hra si volbu pamatuje", async ({ browser }) => {
  const page = await (await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 402, height: 714 }, baseURL: "http://127.0.0.1:5199/" })).newPage();
  const { ev, errors } = await openGame(page, { grafika: "" });
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1')}"); // bez uložené pozice HRÁT rovnou spustí hru
  const home = page.locator("#fullscreenHome");
  await expect(home).toBeVisible();
  await expect(home).toHaveText("CELÁ OBRAZOVKA");
  expect(await ev("()=>fullscreen.state().supported")).toBe(true);
  expect(await ev("()=>fullscreen.state().active")).toBe(false);
  // dotyk na HRÁT: hra požádá o celou obrazovku
  await page.locator("#newGame").click();
  await expect.poll(() => ev("()=>fullscreen.state().active"), { message: "HRÁT přepne na celou obrazovku" }).toBe(true);
  await expect(home).toHaveText("UKONČIT CELOU OBRAZOVKU");
  // tlačítko v pauze ji ukončí a volbu si hra pamatuje
  await ev("()=>{start(0);for(let i=0;i<10;i++)tick(prev+16.7);if(cinema)endFilm();if(state!=='play')play();page('Pauza')}");
  const button = page.locator('#panel [data-action="fullscreen"]');
  await expect(button).toHaveText("Ukončit celou obrazovku");
  await button.click();
  await expect.poll(() => ev("()=>fullscreen.state().active")).toBe(false);
  expect(await ev("()=>readStored('opiceCelaObrazovka')"), "vypnutí se uloží").toBe("0");
  await expect(button).toHaveText("Celá obrazovka");
  // s vypnutou volbou se při startu sama nezapne
  await ev("()=>fullscreen.auto()");
  expect(await ev("()=>fullscreen.state().active")).toBe(false);
  await button.click();
  await expect.poll(() => ev("()=>fullscreen.state().active")).toBe(true);
  expect(await ev("()=>readStored('opiceCelaObrazovka')"), "zapnutí se uloží").toBe("1");
  noErrors(errors);
});

test("iPhone: tlačítko ukáže návod Přidat na plochu; z ikony na ploše hlásí, že už běží přes celou obrazovku", async ({ browser }) => {
  const ctx = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 402, height: 714 }, baseURL: "http://127.0.0.1:5199/",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1" });
  const page = await ctx.newPage();
  const { ev, errors } = await openGame(page, { grafika: "" });
  const r = JSON.parse(await ev(`()=>{localStorage.setItem('opiceVycvik','1');const out={};out.state=fullscreen.state();
    start(0);for(let i=0;i<10;i++)tick(prev+16.7);fullscreen.auto();pause();
    out.plan=fullscreen.toggle();out.title=$("panel").getAttribute("aria-label");out.text=$("extra").textContent;play();
    Object.defineProperty(navigator,'standalone',{configurable:true,get:()=>true});
    out.plan2=fullscreen.toggle();for(let i=0;i<3;i++)tick(prev+16.7);out.toast=$("toast").innerText;
    return JSON.stringify(out)}`));
  expect(r.state.supported, "iPhone celou obrazovku pro stránku neumí").toBe(false);
  expect(r.plan).toBe("homescreen");
  expect(r.text).toContain("Přidat na plochu");
  expect(r.text).toContain("Sdílet");
  expect(r.plan2).toBe("already");
  expect(r.toast).toContain("už běží přes celou obrazovku");
  noErrors(errors);
});
