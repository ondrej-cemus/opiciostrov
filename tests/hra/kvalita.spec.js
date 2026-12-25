// 4.7.0: úrovně grafiky a automatický regulátor – čisté výpočty na simulovaných průbězích FPS.
import { test, expect } from "@playwright/test";
import { LEVELS, ORDER, STEPS, FIRST_RESOLUTION_STEP, params, startLevel, createGovernor, createQuality, GOVERNOR } from "../../src/quality.js";

test("úrovně jsou seřazené od nejlehčí po nejnáročnější a Vysoká odpovídá dosavadnímu vzhledu", () => {
  for (const k of ["dprCap", "pixels", "shadowSize", "range", "plants", "particles", "actors"])
    for (let i = 1; i < ORDER.length; i++) expect(LEVELS[ORDER[i]][k], k + " " + ORDER[i]).toBeGreaterThanOrEqual(LEVELS[ORDER[i - 1]][k]);
  for (let i = 1; i < ORDER.length; i++) expect(LEVELS[ORDER[i]].shadowEvery).toBeLessThanOrEqual(LEVELS[ORDER[i - 1]].shadowEvery);
  // do 4.6 hra běžela s těmito hodnotami napevno
  expect(params("high")).toMatchObject({ dprCap: 1.6, pixels: 6_200_000, shadowSize: 1024, shadowEvery: 2, range: 166, fine: 0.34, plants: 1, particles: 1, actors: 52, resolution: 1 });
});

test("pořadí ubírání: dekorace → efekty → částice → vegetace → stíny → až nakonec rozlišení", () => {
  // 4.7.1: první krok je pěna a kaustiky vody (rozhodnutí po měření na telefonu u vody), dál pořadí podle plánu
  expect(STEPS.map((s) => s.key)).toEqual(["voda", "dekorace", "dekorace", "efekty", "castice", "vegetace", "vegetace", "stiny", "stiny", "rozliseni", "rozliseni"]);
  expect(params("high", 1), "první krok ubere jen pěnu a kaustiky").toMatchObject({ water: 1, range: 166, cosmetics: true, plants: 1, resolution: 1 });
  expect(params("high", 4).water, "čtvrtý krok přepne vodu na lehkou").toBe(0);
  for (const level of ORDER) {
    for (let n = 0; n <= FIRST_RESOLUTION_STEP; n++) expect(params(level, n).resolution, level + " krok " + n + ": rozlišení se ještě nemění").toBe(1);
    expect(params(level, STEPS.length).resolution).toBeLessThan(0.75);
    expect(params(level, STEPS.length).resolution, "rozlišení neklesne pod 70 %").toBeGreaterThan(0.7);
    // každý krok něco ubere a nic nepřidá
    for (let n = 1; n <= STEPS.length; n++) {
      const a = params(level, n - 1), b = params(level, n);
      for (const k of ["range", "fine", "plants", "particles", "shadowSize", "resolution", "actors"]) expect(b[k], level + " " + k + " krok " + n).toBeLessThanOrEqual(a[k]);
      expect(b.shadowEvery).toBeGreaterThanOrEqual(a.shadowEvery);
    }
    expect(params(level, STEPS.length).range, "dohled zůstane použitelný").toBeGreaterThanOrEqual(70);
  }
});

