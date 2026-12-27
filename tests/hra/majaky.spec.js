// 5.5.0 a 5.5.1: druhá kapitola „Sklopená světla“ – majáky, úlomky čoček, lucerna a finále (src/lights.js).
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openGame, noErrors } from "../helpers.js";
import { ISLES, SHARDS, SITES, REWARD, freshLights, readLights, hasShard, shardCount, canLight, litCount, allLit, takeShard, light, beamOf, lightStatus, survey, planSite, checkSite, PITS, LANTERN, LANTERN_PAR, lanternLimit, lanternWet, finaleDue, finish, planPit, pitPath } from "../../src/lights.js";

test("pravidla: úlomky se sbírají jednou, maják jde rozsvítit jen se třemi, stav se čte bezpečně", () => {
  let s = freshLights();
  expect(s.shards).toEqual(Array(8).fill(0));
  expect(beamOf(s, 0, false), "před korunovací svítí vzhůru").toBe("up");
  expect(beamOf(s, 0, true), "po korunovaci je vyhaslý").toBe("dark");
  expect(light(s, 0), "bez úlomků nejde rozsvítit").toBeNull();
  s = takeShard(s, 0, 1);
  expect(shardCount(s, 0)).toBe(1);
  expect(hasShard(s, 0, 1)).toBe(true);
  expect(takeShard(s, 0, 1), "stejný úlomek podruhé ne").toBeNull();
  expect(takeShard(s, 0, 3), "úlomky jsou jen tři").toBeNull();
  expect(takeShard(s, 8, 0), "ostrovů je osm").toBeNull();
  expect(lightStatus(s, 0)).toBe("Úlomky čočky 1 / 3");
  s = takeShard(takeShard(s, 0, 0), 0, 2);
  expect(canLight(s, 0)).toBe(true);
  expect(lightStatus(s, 0)).toContain("rozsviť");
  s = light(s, 0);
  expect(s.lit[0]).toBe(true);
  expect(beamOf(s, 0, true)).toBe("sea");
  expect(light(s, 0), "podruhé nejde").toBeNull();
  expect(litCount(s)).toBe(1);
  expect(allLit(s)).toBe(false);
  // čtení uložené hry
  expect(readLights(undefined, false), "starší uložená hra dostane výchozí stav").toEqual(freshLights());
  expect(readLights(JSON.parse(JSON.stringify(s)), true)).toEqual(s);
  const bad = (raw, crowned = true) => expect(() => readLights(raw, crowned)).toThrow();
  bad({ ...s, shards: [9, 0, 0, 0, 0, 0, 0, 0] });
  bad({ ...s, shards: [7, 0, 0] });
  bad({ ...s, lit: [true, true, false, false, false, false, false, false] }); // svítí bez úlomků
  bad({ ...s, lit: "ano" });
  bad(s, false); // postup před korunovací
  bad([]);
  expect(REWARD.shard * SHARDS * 8 + REWARD.light * 8, "celá kapitola dá 440 banánů").toBe(440);
});

test("hledání míst: maják i úlomky leží na schůdné pevnině, obsazená místa vynechá", () => {
  // kulatý ostrov o poloměru 50 m se skálou uprostřed
  const world = { height: (x, z) => 6 - Math.hypot(x, z) * 0.12, blocked: (x, z, r) => Math.hypot(x - 10, z) < 6 + r };
  const start = { x: 0, z: 30 }, site = planSite(start, world);
  expect(site).not.toBeNull();
  expect(checkSite(site, start, world)).toEqual([]);
  const map = survey(start, world);
  for (const [x, z] of site.shards) {
    expect(map.dist(x, z)).toBeGreaterThan(0);
    expect(map.path(x, z).at(-1)).toEqual([x, z]);
    expect(Math.hypot(x - 10, z)).toBeGreaterThan(6);
  }
  const taken = planSite(start, world, (x, z, r) => Math.hypot(x - site.tower[0], z - site.tower[1]) < r);
  expect(taken.tower, "obsazené místo vynechá").not.toEqual(site.tower);
  expect(checkSite({ tower: [10, 0], shards: [[200, 200], [0, 20], [0, 10]] }, start, world)).toContain("úlomek 1 není dosažitelný");
  expect(planSite(start, { height: () => -1, blocked: () => false }), "bez pevniny nic nenavrhne").toBeNull();
});

