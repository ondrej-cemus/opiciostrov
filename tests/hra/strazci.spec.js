// 5.2.0: souboje se strážci – každý strážce má svůj podpis a druhou fázi (pravidla v src/duel.js)
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { NEED, HARD_NEED, needFor, SIGNS, SIGN_NAMES, SIGN_HINTS, FINALE_SIGNS, DUEL, phaseOf, phaseStart, signFor, surgeFor, burnLane, applySign, waveView, fadeHits, canEnter } from "../../src/duel.js";

const base = (over = {}) => ({ sign: "", wave: 0, surge: false, lanes: ["thorn", "light", "thorn"], safe: 1, solar: true, slide: false, jump: false, prevLanes: null, lane: 1, failed: false, ...over });

test("počty sluncí, fáze a podpisy: každý strážce má jiný podpis, název i nápovědu", () => {
  expect(NEED).toEqual([9, 6, 6, 7, 6, 5, 6, 7, 6]);
  expect(needFor(3, false)).toBe(7);
  for (let i = 0; i < 9; i++) expect(needFor(i, true)).toBe(HARD_NEED);
  expect(new Set(SIGNS).size).toBe(9);
  for (let i = 0; i < 9; i++) { expect(SIGN_NAMES[SIGNS[i]]).toBeTruthy(); expect(SIGN_HINTS[i].length).toBeGreaterThan(30); }
  // strážce: druhá fáze od poloviny; finále: tři fáze po třetinách
  expect([0, 2, 3, 5].map((h) => phaseOf(1, h, 6))).toEqual([1, 1, 2, 2]);
  expect([0, 3, 4, 6].map((h) => phaseOf(3, h, 7))).toEqual([1, 1, 2, 2]);
  expect([0, 2, 3, 5, 6, 8].map((h) => phaseOf(0, h, 9))).toEqual([1, 1, 2, 2, 3, 3]);
  expect([phaseStart(1, 2, 6), phaseStart(0, 2, 9), phaseStart(0, 3, 9), phaseStart(4, 1, 6)]).toEqual([3, 3, 6, 0]);
  for (let i = 1; i < 9; i++) { expect(signFor(i, 1, 5)).toBe(""); expect(signFor(i, 2, 5)).toBe(SIGNS[i]); }
  // Šero: ve 2. fázi každá druhá vlna, ve 3. každá; vystřídá všechny půjčené triky
  expect([0, 1, 2, 3, 4].map((w) => signFor(0, 2, w))).toEqual(["veil", "", "decoy", "", "mirror"]);
  expect(new Set([0, 1, 2, 3, 4].map((w) => signFor(0, 3, w)))).toEqual(new Set(FINALE_SIGNS));
});

test("první fáze se nemění: vlna bez podpisu má původní obsah a původní pohyb", () => {
  const plain = applySign(base());
  expect(plain).toMatchObject({ lanes: ["thorn", "light", "thorn"], safe: 1, steps: 0, bounce: false, veil: 0, mirror: false, burn: -1, decoy: -1, label: "" });
  expect(waveView(plain, 0.5)).toEqual({ y: 0.5, shift: [0, 0, 0], opacity: 1, shed: false });
  // původní skluz: start o dráhu vedle, mezi 19 % a 47 % pádu dojede; původní odraz: poskok 0,19 uprostřed skluzu
  const slide = applySign(base({ slide: true })), hop = applySign(base({ slide: true, jump: true }));
  expect(waveView(slide, 0).shift).toEqual([1, 1, -2]);
  expect(waveView(slide, 0.47).shift.map((v) => Math.abs(v))).toEqual([0, 0, 0]);
  expect(waveView(slide, 0.33).y).toBeCloseTo(0.33, 6);
  expect(waveView(hop, 0.33).y).toBeCloseTo(0.33 - 0.19, 3);
  // vlna k přeskočení přichází každou čtvrtou vlnu jako dřív
  expect([0, 1, 2, 3, 4, 5, 6, 10].map((w) => surgeFor(w, false).surge)).toEqual([false, false, true, false, false, false, true, true]);
  expect([surgeFor(2, false).safe, surgeFor(6, false).safe, surgeFor(10, false).safe]).toEqual([0, 2, 0]);
});

