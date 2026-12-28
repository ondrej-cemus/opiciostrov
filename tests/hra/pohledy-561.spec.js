// 5.6.1: „zmizelá opice“ z omylu – pohled z očí je až poslední v pořadí a hra řekne, že opice není vidět.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { VIEW_ORDER, nextView } from "../../src/hud-mode.js";

test("pořadí pohledů: Vlastní oči jsou poslední, střídání obejde všech pět", () => {
  expect(VIEW_ORDER).toEqual([0, 2, 3, 4, 1]);
  expect(VIEW_ORDER.at(-1), "pohled z očí je poslední").toBe(1);
  const seen = []; let v = 0;
  for (let i = 0; i < 5; i++) { v = nextView(v); seen.push(v); }
  expect(seen).toEqual([2, 3, 4, 1, 0]);
  expect(nextView(99), "neznámý pohled začne od prvního").toBe(0);
});

test("ve hře: první stisk Pohled opici neschová; v pohledu z očí to hra napíše a další stisk ji vrátí", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);chooseView(0);for(let i=0;i<20;i++)tick(prev+16.7);const out={names:[],visible:[]};
    for(let k=0;k<5;k++){press("KeyC");for(let i=0;i<20;i++)tick(prev+16.7);out.names.push(views[view][0]);out.visible.push(heroState().visible);
      if(first){out.toast=$("toast").innerText;out.route=$("route").textContent}}
    out.stored=readStored("viewIndex");
    return JSON.stringify(out)}`));
  expect(r.names).toEqual(["Přes rameno", "Široký záběr", "Z výšky", "Vlastní oči", "Za zády"]);
  expect(r.visible, "opice zmizí jen v pohledu z očí").toEqual([true, true, true, false, true]);
  expect(r.toast).toContain("opice není vidět");
  expect(r.toast).toContain("Pohled");
  expect(r.route).toContain("Pohled z očí (opice není vidět)");
  expect(r.stored, "uložené nastavení drží původní čísla pohledů").toBe("0");
  noErrors(errors);
});