test("ve hře: majáky stojí na volném místě, jsou pevné a tratě časovek se nezměnily", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`async()=>{const L=await import('/src/lights.js');localStorage.setItem('opiceVycvik','1');start(0);renderer.render=()=>{};
    const busy=[...side.spots,...side.treasures,...side.shells,...side.routes.map(r=>r.start),...npcs,town.builder,...town.plots,...trials.tracks.map(a=>a.start),...trials.tracks.flatMap(a=>a.nodes)].filter(Boolean);
    const paths=trials.tracks.flatMap(a=>a.path),gap=(list,q)=>+Math.min(...list.map(a=>Math.hypot((a.x??a[0])-q.x,(a.z??a[1])-q.z))).toFixed(1);
    const out={towers:lights.towers.map(a=>{const sp=a.realm.spawn,near=q=>Math.abs(q.x-sp.x)<90&&Math.abs(q.z-sp.z)<90,ws=solidWalls.filter(near),ts=trees.filter(near);
      const world={height,blocked:(x,z,r)=>{for(const w of ws)if(Math.abs(x-w.x)<(w.rx||w.r)+r&&Math.abs(z-w.z)<(w.rz||w.r)+r)return true;for(const q of ts)if(Math.abs(x-q.x)<r+.7&&Math.abs(z-q.z)<r+.7)return true;return false}};
      return {id:a.id,y:+a.y.toFixed(1),faults:L.checkSite(L.SITES[a.id],sp,world),loot:gap(loot,a),busy:gap(busy,a),path:gap(paths,a),beast:gap(animals,a),tree:gap(trees,a),
        collider:solidWalls.some(w=>w.light===a.id&&w.x===a.x&&w.z===a.z),
        shards:a.shards.map(q=>({y:+q.y.toFixed(1),loot:gap(loot,q),busy:gap(busy,q),tower:+Math.hypot(q.x-a.x,q.z-a.z).toFixed(1)}))}}),
      wallsUntouched:walls.every(w=>!w.light),
      tracks:trials.tracks.map(a=>a.id+":"+a.gates.flat().join(","))};
    const a=lights.towers[2];P.set(a.x+.3,a.y,a.z+.2);nearby();resolveWalls();out.pushed=+Math.hypot(P.x-a.x,P.z-a.z).toFixed(2);
    return JSON.stringify(out)}`));
  expect(r.towers.length).toBe(8);
  for (const a of r.towers) {
    expect(a.faults, "ostrov " + a.id + ": vše dosažitelné").toEqual([]);
    expect(a.y, "maják stojí na souši").toBeGreaterThan(1.2);
    expect(a.loot, "maják nezakrývá sbíranou věc").toBeGreaterThan(3);
    expect(a.busy, "maják není u jiného místa s akcí").toBeGreaterThan(7);
    expect(a.path, "maják nestojí na trati časovky").toBeGreaterThan(5);
    expect(a.beast, "maják není v revíru šelmy").toBeGreaterThan(12);
    expect(a.tree, "maják není ve stromě").toBeGreaterThan(2.5);
    expect(a.collider, "maják je pevná překážka").toBe(true);
    for (const q of a.shards) {
      expect(q.y, "úlomek leží na souši").toBeGreaterThan(1.1);
      expect(q.loot, "úlomek není na sbírané věci").toBeGreaterThan(2);
      expect(q.busy, "úlomek není u jiného místa s akcí").toBeGreaterThan(4);
      expect(q.tower, "úlomek není hned u majáku").toBeGreaterThan(12);
    }
  }
  expect(r.wallsUntouched, "původní překážky světa beze změny").toBe(true);
  expect(r.pushed, "hráč majákem neprojde").toBeGreaterThan(1.6);
  // tratě 5.4.0 musí zůstat přesně stejné (jinak by neplatily změřené časy)
  expect(r.tracks).toEqual([
    "1:21,-153,0,20,-175,0,2,-185,0,-18,-173,0,-17,-151,0,-44,-121,4",
    "2:185,-156,0,200,-172,0,194,-193,0,173,-198,0,157,-182,0,131,-132,4",
    "3:151,16,0,173,17,0,185,-1,0,175,-21,0,153,-22,0,122,-50,4",
    "4:157,182,0,173,198,0,194,193,0,200,172,0,185,156,0,137,129,4",
    "6:-180,155,0,-196,170,0,-191,192,0,-169,198,0,-153,183,0,-127,148,4",
    "7:-149,-20,0,-171,-19,0,-182,0,0,-171,19,0,-149,19,0,-112,41,4",
    r.tracks[6],
  ]);
  noErrors(errors);
});

