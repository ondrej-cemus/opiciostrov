// 5.4.0: Výzvy – časovky na každém ostrově, medaile, denní výzva a těžší svět (pravidla v src/trials.js)
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openGame, noErrors } from "../helpers.js";
import { MEDALS, MEDAL_REWARD, TIMING, medalFor, medalGain, timesFromPar, timesFromLimit, PAR, TRACK_NAMES, findTrack, pathLength, dayKey, dailyFor, isNextDay,
  dailyReward, dailyProgress, DAILY, HARD, TRACK_COUNT, NEW_TRACKS, freshRuns, readRuns } from "../../src/trials.js";

test("medaile: hranice z par času, odměna za každý stupeň jednou", () => {
  const t = timesFromPar(20);
  expect(t).toEqual({ par: 20, limit: 38, silver: 29, gold: 24 });
  expect([39, 38, 29.1, 29, 24.1, 24, 5].map((time) => medalFor(time, t))).toEqual([0, 1, 1, 2, 2, 3, 3]);
  expect([0, -1, NaN].map((time) => medalFor(time, t))).toEqual([0, 0, 0]);
  expect(timesFromLimit(29)).toEqual({ limit: 29, silver: 24.7, gold: 20.9 });
  expect(MEDALS.slice(1)).toEqual(["Bronz", "Stříbro", "Zlato"]);
  expect([medalGain(0, 1), medalGain(0, 3), medalGain(1, 3), medalGain(2, 3), medalGain(3, 3), medalGain(2, 1)]).toEqual([10, 70, 60, 40, 0, 0]);
  expect(MEDAL_REWARD.reduce((a, b) => a + b) * TRACK_COUNT, "všechny medaile dohromady").toBe(630);
  expect(Object.keys(PAR).map(Number)).toEqual([1, 2, 3, 4, 6, 7, 8]);
  for (const id of Object.keys(PAR)) { expect(PAR[id]).toBeGreaterThan(10); expect(TRACK_NAMES[id]).toBeTruthy(); }
  expect([TRACK_COUNT, NEW_TRACKS]).toEqual([9, 7]);
  expect(TIMING.gold).toBeGreaterThan(1); // zlato nesmí být rychlejší než robot
});

test("hledání trati: obejde překážku, brány leží na souši mimo překážky, závěr je na vodě; bez cesty vrací null", () => {
  // kruhový ostrov o poloměru 60 m se zdí napříč
  const height = (x, z) => (Math.hypot(x, z) < 60 ? 2 : -2);
  const wall = (x, z, r) => Math.abs(x - 20) < 1 + r && Math.abs(z) < 12 + r;
  const world = { height, blocked: wall };
  const start = { x: 0, z: -52 }, found = findTrack(start, { x: 0, z: 0 }, world);
  expect(found).not.toBeNull();
  expect(found.gates).toHaveLength(6);
  expect(found.gates.map((g) => g[2])).toEqual([0, 0, 0, 0, 0, 4]);
  for (const [x, z, kind] of found.gates) {
    expect(wall(x, z, 1.1)).toBe(false);
    if (kind === 4) expect(height(x, z)).toBeLessThan(-0.9); else expect(height(x, z)).toBeGreaterThan(0.75);
  }
  // cesta je souvislá (kroky nejvýš o jedno pole), nevede zdí a projde každou branou
  for (let i = 1; i < found.path.length; i++) expect(Math.hypot(found.path[i][0] - found.path[i - 1][0], found.path[i][1] - found.path[i - 1][1])).toBeLessThan(1.5);
  for (const [x, z] of found.path) expect(wall(x, z, 1.1)).toBe(false);
  for (const g of found.gates) expect(found.path.some((q) => Math.hypot(q[0] - g[0], q[1] - g[1]) < 0.6)).toBe(true);
  expect(pathLength(found.path)).toBeGreaterThan(100);
  // start obklíčený překážkami: žádná trať
  expect(findTrack(start, { x: 0, z: 0 }, { height, blocked: (x, z) => Math.hypot(x - start.x, z - start.z) > 4 })).toBeNull();
  // start ve vodě: žádná trať
  expect(findTrack({ x: 0, z: -70 }, { x: 0, z: 0 }, world)).toBeNull();
});

