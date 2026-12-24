// 4.8.1: vzhled opice – volby hráče (kožich, šála, čepice, brýle, ozdoba, batůžek)
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { FIELDS, PALETTE, FURS, DEFAULT_LOOK, sanitizeLook, isDefaultLook, applyChoice, choiceCode, randomLook, furColor, skinColor, scarfColors,
  hatParts, glassesParts, earParts, packParts, partKeys, lightness, backDepth } from "../../src/look.js";

const FUR = [0x94421e, 0xaa5021, 0x84381a, 0x753120, 0x482828, 0x413742, 0x292739, 0x484755, 0x26202c, 0xe68b12];

test("výchozí vzhled je dosavadní opice; poškozená nebo cizí data se bezpečně opraví", () => {
  expect(isDefaultLook(sanitizeLook(undefined))).toBe(true);
  expect(isDefaultLook(sanitizeLook("{rozbité"))).toBe(true);
  expect(isDefaultLook(sanitizeLook("[1,2]"))).toBe(true);
  expect(sanitizeLook('{"hat":2,"fur":99,"scarf":-1,"glasses":1.5,"__proto__":{"x":1},"cizi":5}')).toEqual({ ...DEFAULT_LOOK, hat: 2 });
  for (let lv = 0; lv < 10; lv++) expect(furColor(FUR[lv], 0), "původní kožich se nemění").toBe(FUR[lv]);
  expect(skinColor(0xffbd76, 0, false)).toBe(0xffbd76);
  expect(scarfColors(0)).toEqual([0xe83321, 0xf33825, 0xd71816]);
  expect(hatParts(0, 0).length + glassesParts(0, 0).length + earParts(0, 0).length + packParts(0, 0, 3).length).toBe(0);
});

test("kód volby: pole × 100 + hodnota; neplatný kód nic nezmění", () => {
  FIELDS.forEach((f, fi) => f.options.forEach((_, v) => expect(applyChoice(DEFAULT_LOOK, choiceCode(fi, v))[f.id]).toBe(v)));
  for (const bad of [-1, 99, 1200, 2.5, 150, NaN]) expect(applyChoice(DEFAULT_LOOK, bad)).toBeNull();
  let n = 0;
  const look = randomLook(() => ((n += 0.37) % 1));
  expect(sanitizeLook(look)).toEqual(look);
  expect(sanitizeLook(randomLook(() => 0.999999))).toEqual(randomLook(() => 0.999999));
});

test("kožich: evoluce tmavne i s jinou barvou; každý odstín je jiný", () => {
  for (let f = 1; f < FURS.length; f++) {
    // stupně 0–8 (9 je zlatá závěrečná forma): tmavší původní barva dá tmavší (nebo stejnou) zvolenou barvu
    const pairs = FUR.slice(0, 9).map((c) => [lightness(c), lightness(furColor(c, f))]).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < pairs.length; i++) expect(pairs[i][1], FURS[f].name).toBeGreaterThanOrEqual(pairs[i - 1][1] - 0.005);
  }
  expect(new Set(FURS.map((_, f) => furColor(FUR[0], f))).size).toBe(FURS.length);
});

test("doplňky: díly mají platné rozměry, batůžek je vždy za zády, klíče geometrie odpovídají volbě", () => {
  for (let c = 0; c < PALETTE.length; c++) {
    const all = [...hatParts(1, c), ...hatParts(2, c), ...hatParts(3, c), ...glassesParts(1, c), ...glassesParts(2, c), ...earParts(1, c), ...earParts(2, c)];
    for (const q of all) {
      expect(Number.isInteger(q.color)).toBe(true);
      if (q.kind === "stick") expect(q.r).toBeGreaterThan(0);
      else for (const k of ["x", "y", "z", "w", "h", "d"]) expect(Number.isFinite(q[k]), q.kind + " " + k).toBe(true);
    }
  }
  for (let lv = 0; lv < 10; lv++)
    for (const q of packParts(1, 2, lv).filter((q) => q.kind === "box")) expect(q.z + q.d / 2, "stupeň " + lv).toBeLessThanOrEqual(-backDepth(lv) + 0.05);
  expect(partKeys(DEFAULT_LOOK, 0)).toEqual({ hat: "", glasses: "", ear: "", pack: "" });
  const a = partKeys({ ...DEFAULT_LOOK, hat: 1, hatColor: 2, pack: 1 }, 4), b = partKeys({ ...DEFAULT_LOOK, hat: 1, hatColor: 3, pack: 1 }, 5);
  expect(a.hat).not.toBe(b.hat);
  expect(a.pack).not.toBe(b.pack);
});

