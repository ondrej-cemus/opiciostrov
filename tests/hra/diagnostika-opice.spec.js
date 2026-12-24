// 5.0.1: řádek „Opice“ v diagnostice – aby při hlášení „zmizela opice“ bylo vidět, v jakém stavu postava je
import { test, expect } from "@playwright/test";
import { openGame } from "../helpers.js";
import { heroLabel } from "../../src/hud-mode.js";

const base = { visible: true, inScene: true, drawn: true, meshes: 14, shown: 14, view: "Za zády", arm: 6.16, hideBelow: 1.8, above: 0, mode: "", scale: 1.215, finite: true, bad: "" };

test("popis stavu opice: běžný stav, skrytá, nevykreslená a neplatné hodnoty", () => {
  expect(heroLabel(base)).toBe("viditelná ano · ve scéně ano · vykreslena ano · díly 14/14 · pohled Za zády · rameno 6,16 m (skrytí pod 1,80) · nad terénem 0,00 m · režim chůze · měřítko 1,22 · hodnoty platné");
  expect(heroLabel({ ...base, visible: false, shown: 0, drawn: false })).toContain("viditelná NE · ve scéně ano · vykreslena NE · díly 0/14");
  expect(heroLabel({ ...base, inScene: false })).toContain("ve scéně NE");
  expect(heroLabel({ ...base, finite: false, bad: "tělo" })).toContain("hodnoty NEPLATNÉ (tělo)");
  expect(heroLabel({ ...base, arm: NaN, above: NaN })).toContain("rameno NEPLATNÉ m");
  expect(heroLabel({ ...base, mode: "climb" })).toContain("režim climb");
});

test("diagnostika ve hře ukazuje skutečný stav opice: za zády, vlastní oči, neplatná hodnota", async ({ page }) => {
  const { ev } = await openGame(page);
  const line = () => ev(`()=>diagnostics.text().split("\\n").find(r=>r.startsWith("Opice: "))||""`);
  expect(await ev(`()=>diagnostics.text().includes("Opice: ")`)).toBe(false); // v nabídce hráč není
  await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<12;i++)tick(prev+16)}`);
  const normal = await line();
  expect(normal).toContain("viditelná ano · ve scéně ano · vykreslena ano");
  expect(normal).toContain("pohled Za zády");
  expect(normal).toContain("hodnoty platné");
  const parts = normal.match(/díly (\d+)\/(\d+)/);
  expect(+parts[1]).toBeGreaterThan(5);
  expect(parts[1]).toBe(parts[2]);
  expect(await ev(`()=>diagnostics.text().split("\\n")[0]`)).toBe("Opičí ostrov " + (await ev(`()=>GAME_VERSION`)) + " – diagnostika");
  // vlastní oči: opice je schovaná záměrně a řádek to říká
  await ev(`()=>{chooseView(1);for(let i=0;i<60;i++)tick(prev+16)}`);
  const eyes = await line();
  expect(eyes).toContain("viditelná NE");
  expect(eyes).toContain("vykreslena NE");
  expect(eyes).toContain("pohled Vlastní oči");
  expect(eyes).toMatch(/díly 0\/\d+/);
  // neplatná hodnota v těle: opice je „viditelná“, ale nekreslí se – přesně případ, který má řádek odhalit
  await ev(`()=>{chooseView(0);for(let i=0;i<60;i++)tick(prev+16)}`);
  expect(await line()).toContain("vykreslena ano");
  await ev(`()=>{player.body.scale.x=NaN}`);
  const broken = await line();
  expect(broken).toContain("viditelná ano");
  expect(broken).toContain("hodnoty NEPLATNÉ (tělo)");
  await ev(`()=>{player.body.scale.x=1}`);
});
