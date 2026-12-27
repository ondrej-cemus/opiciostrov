// 5.5.3: zmizelá opice (neplatné číslo v póze) a hra jako výřez po přiblížení stránky na iPhonu.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { heroLabel, firstInvalid, layoutSize } from "../../src/hud-mode.js";

test("pomocné funkce: první neplatná hodnota, velikost plochy při přiblížení, řádek diagnostiky", () => {
  expect(firstInvalid({ a: 1, b: 0, c: -3.5 })).toBe("");
  expect(firstInvalid({ a: 1, rychlost: NaN, c: Infinity })).toBe("rychlost=NaN");
  expect(firstInvalid({ dopad: Infinity })).toBe("dopad=Infinity");
  expect(firstInvalid({ x: undefined })).toBe("x=undefined");
  // bez přiblížení se nic nemění
  expect(layoutSize(402, 714, 1)).toEqual({ w: 402, h: 714, zoomed: false });
  expect(layoutSize(402, 714, undefined)).toEqual({ w: 402, h: 714, zoomed: false });
  expect(layoutSize(402, 714, 1.004)).toEqual({ w: 402, h: 714, zoomed: false });
  // iPhone přiblížený 2,2×: innerWidth hlásí jen výřez, plocha hry zůstává celá
  expect(layoutSize(183, 325, 2.2)).toEqual({ w: 403, h: 715, zoomed: true });
  expect(layoutSize(0, 0, NaN)).toEqual({ w: 1, h: 1, zoomed: false });
  const base = { visible: true, inScene: true, drawn: true, meshes: 16, shown: 16, view: "Široký záběr", arm: 10, hideBelow: 1.37, above: 0, mode: "", scale: 0.93, finite: true, bad: "" };
  expect(heroLabel(base)).not.toContain("póza opravena");
  expect(heroLabel({ ...base, heals: 2, cause: "rychlost=NaN · chůze · čas 12.0 s" })).toContain("hodnoty platné · póza opravena 2× (poprvé: rychlost=NaN · chůze · čas 12.0 s)");
});

test("neplatné číslo v póze opici neschová: hra pózu opraví a příčinu zapíše do diagnostiky", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);immortal=true;const out={};
    const finite=()=>{const h=heroState();return h.finite&&h.drawn&&Number.isFinite(pose.speed)&&Number.isFinite(player.body.position.y)&&Number.isFinite(player.body.rotation.x)};
    for(let i=0;i<30;i++)tick(prev+16.7);out.start=finite();out.heals0=heroState().heals;out.restY=+player.body.position.y.toFixed(2);
    // 1) neplatná vyhlazená rychlost (dřív zůstala napořád)
    pose.speed=NaN;tick(prev+16.7);out.afterSpeedOne=heroState().heals;for(let i=0;i<20;i++)tick(prev+16.7);out.afterSpeed=finite();out.heals1=heroState().heals;out.cause=heroState().cause;
    // 2) neplatný náklon těla a přídavek z emocí
    player.body.rotation.x=NaN;pose.extra.bodyX=NaN;for(let i=0;i<20;i++)tick(prev+16.7);out.afterBody=finite();out.heals2=heroState().heals;out.causeKept=heroState().cause===out.cause;
    // 3) neplatná končetina a hlava za běhu
    keys.KeyW=1;for(let i=0;i<20;i++)tick(prev+16.7);player.limbs[2].rotation.x=NaN;player.head.rotation.y=Infinity;for(let i=0;i<30;i++)tick(prev+16.7);keys={};
    out.afterLimb=finite();out.heals3=heroState().heals;out.moving=pose.speed>1;out.bodyY=+player.body.position.y.toFixed(2);
    out.label=heroLabel(heroState());
    // 4) zdravá hra se neopravuje
    const before=heroState().heals;keys.KeyW=1;keys.ShiftLeft=1;for(let i=0;i<200;i++){if(i%40===0)keys.Space=1;else keys.Space=0;tick(prev+16.7)}keys={};out.extra=heroState().heals-before;
    return JSON.stringify(out)}`));
  expect(r.start).toBe(true);
  expect(r.heals0, "zdravá hra nic neopravuje").toBe(0);
  expect(r.afterSpeedOne, "oprava hned v prvním snímku").toBe(1);
  expect(r.afterSpeed, "po neplatné rychlosti je opice zpět").toBe(true);
  expect(r.heals1).toBe(1);
  expect(r.cause).toContain("rychlost=NaN");
  expect(r.cause).toContain("chůze");
  expect(r.afterBody, "po neplatném náklonu těla je opice zpět").toBe(true);
  expect(r.heals2).toBe(2);
  expect(r.causeKept, "diagnostika drží první příčinu").toBe(true);
  expect(r.afterLimb, "po neplatné končetině a hlavě je opice zpět").toBe(true);
  expect(r.heals3).toBe(3);
  expect(r.moving, "po opravě se opice dál hýbe").toBe(true);
  expect(r.bodyY).toBeGreaterThan(0.6);
  expect(r.label).toContain("hodnoty platné · póza opravena 3× (poprvé: rychlost=NaN");
  expect(r.extra, "běh a skoky opravu nespouštějí").toBe(0);
  noErrors(errors);
});

test("telefon: stránka odmítá gesto přiblížení a nedá se posunout mimo hru", async ({ browser }) => {
  const page = await (await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 402, height: 714 }, baseURL: "http://127.0.0.1:5199/" })).newPage();
  const { ev, errors } = await openGame(page, { grafika: "" });
  const r = JSON.parse(await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<20;i++)tick(prev+16.7);const out={};
    const g=new Event("gesturestart",{cancelable:true,bubbles:true});document.body.dispatchEvent(g);out.gesture=g.defaultPrevented;
    const c=new Event("gesturechange",{cancelable:true,bubbles:true});document.body.dispatchEvent(c);out.change=c.defaultPrevented;
    const m=new Event("touchmove",{cancelable:true,bubbles:true});m.scale=1.4;document.body.dispatchEvent(m);out.pinch=m.defaultPrevented;
    const one=new Event("touchmove",{cancelable:true,bubbles:true});one.scale=1;document.dispatchEvent(one);out.oneFinger=one.defaultPrevented;
    out.meta=document.querySelector('meta[name="viewport"]').content;
    const cs=getComputedStyle(document.documentElement);out.htmlOverflow=cs.overflowX+"/"+cs.overflowY;
    const cv=renderer.domElement.getBoundingClientRect();out.canvas=[Math.round(cv.width),Math.round(cv.height)];out.inner=[innerWidth,innerHeight];
    scrollTo(200,0);out.scrollX=scrollX;out.sw=document.documentElement.scrollWidth;
    return JSON.stringify(out)}`));
  expect(r.gesture, "gesto přiblížení se odmítne").toBe(true);
  expect(r.change).toBe(true);
  expect(r.pinch, "roztažení dvěma prsty se odmítne").toBe(true);
  expect(r.oneFinger, "obyčejný tah prstem hra nechává být (posun seznamů)").toBe(false);
  expect(r.meta).toContain("maximum-scale=1");
  expect(r.htmlOverflow).toBe("hidden/hidden");
  expect(r.canvas, "herní plocha přes celou obrazovku").toEqual(r.inner);
  expect(r.scrollX, "stránku nejde posunout do strany").toBe(0);
  expect(r.sw).toBe(402);
  noErrors(errors);
});