test("denní výzva: stejná pro stejný den, mění se mezi dny, odměna roste s řadou dní", () => {
  const titles = Array.from({ length: 9 }, (_, i) => "Trať " + i);
  expect(dayKey(new Date(2026, 11, 25, 23, 59))).toBe("2026-12-25");
  expect(dayKey(new Date(2027, 0, 3))).toBe("2027-01-03");
  expect(dailyFor("2026-12-25", titles)).toEqual(dailyFor("2026-12-25", titles));
  const types = new Set(), tracks = new Set();
  for (let d = 1; d <= 120; d++) { const c = dailyFor(dayKey(new Date(2027, 0, d)), titles); types.add(c.type); if (c.type === "medal") { tracks.add(c.track); expect(c.text).toContain(titles[c.track]); } expect(c.target).toBeGreaterThan(0); }
  expect(types).toEqual(new Set(["beasts", "bananas", "medal"]));
  expect(tracks.size, "medailová výzva střídá tratě").toBeGreaterThan(5);
  expect([isNextDay("2026-12-31", "2027-01-01"), isNextDay("2026-12-25", "2026-12-26"), isNextDay("2026-12-25", "2026-12-27"), isNextDay("2026-12-25", "2026-12-25"), isNextDay("", "2026-12-25"), isNextDay("x", "2026-12-25")]).toEqual([true, true, false, false, false, false]);
  expect([1, 2, 3, 6, 9, 0].map(dailyReward)).toEqual([30, 35, 40, 55, 55, 30]);
  const c = { type: "beasts", target: DAILY.beasts };
  expect([dailyProgress(c, 10, 10), dailyProgress(c, 10, 12), dailyProgress(c, 10, 99), dailyProgress(c, 10, 3)]).toEqual([0, 2, 3, 0]);
});

test("uložená pozice výzev: starší pozice se načte prázdná, neplatné hodnoty se odmítnou", () => {
  expect(readRuns(undefined)).toEqual(freshRuns());
  const ok = { best: [18.2, 0, 0, 0, 0, 0, 0], medals: [1, 0, 3, 0, 0, 0, 0, 0, 0], day: "2026-12-25", base: 7, done: true, streak: 2, lastDone: "2026-12-25", hard: true };
  expect(readRuns(ok)).toEqual(ok);
  expect(readRuns({ best: [5] }).best).toEqual([5, 0, 0, 0, 0, 0, 0]);
  for (const bad of [null, [], "x", { best: "x" }, { best: Array(8).fill(0) }, { best: [-1] }, { best: [601] }, { medals: [4] }, { medals: [1.5] }, { medals: Array(10).fill(0) },
    { day: "včera" }, { lastDone: "2026-1-1" }, { base: -1 }, { streak: 1.5 }, { done: 1 }, { hard: "ano" }]) expect(() => readRuns(bad), JSON.stringify(bad)).toThrow();
});

