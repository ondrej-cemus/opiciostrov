// Převzato z wild.py: zvířata se během 30 s simulace nesmí prudce otáčet (trhání).
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("zvířata se neotáčejí skokem", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const [turn, jerk] = await ev("()=>{start(0);let turn=0,jerk=0;for(let i=0;i<1800;i++){let f=animals.map(a=>a.o.rotation.y);t+=1/60;ai(1/60,true);for(let j=0;j<animals.length;j++){const u=animals[j].o.rotation.y-f[j];turn=max(turn,abs(Math.atan2(sin(u),cos(u))));if(abs(Math.atan2(sin(u),cos(u)))>2)jerk++}}return [turn,jerk]}");
  test.info().annotations.push({ type: "největší otočení za krok (rad)", description: String(turn) });
  expect(jerk).toBe(0);
  noErrors(errors);
});
