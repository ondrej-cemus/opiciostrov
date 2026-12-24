// 5.3.0: Vesnice roste – stavby za banány a materiál, výhody, uložená pozice a průvodce (pravidla v src/town.js)
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { BUILDINGS, BUILDER, PERKS, MATERIALS, freshTown, readTown, spentFor, budget, levelOf, builtCount, totalLevels, nextLevel, missing, canBuild, build,
  fistBoost, stoneBonus, healthBoost, bananaHeal, showsTreasures, guideOf, priceText, missingText, peckTarget, hoverSpot } from "../../src/town.js";

test("ceník: čtyři stavby, sedm stupňů, ceny rostou a všechno dohromady stojí 750 banánů", () => {
  expect(BUILDINGS.map((b) => b.id)).toEqual(["workshop", "kitchen", "tower", "nest"]);
  expect(totalLevels).toBe(7);
  for (const b of BUILDINGS) {
    b.levels.forEach((lv, k) => {
      expect(lv.bananas).toBeGreaterThan(0);
      expect(lv.perk.length).toBeGreaterThan(20);
      if (k) expect(lv.bananas).toBeGreaterThan(b.levels[k - 1].bananas);
    });
  }
  expect(spentFor(BUILDINGS.map((b) => b.levels.length))).toBe(750);
  expect(Math.min(...BUILDINGS.map((b) => b.levels[0].bananas)), "první stavba je dostupná brzy").toBeLessThanOrEqual(40);
  expect(priceText(BUILDINGS[0].levels[0])).toBe("40 banánů · 10 kamínků");
  expect(priceText(BUILDINGS[1].levels[0])).toBe("40 banánů · 2 kokosy");
  expect(priceText({ bananas: 1, stones: 1, coconuts: 1 })).toBe("1 banán · 1 kamínek · 1 kokos");
});

test("rozpočet: banány se neodečítají, počítá se nasbírané minus utracené; stavba bere materiál z batohu", () => {
  const town = freshTown(), bag = [0, 12, 5, 3, 0];
  expect(budget(55, town)).toBe(55);
  expect(canBuild(town, 0, 39, bag)).toBe(false);
  expect(missing(town, 0, 39, bag)).toEqual({ bananas: 1, stones: 0, coconuts: 0 });
  expect(missingText(missing(town, 0, 39, [0, 4, 0, 0, 0]))).toBe("Chybí 1 banán, 6 kamínků");
  expect(canBuild(town, 0, 40, [0, 9, 0, 0, 0])).toBe(false);
  const done = build(town, 0, 55, bag);
  expect(done.town).toEqual({ spent: 40, built: [1, 0, 0, 0] });
  expect(done.bag).toEqual([0, 2, 5, 3, 0]);
  expect([town, bag], "vstupy se nemění").toEqual([freshTown(), [0, 12, 5, 3, 0]]);
  expect(budget(55, done.town)).toBe(15);
  expect(build(done.town, 1, 55, done.bag), "na kuchyni už rozpočet nestačí").toBeNull();
  // hotová stavba už nejde stavět dál
  const full = { spent: 750, built: [2, 2, 1, 2] };
  for (let i = 0; i < 4; i++) { expect(nextLevel(full, i)).toBeNull(); expect(missing(full, i, 9999, [0, 99, 99, 99, 99])).toBeNull(); expect(build(full, i, 9999, [0, 99, 99, 99, 99])).toBeNull(); }
  expect([builtCount(full), levelOf(full, "tower"), levelOf(full, "nest")]).toEqual([7, 1, 2]);
});

test("uložená pozice: starší pozice bez vesnice se načte prázdná; neplatné hodnoty se odmítnou", () => {
  expect(readTown(undefined, 500)).toEqual(freshTown());
  expect(readTown({ spent: 160, built: [2, 0, 0, 0] }, 200)).toEqual({ spent: 160, built: [2, 0, 0, 0] });
  expect(readTown({ built: [] }, 0)).toEqual(freshTown());
  const bad = [null, [], "x", { built: "x" }, { built: [3] }, { built: [0, 0, 2] }, { built: [-1] }, { built: [1.5] }, { built: [0, 0, 0, 0, 1] },
    { spent: 0, built: [1] }, { spent: 41, built: [1] }, { spent: 40, built: [1, 0, 0, 0], extra: 1 } && { spent: 39, built: [1] }];
  for (const raw of bad) expect(() => readTown(raw, 9999), JSON.stringify(raw)).toThrow();
  expect(() => readTown({ spent: 40, built: [1] }, 39), "utraceno víc, než bylo nasbíráno").toThrow();
});

