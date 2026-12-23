// 4.8.2: kompas a minimapa
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { relative, heading, bearingTo, goalOffset, tapeMarks, goalOnTape, northOnRadar, cardinalIndex, CARDINALS, NAV } from "../../src/navigation.js";

const near = (a, b, eps = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(eps);

test("azimuty: sever je −z, východ +x; odchylka cíle má správné znaménko", () => {
  near(bearingTo(0, 0, 0, -10), 0);              // sever
  near(bearingTo(0, 0, 10, 0), Math.PI / 2);     // východ
  near(Math.abs(bearingTo(0, 0, 0, 10)), Math.PI); // jih
  near(bearingTo(0, 0, -10, 0), -Math.PI / 2);   // západ
  near(heading(0), 0);
  // kamera s yaw se dívá směrem (−sin yaw, −cos yaw): cíl přesně před ní má odchylku 0
  for (const yaw of [-3, -1.2, 0, 0.7, 2.9, 7.5]) near(goalOffset(5, 5, yaw, 5 - Math.sin(yaw) * 20, 5 - Math.cos(yaw) * 20), 0, 1e-9);
  expect(goalOffset(0, 0, 0, 10, -10)).toBeGreaterThan(0); // dívám se na sever, cíl na severovýchodě = vpravo
  expect(goalOffset(0, 0, 0, -10, -10)).toBeLessThan(0);
  near(relative(3 * Math.PI), Math.PI);
  near(relative(-Math.PI / 2 - 4 * Math.PI), -Math.PI / 2);
  expect(CARDINALS[cardinalIndex(0)]).toBe("S");
  expect(CARDINALS[cardinalIndex(Math.PI / 2)]).toBe("V");
  expect(CARDINALS[cardinalIndex(-Math.PI / 2)]).toBe("Z");
  expect(CARDINALS[cardinalIndex(Math.PI - 0.01)]).toBe("J");
  expect(CARDINALS[cardinalIndex(-Math.PI + 0.01)]).toBe("J");
});

test("pás kompasu: sever uprostřed při pohledu na sever, cíl mimo pás se přilepí na okraj", () => {
  const north = tapeMarks(0);
  expect(north.find((m) => m.label === "S").x).toBeCloseTo(0, 9);
  expect(north.find((m) => m.label === "V").x).toBeCloseTo(1, 9);
  expect(north.find((m) => m.label === "Z").x).toBeCloseTo(-1, 9);
  expect(north.some((m) => m.label === "J")).toBe(false);
  expect(north.length).toBe(13); // 180° po 15° včetně obou okrajů
  // při pohledu na východ je sever vlevo
  expect(tapeMarks(Math.PI / 2).find((m) => m.label === "S").x).toBeCloseTo(-1, 9);
  for (let h = -3.1; h < 3.1; h += 0.37) {
    const marks = tapeMarks(h);
    expect(marks.length).toBeGreaterThanOrEqual(12);
    for (const m of marks) expect(Math.abs(m.x)).toBeLessThanOrEqual(1 + 1e-9);
  }
  expect(goalOnTape(0)).toEqual({ x: 0, edge: 0 });
  expect(goalOnTape(NAV.span / 4).x).toBeCloseTo(0.5, 9);
  expect(goalOnTape(2.5)).toEqual({ x: 1, edge: 1 });
  expect(goalOnTape(-3)).toEqual({ x: -1, edge: -1 });
  const n = northOnRadar(0);
  expect(n.x).toBeCloseTo(0, 9);
  expect(n.y).toBeCloseTo(-1, 9); // nahoře
});

test("ve hře: kompas souhlasí s kamerou a šipka minimapy míří na stejný cíl jako text navigace", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`async()=>{
    const N=await import("/src/navigation.js");
    P.set(10,height(10,20),20);vy=0;ground=true;nearby();
    const out={};
    const arrowAngle=()=>{ // těžiště žluté šipky cíle (#ffdf4d) na minimapě → úhel od směru nahoru po směru hodin
      map();const c=$("radar"),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let sx=0,sy=0,n=0;
      for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(Math.abs(d[i]-255)<8&&Math.abs(d[i+1]-223)<8&&Math.abs(d[i+2]-77)<10){sx+=x-c.width/2;sy+=y-c.height/2;n++}}
      return n?{angle:Math.atan2(sx,-sy),n}:null};
    // 1) hlavní cíl: postupně se dívám přímo na cíl, 0,6 rad vlevo a vpravo od něj
    const goal=navGoal();out.goal=goal.name;
    const b=N.bearingTo(P.x,P.z,goal.x,goal.z);out.views=[];
    for(const turn of [0,.6,-.6]){
      yaw=-(b+turn);camera(true);cam.updateMatrixWorld();
      const ndc=new T.Vector3(goal.x,height(goal.x,goal.z)+1,goal.z).project(cam),off=N.goalOffset(P.x,P.z,yaw,goal.x,goal.z),a=arrowAngle();
      out.views.push({turn,off:+off.toFixed(4),screenX:+ndc.x.toFixed(3),front:ndc.z<1,arrow:a&&+a.angle.toFixed(2)});
    }
    // 2) vedlejší výzva: text navigace, šipka minimapy i kompas musí vést k jejímu cíli (dřív šipka vedla k hlavnímu)
    p.side.goal=7;p.side.mail=1;const sideGoal=side.pointer();
    yaw=-N.bearingTo(P.x,P.z,goal.x,goal.z);camera(true);
    const expected=N.goalOffset(P.x,P.z,yaw,sideGoal.x,sideGoal.z),a=arrowAngle();
    hud();
    out.side={same:navGoal()===sideGoal,differs:Math.hypot(sideGoal.x-goal.x,sideGoal.z-goal.z)>5,expected:+expected.toFixed(2),arrow:a&&+a.angle.toFixed(2),nav:$("nav").textContent.trim()};
    // 3) pás kompasu: kreslí, při stejném pohledu se nepřekresluje, při otočení ano
    const c=$("compass"),ink=()=>{const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>40)n++;return n};
    const k1=tapeKey;compassTape();const k2=tapeKey;yaw+=.3;compassTape();
    out.tape={ink:ink(),stable:k1===k2,changed:tapeKey!==k2,title:c.title,hidden:c.getAttribute("aria-hidden")};
    return out}`);
  console.log("Navigace:", JSON.stringify(r));
  const [ahead, left, right] = r.views;
  expect(ahead.front).toBe(true);
  expect(Math.abs(ahead.off)).toBeLessThan(0.001);
  expect(Math.abs(ahead.screenX), "cíl přímo před kamerou je uprostřed obrazovky").toBeLessThan(0.06);
  expect(Math.abs(ahead.arrow)).toBeLessThan(0.12);
  // otočím se vpravo od cíle (turn +0,6) → cíl je vlevo: záporná odchylka, vlevo na obrazovce, šipka vlevo
  expect(left.off).toBeCloseTo(-0.6, 3);
  expect(left.screenX).toBeLessThan(-0.2);
  expect(left.arrow).toBeCloseTo(-0.6, 1);
  expect(right.off).toBeCloseTo(0.6, 3);
  expect(right.screenX).toBeGreaterThan(0.2);
  expect(right.arrow).toBeCloseTo(0.6, 1);
  expect(r.side.same).toBe(true);
  expect(r.side.differs, "test má smysl jen když cíl výzvy leží jinde než hlavní cíl").toBe(true);
  expect(Math.abs(Math.atan2(Math.sin(r.side.arrow - r.side.expected), Math.cos(r.side.arrow - r.side.expected))), "šipka minimapy vede k cíli výzvy").toBeLessThan(0.15);
  expect(r.tape.ink).toBeGreaterThan(300);
  expect(r.tape).toMatchObject({ stable: true, changed: true, hidden: "true" });
  expect(r.tape.title).toMatch(/^Díváš se na /);
  noErrors(errors);
});
