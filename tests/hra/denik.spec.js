// 4.8.3: deník a navigace – co dělat, kam jít a proč
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { whyText, directionText, waypointSpot, WAYPOINT } from "../../src/journal.js";

test("proč: každý stav výpravy má vlastní větu a počty souhlasí", () => {
  const base = { crowned: false, stars: 0, allies: 0, isFinal: false, ready: false, seals: 0, sideActive: false };
  expect(whyText(base)).toContain("Chybí 3.");
  expect(whyText({ ...base, seals: 2 })).toContain("Chybí poslední.");
  expect(whyText({ ...base, seals: 1, allies: 3 })).toContain("Strážců máš 3 z 8.");
  expect(whyText({ ...base, ready: true, seals: 3 })).toContain("všechny tři pečeti");
  expect(whyText({ ...base, isFinal: true, allies: 8 })).toContain("osm strážců");
  expect(whyText({ ...base, crowned: true, stars: 5 })).toContain("Zbývá jich 3.");
  expect(whyText({ ...base, crowned: true, stars: 8 })).toContain("v bezpečí");
  expect(whyText({ ...base, sideActive: true })).toContain("Vedlejší výzva");
  const all = [base, { ...base, ready: true }, { ...base, isFinal: true }, { ...base, crowned: true }, { ...base, crowned: true, stars: 8 }, { ...base, sideActive: true }].map(whyText);
  expect(new Set(all).size).toBe(all.length);
});

test("kam: vzdálenost a světová strana; značka v obraze jen když je cíl vidět", () => {
  expect(directionText(152.4, Math.PI * 0.75)).toBe("152 m na jihovýchod");
  expect(directionText(40, 0)).toBe("40 m na sever");
  expect(directionText(1260, -Math.PI / 2)).toBe("1,3 km na západ");
  expect(directionText(3, 1)).toBe("jsi na místě");
  expect(directionText(NaN, 0)).toBe("");
  expect(waypointSpot({ x: 0, y: 0, z: 0.9 }, 50)).toEqual({ left: 50, top: 50 });
  expect(waypointSpot({ x: -0.5, y: 0.5, z: 0.9 }, 50)).toEqual({ left: 25, top: 25 });
  expect(waypointSpot({ x: 0, y: 0, z: 1.01 }, 50), "za kamerou").toBeNull();
  expect(waypointSpot({ x: 0.95, y: 0, z: 0.9 }, 50), "mimo obraz").toBeNull();
  expect(waypointSpot({ x: 0, y: 0.7, z: 0.9 }, 50), "pod horním HUD").toBeNull();
  expect(waypointSpot({ x: 0, y: 0, z: 0.9 }, WAYPOINT.near - 1), "u cíle").toBeNull();
  expect(waypointSpot(null, 50)).toBeNull();
});

test("ve hře: značka cíle sedí na cíli, deník říká co, kam a proč, výzva je pojmenovaná", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`async()=>{
    const N=await import("/src/navigation.js"),out={};
    P.set(10,height(10,20),20);vy=0;ground=true;nearby();
    const goal=navGoal(),b=N.bearingTo(P.x,P.z,goal.x,goal.z),el=$("waypoint");
    // dívám se na cíl: značka je vidět a leží tam, kam se cíl promítá
    yaw=-b;camera(true);cam.updateMatrixWorld();waypointMark();
    const ndc=new T.Vector3(goal.x,height(goal.x,goal.z)+2.4,goal.z).project(cam);
    out.ahead={hidden:el.hidden,left:parseFloat(el.style.left),top:parseFloat(el.style.top),expLeft:(ndc.x*.5+.5)*100,expTop:(-ndc.y*.5+.5)*100,text:el.textContent,dist:Math.round(dist(P,goal))};
    // otočím se zády: značka zmizí (směr dál ukazuje kompas)
    yaw=-b+PI;camera(true);cam.updateMatrixWorld();waypointMark();out.behind=el.hidden;
    // v pauze značka není
    yaw=-b;camera(true);cam.updateMatrixWorld();state="pause";waypointMark();out.paused=el.hidden;state="play";
    // deník: co / kam / proč
    const step=chronicle.now();out.step=step;
    chronicle.book();out.bookNow=$("saga").querySelector(".now")?.textContent||"";chronicle.closeBook();
    // vedlejší výzva: cíl má jméno v HUD i v deníku
    p.side.goal=7;p.side.mail=1;hud();
    out.side={objective:$("objective").textContent,step:chronicle.now(),goalName:side.pointer().name};
    // velká místní mapa a souostroví se vykreslí se značkou severu (barva #ff8a70)
    const hasNorth=id=>{const c=$(id),d=c.getContext("2d").getImageData(c.width-60,0,60,60).data;let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-255)<6&&Math.abs(d[i+1]-138)<8&&Math.abs(d[i+2]-112)<8)n++;return n};
    page("Mapa");out.mapNorth=hasNorth("map");atlas();out.atlasNorth=hasNorth("atlas");
    return out}`);
  console.log("Deník:", JSON.stringify(r));
  expect(r.ahead.hidden).toBe(false);
  expect(Math.abs(r.ahead.left - r.ahead.expLeft)).toBeLessThan(0.05);
  expect(Math.abs(r.ahead.top - r.ahead.expTop)).toBeLessThan(0.05);
  expect(Math.abs(r.ahead.left - 50), "cíl přímo před kamerou je vodorovně uprostřed").toBeLessThan(3);
  expect(r.ahead.text).toBe(r.ahead.dist + " m");
  expect(r.behind).toBe(true);
  expect(r.paused).toBe(true);
  expect(r.step.what).toBe("Zamiř k moři · najdi první pečeť");
  expect(r.step.where).toMatch(/^\d+ m na (sever|jih|východ|západ|severovýchod|severozápad|jihovýchod|jihozápad) · Perlová laguna · 1\/3$/);
  expect(r.step.why).toContain("Chybí 3.");
  expect(r.bookNow).toContain("Teď" + r.step.what);
  expect(r.bookNow).toContain("Proč" + r.step.why);
  expect(r.side.goalName).toBeTruthy();
  expect(r.side.objective).toContain("Výzva · " + r.side.goalName);
  expect(r.side.objective).not.toContain("Sleduj vybraný cíl");
  expect(r.side.step.why).toContain("Vedlejší výzva");
  expect(r.mapNorth).toBeGreaterThan(20);
  expect(r.atlasNorth).toBeGreaterThan(20);
  noErrors(errors);
});
