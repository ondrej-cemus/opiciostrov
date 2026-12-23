// 4.8.7: dotykové ovládání – velikost a rozmístění tlačítek na telefonu
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

const PORTRAIT = [[360, 640], [390, 844], [412, 915], [360, 740]], LANDSCAPE = [[740, 360], [844, 390], [915, 412]];
const MAIN = ["Akce", "Sběr", "Skok", "Útok"];

test("telefon: hlavní tlačítka jsou velká a dole, vedlejší menší nad nimi, vše je v obraze", async ({ browser }) => {
  const page = await (await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })).newPage();
  const { ev, errors } = await openGame(page);
  await ev('()=>{localStorage.clear();localStorage.setItem("opiceVycvik","1");start(0);tick(prev+20)}');
  const measure = () => page.evaluate(() => {
    const r = (e) => { const b = e.getBoundingClientRect(); return { name: e.textContent.trim(), w: b.width, h: b.height, left: b.left, top: b.top, right: b.right, bottom: b.bottom }; };
    const pad = document.getElementById("pad").getBoundingClientRect();
    return { keys: [...document.querySelectorAll("#keys button")].map(r), bar: [...document.querySelectorAll("#touchBar button")].map(r), pad: Math.round(pad.width), vw: innerWidth, vh: innerHeight };
  });
  const report = [];
  for (const [w, h] of [...PORTRAIT, ...LANDSCAPE]) {
    await page.setViewportSize({ width: w, height: h });
    const m = await measure(), portrait = h > w, label = w + "×" + h;
    const main = m.keys.filter((k) => MAIN.includes(k.name)), rest = m.keys.filter((k) => !MAIN.includes(k.name));
    expect(m.keys.length, label).toBe(10);
    expect(main.length, label).toBe(4);
    report.push(label + " hlavní " + Math.round(main[0].w) + "×" + Math.round(main[0].h) + " vedlejší " + Math.round(rest[0].w) + "×" + Math.round(rest[0].h) + " kruh " + m.pad);
    for (const k of m.keys) {
      expect(k.left, label + " " + k.name).toBeGreaterThanOrEqual(0);
      expect(k.right, label + " " + k.name).toBeLessThanOrEqual(m.vw + 0.5);
      expect(k.bottom, label + " " + k.name).toBeLessThanOrEqual(m.vh + 0.5);
    }
    // hlavní tlačítka: nastojato aspoň 42 px (na běžných telefonech 52), naležato aspoň 36 px
    const minMain = portrait ? (h >= 700 ? 52 : 42) : 36, minRest = portrait ? (h >= 700 ? 40 : 32) : 26;
    for (const k of main) { expect(k.h, label + " " + k.name).toBeGreaterThanOrEqual(minMain - 0.5); expect(k.w, label + " " + k.name).toBeGreaterThanOrEqual(74); }
    for (const k of rest) { expect(k.h, label + " " + k.name).toBeGreaterThanOrEqual(minRest - 0.5); expect(k.w, label + " " + k.name).toBeGreaterThanOrEqual(44); }
    // hlavní mají větší plochu než vedlejší a leží pod nimi (blíž palci); Skok a Útok jsou úplně dole
    expect(Math.min(...main.map((k) => k.w * k.h)), label).toBeGreaterThan(Math.max(...rest.map((k) => k.w * k.h)) * 1.4);
    expect(Math.min(...main.map((k) => k.top)), label).toBeGreaterThanOrEqual(Math.max(...rest.map((k) => k.bottom)) - 0.5);
    const low = main.filter((k) => k.name === "Skok" || k.name === "Útok"), high = main.filter((k) => k.name === "Akce" || k.name === "Sběr");
    expect(Math.min(...low.map((k) => k.top)), label).toBeGreaterThanOrEqual(Math.max(...high.map((k) => k.bottom)) - 0.5);
    // tlačítka se navzájem nepřekrývají
    for (let i = 0; i < m.keys.length; i++) for (let j = i + 1; j < m.keys.length; j++) {
      const a = m.keys[i], b = m.keys[j];
      expect(Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5, label + " " + a.name + "/" + b.name).toBe(false);
    }
    if (portrait && h >= 700) { expect(m.pad, label + " kruh pohybu").toBeGreaterThanOrEqual(118); for (const b of m.bar) expect(b.h, label + " " + b.name).toBeGreaterThanOrEqual(38); }
  }
  console.log("Dotyk:", report.join(" | "));
  // tlačítka dál dělají totéž: Skok skáče, Batoh otevře batoh
  await page.setViewportSize({ width: 390, height: 844 });
  const jumped = await ev(`()=>{P.set(4,height(4,30),30);vy=0;ground=true;nearby();for(let i=0;i<5;i++)tick(prev+16);const b=[...document.querySelectorAll("#keys button")].find(e=>e.textContent==="Skok");b.dispatchEvent(new PointerEvent("pointerdown",{pointerId:1,bubbles:true}));let up=0;for(let i=0;i<12;i++){tick(prev+16);up=Math.max(up,vy)}return up}`).catch((e) => String(e));
  expect(typeof jumped === "number" ? jumped : 0, "Skok: " + jumped).toBeGreaterThan(2);
  noErrors(errors);
});