test("ve hře: před korunovací svítí vzhůru a nic se nesbírá; po ní úlomky, rozsvícení, odměny, uložení a načtení", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);renderer.render=()=>{};immortal=true;
    const out={},a=lights.towers[2],go=(q,d=0)=>{P.set(q.x+d,height(q.x+d,q.z),q.z);vy=0;ground=true;nearby();for(let i=0;i<4;i++)tick(prev+16)};
    out.fresh=JSON.stringify(p.lights);
    // před korunovací
    go(a.shards[0]);out.before=JSON.stringify(p.lights);out.shardHidden=!a.shards[0].m.visible;out.kindBefore=a.kind;
    go(a,2.6);out.labelBefore=lights.nearbyAction(false);lights.nearbyAction(true);out.msgBefore=$("toast").innerText;out.stillFresh=JSON.stringify(p.lights);
    // po korunovaci
    p.runs.done=true; // denní výzva „nasbírej 40 banánů“ by v některé dny přidala 30 banánů navíc (test závisel na datu)
    p.seals.fill(true);p.guardians.fill(true);p.crowned=true;P.set(0,height(0,17),17);for(let i=0;i<3;i++)tick(prev+16);
    out.told=p.lights.told;const b0=p.b;
    go(a.shards[0],6);out.far=p.lights.shards[2];out.shardShown=a.shards[0].m.visible&&a.shards[0].ray.visible;out.kindDark=a.kind;
    go(a.shards[0]);out.one=p.lights.shards[2];out.b1=p.b-b0;out.shardGone=!a.shards[0].m.visible;
    go(a,2.6);out.labelPart=lights.nearbyAction(false);lights.nearbyAction(true);out.notLit=!p.lights.lit[2];
    go(a.shards[1]);go(a.shards[2]);out.all=p.lights.shards[2];out.b3=p.b-b0;
    // 5.5.1: s celou čočkou maják ukáže k ohništi; oheň se nese v lucerně
    go(a.pit);out.pitLabel=lights.nearbyAction(false);
    go(a,2.6);out.labelFull=lights.nearbyAction(false);interact();out.stillDark=!p.lights.lit[2];out.goal=lights.goal;out.pointsToPit=lights.pointer()===a.pit;
    go(a.pit);interact();for(let i=0;i<14;i++)tick(prev+16);out.carrying=!!lights.run;out.limit=lights.run.limit;out.route=$("route").textContent;out.pointsToTower=lights.pointer()===a;
    go(a,2.6);
    out.lit=p.lights.lit[2];out.b4=p.b-b0;out.goalAfter=lights.goal;out.runAfter=!!lights.run;for(let i=0;i<3;i++)tick(prev+16);out.kindLit=a.kind;out.labelLit=lights.nearbyAction(false);
    // stránka a tlačítko v pauze
    pause();out.pauseButton=!!document.querySelector('[data-action="lightsOpen"]');lights.open();out.page=$("extra").textContent;play();
    // uložení a načtení
    const raw=snapshot();out.saved=JSON.stringify(JSON.parse(raw).lights);out.parsed=JSON.stringify(parseSave(raw).lights);
    const old=JSON.parse(raw);delete old.lights;out.oldLoads=JSON.stringify(parseSave(JSON.stringify(old)).lights);
    const cheat=JSON.parse(raw);cheat.lights.lit[0]=true;try{parseSave(JSON.stringify(cheat));out.cheat="prošlo"}catch(e){out.cheat="odmítnuto"}
    return JSON.stringify(out)}`));
  const fresh = JSON.stringify(freshLights());
  expect(r.fresh).toBe(fresh);
  expect(r.before, "před korunovací se úlomek nesebere").toBe(fresh);
  expect(r.shardHidden).toBe(true);
  expect(r.kindBefore).toBe("up");
  expect(r.labelBefore).toBe("Maják");
  expect(r.stillFresh).toBe(fresh);
  expect(r.told, "po korunovaci hra kapitolu oznámí").toBe(true);
  expect(r.far, "úlomek 6 m daleko se nesebere").toBe(0);
  expect(r.shardShown).toBe(true);
  expect(r.kindDark).toBe("dark");
  expect(r.one).toBe(1);
  expect(r.b1).toBe(REWARD.shard);
  expect(r.shardGone).toBe(true);
  expect(r.labelPart).toBe("Maják");
  expect(r.notLit, "s jedním úlomkem maják nerozsvítí").toBe(true);
  expect(r.all).toBe(7);
  expect(r.b3).toBe(REWARD.shard * 3);
  expect(r.pitLabel).toBe("Vzít lucernu");
  expect(r.labelFull).toBe("Maják");
  expect(r.stillDark, "bez ohně maják nerozsvítí").toBe(true);
  expect(r.goal).toBe(2);
  expect(r.pointsToPit, "šipka vede k ohništi").toBe(true);
  expect(r.carrying).toBe(true);
  expect(r.limit).toBe(lanternLimit(3));
  expect(r.route).toContain("Lucerna");
  expect(r.pointsToTower, "s lucernou šipka vede k majáku").toBe(true);
  expect(r.lit, "donesená lucerna maják rozsvítí").toBe(true);
  expect(r.runAfter).toBe(false);
  expect(r.b4).toBe(REWARD.shard * 3 + REWARD.light);
  expect(r.goalAfter).toBe(-1);
  expect(r.kindLit).toBe("sea");
  expect(r.labelLit).toBe("Maják");
  expect(r.pauseButton).toBe(true);
  expect(r.page).toContain("Svítí 1 / 8 majáků");
  expect(r.page).toContain("svítí k moři");
  expect(r.parsed).toBe(r.saved);
  expect(JSON.parse(r.saved).lit[2]).toBe(true);
  expect(r.oldLoads, "uložená hra bez kapitoly se načte").toBe(fresh);
  expect(r.cheat, "rozsvícený maják bez úlomků se odmítne").toBe("odmítnuto");
  noErrors(errors);
});

test("robot dojde od přistání ke všem úlomkům, donese lucernu a rozsvítí všech osm majáků", async ({ page }) => {
  test.setTimeout(600000);
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.setItem('opiceVycvik','1');" + readFileSync(new URL("../bot-majaky.js", import.meta.url), "utf8") + ";start(0);renderer.render=()=>{};immortal=true;p.seals.fill(true);p.guardians.fill(true);p.crowned=true;p.lights.told=true;p.runs.done=true}");
  for (const id of ISLES) {
    const r = await ev(`()=>lightBot(${id})`);
    console.log("maják " + id + ": " + JSON.stringify(r));
    r.shards.forEach((q, k) => expect(q.ok, "ostrov " + id + ", úlomek " + (k + 1) + ": " + JSON.stringify(q)).toBe(true));
    expect(r.label, "ostrov " + id + ": ohniště nabízí lucernu").toBe("Vzít lucernu");
    expect(r.tower.ok, "ostrov " + id + ", lucerna k majáku: " + JSON.stringify(r.tower)).toBe(true);
    expect(r.limit).toBe(lanternLimit(id));
    expect(Math.abs(r.tower.time - LANTERN_PAR[id]) / LANTERN_PAR[id], "ostrov " + id + ": uložený čas lucerny odpovídá měření (" + r.tower.time + " s)").toBeLessThan(0.1);
    expect(r.lit, "ostrov " + id + ": maják svítí").toBe(true);
  }
  expect(await ev("()=>p.lights.lit.every(Boolean)&&p.lights.shards.every(v=>v===7)")).toBe(true);
  // finále: po chvíli se samo spustí, jednou
  const f = JSON.parse(await ev(`()=>{const b=p.b;for(let i=0;i<260;i++)tick(prev+16.7);const out={done:p.lights.done,gain:p.b-b,card:$("saga")?.textContent||"",state};
    chronicle.exit();P.set(lights.dock.x+6,0,lights.dock.z);const b2=p.b;for(let i=0;i<260;i++)tick(prev+16.7);out.again=p.b-b2;out.polaris=skyUniforms.polaris.value;out.ship=lights.ship.visible;
    out.dockDeep=+height(lights.dock.x,lights.dock.z).toFixed(1);pause();lights.open();out.page=$("extra").textContent;out.replay=!!document.querySelector('[data-action="lightsEnding"]');
    const raw=snapshot();out.saved=parseSave(raw).lights.done;const bad=JSON.parse(raw);bad.lights.lit[0]=false;bad.lights.shards[0]=3;try{parseSave(JSON.stringify(bad));out.cheat="prošlo"}catch{out.cheat="odmítnuto"}
    return JSON.stringify(out)}`));
  expect(f.done, "finále proběhlo").toBe(true);
  expect(f.gain).toBe(LANTERN.finale);
  expect(f.card).toContain("Severka");
  expect(f.again, "finále se neopakuje").toBe(0);
  expect(f.polaris, "Severka svítí").toBe(1);
  expect(f.ship, "loď kotví u domova").toBe(true);
  expect(f.dockDeep, "loď stojí ve vodě").toBeLessThan(-0.4);
  expect(f.page).toContain("Severka");
  expect(f.replay).toBe(true);
  expect(f.saved).toBe(true);
  expect(f.cheat, "finále bez osmi majáků se odmítne").toBe("odmítnuto");
  expect(SITES[8].shards.length).toBe(SHARDS);
  noErrors(errors);
});

test("lucerna: zhasne ve vodě, dohoří po limitu, při cestování zmizí; bez celé čočky ji ohniště nedá", async ({ page }) => {
  expect(lanternWet(-1, 0.2, false)).toBe(true);
  expect(lanternWet(3, 3, false)).toBe(false);
  expect(lanternWet(3, 3, true), "surf lucernu zhasne").toBe(true);
  expect(lanternWet(-1, 2.5, false), "skok nad vodou ne").toBe(false);
  let s = freshLights();
  expect(finaleDue(s)).toBe(false);
  s = { ...s, shards: Array(8).fill(7), lit: Array(8).fill(true) };
  expect(finaleDue(s)).toBe(true);
  expect(finish(s).done).toBe(true);
  expect(finish(finish(s)), "finále jen jednou").toBeNull();
  expect(Object.keys(PITS).length).toBe(8);
  for (const id of ISLES) { expect(LANTERN_PAR[id], "změřený čas pro ostrov " + id).toBeGreaterThan(4); expect(lanternLimit(id)).toBe(Math.ceil(LANTERN_PAR[id] * LANTERN.factor)); }
  // hledání ohniště na umělém ostrově
  const world = { height: (x, z) => 6 - Math.hypot(x, z) * 0.12, blocked: (x, z, r) => Math.hypot(x - 10, z) < 6 + r };
  const site = planSite({ x: 0, z: 30 }, world), pit = planPit(site, world);
  expect(pit).not.toBeNull();
  expect(pit.path.length).toBeGreaterThan(40);
  expect(pitPath(pit.pit, site.tower, world).length).toBe(pit.path.length);

  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);renderer.render=()=>{};immortal=true;p.seals.fill(true);p.guardians.fill(true);p.crowned=true;p.lights.told=true;
    const out={},a=lights.towers[0],go=(x,z,n=4)=>{P.set(x,Math.max(height(x,z),0),z);vy=0;ground=true;nearby();for(let i=0;i<n;i++)tick(prev+16)};
    out.pits=lights.towers.map(a=>({id:a.id,y:+a.pit.y.toFixed(1),tower:+Math.hypot(a.pit.x-a.x,a.pit.z-a.z).toFixed(0),loot:+Math.min(...loot.map(q=>Math.hypot(q.x-a.pit.x,q.z-a.pit.z))).toFixed(1),
      wall:solidWalls.some(w=>Math.abs(a.pit.x-w.x)<(w.rx||w.r)+1&&Math.abs(a.pit.z-w.z)<(w.rz||w.r)+1)}));
    go(a.pit.x,a.pit.z);out.early=lights.nearbyAction(false);interact();out.earlyRun=!!lights.run;
    p.lights.shards[0]=7;
    go(a.pit.x,a.pit.z);interact();out.run1=!!lights.run;
    // voda
    let wx=a.pit.x,wz=a.pit.z;for(let d=5;d<140&&height(wx,wz)>-.6;d+=3){wx=a.pit.x+(a.realm.spawn.x-a.realm.x)/67*d;wz=a.pit.z+(a.realm.spawn.z-a.realm.z)/67*d}
    out.waterH=+height(wx,wz).toFixed(1);go(wx,wz,6);out.afterWater=!!lights.run;out.msgWater=$("toast").innerText;
    // limit
    go(a.pit.x,a.pit.z);interact();out.run2=!!lights.run;const lim=lights.run.limit;for(let i=0;i<(lim+1)*60&&lights.run;i++)tick(prev+16.7);out.afterLimit=!!lights.run;out.msgLimit=$("toast").innerText;
    // cestování
    go(a.pit.x,a.pit.z);interact();out.run3=!!lights.run;travel(2);out.afterTravel=!!lights.run;out.lit=p.lights.lit[0];
    return JSON.stringify(out)}`));
  for (const q of r.pits) {
    expect(q.y, "ohniště " + q.id + " je na souši").toBeGreaterThan(1.2);
    expect(q.tower, "ohniště " + q.id + " je přes kus ostrova od majáku").toBeGreaterThan(80);
    expect(q.loot, "ohniště " + q.id + " nezakrývá sbíranou věc").toBeGreaterThan(2.5);
    expect(q.wall, "ohniště " + q.id + " není v překážce").toBe(false);
  }
  expect(r.early).toBe("Ohniště");
  expect(r.earlyRun, "bez celé čočky lucernu nedostane").toBe(false);
  expect(r.run1).toBe(true);
  expect(r.waterH).toBeLessThan(-0.5);
  expect(r.afterWater, "ve vodě lucerna zhasne").toBe(false);
  expect(r.msgWater).toContain("zhasla ve vodě");
  expect(r.run2).toBe(true);
  expect(r.afterLimit, "po limitu lucerna dohoří").toBe(false);
  expect(r.msgLimit).toContain("dohořela");
  expect(r.run3).toBe(true);
  expect(r.afterTravel, "cestování lucernu zruší").toBe(false);
  expect(r.lit).toBe(false);
  noErrors(errors);
});
