// Nový test (4.2.2): plynulost pohybu na displejích 30–240 Hz.
// Hra kreslí snímky přesně v rytmu daného displeje a měří, kolik snímků ukáže pohybujícího se hráče
// na stejném místě jako snímek předtím. Na 60 Hz má být 0 %. Na rychlejších displejích bez interpolace
// je to vysoké číslo – je to výchozí měření pro verzi 4.2.4 (interpolace), zatím se jen zaznamená.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

const RATES = [30, 60, 90, 120, 144, 240];

test("plynulost pohybu při 30–240 Hz (měření)", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{start(2);renderer.setSize(160,90,false);tick(prev+16)}");
  const results = {};
  for (const hz of RATES) {
    const r = await ev(`hz=>{
      P.set(7,height(7,40),40);yaw=PI;ground=true;vy=0;mode="";drift.set(0,0,0);nearby();camera(true);
      keys={KeyW:1};for(let i=0;i<20;i++)tick(prev+1000/hz);
      let last=player.position.clone(),still=0,frames=Math.round(hz*1.5),steps=[];
      for(let i=0;i<frames;i++){tick(prev+1000/hz);const d=player.position.distanceTo(last);if(d<1e-6)still++;steps.push(d);last.copy(player.position)}
      keys={};
      const moving=steps.filter(d=>d>1e-6),mean=moving.reduce((a,b)=>a+b,0)/Math.max(1,moving.length);
      return {stojici:+(100*still/frames).toFixed(1),snimku:frames,prumerKrok:+mean.toFixed(4)}
    }`, hz);
    results[hz] = r;
    expect(r.prumerKrok, hz + " Hz: hráč se pohybuje").toBeGreaterThan(0);
  }
  test.info().annotations.push({ type: "snímky bez pohybu hráče (%)", description: JSON.stringify(results) });
  console.log("Plynulost (procento snímků bez pohybu hráče):", Object.fromEntries(RATES.map((h) => [h + " Hz", results[h].stojici + " %"])));
  expect(results[60].stojici, "60 Hz musí být plynulých").toBeLessThan(5);
  noErrors(errors);
});
