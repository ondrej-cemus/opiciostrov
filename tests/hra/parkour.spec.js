// Převzato z race.py: obě trasy Opičí stezky jdou projít a uloží rekord.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("Opičí stezka – obě trasy jdou dokončit", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("start(0)");
  for (const i of [0, 1]) {
    const [best, log] = await ev(`i=>{
 let r=side.routes[i],s=p.side;
 mode="";vy=grace=buffer=0;drift.setScalar(0);ground=true;P.copy(r.start.o.position);nearby();
 side.begin(i);endFilm();keys.KeyW=1;
 let log=[],jumped=false;
 for(let j=0;j<1100&&s.track>=0;j++){
  const n=r.nodes[s.gate],d=dist(P,n),prev=s.gate;
  if(n.k===1&&d<3.4&&!jumped){press("Space");jumped=true}
  if(n.k===3)keys.Space=1; else keys.Space=0;
  if(d>.15)yaw=Math.atan2(P.x-n.x,P.z-n.z);
  t+=1/60;physics(1/60);if(cinema)endFilm();
  if(prev!==s.gate)log.push([j,s.gate]);
 }
 keys={};
 return [s.best,log]
}`, i);
    test.info().annotations.push({ type: "trasa " + i, description: JSON.stringify(best) });
    expect(best[i], "rekord trasy " + i).toBeGreaterThan(0);
  }
  noErrors(errors);
});
