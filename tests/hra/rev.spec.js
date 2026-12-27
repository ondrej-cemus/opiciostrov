// 5.6.0: řev opice jako model hlasu (src/roar.js). Hlídá, že je slyšet i na malém reproduktoru a že nic nespadne.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { roarPlan, roarPitch, roarEnvelope, renderRoar } from "../../src/roar.js";

// podíl energie nad zadaným kmitočtem (dvojitá horní propust prvního řádu – hrubé, ale stálé měřítko)
function shareAbove(s, hz, rate) {
  const a = Math.exp((-2 * Math.PI * hz) / rate); let l1 = 0, l2 = 0, hi = 0, all = 0;
  for (const v of s) { l1 += (1 - a) * (v - l1); const h1 = v - l1; l2 += (1 - a) * (h1 - l2); const h = h1 - l2; hi += h * h; all += v * v; }
  return hi / all;
}

test("řev: větší opice řve hlouběji a déle; zvuk je hlasitý, nepřebuzený, stálý a slyšitelný i na malém reproduktoru", () => {
  const rate = 32000, baby = roarPlan(0), adult = roarPlan(9);
  expect(adult.base).toBeLessThan(baby.base);
  expect(adult.len).toBeGreaterThan(baby.len);
  expect(roarPlan(99)).toEqual(adult);
  expect(roarPlan(NaN)).toEqual(baby);
  // výška: náběh k vrcholu a pak klesání pod polovinu vrcholu
  expect(roarPitch(0.16, 100)).toBeGreaterThan(roarPitch(0, 100) * 1.5);
  expect(roarPitch(1, 100)).toBeLessThan(roarPitch(0.16, 100) * 0.4);
  expect(roarEnvelope(0, 1.5)).toBe(0);
  expect(roarEnvelope(0.3, 1.5)).toBe(1);
  expect(roarEnvelope(1, 1.5)).toBe(0);
  for (const level of [0, 4, 9]) {
    const s = renderRoar(level, rate), q = roarPlan(level);
    expect(s.length).toBe(Math.round(q.len * rate) + Math.round(q.tail * rate));
    let peak = 0, e = 0, bad = 0; for (const v of s) { peak = Math.max(peak, Math.abs(v)); e += v * v; if (!Number.isFinite(v)) bad++; }
    expect(bad, "žádný neplatný vzorek").toBe(0);
    expect(peak, "špička pod stropem").toBeLessThanOrEqual(0.93);
    expect(peak).toBeGreaterThan(0.85);
    const rms = Math.sqrt(e / s.length);
    expect(rms, "řev je hutný (původní pípnutí mělo 0,008)").toBeGreaterThan(0.12);
    expect(shareAbove(s, 400, rate), "úroveň " + level + ": dost síly nad 400 Hz, kde hraje i telefon").toBeGreaterThan(0.2);
    expect(shareAbove(s, 400, rate), "ale ne jen výšky – řev má tělo").toBeLessThan(0.8);
    expect(Math.abs(s[s.length - 1]), "konec bez lupnutí").toBeLessThan(0.01);
    expect(Array.from(renderRoar(level, rate).subarray(0, 4000))).toEqual(Array.from(s.subarray(0, 4000))); // stejný vstup = stejný zvuk
  }
  expect(renderRoar(9, rate).length).toBeGreaterThan(renderRoar(0, rate).length);
});

test("klávesa Řev přehraje hotový řev přes hlasitost efektů, s přestávkou; nic nespadne", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<10;i++)tick(prev+16.7);
    const log={buffers:[],starts:0,gains:[],to:[]};const node=extra=>Object.assign({connect(x){log.to.push(x&&x.name||"uzel");return x}},extra);
    const fake={currentTime:10,sampleRate:22050,createBuffer(c,n,rate){const d=new Float32Array(n);const b={duration:n/rate,length:n,getChannelData:()=>d};log.buffers.push(b);return b},
      createBufferSource(){return node({buffer:null,start(){log.starts++}})},createGain(){const g=node({gain:{value:0}});log.gains.push(g);return g}};
    const real=audio,wasSilent=silent,fx=Object.getOwnPropertyDescriptor(score,'fx');audio=fake;silent=false;Object.defineProperty(score,'fx',{configurable:true,get:()=>({name:"efekty"})});
    const out={};try{roar=0;press("KeyQ");out.cooldown=roar>t;press("KeyQ");out.starts=log.starts;roar=0;press("KeyQ");out.startsAfter=log.starts}catch(e){out.error=String(e)}
    audio=real;silent=wasSilent;Object.defineProperty(score,'fx',fx);
    out.buffers=log.buffers.length;out.seconds=log.buffers[0]&&+log.buffers[0].duration.toFixed(2);out.gain=log.gains[0]&&log.gains[0].gain.value;out.toFx=log.to.includes("efekty");
    const d=log.buffers[0].getChannelData(0);let peak=0;for(const v of d)peak=Math.max(peak,Math.abs(v));out.peak=+peak.toFixed(2);
    return JSON.stringify(out)}`));
  expect(r.error).toBeUndefined();
  expect(r.cooldown, "řev má dál svou přestávku").toBe(true);
  expect(r.starts, "během přestávky nezní znovu").toBe(1);
  expect(r.startsAfter).toBe(2);
  expect(r.buffers, "řev se počítá jednou, podruhé se jen přehraje").toBe(1);
  expect(r.seconds).toBeCloseTo(roarPlan(0).len + roarPlan(0).tail, 1);
  expect(r.gain).toBe(roarPlan(0).vol);
  expect(r.toFx, "jde přes hlasitost efektů").toBe(true);
  expect(r.peak).toBeGreaterThan(0.85);
  noErrors(errors);
});