test("ve hře: volba se projeví na hráči, uloží se zvlášť a opice ve světě ani uložená pozice se nezmění", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(0);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    const col=k=>{const g=bakedModels.get(k);return g?Array.from(g.attributes.color.array.slice(0,3)).map(v=>+v.toFixed(4)).join():null};
    const sum=k=>{const a=bakedModels.get(k).attributes.color.array;let s=0;for(const v of a)s+=v;return +s.toFixed(3)};
    const calls=()=>{renderer.render(scene,cam);return renderer.info.render.calls};
    const before={npc:sum("head0"),hero:sum("head0h"),same:(()=>{const g=bakedModels.get("head0h"),a=g.attributes.color.array,b=g.userData.rgb0;return a.every((v,i)=>v===b[i])})(),scarf:player.scarfParts.map(m=>m.material.color.getHex()),outfit:Object.values(player.outfit).filter(Boolean).length,save:localStorage.getItem("opice"),calls:calls(),speed:[typeof P.x, bodySize]};
    // modrý kožich, žlutá šála, kšiltovka, sluneční brýle, květina, batůžek – přes stejné akce jako tlačítka
    for(const [id,v] of [["fur",8],["scarfColor",2],["hat",1],["glasses",1],["ear",1],["pack",1]])actions.get("outfit")(FIELDS.findIndex(f=>f.id===id)*100+v);
    const after={npc:sum("head0"),hero:sum("head0h"),scarf:player.scarfParts.map(m=>m.material.color.getHex()),
      parts:Object.fromEntries(Object.entries(player.outfit).map(([k,m])=>[k,m?[m.parent===(k==="pack"?player.body:player.head),m.visible,m.castShadow]:null])),
      stored:localStorage.getItem("opiceVzhled"),save:localStorage.getItem("opice"),calls:calls(),bodySize,title:Object.values(hero.outfit).filter(Boolean).length};
    // vyšší stupeň má stejné doplňky
    p.b=levels[3];evolve();const lvl3={l,parts:Object.values(player.outfit).filter(Boolean).length,hatOnHead:player.outfit.hat.parent===player.head};
    // odměna ze Šatníku má přednost před čepicí, maska i před brýlemi
    p.side.best[0]=12;p.side.hat=1;side.mount();const reward={hat:player.outfit.hat.visible,glasses:player.outfit.glasses.visible};
    p.side.dug[2]=true;p.side.hat=2;side.mount();const mask={hat:player.outfit.hat.visible,glasses:player.outfit.glasses.visible};
    p.side.hat=0;side.mount();const none={hat:player.outfit.hat.visible,glasses:player.outfit.glasses.visible};
    // bez šály a zpět na výchozí
    actions.get("outfit")(FIELDS.findIndex(f=>f.id==="scarf")*100);const noScarf=player.scarfParts.some(m=>m.visible);
    actions.get("outfitReset")();
    const reset={hero:sum("head0h"),scarf:player.scarfParts.map(m=>m.material.color.getHex()),scarfOn:player.scarfParts.every(m=>m.visible),outfit:Object.values(player.outfit).filter(Boolean).length,stored:localStorage.getItem("opiceVzhled")};
    return {before,after,lvl3,reward,mask,none,noScarf,reset}}`);
  console.log("Vzhled ve hře:", JSON.stringify({ ...r, before: { ...r.before, save: undefined }, after: { ...r.after, save: undefined } }));
  expect(r.before.same, "výchozí vzhled hráčovu opici nepřebarvuje (od 4.9.0 má oči zvlášť, proto se neporovnává s hlavou opic ve světě)").toBe(true);
  expect(r.before.scarf).toEqual([0xe83321, 0xffb636, 0xd71816, 0xf33825]);
  expect(r.before.outfit).toBe(0);
  expect(r.after.hero, "kožich hráče se přebarvil").not.toBe(r.before.hero);
  expect(r.after.npc, "opice ve světě zůstaly").toBe(r.before.npc);
  expect(r.after.scarf[0]).toBe(0xffd332);
  for (const k of ["hat", "glasses", "ear", "pack"]) expect(r.after.parts[k], k).toEqual([true, true, true]);
  expect(JSON.parse(r.after.stored)).toMatchObject({ fur: 8, scarfColor: 2, hat: 1, glasses: 1, ear: 1, pack: 1 });
  expect(r.after.save, "uložená pozice se volbou vzhledu nemění").toBe(r.before.save);
  expect(r.after.bodySize, "velikost těla pro kolize beze změny").toBe(r.before.speed[1]);
  expect(r.after.calls - r.before.calls, "každý doplněk nejvýš jedno volání kreslení").toBeLessThanOrEqual(4);
  expect(r.after.title, "titulní opice má stejné doplňky").toBe(4);
  expect(r.lvl3).toEqual({ l: 3, parts: 4, hatOnHead: true });
  expect(r.reward).toEqual({ hat: false, glasses: true });
  expect(r.mask).toEqual({ hat: false, glasses: false });
  expect(r.none).toEqual({ hat: true, glasses: true });
  expect(r.noScarf).toBe(false);
  expect(r.reset.hero).toBe(r.before.hero);
  expect(r.reset.scarf).toEqual(r.before.scarf);
  expect(r.reset).toMatchObject({ scarfOn: true, outfit: 0 });
  noErrors(errors);
});

test("obrazovka Vzhled opice: z hlavní nabídky i z pauzy, tlačítka mění volbu a volba přežije nové načtení", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();home(true)}");
  await page.click('#menu [data-action="outfit"]');
  await expect(page.locator("#panel h2")).toHaveText("Vzhled opice");
  await expect(page.locator("#outfitView")).toBeVisible();
  // barva čepice se nabídne až po výběru čepice
  await expect(page.locator('#outfitOptions [role=group][aria-label="Barva čepice"]')).toHaveCount(0);
  await page.click('#outfitOptions button:text-is("Slamák")');
  await expect(page.locator('#outfitOptions [role=group][aria-label="Barva čepice"] button')).toHaveCount(PALETTE.length);
  await page.click('#outfitOptions [aria-label="Barva čepice"] [aria-label="Zelená"]');
  await page.click('#outfitOptions [aria-label="Kožich"] [aria-label="Zlatá"]');
  await expect(page.locator('#outfitOptions button:text-is("Slamák")')).toHaveAttribute("aria-pressed", "true");
  const menu = await ev(`()=>({stored:JSON.parse(localStorage.getItem("opiceVzhled")),preview:!!outfitView.actor&&!!outfitView.actor.outfit.hat,pixels:(()=>{outfitDraw();const c=document.createElement("canvas");c.width=c.height=32;const x=c.getContext("2d");x.drawImage(outfitView.canvas,0,0,32,32);return x.getImageData(0,0,32,32).data.filter((v,i)=>i%4===3&&v>0).length})(),state})`);
  expect(menu.stored).toMatchObject({ hat: 2, hatColor: 3, fur: 2 });
  expect(menu.preview).toBe(true);
  expect(menu.pixels, "náhled něco kreslí").toBeGreaterThan(60);
  expect(menu.state).toBe("menu");
  // z pauzy: náhled ukazuje aktuální stupeň, hra zůstane pozastavená
  await ev("()=>{start(0);p.b=levels[2];evolve();for(let i=0;i<3;i++)tick(prev+16);page('Pauza')}");
  await page.click('#panel [data-action="outfit"]');
  const pause = await ev("()=>({state,level:outfitView.level,l,hat:!!player.outfit.hat})");
  expect(pause).toEqual({ state: "pause", level: 2, l: 2, hat: true });
  await page.click('#outfit [data-action="outfitRandom"]');
  const random = await ev("()=>localStorage.getItem('opiceVzhled')");
  expect(sanitizeLook(random)).toEqual(JSON.parse(random));
  // nové načtení stránky: vzhled zůstal
  await page.reload();
  await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100 });
  const again = await page.evaluate(() => window.__inspect("()=>JSON.stringify(outfit)"));
  expect(JSON.parse(again)).toEqual(JSON.parse(random));
  noErrors(errors);
});
