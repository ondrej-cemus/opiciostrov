// 5.5.4: řev opice má znít jako řev – vrstvený zvuk místo jednoho pípnutí.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { roarPlan, driveCurve } from "../../src/roar.js";

test("recept řevu: větší opice řve hlouběji, déle a hlasitěji; hodnoty jsou platné", () => {
  const baby = roarPlan(0), adult = roarPlan(9);
  expect(adult.base).toBeLessThan(baby.base);
  expect(adult.len).toBeGreaterThan(baby.len);
  expect(adult.vol).toBeGreaterThan(baby.vol);
  for (const q of [baby, roarPlan(4), adult, roarPlan(NaN), roarPlan(99)]) {
    expect(q.peak, "řev nejdřív vystoupá").toBeGreaterThan(q.base);
    expect(q.end, "a pak klesne hluboko").toBeLessThan(q.base * 0.5);
    expect(q.vol, "hlasitější než původní pípnutí (0,09)").toBeGreaterThan(0.18);
    expect(q.len).toBeGreaterThan(1.1);
    expect(q.rough, "drsnost v pásmu vrčení").toBeGreaterThan(20);
    expect(q.rough).toBeLessThan(40);
    for (const v of [q.len, q.base, q.peak, q.end, q.rough, q.vol, ...q.throat, ...q.breathBand]) expect(Number.isFinite(v) && v > 0).toBe(true);
  }
  expect(roarPlan(99)).toEqual(adult);
  const curve = driveCurve(3.2, 256);
  expect(curve[0]).toBeCloseTo(-1, 5);
  expect(curve[255]).toBeCloseTo(1, 5);
  expect(Math.abs(curve[127])).toBeLessThan(0.02);
  expect(curve[200], "zkreslení zesiluje střední hlasitosti").toBeGreaterThan(0.6);
});

test("klávesa Řev zahraje vrstvený zvuk: tři hlasy, chvění, zkreslení, filtr a šum; nic nespadne", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`()=>{localStorage.setItem('opiceVycvik','1');start(0);for(let i=0;i<10;i++)tick(prev+16.7);
    // falešné zvukové rozhraní: počítá, co hra vytvořila a jak dlouho to hraje
    const log={osc:[],gain:0,filter:[],shaper:0,noise:0,stops:[],types:[]},param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(v){if(!(v>0))throw Error("cílová hodnota musí být kladná")}});
    const node=extra=>Object.assign({connect(x){return x}},extra);
    const fake={currentTime:10,sampleRate:8000,
      createOscillator(){const o=node({type:"sine",frequency:param(),start(){},stop(t){log.stops.push(+(t-10).toFixed(3))}});log.osc.push(o);return o},
      createGain(){log.gain++;return node({gain:param()})},createBiquadFilter(){const f=node({type:"",frequency:param(),Q:param()});log.filter.push(f);return f},
      createWaveShaper(){log.shaper++;return node({curve:null})},createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}},
      createBufferSource(){log.noise++;return node({buffer:null,start(){},stop(t){log.stops.push(+(t-10).toFixed(3))}})}};
    const real=audio,wasSilent=silent;audio=fake;silent=false;
    const out={};try{roar=0;const before=roar;press("KeyQ");out.cooldown=roar>t;out.again=(press("KeyQ"),log.osc.length)}catch(e){out.error=String(e)}
    audio=real;silent=wasSilent;
    out.osc=log.osc.length;out.types=log.osc.map(o=>o.type).sort();out.filters=log.filter.map(f=>f.type).sort();out.shaper=log.shaper;out.noise=log.noise;out.gain=log.gain;out.longest=Math.max(...log.stops);
    return JSON.stringify(out)}`));
  expect(r.error).toBeUndefined();
  expect(r.osc, "tři hlasy a chvění").toBe(4);
  expect(r.types).toEqual(["sawtooth", "sawtooth", "sawtooth", "square"]);
  expect(r.filters).toEqual(["bandpass", "lowpass"]);
  expect(r.shaper).toBe(1);
  expect(r.noise).toBe(1);
  expect(r.longest).toBeCloseTo(roarPlan(0).len, 2);
  expect(r.cooldown, "řev má dál svou přestávku").toBe(true);
  expect(r.again, "během přestávky nezní znovu").toBe(4);
  noErrors(errors);
});
