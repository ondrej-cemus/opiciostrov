// Převzato z journey.py: celá kampaň – 24 pečetí, 8 strážců, prohraný pokus, finále se Šerem,
// korunovace, znovunačtení, 8 hvězdných zkoušek, validace a převod starší pozice, volný průzkum.
// Úprava proti originálu: filmové záběry z verze 4.2.0 (pečeť, zahájení souboje) se ukončují jako po doběhnutí.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("celá kampaň od začátku po hvězdnou korunu", async ({ page }) => {
  test.setTimeout(600_000);
  const { ev, check, errors } = await openGame(page);
  const kb = page.keyboard;
  // Hra v testu kreslí snímky jen na pokyn, takže čekání Playwrightu na „ustálení“ tlačítka (přes animační
  // snímky prohlížeče) občas nedoběhne – na GitHubu tak test dvakrát zamrzl. Klikáme proto bez tohoto čekání.
  const CLICK = { force: true };
  const saveDone = () => ev('()=>navigator.locks?.request("opice.save.v2",()=>true)');
  await page.locator("#newGame").click(CLICK);
  await check('state==="pause"&&!!$("depart")&&!free');
  await page.locator("#depart").click(CLICK);
  await check('state==="play"&&p.destination===5');
  const [, seals] = await ev("()=>{keys.KeyW=1;let positions=[];for(let i=0;i<1510;i++){t+=1/60;physics(1/60);if(i%240===0)positions.push([...P.toArray(),surf]);if(p.seals.some(Boolean))break}keys={};return [positions,p.seals.filter(Boolean).length]}");
  expect(seals, "první pečeť po přímé cestě k laguně").toBe(1);
  // Pečeť spustí krátký filmový záběr; první stisk klávesy ho přeskočí. Ukončíme ho, jako by doběhl.
  await check("!!cinema");
  await ev("endFilm()");
  await kb.press("b");
  await check('!!$("closeBook")');
  await kb.press("b");
  await check('state==="play"');
  await ev(`()=>{window.runTrial=(win=true)=>{
 let total=0;
 while($("track")&&total<32){
  let row=$("volley"),i=0;
  while(row===$("volley")&&$("track").dataset.feedback==="" && i++<9)tick(prev+80)
  let safe=[...row.children].findIndex(x=>x.classList.contains("light"))
  if(safe<0)safe=[...row.children].findIndex(x=>x.classList.contains("empty"))
  let bad=[...row.children].findIndex(x=>x.classList.contains("thorn"))
  if(safe<0||bad<0)throw Error('lane')
  let next=win?safe:bad, k='Digit'+(next+1)
  if(total%2)document.querySelector('[data-lane="'+next+'"]').click();
  else window.dispatchEvent(new KeyboardEvent('keydown',{code:k,bubbles:true}))
  let before=row.children[0]
  for(let n=0;$("track")&&before===$("volley").children[0]&&n<42;n++)tick(prev+80)
  total++
 }
 if(total>=32)throw Error("stuck")
 return total
}}`);
  for (const i of [5, 6, 7, 8, 1, 2, 3, 4]) {
    console.log("kampaň: ostrov " + i);
    await ev("i=>{for(let b of realms[i].stones){P.set(b.x,b.y,b.z);nearby();resolveWalls();expeditionStep();if(cinema)endFilm()}chronicle.advance()}", i);
    await check('!!$("fight")&&state==="pause"&&!$("saga").innerText.includes("#")');
    if (i === 5) {
      await page.getByRole("button", { name: "Později" }).click(CLICK);
      await kb.press("b");
      await page.getByRole("button", { name: "Vyzvat strážce" }).click(CLICK);
      await page.locator("#fight").click(CLICK);
      await ev("()=>{if(cinema)endFilm()}");
      await check('getComputedStyle($("duelPause")).display==="none"');
      await kb.press("Escape");
      await check('!$("duelPause").hidden');
      await kb.press("Escape");
      const before = await ev("[p.time,p.hp,p.score]");
      await ev("runTrial(false)");
      await check('$("saga").innerText.includes("Ještě jednou")');
      expect(await ev("[p.time,p.hp,p.score]"), "prohraný pokus nic nebere").toEqual(before);
      await page.getByRole("button", { name: "Zkusit znovu" }).click(CLICK);
      await ev("()=>{if(cinema)endFilm()}");
    } else await ev('()=>{$("fight").click();if(cinema)endFilm()}');
    expect(await ev("runTrial()"), "souboj s ostrovem " + i + " proběhl").toBeGreaterThan(0);
    await check("p.guardians[" + (i - 1) + "]");
    await saveDone();
    await check("JSON.parse(localStorage.opice).guardians[" + (i - 1) + "]");
    if (i !== 4) await ev('$("sagaBack").click()');
  }
  console.log("kampaň: finále");
  await check("p.seals.every(Boolean)&&p.guardians.every(Boolean)&&!p.crowned");
  await page.getByRole("button", { name: "Zpět do vesnice" }).click(CLICK);
  await kb.press("e");
  await check('!!$("fight")');
  await ev('()=>{$("fight").click();if(cinema)endFilm()}');
  await ev("runTrial()");
  await check('p.crowned&&!!player.diadem&&$("saga").innerText.includes("Vládce")');
  await saveDone();
  await ev('$("sagaBack").click()');
  await page.reload();
  await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100 });
  await page.locator("#resume").click(CLICK);
  await check("p.crowned&&!!player.diadem&&p.guardians.every(Boolean)");
  for (let i = 1; i <= 8; i++) {
    console.log("kampaň: hvězda " + i);
    await ev('i=>{chronicle.book(i);$("saga").querySelector(".primary").click();$("fight").click();if(cinema)endFilm()}', i);
    await ev(`()=>{let n=0;while($("track")&&n++<18){let row=$("volley"),start=row.firstChild;for(let k=0;k<8;k++)tick(prev+80);let lane=[...row.children].findIndex(x=>x.classList.contains("light"));if(lane<0)lane=[...row.children].findIndex(x=>x.classList.contains("empty"));document.querySelector('[data-lane="'+lane+'"]').click();for(let j=0;$("track")&&start===row.firstChild&&j<36;j++)tick(prev+80)}return p.stars.filter(Boolean).length}`);
    await check("p.stars[" + (i - 1) + "]");
    await saveDone();
  }
  await check("JSON.parse(localStorage.opice).stars.every(Boolean)");
  const rejected = await ev('()=>{let x=JSON.parse(localStorage.opice),out=[];for(let obj of [{guardians:[]},{crowned:"yes"},{seals:[]},{crowned:false},{stars:[1]},{stars:Array(9).fill(false)}]){try{checkedSave({...x,...obj});out.push(false)}catch{out.push(true)}}return out}');
  expect(rejected, "všechny poškozené varianty odmítnuty").toEqual([true, true, true, true, true, true]);
  await check('(()=>{const x=JSON.parse(localStorage.opice);delete x.guardians;delete x.crowned;delete x.stars;localStorage.opice=JSON.stringify(x);start(1);chronicle.book();return !p.crowned&&!p.guardians.some(Boolean)&&p.seals.every(Boolean)&&$("saga").innerText.includes("Vyzvat strážce")})()');
  await check("(()=>{let raw=localStorage.opice;start(2);for(let b of realms[5].stones){P.set(b.x,b.y,b.z);expeditionStep()}chronicle.advance();hud();save();return $(\"objective\").hidden&&state===\"play\"&&localStorage.opice===raw})()");
  noErrors(errors);
});
