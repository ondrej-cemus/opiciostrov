// 4.2.5: hráč na zemi vedle podlahy altánu nesmí být podlahou zakrytý (hlášeno: „zapadlá opice“).
// Pro hráče kolem tří nízkých altánů ve vesnici se ověří, že úsečka od kamery k nohám hráče neprotne podlahu.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("hráč u altánu: podlaha altánu nezakrývá nohy postavy", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);renderer.setSize(64,36,false);tick(prev+16)}");
  const r = await ev(`()=>{
    let checked=0,hidden=[];const feet=V(),dir=V(),q=V();
    for(const w of huts.filter(h=>!h.high))for(let v=0;v<5;v++){if(v===1)continue;for(const d of [2.9,3.5,4.2,5,6,7,8]){for(let a=0;a<16;a++)for(const look of [0,PI])for(const zz of [.55,1,1.6]){
      const ang=a*PI/8,x=w.x+sin(ang)*d,z=w.z+cos(ang)*d;
      view=v;pitch=views[v][2];zoom=zz;yaw=ang+look;
      P.set(x,height(x,z),z);ground=true;vy=0;mode="";ride=null;keys={};nearby();fitUnderRoof();
      if(P.y>w.deck-.05)continue;
      camera(true);for(let i=0;i<25;i++){frameTime=1/60;camera(false)}
      checked++;
      feet.set(P.x,P.y+.25,P.z);dir.subVectors(feet,cam.position);
      let blocked=false;
      for(let s=0;s<=1;s+=.02){q.copy(cam.position).addScaledVector(dir,s);
        if(abs(q.x-w.x)<2.5&&abs(q.z-w.z)<2.5&&q.y<w.deck-.02&&q.y>w.deck-1){blocked=true;break}}
      if(blocked)hidden.push([w.x,w.z,v,d,a,look?1:0]);
    }}}
    return {checked,hidden:hidden.length,examples:hidden.slice(0,6)}
  }`);
  test.info().annotations.push({ type: "altány", description: JSON.stringify(r) });
  console.log("altány:", JSON.stringify(r));
  expect(r.checked).toBeGreaterThan(500);
  // 4.2.4: 11 z 22 320 poloh, 4.2.5: 4, 4.2.8: 3. Zbylé tři jsou přirozený zákryt: hráč stojí na nižší zemi těsně
  // za zvýšenou podlahou a kamera se dívá přes altán (jako postava za nízkou zídkou).
  expect(r.hidden, "poloh, kde podlaha altánu zakryje nohy hráče").toBeLessThanOrEqual(3);
  noErrors(errors);
});

test("pod střechou kolečko nemění číslo zoomu, když se kamera nemůže oddálit", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);renderer.setSize(200,120,false);tick(prev+16)}");
  await ev("()=>{const w=huts.find(h=>h.x===7&&h.z===22);view=0;pitch=views[0][2];zoom=1;yaw=0;P.set(7,w.deck,22);ground=true;nearby();fitUnderRoof();camera(true);for(let i=0;i<30;i++)tick(prev+16)}");
  await page.mouse.move(400, 300);
  const before = await ev("[zoom,camLength,zoomBlocked]");
  expect(before[2], "pod střechou je kamera omezená").toBe(true);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 100);
  const after = await ev("[zoom,camLength]");
  expect(after[0], "číslo se nezměnilo").toBe(before[0]);
  expect(await ev('$("toast").textContent')).toContain("nejde");
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100);
  for (let i = 0; i < 40; i++) await ev("tick(prev+16)");
  const closer = await ev("[zoom,camLength]");
  expect(closer[1], "přiblížení je pod střechou vidět hned").toBeLessThan(before[1] - 0.3);
  noErrors(errors);
});
