// 5.4.1: diagnostika rozliší, jestli byl pomalý snímek vinou kódu hry, nebo vypadl, i když hra skončila včas
import { test, expect } from "@playwright/test";
import { openGame } from "../helpers.js";
import { slowCauses } from "../../src/diagnostics.js";

test("příčiny pomalých snímků: dlouhá práce před pomalým snímkem = hra pomalá, krátká = vypadlý snímek", () => {
  expect(slowCauses([], [])).toEqual({ busy: 0, dropped: 0, usual: 0 });
  // 10 snímků po 16,7 ms; dva pomalé: před prvním hra pracovala 20 ms, před druhým jen 4 ms
  const intervals = [16.7, 16.7, 33.4, 16.7, 16.7, 16.7, 33.4, 16.7, 16.7, 16.7], works = [4, 4, 20, 4, 4, 4, 4, 4, 4, 4];
  expect(slowCauses(intervals, works)).toEqual({ busy: 0.1, dropped: 0.1, usual: 16.7 });
  // hranice se řídí obvyklým intervalem: na 120 Hz je 8 ms práce už moc, na 60 Hz ne
  expect(slowCauses([8.3, 8.3, 8.3, 30], [2, 2, 2, 8]).busy).toBe(0.25);
  expect(slowCauses([16.7, 16.7, 16.7, 30], [2, 2, 2, 8]).dropped).toBe(0.25);
  // rychlé snímky se nepočítají, ať hra pracovala jakkoli dlouho
  expect(slowCauses([16.7, 16.7, 16.7], [15, 15, 15])).toEqual({ busy: 0, dropped: 0, usual: 16.7 });
});

test("ve hře: diagnostika ukazuje čas kódu hry po částech a příčiny pomalých snímků; při surfu režim surf", async ({ page }) => {
  const { ev } = await openGame(page);
  const r = await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<40;i++)tick(prev+16.7);
    // umělý zásek v kódu hry: jeden snímek trvá 40 ms a hra v něm pracuje 30 ms
    const spin=ms=>{const a=performance.now();while(performance.now()-a<ms);};
    const realAi=ai;const s0=diagnostics.stats();
    diagnostics.work(30,1,0);diagnostics.frameStart(40);
    // vypadlý snímek: hra pracovala 2 ms, přesto přišel až za 34 ms
    diagnostics.work(2,1,0);diagnostics.frameStart(34);
    const s=diagnostics.stats(),text=diagnostics.text();
    // surf
    P.set(60,.3,80);surf=true;const hero=text.split("\\n").find(x=>x.startsWith("Opice: "));
    return {s0:{busy:s0.pomalaHraProcent,drop:s0.vypadleProcent,work:s0.kodHryMs},busy:s.pomalaHraProcent,drop:s.vypadleProcent,work:s.kodHryMs,p99:s.kodHryP99Ms,render:s.kresleniMs,lines:text.split("\\n").filter(x=>x.startsWith("Kód hry")||x.startsWith("Pomalé snímky")),
      surfMode:heroLabel(heroState()),walk:hero}}`);
  expect(r.s0.work, "kód hry se měří").toBeGreaterThan(0);
  expect(r.busy, "zásek v kódu hry se pozná").toBeGreaterThan(r.s0.busy);
  expect(r.drop, "vypadlý snímek při včasné hře se pozná").toBeGreaterThan(r.s0.drop);
  expect(r.p99).toBeGreaterThanOrEqual(r.work);
  expect(r.render).toBeGreaterThan(0);
  expect(r.lines).toHaveLength(2);
  expect(r.lines[0]).toMatch(/^Kód hry na snímek: průměr [\d.]+ ms · P99 [\d.]+ ms \(AI \+ fyzika [\d.]+ · kreslení [\d.]+ · ukazatele [\d.]+ · tento panel [\d.]+\)$/);
  expect(r.lines[1]).toMatch(/^Pomalé snímky podle příčiny: hra pomalá [\d.]+ % · vypadlé, i když hra skončila včas [\d.]+ %$/);
  expect(r.walk).toContain("režim chůze");
  expect(r.surfMode).toContain("režim surf");
});
