// Převzato z verify.py: myš po Esc, kamera ve všech domcích a pohledech, starší pozice, export při plném úložišti.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import fs from "node:fs";

test("myš, kamera v domcích, starší pozice a záloha při plném úložišti", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(0);quality=1;size(true);renderer.setSize(300,170,false);P.set(25,height(25,19)+.13,19);yaw=-Math.PI*.5;nearby();camera(true);tick(prev+18)}");
  await page.keyboard.press("Escape");
  await page.locator(".resumePlay").click();
  await page.waitForTimeout(500);
  const y0 = await ev("yaw");
  await page.mouse.move(260, 240);
  await page.mouse.move(584, 220);
  expect(await ev("yaw"), "myš otáčí kamerou i po Esc a odmítnutém zamknutí ukazatele").not.toBe(y0);
  const v = await ev(`()=>{
 const slot=parseSave(snapshot());
 const prior={...slot};delete prior.gameVersion;
 const old=parseSave(JSON.stringify(prior));
 let positions=0;
 for(const b of huts)for(let i=0;i<5;i++){
  view=i;pitch=views[view][2];
  for(let j=0;j<8;j++){
    yaw=j*PI/4;P.set(b.x,b.high?height(b.x,b.z):b.deck,b.z);
    nearby();fitUnderRoof();camera(true);
    if(cam.position.y<cameraFloor(cam.position.x,cam.position.z)+.17||b.hut&&intersectsWall(b,cam.position)||!Number.isFinite(cam.position.y))throw Error("bad camera "+b.x+" "+view);
    positions++;
  }
 }
 if(old.score!==p.score||old.gameVersion)throw Error("legacy");
 let cells=0,items=0;
 for(const it of loot){ if(!lootNear(it).includes(it))throw Error("item"); items++; }
 for(const a of walls){ if(!spaceNear(a).w.includes(a))throw Error("wall");cells++ }
 return {positions,cells,items}
}`);
  expect(v.positions).toBeGreaterThan(0);
  await ev('()=>{p.score=8765;Storage.prototype.setItem=()=>{throw new DOMException("quota","QuotaExceededError")};pause();library();$("transfer").open=true;return $("backupFile").download}');
  const dl = page.waitForEvent("download");
  await page.locator("#backupFile").click();
  const file = await (await dl).path();
  expect(JSON.parse(fs.readFileSync(file, "utf8")).score).toBe(8765);
  noErrors(errors);
});
