// 4.9.1: emoce opice a čitelný souboj
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { createMood, faceFor, bodyFor, strength, EMOTIONS, NEUTRAL } from "../../src/emotion.js";
import { FIGHT, nextSeries, isCritical, hitDamage, lungeHits, windupPose, hitReaction, REACTIONS, comboTier, rewardChips } from "../../src/fight.js";

test("nálada: silnější emoce přebije slabší, slabší ji nepřeruší, po čase odezní", () => {
  const mood = createMood();
  expect(mood.current(0)).toBeNull();
  expect(mood.set("joy", 1)).toBe(true);
  expect(mood.current(1.2).kind).toBe("joy");
  expect(mood.set("focus", 1.3), "soustředění nepřeruší radost").toBe(false);
  expect(mood.set("hurt", 1.4), "bolest ano").toBe(true);
  expect(mood.current(1.5).kind).toBe("hurt");
  expect(mood.current(1.4 + EMOTIONS.hurt.time + 0.01)).toBeNull();
  expect(mood.set("nesmysl", 5)).toBe(false);
  // opakované nastavení téže emoce ji prodlouží, ale nezačne od začátku
  mood.set("focus", 10); mood.set("focus", 10.2);
  expect(mood.current(10.3).age).toBeCloseTo(0.3, 9);
  expect(mood.current(10.5).kind).toBe("focus");
  mood.reset();
  expect(mood.current(10.3)).toBeNull();
});

test("výraz: plynule nabíhá a doznívá, každá emoce vypadá jinak, bez emoce je obličej beze změny", () => {
  expect(faceFor(null)).toBe(NEUTRAL);
  expect(bodyFor(null)).toEqual({ hop: 0, arms: 0, back: 0 });
  const at = (kind, age) => ({ kind, age, left: EMOTIONS[kind].time - age, f: age / EMOTIONS[kind].time });
  for (const kind of Object.keys(EMOTIONS)) {
    expect(strength(at(kind, 0))).toBe(0);
    expect(strength(at(kind, EMOTIONS[kind].time * 0.5))).toBe(1);
    expect(strength(at(kind, EMOTIONS[kind].time))).toBe(0);
    let last = 0;
    for (let age = 0; age <= EMOTIONS[kind].time; age += 1 / 120) { const f = faceFor(at(kind, age)); expect(Math.abs(f.brow - last), kind + " bez skoku").toBeLessThan(0.03); last = f.brow; }
  }
  const mid = (kind) => faceFor(at(kind, EMOTIONS[kind].time * 0.5));
  expect(mid("startle").eye).toBeGreaterThan(1.2);   // vytřeštěné oči, zdvižené obočí
  expect(mid("startle").brow).toBeGreaterThan(0.05);
  expect(mid("hurt").eye).toBeLessThan(0.3);          // zavřené oči, zamračení
  expect(mid("hurt").tilt).toBeGreaterThan(0.3);
  expect(mid("joy").mouthW).toBeGreaterThan(0.19);    // široký úsměv
  expect(mid("focus").tilt).toBeGreaterThan(0.2);
  expect(bodyFor(at("startle", 0.14)).hop).toBeGreaterThan(0.1);
  expect(bodyFor(at("startle", 0.14)).arms).toBeGreaterThan(0.5);
  expect(bodyFor(at("focus", 0.2)).hop).toBe(0);
});

