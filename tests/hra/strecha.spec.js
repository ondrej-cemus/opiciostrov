// Převzato z roof.py: největší postava pod nízkou střechou domku X 7, Z 22 a skoky kamery při chůzi do domku.
// Diagnostika: zaznamená velikost největšího skoku kamery za snímek ve 4 pohledech (podklad pro verzi s novou kamerou).
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("postava pod střechou domku a skoky kamery (diagnostika)", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = await ev(`()=>{start(2);let a=huts.find(b=>b.x===7&&b.z===22);p.b=levels[9];evolve();P.set(7,a.deck,22);yaw=0;pitch=.21;ground=true;vy=0;nearby();fitUnderRoof();for(let j=0;j<20;j++)physics(1/60);
 camera(true);tick(prev+35);
 const top=a.deck+3.435;let heights=[];
 for(let i=0;i<4;i++){p.side.hat=i;p.side.dug.fill(true);p.side.best[0]=6;side.mount();player.updateMatrixWorld(true);let maxY=-999;const v=player.position.clone();player.traverseVisible(o=>{if(!o.isMesh)return;let g=o.geometry.attributes.position;for(let j=0;j<g.count;j++){v.fromBufferAttribute(g,j).applyMatrix4(o.matrixWorld);maxY=Math.max(maxY,v.y)}});heights.push(+(maxY-top).toFixed(3))}
 return {duck,bodySize,heights}
}`);
  test.info().annotations.push({ type: "pod střechou", description: JSON.stringify(r) });
  expect(r.duck, "největší postava se pod střechou přikrčí").toBeGreaterThan(0);
  const logs = await ev(`()=>{
frameTime=1/60;let logs=[];
for(let viewIdx of [0,2,3,4]){
  view=viewIdx;pitch=views[view][2];yaw=0;P.set(7,height(7,29),29);ground=true;keys.KeyW=1;nearby();fitUnderRoof();camera(true);let old=cam.position.clone(),worst=0,steps=0;
  for(let i=0;i<120;i++){t+=frameTime;physics(frameTime);camera(false);let d=cam.position.distanceTo(old);if(d>worst)worst=d;if(d>.7)steps++;old.copy(cam.position)}
  logs.push({view:views[viewIdx][0],worst:+worst.toFixed(3),skoky:steps});
}
keys={};return logs}`);
  test.info().annotations.push({ type: "skoky kamery (m za snímek)", description: JSON.stringify(logs) });
  for (const l of logs) expect(Number.isFinite(l.worst)).toBe(true);
  noErrors(errors);
});