test("Uhlík – žhavá dráha: hoří jen kraj po trnu, nikdy prostředek ani dráha hráče, po zásahu nic; volná dráha nikdy nehoří", () => {
  const prev = ["thorn", "light", "thorn"];
  expect(burnLane({ prevLanes: null, lane: 1, failed: false, wave: 0 })).toBe(-1);
  expect(burnLane({ prevLanes: prev, lane: 1, failed: true, wave: 0 })).toBe(-1);
  expect([burnLane({ prevLanes: prev, lane: 1, failed: false, wave: 0 }), burnLane({ prevLanes: prev, lane: 1, failed: false, wave: 1 })]).toEqual([2, 0]);
  expect(burnLane({ prevLanes: ["light", "thorn", "thorn"], lane: 0, failed: false, wave: 3 })).toBe(2);
  expect(burnLane({ prevLanes: ["thorn", "thorn", "light"], lane: 2, failed: false, wave: 3 })).toBe(0);
  expect(burnLane({ prevLanes: ["thorn", "thorn", "light"], lane: 0, failed: false, wave: 3 })).toBe(-1); // hráč stojí v jediné krajní dráze s trnem
  // všechny kombinace: hořící dráha není volná, není prostřední a hráč do ní nesmí
  for (const prevSafe of [0, 1, 2]) for (const lane of [0, 1, 2]) for (const safe of [0, 1, 2]) for (const solar of [true, false]) for (const wave of [0, 1, 2, 3]) {
    const prevLanes = [0, 1, 2].map((j) => (j === prevSafe ? "light" : "thorn"));
    const w = applySign(base({ sign: "burn", wave, prevLanes, lane, safe, solar, lanes: [0, 1, 2].map((j) => (j === safe ? (solar ? "light" : "empty") : "thorn")) }));
    if (w.burn < 0) continue;
    expect([0, 2]).toContain(w.burn);
    expect(w.burn).not.toBe(lane);
    expect(w.safe).not.toBe(w.burn);
    expect(w.lanes[w.safe]).toBe(solar ? "light" : "empty");
    expect(w.lanes[w.burn]).toBe("thorn");
    expect(canEnter(w, w.burn)).toBe(false);
    expect(canEnter(w, w.safe)).toBe(true);
    // z dráhy hráče se dá do volné dráhy dojít bez průchodu ohněm (oheň je vždy na kraji)
    expect(Math.min(lane, w.safe) <= w.burn && w.burn <= Math.max(lane, w.safe)).toBe(false);
  }
});

test("Jinovatka, Poupě, Rezák, Klobouček, Třpytka: podpis mění jen to, jak se vlna ukáže; kam co dopadne, zůstává pravdivé", () => {
  const veil = applySign(base({ sign: "veil" }));
  expect(veil.lanes).toEqual(["thorn", "light", "thorn"]);
  expect([waveView(veil, 0.2).opacity, waveView(veil, DUEL.veil).opacity, waveView(veil, 0.6).opacity]).toEqual([0, 0, 1]);
  // falešné slunce: právě jedno, nikdy v dráze pravého, rozpadne se před dopadem; u vlny bez slunce žádné
  for (const safe of [0, 1, 2]) for (const wave of [0, 1]) {
    const d = applySign(base({ sign: "decoy", wave, safe, lanes: [0, 1, 2].map((j) => (j === safe ? "light" : "thorn")) }));
    expect(d.lanes.filter((k) => k === "decoy")).toHaveLength(1);
    expect(d.lanes[safe]).toBe("light");
    expect(d.lanes.filter((k) => k === "thorn")).toHaveLength(1);
    expect([waveView(d, 0.5).shed, waveView(d, DUEL.decoyReveal).shed]).toEqual([false, true]);
  }
  expect(applySign(base({ sign: "decoy", solar: false, lanes: ["thorn", "empty", "thorn"] })).decoy).toBe(-1);
  // řev a dvojitý odraz: start o dvě dráhy vedle, na konci na svém místě; odraz poskočí dvakrát, řev vůbec
  const sweep = applySign(base({ sign: "sweep" })), bounce = applySign(base({ sign: "bounce", slide: true, jump: true }));
  for (const w of [sweep, bounce]) {
    expect(w.steps).toBe(2);
    expect(waveView(w, 0).shift).toEqual([2, -1, -1]);
    expect(waveView(w, 0.7).shift.map((v) => Math.abs(v))).toEqual([0, 0, 0]);
  }
  expect(waveView(sweep, 0.3).y).toBeCloseTo(0.3, 6);
  expect(waveView(bounce, 0.23).y).toBeLessThan(0.23 - 0.1);
  expect(waveView(bounce, 0.55).y).toBeLessThan(0.55 - 0.1);
  expect(waveView(bounce, 0.39).y).toBeGreaterThan(0.39 - 0.06); // mezi odrazy je zpátky na dráze
  // zrcadlo: do 68 % pádu stranově obráceně, pak se narovná; jen u ohlášených vln
  const mirror = applySign(base({ sign: "mirror", wave: 0 }));
  expect(mirror.mirror).toBe(true);
  expect(mirror.label).toBe("Zrcadlo!");
  expect(waveView(mirror, 0.3).shift).toEqual([2, 0, -2]);
  expect(waveView(mirror, DUEL.mirrorFlip + DUEL.mirrorTime).shift.map((v) => Math.abs(v))).toEqual([0, 0, 0]);
  expect(applySign(base({ sign: "mirror", wave: 1 })).mirror).toBe(false);
  expect(applySign(base({ sign: "mirror", wave: 0, slide: true })).mirror).toBe(false);
  // vlny k přeskočení se tyhle podpisy netýkají
  for (const sign of ["veil", "decoy", "sweep", "bounce", "mirror"])
    expect(applySign(base({ sign, surge: true, solar: false, lanes: ["empty", "thorn", "thorn"], safe: 0 }))).toMatchObject({ steps: 0, veil: 0, mirror: false, decoy: -1 });
});