test("souboj: kritický je každý třetí zásah série, příprava útoku je plynulá, reakce se liší podle druhu", () => {
  expect(nextSeries(0, -99, 5, 2.5)).toBe(1);
  expect(nextSeries(2, 4, 5, 2.5)).toBe(3);
  expect(nextSeries(2, 1, 5, 2.5)).toBe(1);
  expect([1, 2, 3, 4, 5, 6, 0].map(isCritical)).toEqual([false, false, true, false, false, true, false]);
  expect(hitDamage(20, false)).toBe(20);
  expect(hitDamage(20, true)).toBe(30);
  expect(lungeHits(1.5, 0)).toBe(true);
  expect(lungeHits(FIGHT.lunge + 0.01, 0), "kdo uhnul z dosahu, zásah nedostane").toBe(false);
  expect(lungeHits(1.5, 3)).toBe(false);
  expect(FIGHT.windup).toBeLessThan(FIGHT.cycle / 2);
  let prev = windupPose(0);
  expect(prev).toEqual({ y: 1, xz: 1, z: 1 });
  for (let f = 0.01; f <= 1.0001; f += 0.01) { const w = windupPose(f); expect(Math.abs(w.y - prev.y)).toBeLessThan(0.05); prev = w; }
  expect(windupPose(0.75).y, "přikrčení").toBeLessThan(0.85);
  expect(windupPose(1).z, "výpad vpřed").toBeGreaterThan(1.15);
  expect(REACTIONS.length).toBe(8);
  const shapes = new Set();
  for (let k = 0; k < 8; k++) {
    for (let age = -0.1; age < 0.4; age += 0.01) { const r = hitReaction(k, age); for (const v of [r.y, r.xz, r.z]) { expect(v).toBeGreaterThan(0.7); expect(v).toBeLessThan(1.3); } expect(Math.abs(r.roll)).toBeLessThan(0.45); }
    expect(hitReaction(k, FIGHT.flash + 0.01)).toEqual({ roll: 0, y: 1, xz: 1, z: 1 });
    const r = hitReaction(k, FIGHT.flash / 2);
    shapes.add([r.roll, r.y, r.xz, r.z].map((v) => v.toFixed(2)).join());
  }
  expect(shapes.size, "sedm různých reakcí (lev a tygr mají stejnou)").toBe(7);
  expect([0, 1, 2, 3, 4, 5, 6, 9].map(comboTier)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  expect(rewardChips({ bananas: 8, xp: 20, stones: 4, coconuts: 1 })).toEqual(["+8 banánů", "+20 XP", "+4 kamínky", "+1 kokos"]);
  expect(rewardChips({ bananas: 1, xp: 0, stones: 5, coconuts: 2 })).toEqual(["+1 banán", "+5 kamínků", "+2 kokosy"]);
});

const setup = `const a=animals.find(b=>!b.dead);for(const b of animals)if(b!==a){b.o.position.set(300,0,300);b.x=300;b.z=300}
  immortal=false;free=false;P.set(-40,height(-40,-30),-30);vy=0;ground=true;yaw=0;nearby();p.hp=health[l];
  const near=()=>{a.o.position.set(P.x+1.2,height(P.x+1.2,P.z),P.z);a.x=a.o.position.x;a.z=a.o.position.z;a.fear=0;a.stun=0;a.hunting=true;a.close=true};`;

test("ve hře: šelma útok ohlásí, zásah přijde až po přípravě, uhnutím se mu dá vyhnout a odstup útoků je stejný jako dřív", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{${setup}
    const out={},unit=a.unit,hit=12+a.k*2;
    near();a.cool=0;a.windup=0;
    // 1) příprava: po dobu přípravy žádné zranění, vykřičník je vidět, šelma je přikrčená
    let started=-1,hurtAt=-1,minY=9,warn=false;const hp0=p.hp;
    for(let i=0;i<120&&hurtAt<0;i++){tick(prev+16);if(started<0&&a.windup)started=t;if(a.windup){minY=Math.min(minY,a.o.scale.y/unit);warn=warn||!$("beastWarn").hidden}if(p.hp<hp0-1)hurtAt=t}
    const lost=hp0-p.hp;for(let i=0;i<4;i++)tick(prev+16);
    out.first={delay:+(hurtAt-started).toFixed(2),lost:+lost.toFixed(1),expected:hit,crouch:+minY.toFixed(2),warn,face:+player.expr.eye.toFixed(2)};
    // 2) druhý útok: odstup od prvního = 1,23 s jako dřív
    let second=-1;const hp1=p.hp;for(let i=0;i<200&&second<0;i++){near();tick(prev+16);if(p.hp<hp1-1)second=t}
    out.gap=+(second-hurtAt).toFixed(2);
    // 3) uhnutí: jakmile začne příprava, odběhnu – zásah nepřijde
    near();a.cool=0;a.windup=0;let n=0;while(!a.windup&&n++<60)tick(prev+16);
    const hp2=p.hp;P.x-=7;nearby();for(let i=0;i<60;i++)tick(prev+16);
    out.dodge={hurt:hp2-p.hp>1,windup:a.windup||0};
    // 4) zásah šelmu z přípravy vyruší
    P.x+=7;nearby();near();a.cool=0;a.windup=0;n=0;while(!a.windup&&n++<60){near();tick(prev+16)}
    const hp3=p.hp;fightCombo.reset();damage(a,1);const cancelled=!a.windup;for(let i=0;i<40;i++)tick(prev+16);
    out.interrupt={cancelled,hurt:hp3-p.hp>1};
    // 5) po všem má šelma zase svou velikost
    a.fear=0;a.windup=0;a.flash=0;for(let i=0;i<5;i++)tick(prev+16);
    out.scale=[a.o.scale.x/unit,a.o.scale.y/unit,a.o.scale.z/unit].map(v=>+v.toFixed(3));
    return out}`);
  console.log("Příprava útoku:", JSON.stringify(r));
  expect(r.first.delay, "zásah až po přípravě").toBeGreaterThan(FIGHT.windup - 0.04);
  expect(r.first.delay).toBeLessThan(FIGHT.windup + 0.06);
  expect(r.first.lost, "síla zásahu beze změny (12 + 2 × druh)").toBe(r.first.expected);
  expect(r.first.crouch).toBeLessThan(0.86);
  expect(r.first.warn).toBe(true);
  expect(r.first.face, "opice při zásahu zavře oči").toBeLessThan(0.6);
  expect(r.gap, "odstup útoků jako před 4.9.1").toBeGreaterThan(1.18);
  expect(r.gap).toBeLessThan(1.3);
  expect(r.dodge).toEqual({ hurt: false, windup: 0 });
  expect(r.interrupt).toEqual({ cancelled: true, hurt: false });
  expect(r.scale).toEqual([1, 1, 1]);
  noErrors(errors);
});

test("ve hře: třetí zásah série je kritický a omráčí, vítězství ukáže odměnu a opice se raduje; kreslení beze změny", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{${setup}
    const out={};near();fightCombo.reset();a.hp=65+a.k*12;
    const drop=()=>{const h=a.hp;damage(a,10);const d=h-a.hp;t+=.4;return +d.toFixed(2)};
    const d1=drop(),s1=a.stun,d2=drop(),d3=drop(),s3=a.stun,crit=[...document.querySelectorAll(".hitNumber.crit")].map(e=>e.textContent),d4=drop();
    out.hits=[d1,d2,d3,d4];out.stun=[s1||0,+s3.toFixed(2)];out.crit=crit;
    hud();out.combo={text:$("fightCombo").textContent,tier:$("fightCombo").dataset.tier};
    // pauza delší než okno série: další zásah je zase první
    t+=5;a.hp=65+a.k*12;const d5=drop(),d6=drop(),d7=drop();out.after=[d5,d6,d7];
    // obličej: 7 instancí (oči, odlesky, ústa, obočí), jedno volání kreslení jako dřív
    out.face={count:player.face.count,brows:player.face.instanceColor.array.slice(15,18).some(v=>v>0)};
    // vítězství
    a.hp=1;const b0=p.b,s0=p.bag[1],c0=p.bag[3];damage(a,50);
    out.win={chips:[...document.querySelectorAll("#victory .chip")].map(e=>e.textContent),bananas:p.b-b0,stones:p.bag[1]-s0,coconuts:p.bag[3]-c0,mood:mood.current(t)?.kind};
    for(let i=0;i<12;i++)tick(prev+16);
    out.joy={mouth:+player.mouth.scale.x.toFixed(3),eye:+player.expr.eye.toFixed(2)};
    return out}`);
  console.log("Kritický zásah:", JSON.stringify(r));
  expect(r.hits, "třetí zásah ×1,5").toEqual([10, 10, 15, 10]);
  expect(r.stun[0]).toBe(0);
  expect(r.stun[1]).toBeCloseTo(FIGHT.critStun, 1);
  expect(r.crit).toEqual(["−15!"]);
  expect(r.combo.text).toBe("4× série");
  expect(r.combo.tier).toBe("2");
  expect(r.after, "nová série začíná znovu od jedné").toEqual([10, 10, 15]);
  expect(r.face).toEqual({ count: 7, brows: true });
  expect(r.win.chips).toEqual(["+8 banánů", "+20 XP", "+4 kamínky", "+1 kokos"]);
  expect([r.win.bananas, r.win.stones, r.win.coconuts], "štítky odpovídají skutečné odměně").toEqual([8, 4, 1]);
  expect(r.win.mood).toBe("joy");
  expect(r.joy.mouth, "úsměv").toBeGreaterThan(0.17);
  expect(r.joy.eye).toBeLessThan(0.8);
  noErrors(errors);
});