test("výchozí úroveň podle zařízení", () => {
  expect(startLevel({ gpu: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)" })).toBe("low");
  expect(startLevel({ gpu: "Microsoft Basic Render Driver" })).toBe("low");
  expect(startLevel({ gpu: "ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001636) Direct3D11 vs_5_0 ps_5_0, D3D11)" })).toBe("medium");
  expect(startLevel({ gpu: "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)" })).toBe("medium");
  expect(startLevel({ gpu: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)" })).toBe("high");
  expect(startLevel({ gpu: "ANGLE (AMD, AMD Radeon RX 6600 Direct3D11 vs_5_0 ps_5_0, D3D11)" })).toBe("high");
  expect(startLevel({ gpu: "Apple M2" })).toBe("high");
  expect(startLevel({ gpu: "Adreno (TM) 740", mobile: true, memory: 8, cores: 8 })).toBe("medium");
  expect(startLevel({ gpu: "Mali-G52", mobile: true, memory: 3, cores: 8 })).toBe("low");
  expect(startLevel({ gpu: "" })).toBe("medium");
  // režim Automaticky nikdy nezačíná na Ultra
  for (const gpu of ["NVIDIA GeForce RTX 4090", "", "Intel", "SwiftShader"]) expect(startLevel({ gpu })).not.toBe("ultra");
});

// průběh = pole [fps, počet oken]; vrací historii tlaku a úrovně po každém okně
function run(g, trace) {
  const log = [];
  for (const [fps, n] of trace) for (let i = 0; i < n; i++) { g.feed(fps); log.push([g.state.level, g.state.pressure]); }
  return log;
}

test("krátký zásek nic neubere; trvalý pokles ubírá v pořadí a rozlišení až nakonec", () => {
  const g = createGovernor("high");
  // jedno špatné okno (1,5 s) mezi dobrými
  run(g, [[60, 4], [35, 1], [60, 4]]);
  expect([g.state.level, g.state.pressure], "po jednom špatném okně").toEqual(["high", 0]);
  // trvale 44 FPS (73 % cíle): každá dvě okna jeden krok
  const log = run(g, [[44, 16]]);
  expect(log.map((x) => x[1])).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8]);
  expect(g.params().resolution, "po 24 s poklesu je rozlišení stále plné").toBe(1);
  expect(g.params().cosmetics).toBe(false);
  run(g, [[44, 6]]);
  expect(g.params().resolution).toBeLessThan(1);
});

test("velmi nízké FPS ubírá po dvou krocích a po vyčerpání kroků sníží úroveň", () => {
  const g = createGovernor("high");
  const log = run(g, [[25, 12]]);
  expect(log[0], "první okno ještě čeká").toEqual(["high", 0]);
  expect(log[1]).toEqual(["high", 2]);
  expect(log[3]).toEqual(["high", 4]);
  // 10 kroků vyčerpáno po 10 oknech → o úroveň níž, rozlišení se vrátí na plné
  expect(log.at(-1)[0]).toBe("medium");
  expect(params(log.at(-1)[0], log.at(-1)[1]).resolution).toBe(1);
  const low = createGovernor("low");
  run(low, [[10, 40]]);
  expect([low.state.level, low.state.pressure], "pod Nízkou už není kam").toEqual(["low", STEPS.length]);
});

test("po zotavení se kvalita vrací postupně a rozlišení jako první – obraz nezůstane rozmazaný", () => {
  const g = createGovernor("medium");
  run(g, [[40, 22]]);
  const worst = g.state.pressure;
  expect(g.state.level).toBe("medium");
  expect(worst).toBe(STEPS.length);
  const log = run(g, [[60, 60]]);
  // rozlišení je zpět na 100 % do 4 dobrých oken (6 s)
  expect(params("medium", log[3][1]).resolution, "rozlišení po 6 s").toBe(1);
  // každý návrat je nejvýš o jeden krok
  for (let i = 1; i < log.length; i++) expect(log[i - 1][1] - log[i][1]).toBeLessThanOrEqual(1);
  expect(log[39], "po 60 s klidu je vše zpět").toEqual(["medium", 0]);
  // a po dalším klidu regulátor zkusí vyšší úroveň
  expect(log.at(-1)[0]).toBe("high");
});

test("regulátor nekmitá: když návrat kroku způsobí pokles, další pokus čeká déle", () => {
  const g = createGovernor("high");
  run(g, [[44, 6]]); // tlak 3
  expect(g.state.pressure).toBe(3);
  // model zařízení: s tlakem ≥ 3 jede 60 FPS, s menším 44 FPS
  let changes = 0, last = g.state.pressure;
  const restores = [];
  for (let i = 0; i < 200; i++) {
    g.feed(g.state.pressure >= 3 ? 60 : 44);
    if (g.state.pressure !== last) { changes++; if (g.state.pressure < last) restores.push(i); last = g.state.pressure; }
  }
  const gaps = restores.slice(1).map((v, i) => v - restores[i]);
  console.log("kmitání:", JSON.stringify({ zmen: changes, pokusyONavrat: restores.length, rozestupyOken: gaps }));
  expect(restores.length, "za 5 minut jen pár pokusů o návrat").toBeLessThanOrEqual(8);
  for (let i = 1; i < gaps.length; i++) expect(gaps[i], "rozestupy pokusů se prodlužují nebo drží").toBeGreaterThanOrEqual(gaps[i - 1]);
  expect(gaps.at(-1) * GOVERNOR.window, "poslední pokusy jsou aspoň 30 s od sebe").toBeGreaterThanOrEqual(30);
});

test("při dlouhodobé rezervě zkusí vyšší úroveň; ruční režim se sám nemění", () => {
  const g = createGovernor("medium");
  run(g, [[60, GOVERNOR.promoteAfter]]);
  expect(g.state.level).toBe("high");
  // vyšší úroveň zařízení neutáhne → regulátor ubere a hned znovu ji nezkouší
  run(g, [[40, 30]]);
  const seen = [];
  const q = createQuality({ mode: "low", device: { gpu: "NVIDIA GeForce RTX 4090" }, onChange: (p) => seen.push(p.level) });
  for (let i = 0; i < 2000; i++) q.frame(1 / 20, true); // 20 FPS po 100 s
  for (let i = 0; i < 6000; i++) q.frame(1 / 60, true);
  expect(seen, "ruční Nízká zůstává Nízká").toEqual(["low"]);
  expect(q.params).toMatchObject({ level: "low", pressure: 0, resolution: 1, mode: "low" });
  q.setMode("auto");
  expect(q.params).toMatchObject({ level: "high", mode: "auto" });
  // v nabídce, při pauze a u dlouhého snímku (načítání) se neměří
  for (let i = 0; i < 2000; i++) q.frame(1 / 15, false);
  q.frame(3, true);
  expect(q.params.pressure).toBe(0);
  for (let i = 0; i < 200; i++) q.frame(1 / 25, true); // 8 s při 25 FPS
  expect(q.params.pressure).toBeGreaterThan(0);
});

test("4.7.1: cukání při dobrém průměru (měření z telefonu: 56 FPS, 5 % snímků přes 25 ms) regulátor pozná", () => {
  const g = createGovernor("medium");
  // průměr 56 FPS je 93 % cíle – podle samotného průměru by se nedělo nic
  run(g, [[56, 10]]);
  expect(g.state.pressure, "bez pomalých snímků se nic neubírá").toBe(0);
  // 5.4.3: stejný průměr, ale 5 % pomalých snímků → nejdřív klidnější stíny (stínová mapa 2× řidčeji), bez ubrání vzhledu
  for (let i = 0; i < 2; i++) g.feed(56, 60, 0.05);
  expect([g.state.calm, g.state.pressure]).toEqual([1, 0]);
  expect(g.params()).toMatchObject({ shadowEvery: 6, water: 2, range: 130, resolution: 1 });
  expect(g.state.lastChange).toBe("klidnější stíny 1/2");
  // když to nepomůže, stíny se vrátí a teprve pak přijdou běžné kroky, první je voda
  for (let i = 0; i < 2; i++) g.feed(56, 60, 0.05);
  expect([g.state.calm, g.state.pressure, g.state.calmFailed]).toEqual([0, 0, true]);
  expect(g.params().shadowEvery).toBe(3);
  for (let i = 0; i < 2; i++) g.feed(56, 60, 0.05);
  expect(g.state.pressure).toBe(1);
  expect(g.params()).toMatchObject({ water: 1, range: 130, resolution: 1 });
  expect(g.state.lastChange).toContain("pěna a kaustiky vody");
  // ojedinělý zásek (1 % pomalých snímků) nevadí a nebrání návratu… ale 3 % ano
  const before = g.state.pressure;
  for (let i = 0; i < 6; i++) g.feed(60, 60, 0.03);
  expect(g.state.pressure, "3 % pomalých: ani dobré, ani špatné – beze změny").toBe(before);
  for (let i = 0; i < 4; i++) g.feed(60, 60, 0.01);
  expect(g.state.pressure, "po čtyřech čistých oknech se krok vrátí").toBe(0);
  // správce počítá pomalé snímky sám: 19 snímků po 16,7 ms a jeden 33 ms = 5 %
  const q = createQuality({ mode: "auto", device: { gpu: "Mali-G615 MC2", mobile: true, memory: 8, cores: 8 } });
  expect(q.params.level).toBe("medium");
  // 5.4.2: prvních 6 s se ubírá (dřív se tu kontrolovalo až po 35 s, kdy už regulátor nově ví, že ubírání nepomáhá)
  for (let i = 0; i < 600; i++) q.frame(i % 20 === 0 ? 1 / 30 : 1 / 60, true);
  expect(q.params.pressure, "po 10 s takového běhu je ubráno (prvních 6 s se zkoušely klidnější stíny)").toBeGreaterThan(0);
  expect(q.params.water).toBeLessThan(2);
});

test("5.4.2: když ubírání cukání nepomůže, regulátor kroky vrátí a dá pokoj; skutečně nízké FPS řeší dál", () => {
  const g = createGovernor("medium");
  // telefon: průměr 56 FPS, 7 % vypadlých snímků, ať se ubere cokoli
  let peak = 0, windows = 0;
  while (g.state.futile === 0 && windows < 40) { g.feed(56, 60, 0.07); peak = Math.max(peak, g.state.pressure); windows++; }
  expect(peak, "zkusí tři kroky").toBe(3);
  expect(windows, "vyhodnotí to do 18 s (6 s klidnější stíny, 12 s kroky)").toBe(12);
  expect(g.state.calm, "ani klidnější stíny nezůstanou").toBe(0);
  expect(g.state.pressure, "kroky se vrátí").toBe(0);
  expect(g.state.lastChange).toBe("vráceno: ubírání cukání nepomohlo");
  expect(g.params()).toMatchObject({ water: 2, resolution: 1 });
  // dvě minuty cukání přehlíží
  for (let i = 0; i < 79; i++) g.feed(56, 60, 0.07);
  expect(g.state.pressure).toBe(0);
  // potom to zkusí znovu, zase marně, a přestávka se zdvojnásobí
  for (let i = 0; i < 12; i++) g.feed(56, 60, 0.07);
  expect([g.state.futile, g.state.pressure, g.state.futileWait]).toEqual([2, 0, 320]);
  // skutečně nízké FPS se řeší i během přestávky
  for (let i = 0; i < 4; i++) g.feed(40, 60, 0.07);
  expect(g.state.pressure, "nízký průměr FPS se ubírá dál").toBeGreaterThan(0);

  // když ubírání pomáhá (pomalých snímků ubývá), kroky zůstanou
  const h = createGovernor("medium");
  let slow = 0.09;
  for (let i = 0; i < 30 && slow >= 0.04; i++) { const before = h.state.pressure; h.feed(57, 60, slow); if (h.state.pressure > before) slow *= 0.75; }
  expect(h.state.futile, "účinné ubírání se nevrací").toBe(0);
  expect(h.state.pressure).toBeGreaterThan(0);

  // popis v diagnostice
  const q = createQuality({ mode: "auto", device: { gpu: "Mali-G615 MC2", mobile: true, memory: 8, cores: 8 } });
  for (let i = 0; i < 1400; i++) q.frame(i % 14 === 0 ? 1 / 30 : 1 / 60, true);
  expect(q.params.pressure).toBe(0);
  expect(q.describe()).toBe("Automaticky → Střední · klidnější stíny nepomohly (7 % → 7 %) · cukání ponecháno: ubírání nepomohlo (1×)");
});

test("5.4.3: proti cukání se nejdřív zkusí klidnější stíny; když pomohou, zůstanou a vzhled se neubírá", () => {
  expect(params("medium", 0, 0).shadowEvery).toBe(3);
  expect(params("medium", 0, 1)).toMatchObject({ shadowEvery: 6, shadowSize: 1024, water: 2, range: 130, calm: 1 });
  expect(params("medium", 0, 2).shadowEvery).toBe(12);
  expect(params("medium", 0, 9).shadowEvery, "nejvýš dva stupně").toBe(12);
  expect(params("high", 8, 1).shadowEvery, "sčítá se s běžným krokem stínů").toBe(8);
  // telefon: 20 % vypadlých snímků; se stíny 2× řidčeji 9 %, se 4× řidčeji 1 %
  const g = createGovernor("medium"), share = [0.2, 0.09, 0.01];
  for (let i = 0; i < 12; i++) g.feed(52, 60, share[g.state.calm]);
  expect([g.state.calm, g.state.pressure, g.state.calmFailed]).toEqual([2, 0, false]);
  expect(g.state.calmNote).toBe("klidnější stíny pomohly (20 % → 9 %)");
  expect(g.params()).toMatchObject({ shadowEvery: 12, water: 2, range: 130, resolution: 1 });
  // po minutě klidu zkusí stíny vrátit; cukání se vrátí → páka se znovu utáhne a příští pokus čeká dvakrát déle
  for (let i = 0; i < 40; i++) g.feed(60, 60, share[g.state.calm]);
  expect(g.state.calm).toBe(1);
  for (let i = 0; i < 2; i++) g.feed(56, 60, share[g.state.calm]);
  expect([g.state.calm, g.state.calmWait]).toEqual([2, 80]);
  for (let i = 0; i < 79; i++) g.feed(60, 60, share[g.state.calm]);
  expect(g.state.calm, "dřív než za 80 oken se nevrací").toBe(2);
  // skutečně nízké FPS se řeší běžnými kroky i s klidnějšími stíny
  for (let i = 0; i < 2; i++) g.feed(40, 60, 0);
  expect(g.state.pressure).toBeGreaterThan(0);
  // popis v diagnostice
  const q = createQuality({ mode: "auto", device: { gpu: "Mali-G615 MC2", mobile: true, memory: 8, cores: 8 } });
  for (let i = 0; i < 400; i++) q.frame(i % 5 === 0 && q.params.calm < 1 ? 1 / 30 : 1 / 60, true);
  expect(q.params.calm).toBe(1);
  expect(q.describe()).toBe("Automaticky → Střední · klidnější stíny 1/2");
});
