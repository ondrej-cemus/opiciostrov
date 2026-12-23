// 4.8.6: interaktivní výcvik
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { createTutorial, stepText, STEPS, FINAL_TEXT, TUTORIAL } from "../../src/tutorial.js";

const base = { time: 0, yaw: 0, x: 0, z: 0, ground: true, vy: 0, bananas: 0, attacks: 0, journal: 0 };

test("výcvik: každý krok se splní jen skutečnou akcí, ve správném pořadí, a skončí sám", () => {
  const tut = createTutorial();
  expect(tut.update(base).active).toBe(false);
  tut.start(base);
  let s = { ...base }, v = tut.update(s);
  expect(v).toMatchObject({ active: true, index: 0, total: 6, final: false });
  // akce z pozdějších kroků první krok nesplní
  s = { ...s, time: 1, x: 30, bananas: 5, attacks: 3, journal: 1 };
  expect(tut.update(s).index).toBe(0);
  // rozhlédnutí: součet otočení, i přes ±π
  s = { ...s, time: 2, yaw: 3.0 }; tut.update(s);                       // velké otočení najednou se počítá nejkratší cestou
  s = { ...s, time: 3, yaw: -3.0 }; v = tut.update(s);
  expect(v.index).toBe(1);
  // chůze: teleport (cestování) se nepočítá, skutečná chůze ano
  s = { ...s, time: 4, x: 500 }; expect(tut.update(s).index).toBe(1);
  for (let i = 1; i <= 6; i++) { s = { ...s, time: 4 + i, x: 500 + i }; v = tut.update(s); }
  expect(v.index).toBe(2);
  // skok: jen odraz ze země vzhůru; pád z hrany (vy záporná) ne
  s = { ...s, time: 20, ground: false, vy: -3 }; expect(tut.update(s).index).toBe(2);
  s = { ...s, time: 21, ground: true, vy: 0 }; tut.update(s);
  s = { ...s, time: 22, ground: false, vy: 8 }; expect(tut.update(s).index).toBe(3);
  // banán: počítá se až přírůstek od začátku kroku (dřívějších 5 banánů nestačí)
  s = { ...s, time: 23, ground: true, vy: 0 }; expect(tut.update(s).index).toBe(3);
  s = { ...s, time: 24, bananas: 6 }; expect(tut.update(s).index).toBe(4);
  s = { ...s, time: 25, attacks: 4 }; expect(tut.update(s).index).toBe(5);
  s = { ...s, time: 26, journal: 2 }; v = tut.update(s);
  expect(v).toMatchObject({ active: true, final: true });
  expect(stepText(v, 0).title).toBe(FINAL_TEXT);
  s = { ...s, time: 26 + TUTORIAL.finalTime - 0.1 }; expect(tut.update(s)).toMatchObject({ active: true, final: true, completed: false });
  s = { ...s, time: 26 + TUTORIAL.finalTime + 0.1 }; expect(tut.update(s)).toEqual({ active: false, completed: true });
  expect(tut.update(s), "dokončení se hlásí jen jednou").toEqual({ active: false, completed: false });
  expect(tut.running).toBe(false);
});

test("výcvik: texty pro klávesnici, dotyk i gamepad; přeskočení ho ukončí", () => {
  for (const step of STEPS) { expect(step.how.length).toBe(3); for (const h of step.how) expect(h.length).toBeGreaterThan(4); }
  const tut = createTutorial();
  tut.start(base);
  const v = tut.update(base);
  expect(stepText(v, 0)).toEqual({ label: "Výcvik 1/6", title: "Rozhlédni se", how: "Pohni myší, nebo stiskni J a L." });
  expect(stepText(v, 1).how).toBe("Táhni prstem po scéně.");
  expect(stepText(v, 2).how).toBe("Pohni pravou páčkou.");
  expect(stepText({ active: false }, 0)).toBeNull();
  tut.stop();
  expect(tut.update(base)).toEqual({ active: false, completed: false });
});

test("ve hře: výcvik provede novou hru skutečným ovládáním, zapamatuje si dokončení a jde spustit znovu", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const coach = page.locator("#coach");
  const step = async (n) => { await ev("()=>{ui=0;for(let i=0;i<3;i++)tick(prev+16)}"); await expect(coach).toContainText("Výcvik " + n + "/6"); };
  await expect(coach).toBeVisible();
  await step(1);
  await expect(coach).toContainText("Rozhlédni se");
  // 1 rozhlédnutí – klávesa L otáčí kamerou
  await page.keyboard.down("KeyL"); await ev("()=>{for(let i=0;i<70;i++)tick(prev+16)}"); await page.keyboard.up("KeyL");
  await step(2);
  // 2 chůze
  await page.keyboard.down("KeyW"); await ev("()=>{for(let i=0;i<150;i++)tick(prev+16)}"); await page.keyboard.up("KeyW");
  await step(3);
  // 3 skok
  await page.keyboard.press("Space"); await ev("()=>{for(let i=0;i<40;i++)tick(prev+16)}");
  await step(4);
  // 4 banán – postavím hráče k nejbližšímu banánu a hra ho sebere sama
  const got = await ev(`()=>{const b0=p.b;const a=loot.filter(a=>a.k!==1&&!a.wait).sort((x,y)=>dist(x,P)-dist(y,P))[0];P.set(a.x,a.y,a.z);vy=0;ground=true;nearby();for(let i=0;i<30;i++)tick(prev+16);return p.b-b0}`);
  expect(got).toBeGreaterThan(0);
  await step(5);
  // 5 útok – skutečné tlačítko myši
  await ev("()=>{cool=0;use();for(let i=0;i<5;i++)tick(prev+16)}");
  await step(6);
  await expect(coach).toContainText("Otevři deník");
  // 6 deník
  await page.keyboard.press("KeyB");
  await ev("()=>{chronicle.closeBook();ui=0;for(let i=0;i<3;i++)tick(prev+16)}");
  await expect(coach).toContainText("Výcvik hotov");
  await expect(coach.locator("button")).toHaveCount(0);
  await ev("()=>{t+=8;ui=0;for(let i=0;i<3;i++)tick(prev+16)}");
  await expect(coach).toBeHidden();
  expect(await ev("localStorage.getItem('opiceVycvik')")).toBe("1");
  // další nová hra už výcvik nespustí; pokračování uložené hry také ne
  await ev("()=>{localStorage.removeItem('opice');start(0);ui=0;for(let i=0;i<3;i++)tick(prev+16)}");
  await expect(coach).toBeHidden();
  // z Návodu ho jde spustit znovu
  await ev("()=>openGuide()");
  await page.click('[data-action="tutorialRestart"]');
  await ev("()=>{ui=0;for(let i=0;i<3;i++)tick(prev+16)}");
  await expect(coach).toContainText("Výcvik 1/6");
  expect(await ev("state")).toBe("play");
  // přeskočení
  await page.click('#coach [data-action="tutorialSkip"]');
  await expect(coach).toBeHidden();
  // volný průzkum výcvik nemá
  await ev("()=>{localStorage.removeItem('opiceVycvik');start(2);ui=0;for(let i=0;i<3;i++)tick(prev+16)}");
  await expect(coach).toBeHidden();
  noErrors(errors);
});