test("Perla – příliv je ve druhé fázi častější; Skarab – zásah zhasne jedno slunce, ale ne pod začátek fáze", () => {
  const plain = [0, 1, 2, 3, 4, 5, 6, 7].filter((w) => surgeFor(w, false).surge).length;
  const tide = [0, 1, 2, 3, 4, 5, 6, 7].filter((w) => surgeFor(w, true).surge).length;
  expect([plain, tide]).toEqual([2, 4]);
  for (let w = 0; w < 12; w++) { const s = surgeFor(w, true); if (s.surge) expect([0, 1, 2]).toContain(s.safe); }
  expect(applySign(base({ sign: "tide", surge: true })).label).toBe("Příliv!");
  expect([fadeHits(7, 2, 7), fadeHits(7, 4, 7), fadeHits(7, 5, 7), fadeHits(7, 6, 7)]).toEqual([2, 4, 4, 5]);
  expect(fadeHits(1, 5, 6)).toBe(5); // jiný strážce slunce nebere
});

test("ve hře: Uhlík ve druhé fázi zapálí kraj a nepustí do něj; výhra chce 6 sluncí; nápověda po prohře popisuje druhou fázi", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  // pozice se všemi pečetěmi sopky, strážce ještě neporažen; nejdřív prohra (nápověda), pak výhra
  const r = await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);
    for(const b of realms[1].stones){P.set(b.x,b.y,b.z);nearby();resolveWalls();expeditionStep();if(cinema)endFilm()}
    chronicle.advance();$("fight").click();if(cinema)endFilm();
    const next=()=>{const first=$("volley").firstChild;for(let k=0;k<80&&$("track")&&first===$("volley").firstChild;k++)chronicle.frame(.05)};
    const out={need:$("power").textContent,signs:[],burns:[],refused:0,phaseCall:"",waves:0};
    for(let n=0;$("track")&&n<12;n++){document.querySelector('[data-lane="'+[...$("volley").children].findIndex(x=>x.classList.contains("thorn"))+'"]').click();next()}
    out.lost=$("saga").innerText;out.beatenAfterLoss=p.guardians[0];
    [...$("saga").querySelectorAll("button")].find(b=>b.textContent.includes("Zkusit znovu")).click();if(cinema)endFilm();
    while($("track")&&out.waves<40){
      out.waves++;
      const row=[...$("volley").children],t=$("track"),burn=+t.dataset.burn;
      let safe=row.findIndex(x=>x.classList.contains("light"));if(safe<0)safe=row.findIndex(x=>x.classList.contains("empty"));
      if(t.dataset.sign)out.signs.push(t.dataset.sign);
      if($("call").textContent.includes("2. fáze"))out.phaseCall=$("call").textContent;
      if(burn>=0){
        out.burns.push([burn,safe]);
        const before=t.dataset.lane;document.querySelector('[data-lane="'+burn+'"]').click();
        if(t.dataset.lane===before&&$("call").textContent==="Tam hoří!")out.refused++;
      }
      document.querySelector('[data-lane="'+safe+'"]').click();
      next();
    }
    out.won=p.guardians[0];return out}`);
  expect(r.need).toBe("☀ 0 / 6");
  expect(r.lost).toContain("Ještě jednou?");
  expect(r.lost, "nápověda po prohře popisuje druhou fázi").toContain("Ve druhé fázi krajní dráha po dopadu trnu chvíli hoří");
  expect(r.beatenAfterLoss).toBe(false);
  expect(r.won, "souboj jde vyhrát").toBe(true);
  expect(r.phaseCall).toBe("2. fáze · Žhavá dráha · Uhni do mezery");
  expect(new Set(r.signs)).toEqual(new Set(["burn"]));
  expect(r.burns.length, "ve druhé fázi aspoň jednou hoří").toBeGreaterThan(0);
  expect(r.refused, "do hořící dráhy se nedá vstoupit").toBe(r.burns.length);
  for (const [burn, safe] of r.burns) { expect([0, 2]).toContain(burn); expect(safe).not.toBe(burn); }
  noErrors(errors);
});