test("ve hře: na každém ostrově je trať se schůdnými branami; robot každou dojede a jeho čas odpovídá uloženému par", async ({ page }) => {
  test.setTimeout(400000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.setItem('opiceVycvik','1');" + readFileSync(new URL("../bot-casovka.js", import.meta.url), "utf8") + "}");
  const info = await ev(`()=>{start(0);renderer.render=()=>{};return {old:side.routes.length,all:trials.all().map(a=>a.title),tracks:trials.tracks.map(a=>({id:a.id,title:a.title,index:a.index,slot:a.slot,limit:a.limit,silver:a.silver,gold:a.gold,par:a.par,
    start:{loot:+Math.min(...loot.map(q=>Math.hypot(q.x-a.start.x,q.z-a.start.z))).toFixed(1),spawn:+Math.hypot(a.start.x-realms[a.id].spawn.x,a.start.z-realms[a.id].spawn.z).toFixed(1),h:+a.start.y.toFixed(1)},
    gates:a.nodes.map(n=>({kind:n.kind,h:+height(n.x,n.z).toFixed(1),wall:solidWalls.some(w=>Math.abs(n.x-w.x)<(w.rx||w.r)+1.1&&Math.abs(n.z-w.z)<(w.rz||w.r)+1.1)}))}))}}`);
  expect(info.old).toBe(2);
  expect(info.tracks.map((a) => a.id), "trať je na všech sedmi ostrovech bez ruční trati").toEqual([1, 2, 3, 4, 6, 7, 8]);
  expect(info.all).toHaveLength(TRACK_COUNT);
  expect(new Set(info.all).size).toBe(TRACK_COUNT);
  for (const a of info.tracks) {
    expect([a.index, a.slot]).toEqual([info.tracks.indexOf(a) + 2, info.tracks.indexOf(a)]);
    expect(a.par).toBe(PAR[a.id]);
    expect(a.start.loot, "totem nestojí na sbírané věci").toBeGreaterThan(1.9);
    expect(a.start.spawn, "totem je u místa přistání").toBeLessThan(9);
    expect(a.gates).toHaveLength(6);
    a.gates.forEach((g, j) => {
      expect(g.wall).toBe(false);
      if (j < 5) { expect(g.kind).toBe(0); expect(g.h).toBeGreaterThan(0.75); } else { expect(g.kind).toBe(4); expect(g.h).toBeLessThan(-0.9); }
    });
  }
  for (let k = 0; k < info.tracks.length; k++) {
    const r = await ev(`()=>runBot(${k})`);
    console.log("robot na trati " + info.tracks[k].title + ": " + JSON.stringify(r));
    expect(r.ok, info.tracks[k].title + " jde dojet").toBe(true);
    expect(Math.abs(r.time - PAR[r.id]) / PAR[r.id], info.tracks[k].title + ": uložený par odpovídá měření (" + r.time + " s)").toBeLessThan(0.1);
    expect(r.medal, "robot dojede v limitu").toBeGreaterThan(0);
  }
  noErrors(errors);
});