test("výhody podle stupně a průvodce", () => {
  const t = (built) => ({ spent: spentFor(built), built });
  expect([0, 1, 2].map((k) => fistBoost(t([k, 0, 0, 0])))).toEqual([1, 1.15, 1.3]);
  expect([0, 1, 2].map((k) => stoneBonus(t([k, 0, 0, 0])))).toEqual([0, 1, 2]);
  expect([0, 1, 2].map((k) => healthBoost(t([0, k, 0, 0])))).toEqual([1, 1.1, 1.2]);
  expect([0, 1, 2].map((k) => bananaHeal(t([0, k, 0, 0])))).toEqual([3, 4, 5]);
  expect([showsTreasures(t([0, 0, 0, 0])), showsTreasures(t([0, 0, 1, 0]))]).toEqual([false, true]);
  expect(guideOf(t([0, 0, 0, 0]))).toBeNull();
  expect(guideOf(t([0, 0, 0, 2])).every).toBeLessThan(guideOf(t([0, 0, 0, 1])).every);
  expect(guideOf(t([0, 0, 0, 2])).stun).toBeGreaterThan(guideOf(t([0, 0, 0, 1])).stun);
  expect([fistBoost(undefined), healthBoost(null), bananaHeal(undefined)], "bez vesnice platí původní hodnoty").toEqual([1, 1, 3]);
  // koho klovnout: jen útočící, živou, neomráčenou šelmu v dosahu a nejbližší z nich; ne během odpočinku
  const g = PERKS.guide[1], beasts = [{ d: 4, hunting: false }, { d: 6, hunting: true }, { d: 3, hunting: true, dead: true }, { d: 5, hunting: true }, { d: 2, hunting: true, stunned: true }];
  expect(peckTarget(g, 0, beasts)).toBe(3);
  expect(peckTarget(g, 0.1, beasts)).toBe(-1);
  expect(peckTarget(null, 0, beasts)).toBe(-1);
  expect(peckTarget(g, 0, [{ d: g.reach + 1, hunting: true }])).toBe(-1);
  const h = hoverSpot(1.3, 1.5);
  expect(Math.hypot(h.x, h.z)).toBeLessThan(2.5);
  expect(h.y).toBeGreaterThan(2.5);
  expect([MATERIALS.stones, MATERIALS.coconuts]).toEqual([1, 3]);
});

