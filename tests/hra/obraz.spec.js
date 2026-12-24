// 5.1.0 (studie grafiky): zpracování obrazu – výchozí stav je vypnuto, každá úroveň kreslí rozumný obraz a jde vrátit zpět
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { clampPost, POST } from "../../src/postfx.js";

test("úroveň z adresy: jen 0 až 3, cokoli jiného znamená vypnuto", () => {
  expect([undefined, null, "", "x", "-1", "0", "1", "2", "3", "9", "2.4"].map(clampPost)).toEqual([0, 0, 0, 0, 0, 0, 1, 2, 3, 3, 2]);
  expect(POST.names).toHaveLength(4);
  expect(POST.tone).toBe("none"); // scéna je malovaná pro obraz bez tónování
});

test("zpracování obrazu: výchozí vypnuto; úrovně 1–3 kreslí podobně světlý obraz bez chyb; návrat na 0 vrátí původní obraz", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);P.set(4,height(4,30),30);vy=0;ground=true;yaw=2.6;pitch=.22;nearby();camera(true);for(let i=0;i<10;i++)tick(prev+16)}`);
  // průměrná barva středu obrazu hned po vykreslení snímku
  const mean = (level) => ev(`()=>{postFx.set(${level});for(let i=0;i<3;i++)tick(prev+16);const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,n=64,px=new Uint8Array(n*n*4);
    gl.readPixels((w-n)>>1,(h-n)>>1,n,n,gl.RGBA,gl.UNSIGNED_BYTE,px);let r=0,g=0,b=0;for(let i=0;i<px.length;i+=4){r+=px[i];g+=px[i+1];b+=px[i+2]}
    const k=n*n;return {level:postFx.level,failed:postFx.failed,rgb:[r/k,g/k,b/k].map(Math.round),calls:renderer.info.render.calls,text:diagnostics.text()}}`);
  const off = await mean(0);
  expect(off.level).toBe(0);
  expect(off.text).not.toContain("obraz:");
  expect(off.rgb[0] + off.rgb[1] + off.rgb[2]).toBeGreaterThan(60); // obraz není černý
  for (const level of [1, 2, 3]) {
    const on = await mean(level);
    expect(on.failed, "úroveň " + level + " se spustila").toBe("");
    expect(on.level).toBe(level);
    expect(on.text).toContain("obraz: " + POST.names[level]);
    expect(on.calls, "počítadlo kreslení zahrnuje scénu, ne jen poslední průchod").toBeGreaterThan(50);
    for (let c = 0; c < 3; c++) expect(Math.abs(on.rgb[c] - off.rgb[c]), "úroveň " + level + ", barva " + c + " se neliší o víc než 45").toBeLessThan(45);
  }
  const back = await mean(0);
  expect(back.level).toBe(0);
  for (let c = 0; c < 3; c++) expect(Math.abs(back.rgb[c] - off.rgb[c])).toBeLessThanOrEqual(6);
  noErrors(errors);
});
