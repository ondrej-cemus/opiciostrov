// 5.6.0: stavba a šířka hudby (src/music-form.js) – delší forma z týchž not, ztišení a návrat, nástroje do stran.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { FAMILY, familyOf, FORMS, TRACKS, widen, formOf, expand } from "../../src/music-form.js";
import { notes, offsets } from "../../src/music-notes.js";

test("forma: dvojnásobná délka, úvod a ztišení bez bicích, plné úseky beze změny not, širší stereo", () => {
  expect(FAMILY.length, "rodina pro každý zvuk banky").toBe(offsets.length - 1);
  expect(/^[pbdlk]+$/.test(FAMILY)).toBe(true);
  expect(familyOf(999)).toBe("k");
  expect(TRACKS.length).toBe(notes.length);
  for (const t of TRACKS) expect(FORMS[t.form], t.form).toBeTruthy();
  // šířka: střed zůstává, rozdíl roste, nic neklesne k nule a nic se nepřehodí
  const [l, r] = widen(1.1, 0.9, "k");
  expect((l + r) / 2).toBeCloseTo(1, 6);
  expect(l - r).toBeGreaterThan(0.5);
  expect(widen(1, 1, "d")).toEqual([1, 1]);
  const [wl, wr] = widen(2, 0, "d");
  expect(wr, "slabší strana má podlahu").toBeCloseTo(0.12, 6);
  expect(wl).toBeGreaterThan(wr);
  const bass = widen(1.1, 0.9, "b");
  expect(bass[0] - bass[1], "basa se naopak stahuje ke středu").toBeLessThan(0.2);
  // každá skladba
  const cues = [[96, 40], [100, 38.4], [114, 33.68421875], [93, 41.2903125], [72, 53.33334375], [128, 30], [138, 27.82609375], [102, 18.82353125]];
  cues.forEach(([tempo, seconds], id) => {
    const N = Math.round(seconds * 32000), bars = Math.round(seconds / (240 / tempo)), f = expand(notes[id], id, N, bars), form = formOf(id, bars);
    expect(f.passes, "skladba " + id).toBe(id === 7 ? 1 : 2);
    expect(f.length).toBe(N * f.passes);
    expect(form.total).toBe(bars * f.passes);
    for (const q of f.notes) { expect(q[1]).toBeLessThan(f.length); expect(q[3] > 0 && q[4] > 0 && Number.isFinite(q[3] + q[4])).toBe(true); }
    // melodie (drnknutí) hraje celou dobu: v každé otočce všechny její noty
    const plucks = notes[id].filter((q) => familyOf(q[0]) === "k").length;
    expect(f.notes.filter((q) => familyOf(q[0]) === "k").length, "melodie nikde nechybí").toBe(plucks * f.passes);
    const drumsIn = (from, to) => f.notes.filter((q) => familyOf(q[0]) === "p" && q[1] >= from * N && q[1] < to * N).length;
    const allDrums = notes[id].filter((q) => familyOf(q[0]) === "p").length;
    if (form.name === "calm" && allDrums > 20) {
      expect(drumsIn(0, 0.25), "klidná forma: úvod bez bicích").toBe(0);
      expect(drumsIn(1, 1.25), "klidná forma: ztišení bez bicích").toBe(0);
      expect(drumsIn(0.5, 1)).toBeGreaterThan(0);
    }
    if (form.name === "drive") expect(drumsIn(0, 0.25), "akční forma začíná naplno").toBeGreaterThan(0);
    expect(f.ref[1] - f.ref[0]).toBeGreaterThan(0);
    // původní podoba na přepínač
    const plain = expand(notes[id], id, N, bars, true);
    expect(plain.notes).toBe(notes[id]);
    expect(plain.length).toBe(N);
  });
});

test("ve hře: skladba se namíchá v nové délce, není přebuzená, má ztišení i širší stereo; přehrávač ukazuje novou délku", async ({ page }) => {
  test.setTimeout(240000);
  const { ev, errors } = await openGame(page);
  const r = JSON.parse(await ev(`async()=>{localStorage.setItem('opiceVycvik','1');start(0);const out={};
    out.plain=score.plain;out.lengths=[0,1,5,7].map(i=>+score.lengthOf(i).toFixed(1));out.bars=[score.barsOf(0),score.barsOf(7)];
    return JSON.stringify(out)}`));
  expect(r.plain).toBe(false);
  expect(r.lengths).toEqual([80, 76.8, 60, 18.8]);
  expect(r.bars).toEqual([16, 8]);
  // skutečné namíchání hlavního tématu: zvuk se odemkne klepnutím, hra skladbu postaví sama
  await page.mouse.click(400, 250);
  await expect.poll(() => ev("()=>score.current===1&&score.length>70"), { timeout: 90000, message: "průzkumná skladba hraje v nové délce" }).toBe(true);
  const m = JSON.parse(await ev(`()=>{const b=score.buffer,L=b.getChannelData(0),R=b.getChannelData(1),N=L.length,seg=Math.round(N/8),lv=[];
    let peak=0,cor=0,eL=0,eR=0,bad=0;for(let j=0;j<N;j++){const a=Math.max(Math.abs(L[j]),Math.abs(R[j]));if(a>peak)peak=a;if(!Number.isFinite(a))bad++;cor+=L[j]*R[j];eL+=L[j]*L[j];eR+=R[j]*R[j]}
    for(let k=0;k<8;k++){let e=0;for(let j=k*seg;j<(k+1)*seg;j++)e+=L[j]*L[j]+R[j]*R[j];lv.push(+(10*Math.log10(e/(2*seg))).toFixed(1))}
    return JSON.stringify({seconds:+b.duration.toFixed(1),peak:+peak.toFixed(3),bad,cor:+(cor/Math.sqrt(eL*eR)).toFixed(2),lv})}`));
  expect(m.seconds).toBe(76.8);
  expect(m.bad).toBe(0);
  expect(m.peak, "bez přebuzení").toBeLessThan(0.887);
  expect(m.cor, "širší stereo než původních 0,97").toBeLessThan(0.9);
  expect(Math.max(...m.lv) - Math.min(...m.lv), "hlasitost se během skladby mění aspoň o 2 dB").toBeGreaterThan(2);
  expect(Math.max(...m.lv), "plné úseky kolem původní hlasitosti").toBeLessThan(-14);
  await ev("()=>{pause();score.show()}");
  const times = await page.locator("#collection .tracks time").allTextContents();
  expect(times[0]).toBe("1:20");
  expect(times[7]).toBe("0:19");
  noErrors(errors);
});