test("ve hře: parcely stojí na volném místě, stavba utratí rozpočet a materiál, evoluce se nemění, pozice se uloží a načte", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);renderer.render=()=>{};
    const out={fresh:JSON.stringify(p.town)};
    // umístění: mimo okruh aut (střed 27;22, poloměr 17), mimo sbírané věci, stromy, původní překážky a revíry šelem
    out.spots=town.plots.map(q=>({road:+Math.abs(Math.hypot(q.x-27,q.z-22)-17).toFixed(1),loot:+Math.min(...loot.map(a=>Math.hypot(a.x-q.x,a.z-q.z))).toFixed(1),
      tree:+Math.min(...trees.map(a=>Math.hypot(a.x-q.x,a.z-q.z))).toFixed(1),wall:walls.some(w=>Math.abs(q.x-w.x)<(w.rx||w.r)+1.8&&Math.abs(q.z-w.z)<(w.rz||w.r)+1.8),
      beast:+Math.min(...animals.map(a=>Math.hypot(a.x-q.x,a.z-q.z))).toFixed(1),y:+q.y.toFixed(1),collider:solidWalls.some(w=>w.town&&w.x===q.x&&w.z===q.z)}));
    out.wallsUntouched=walls.every(w=>!w.town);
    // hráč parcelou neprojde
    const q=town.plots[0];P.set(q.x+.3,q.y,q.z+.2);nearby();resolveWalls();out.pushed=+Math.hypot(P.x-q.x,P.z-q.z).toFixed(2);
    // nic nejde postavit bez banánů
    town.buy(0);out.none=JSON.stringify(p.town);
    // 60 banánů, 12 kamínků: dílna ano, kuchyně ne (není kokos ani rozpočet)
    p.b=60;p.bag[1]=12;evolve();const level=l,key0=town.model.geometry.uuid;
    town.buy(0);town.buy(1);play();
    out.after={town:p.town,bananas:p.b,stones:p.bag[1],level:l===level,modelChanged:town.model.geometry.uuid!==key0,budget:60-p.town.spent};
    out.fist=[];const beast=animals.find(a=>!a.dead);
    // uložení a načtení
    const raw=snapshot();out.saved=JSON.parse(raw).town;out.loaded=parseSave(raw).town;
    const old=JSON.parse(raw);delete old.town;out.oldSave=parseSave(JSON.stringify(old)).town;
    out.rejected=0;for(const bad of [{spent:0,built:[1,0,0,0]},{spent:40,built:[1,0,0,9]},{spent:9999,built:[2,2,1,2]},"x"]){try{parseSave(JSON.stringify({...JSON.parse(raw),town:bad}))}catch{out.rejected++}}
    // kuchyně: zdraví a léčení
    p.b=900;evolve();p.bag[3]=20;p.bag[1]=60;const hp0=maxHealth();town.buy(1);out.hp=[hp0,maxHealth()];town.buy(1);out.hp.push(maxHealth());
    play();p.hp=10;const b0=p.b;reward(2,0);out.heal=p.hp-10;out.rewardKeepsEvolution=p.b===b0+2;
    out.page=(town.open(),$("panel").innerText);play();
    return out}`);
  expect(r.fresh).toBe(JSON.stringify(freshTown()));
  for (const s of r.spots) {
    expect(s.road, "parcela neleží na okruhu aut").toBeGreaterThan(5.5);
    expect(s.loot, "parcela nezakrývá sbíranou věc").toBeGreaterThan(2.6);
    expect(s.tree).toBeGreaterThan(3.5);
    expect(s.wall).toBe(false);
    expect(s.beast, "parcela není v revíru šelmy").toBeGreaterThan(13);
    expect(s.y).toBeGreaterThan(1.2);
    expect(s.collider, "parcela je pevná překážka").toBe(true);
  }
  expect(r.wallsUntouched, "původní seznam překážek se nemění").toBe(true);
  expect(r.pushed, "hráč parcelou neprojde").toBeGreaterThan(1.7);
  expect(r.none).toBe(JSON.stringify(freshTown()));
  expect(r.after).toEqual({ town: { spent: 40, built: [1, 0, 0, 0] }, bananas: 60, stones: 2, level: true, modelChanged: true, budget: 20 });
  expect(r.saved).toEqual({ spent: 40, built: [1, 0, 0, 0] });
  expect(r.loaded).toEqual({ spent: 40, built: [1, 0, 0, 0] });
  expect(r.oldSave, "starší pozice bez vesnice").toEqual(freshTown());
  expect(r.rejected, "všechny čtyři chybné pozice odmítnuty").toBe(4);
  expect(r.hp[1]).toBe(Math.round(r.hp[0] * 1.1));
  expect(r.hp[2]).toBe(Math.round(r.hp[0] * 1.2));
  expect(r.heal, "banán s kuchyní 2. stupně léčí 5 místo 3").toBe(10);
  expect(r.rewardKeepsEvolution).toBe(true);
  expect(r.page).toContain("Rozpočet:");
  expect(r.page).toContain("Kuchyně · 2. stupeň");
  expect(r.page).toContain("Rozhledna · staveniště");
  noErrors(errors);
});

test("ve hře: dílna zesílí pěst, rozhledna ukáže poklady, stavitel jde navigovat a průvodce klovne útočící šelmu", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);renderer.render=()=>{};immortal=true;
    const out={};
    // navigace ke staviteli a nápověda u něj
    town.go();out.goal=navGoal()===town.builder;
    P.set(town.builder.x+1,town.builder.y,town.builder.z);vy=0;ground=true;nearby();for(let i=0;i<6;i++)tick(prev+16);
    out.hint=hintBox.textContent;out.goalCleared=!town.goal;
    // pěst bez dílny a s dílnou 2. stupně na stejné šelmě
    const a=animals.find(x=>!x.dead);
    const hit=()=>{a.dead=0;a.hp=1e6;fightCombo.reset?.();const h=a.hp;damage(a,100*fistBoost(p.town));return h-a.hp};
    const base=hit();p.b=2000;p.bag[1]=99;p.bag[3]=99;town.buy(0);town.buy(0);play();
    fightCombo.reset?.();const boosted=hit();out.fist=+(boosted/base).toFixed(2);
    // rozhledna: značky pokladů na mapě
    const marks=()=>{let n=0;const g={fillStyle:"",strokeStyle:"",lineWidth:0,beginPath(){},rect(){n++},fill(){},stroke(){},moveTo(){},lineTo(){}};town.mapMarks(g,()=>{});return n};
    out.marksBefore=marks();town.buy(2);play();out.marksAfter=marks();p.side.dug[0]=true;out.marksDug=marks();
    // průvodce: bez pelíšku nic, s pelíškem klovne útočící šelmu poblíž a pak odpočívá
    a.hp=1e6;a.dead=0;a.stun=0;a.o.position.set(P.x+3,P.y,P.z);a.hunting=true;
    town.step(.1);out.noGuide=a.stun;
    a.hunting=false;town.buy(3);play();for(let i=0;i<60;i++)town.step(.1);out.calm=a.stun;a.hunting=true;a.stun=0;
    for(let i=0;i<40&&!a.stun;i++){a.hunting=true;town.step(.1)}
    out.stun=+a.stun.toFixed(2);out.birdVisible=(town.draw(P),town.bird.visible);
    a.stun=0;a.hunting=true;town.step(.1);out.resting=a.stun;
    out.town=p.town;return out}`);
  expect(r.goal, "šipka vede ke staviteli").toBe(true);
  expect(r.hint).toBe("E • Stavitel Bambus");
  expect(r.goalCleared, "navigace se u stavitele sama zruší").toBe(true);
  expect(r.fist, "dílna 2. stupně: rána o 30 % silnější").toBe(1.3);
  expect([r.marksBefore, r.marksAfter, r.marksDug]).toEqual([0, 5, 4]);
  expect(r.noGuide, "bez pelíšku nikdo neklove").toBe(0);
  expect(r.calm, "klidnou šelmu průvodce neklove").toBe(0);
  expect(r.stun, "průvodce 1. stupně omráčí na 0,8 s").toBe(0.8);
  expect(r.birdVisible).toBe(true);
  expect(r.resting, "po klovnutí průvodce odpočívá").toBe(0);
  expect(r.town.built).toEqual([2, 0, 1, 1]);
  noErrors(errors);
});
