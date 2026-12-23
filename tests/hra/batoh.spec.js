// 4.8.4: batoh a přehled uložených her
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { ITEMS, bagCards, playTime, ageText, newestIndex, levelFor } from "../../src/inventory.js";

test("batoh: karty odpovídají obsahu, prázdný předmět je označený, poškozená data neshodí výpis", () => {
  const cards = bagCards([0, 12, 0, 3, 1], 3);
  expect(cards.map((c) => c.name)).toEqual(["Pěst", "Kamínek", "Slupka", "Kokos", "Banán"]);
  expect(cards.map((c) => c.count)).toEqual([null, 12, 0, 3, 1]);
  expect(cards.map((c) => c.empty)).toEqual([false, false, true, false, false]);
  expect(cards.map((c) => c.selected)).toEqual([false, false, false, true, false]);
  expect(cards.map((c) => c.key)).toEqual(["1", "2", "3", "4", "5"]);
  expect(bagCards(undefined, 0).map((c) => c.count)).toEqual([null, 0, 0, 0, 0]);
  expect(bagCards([0, -4, "x", 2.9, NaN], 0).map((c) => c.count)).toEqual([null, 0, 0, 2, 0]);
  for (const item of ITEMS) { expect(item.use.length).toBeGreaterThan(10); expect(item.source.length).toBeGreaterThan(5); }
});

test("čas a stáří uložené hry česky; nejnovější pozice; stupeň z banánů", () => {
  expect(playTime(0)).toBe("0 min");
  expect(playTime(42 * 60 + 59)).toBe("42 min");
  expect(playTime(3900)).toBe("1 h 05 min");
  expect(playTime(-5)).toBe("0 min");
  expect(playTime("x")).toBe("0 min");
  const now = Date.UTC(2026, 11, 23, 12), min = 60000, h = 60 * min, d = 24 * h;
  expect(ageText(now - 30000, now)).toBe("právě teď");
  expect(ageText(now - 5 * min, now)).toBe("před 5 min");
  expect(ageText(now - 3 * h, now)).toBe("před 3 h");
  expect(ageText(now - 26 * h, now)).toBe("včera");
  expect(ageText(now - 9 * d, now)).toBe("před 9 dny");
  expect(ageText(now - 70 * d, now)).toBe("před 2 měs.");
  expect(ageText(now - 500 * d, now)).toBe("před více než rokem");
  expect(ageText(0, now)).toBe("");
  expect(ageText(undefined, now)).toBe("");
  expect(ageText(now + h, now), "datum z budoucnosti (posunuté hodiny)").toBe("");
  expect(newestIndex([5, undefined, 9, NaN, 7])).toBe(2);
  expect(newestIndex([undefined, null, 0])).toBe(-1);
  const levels = [0, 20, 50, 100, 200, 350, 500, 750, 1000, 2000];
  expect([0, 19, 20, 199, 2000, 99999].map((b) => levelFor(b, levels))).toEqual([0, 0, 1, 3, 9, 9]);
});

test("ve hře: batoh ukazuje skutečné počty, výběr předmětu funguje jako dřív, popisy odpovídají hře", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const before = await ev(`()=>{p.bag[1]=7;p.bag[2]=0;p.bag[3]=2;p.bag[4]=1;p.slot=0;page("Inventář");
    return [...document.querySelectorAll("#bag .item")].map(b=>({name:b.querySelector("b").textContent,count:b.querySelector(".n").textContent,empty:b.classList.contains("empty"),pressed:b.getAttribute("aria-pressed"),w:b.offsetWidth>0}))}`);
  expect(before.map((b) => b.name)).toEqual(["Pěst", "Kamínek", "Slupka", "Kokos", "Banán"]);
  expect(before.map((b) => b.count)).toEqual(["", "× 7", "× 0", "× 2", "× 1"]);
  expect(before.map((b) => b.empty)).toEqual([false, false, true, false, false]);
  expect(before.map((b) => b.pressed)).toEqual(["true", "false", "false", "false", "false"]);
  await page.click('#bag .item:has-text("Kokos")');
  const picked = await ev("()=>({slot:p.slot,state,panel:$('panel').hidden})");
  expect(picked).toEqual({ slot: 3, state: "play", panel: true });
  // popisy tvrdí jen to, co hra opravdu dělá: slupka = strach šelmy, kokos = omráčení 3,2 s, banán = +1 banán a zdraví
  const banana = await ev(`()=>{p.hp=health[l]-10;const b0=p.b,hp0=p.hp;p.slot=4;p.bag[4]=1;cool=0;use();return {b:p.b-b0,hp:p.hp-hp0,left:p.bag[4]}}`);
  expect(banana, "banán: +1 k evoluci a trochu zdraví").toEqual({ b: 1, hp: 3, left: 0 });
  noErrors(errors);
});

test("ve hře: karty uložených her ukazují stáří, formu a nejnovější pozici; přejmenování zůstává", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  await ev("()=>{p.b=60;p.time=3900;evolve();pause();library()}");
  await page.click('[data-action="storeBackup:1"]');
  if (await page.locator("#accept").count()) await page.click("#accept");
  // karta #save1 existuje i pro prázdné místo – čekám až na skutečně uloženou zálohu
  await expect.poll(() => ev("()=>!!inspectSlot(saveKeys[1]).data"), { timeout: 10000 }).toBe(true);
  // záloze ručně posunu čas uložení o 3 dny zpět (jen v datech testu), aby se lišila od automatické pozice
  const aged = await ev(`()=>{const d=inspectSlot(saveKeys[1]).data;if(!d)return false;return !writeStored(saveKeys[1],checkedSave({...d,savedAt:Date.now()-3*86400000}))}`);
  expect(aged).toBe(true);
  const cards = await ev(`()=>{library();return {auto:$("save0").textContent,backup:$("save1").textContent,newest:[...document.querySelectorAll("#library .newest")].map(e=>e.closest("article").id),rename:!!document.querySelector('#save1 [data-action="renameBackup:1"]')}}`);
  console.log("Uložené hry:", JSON.stringify(cards));
  expect(cards.auto).toMatch(/odehráno 1 h 05 min/);
  expect(cards.auto).toMatch(/právě teď/);
  expect(cards.backup).toMatch(/před 3 dny/);
  expect(cards.backup).toMatch(/odehráno 1 h 05 min/);
  expect(cards.newest, "nejnovější je automatická pozice, ne tři dny stará záloha").toEqual(["save0"]);
  expect(cards.rename).toBe(true);
  noErrors(errors);
});