test("ve hře: medaile a odměny, rekord, vypršení času, denní výzva, těžší svět, uložení", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);renderer.render=()=>{};immortal=true;const out={};
    const a=trials.tracks[0];
    const runIn=(seconds)=>{P.set(a.start.x+.5,a.start.y,a.start.z+.5);vy=0;ground=true;nearby();trials.begin(0);if(cinema)endFilm();
      if(!trials.run)return "nezačala";trials.run.left=a.limit-seconds;
      for(const n of a.nodes){P.set(n.x,Math.max(.3,height(n.x,n.z)),n.z);surf=n.kind===4;trials.step(.001)}surf=false;return trials.run?"běží":"cíl"};
    out.hint=(P.set(a.start.x+.5,a.start.y,a.start.z+.5),nearby(),tick(prev+16),hintBox.textContent);
    // surfová brána se bez surfu nepočítá
    P.set(a.start.x+.5,a.start.y,a.start.z+.5);trials.begin(0);if(cinema)endFilm();
    for(const n of a.nodes){P.set(n.x,2,n.z);surf=false;trials.step(.001)}out.noSurf=trials.run?trials.run.gate:-1;trials.cancel();
    const b0=p.b;
    out.bronze=runIn(a.limit-1);out.afterBronze={medal:p.runs.medals[a.index],best:+p.runs.best[0].toFixed(1),gain:p.b-b0};
    out.again=runIn(a.limit-.5);out.afterAgain={medal:p.runs.medals[a.index],best:+p.runs.best[0].toFixed(1),gain:p.b-b0};
    out.gold=runIn(a.gold-1);out.afterGold={medal:p.runs.medals[a.index],best:+p.runs.best[0].toFixed(1),gain:p.b-b0};
    // čas vyprší
    P.set(a.start.x+.5,a.start.y,a.start.z+.5);trials.begin(0);if(cinema)endFilm();trials.run.left=.05;trials.step(.1);out.timeout=!trials.run;
    // původní ruční trať dostane medaili přes stejné počítadlo
    const b1=p.b;trials.finished(0,side.routes[0].limit*.5);out.oldMedal=p.runs.medals[0];out.oldGain=p.b-b1;
    // stránka
    side.open();out.page=$("panel").innerText;play();
    return out}`);
  expect(r.hint).toBe("E • Časovka · Sopečný okruh");
  expect(r.noSurf, "poslední brána chce surf").toBe(5);
  expect(r.bronze).toBe("cíl");
  expect(r.afterBronze.medal).toBe(1);
  expect(r.afterBronze.gain).toBe(10);
  expect(r.afterAgain, "horší čas nic nezmění").toEqual({ medal: 1, best: r.afterBronze.best, gain: 10 });
  expect(r.afterGold.medal).toBe(3);
  expect(r.afterGold.gain, "bronz 10 + stříbro 20 + zlato 40").toBe(70);
  expect(r.afterGold.best).toBeLessThan(r.afterBronze.best);
  expect(r.timeout).toBe(true);
  expect([r.oldMedal, r.oldGain]).toEqual([3, 70]);
  expect(r.page).toContain("Denní výzva");
  expect(r.page).toContain("Časovky na ostrovech · medaile 2 / 9");
  expect(r.page).toContain("Sopečný okruh");
  expect(r.page).not.toContain("Těžší svět");
  // denní výzva, těžší svět a uložení
  const d = await ev(`()=>{const out={};const c=trials.challenge();out.type=c.type;const r=p.runs;r.done=false;
    if(c.type==="beasts"){p.kills=r.base+c.target}else if(c.type==="bananas"){p.b=r.base+c.target}else{trials.medalToday=true}
    const b0=p.b;trials.step(.016);out.done=r.done;out.gain=p.b-b0;out.streak=r.streak;out.lastDone=r.lastDone===r.day;
    const b1=p.b;trials.step(.016);out.onlyOnce=p.b===b1;
    // těžší svět jen po korunovaci
    trials.toggleHard();out.hardBefore=r.hard;p.seals.fill(true);p.guardians.fill(true);p.crowned=true;trials.toggleHard();out.hardOn=r.hard;play();
    const a=animals.find(x=>!x.dead);const deal=()=>{a.hp=1e6;a.dead=0;a.stun=0;fightCombo.reset?.();const h=a.hp;damage(a,150);return h-a.hp};
    r.hard=false;const soft=deal();r.hard=true;out.dealt=+(soft/deal()).toFixed(2);
    immortal=false;p.hp=maxHealth();const h0=p.hp;bite(a);out.bite=h0-p.hp;out.biteBase=12+a.k*2;immortal=true;
    side.open();out.page=$("panel").innerText;play();
    const raw=snapshot();out.saved=parseSave(raw).runs;out.same=JSON.stringify(out.saved)===JSON.stringify(p.runs);
    const old=JSON.parse(raw);delete old.runs;out.oldSave=JSON.stringify(parseSave(JSON.stringify(old)).runs);
    out.rejected=0;for(const bad of [{medals:[9]},{best:"x"},{day:"zítra"},7]){try{parseSave(JSON.stringify({...JSON.parse(raw),runs:bad}))}catch{out.rejected++}}
    return out}`);
  expect(d.done, "denní výzva (" + d.type + ") se splní").toBe(true);
  expect(d.gain).toBeGreaterThanOrEqual(30);
  expect([d.streak, d.lastDone, d.onlyOnce]).toEqual([1, true, true]);
  expect([d.hardBefore, d.hardOn]).toEqual([false, true]);
  expect(d.dealt, "šelma vydrží o polovinu víc").toBe(HARD.toughness);
  expect(d.bite, "kousnutí je o polovinu silnější").toBe(Math.round(d.biteBase * HARD.biteBoost));
  expect(d.page).toContain("Těžší svět");
  expect(d.page).toContain("Splněno");
  expect(d.same).toBe(true);
  expect(d.oldSave).toBe(JSON.stringify(freshRuns()));
  expect(d.rejected).toBe(4);
  noErrors(errors);
});
