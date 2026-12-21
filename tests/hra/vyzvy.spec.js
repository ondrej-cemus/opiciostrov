// Převzato z testside.py: staré pozice 4.0 a 4.1.1, vedlejší úkoly, poklady, klobouky, závod, film pečeti a vlna v aréně.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import fs from "node:fs";

test("vedlejší úkoly, poklady, závod a útok vlnou v aréně", async ({ page }) => {
  const { ev, check, errors } = await openGame(page);
  const version = await ev("GAME_VERSION");
  for (const [file, score] of [["pozice-4.0.json", 400], ["pozice-4.1.1.json", 411]]) {
    await page.reload();
    await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100 });
    const v = await ev("raw=>{localStorage.opice=raw;start(1);return [p.score,p.side,parseSave(snapshot()).gameVersion]}", fs.readFileSync("tests/saves/" + file, "utf8"));
    expect(v[0]).toBe(score);
    expect(v[1].track).toBe(-1);
    expect(v[2]).toBe(version);
  }
  await ev('()=>{window.goToSite=q=>{P.set(q.x,q.y??height(q.x,q.z),q.z);nearby();mode="";interact()};goToSite(npcs[0])}');
  await page.click('[data-action="job:0"]');
  await ev("goToSite(side.spots[1])");
  await page.click('[data-action="job:1"]');
  await ev("goToSite(side.spots[2])");
  await page.click('[data-action="job:2"]');
  await ev("()=>{for(const q of side.shells)goToSite(q);goToSite(side.spots[2])}");
  await page.click('[data-action="job:2"]');
  await ev("()=>{for(const q of side.treasures)goToSite(q);side.equip(3);const s=parseSave(snapshot()).side;play();return s}");
  await check("p.side.hat===3&&p.side.mail===2&&p.side.pearls===2");
  const invalid = await ev("()=>{let x=JSON.parse(snapshot()),r=0;for(let patch of [{dug:[1]},{seconds:-1},{track:1,gate:6,left:5},{hat:8},{pieces:0}]){try{parseSave(JSON.stringify({...x,side:{...x.side,...patch}}))}catch{r++}}return r}");
  expect(invalid, "všech 5 chybných pozic odmítnuto").toBe(5);
  await ev("goToSite(side.routes[0].start)");
  await page.click('[data-action="race:0"]');
  await check("!!cinema");
  await page.keyboard.press("Space");
  await check("!cinema&&p.side.track===0");
  await ev('()=>{side.travelReset();for(const b of realms[5].stones){P.set(b.x,b.y,b.z);nearby();resolveWalls();expeditionStep();if(!cinema)throw Error("seal film");endFilm()}chronicle.advance()}');
  await page.click("#fight");
  await check("!!cinema");
  await ev("tick(prev+46)");
  await page.keyboard.press("Space");
  await check('!!$("track")&&state==="pause"');
  await ev(`()=>{window.advanceRow=(idx,leap=false)=>{
 let row=$("volley").firstChild;chronicle.lane(idx);let i=0;
 while(row===$("volley").firstChild&&i++<40){
   if(leap&&i===21)document.querySelector("#leap").click();
   chronicle.frame(.083);
   if($("call").textContent==="Přeskočeno!")window.jumped=true
 }
};advanceRow(1);advanceRow(0)}`);
  await expect(page.locator("#leap")).toBeVisible();
  await ev("advanceRow(2,true)");
  expect(await page.evaluate("window.jumped"), "přeskok vlny").toBe(true);
  noErrors(errors);
});
