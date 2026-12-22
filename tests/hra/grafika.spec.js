// 4.3.0: grafický základ – výškový opar, nálady oblastí, obrysové světlo postav, kontaktní stíny.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("shadery s výškovým oparem a obrysovým světlem se sestaví bez chyb a hra kreslí", async ({ page }) => {
  const shaderErrors = [];
  page.on("console", (m) => { if (/WebGLProgram|Shader Error|WebGLShader/i.test(m.text())) shaderErrors.push(m.text().slice(0, 300)); });
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);for(let i=0;i<4;i++)tick(prev+16)}");
  const r = await ev(`()=>{
    // projdi všechny ostrovy, aby se sestavily i materiály, které se jinde nekreslí
    for(let i=0;i<realms.length;i++){const a=realms[i].spawn;P.set(a.x,height(a.x,a.z),a.z);nearby();camera(true);tick(prev+16);tick(prev+16)}
    const programs=renderer.info.programs||[];
    const haze=programs.filter(p=>p.fragmentShader&&renderer.getContext().getShaderSource(p.fragmentShader).includes("hazeAt")).length;
    const rim=programs.filter(p=>p.fragmentShader&&renderer.getContext().getShaderSource(p.fragmentShader).includes("rimEdge")).length;
    const gl=renderer.getContext();
    const unlinked=programs.filter(p=>p.program&&!gl.getProgramParameter(p.program,gl.LINK_STATUS)).length;
    return {programu:programs.length,sOparem:haze,sObrysem:rim,nesestavenych:unlinked,toneMapping:renderer.toneMapping}}`);
  console.log("shadery:", JSON.stringify(r));
  test.info().annotations.push({ type: "shadery", description: JSON.stringify(r) });
  expect(shaderErrors, "chyby shaderů v konzoli").toEqual([]);
  expect(r.nesestavenych).toBe(0);
  expect(r.sOparem, "materiály s výškovým oparem").toBeGreaterThan(5);
  expect(r.sObrysem, "materiál postav s obrysovým světlem").toBeGreaterThanOrEqual(1);
  expect(r.toneMapping, "tone mapping zůstává vypnutý (ACES po porovnání nepřijat)").toBe(0);
  noErrors(errors);
});

test("každá oblast má vlastní náladu a přechody mezi nimi jsou plynulé", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const L=look(),top=(x,z)=>{const w=L.moodAt(x,z,{}),k=Object.keys(w).sort((a,b)=>w[b]-w[a])[0];return [k,+w[k].toFixed(2),+Object.values(w).reduce((a,b)=>a+b,0).toFixed(4)]};
    const out={};
    out.vesnice=top(0,17);
    // pláž: nejnižší suché místo na obvodu domovského ostrova
    {let b=null;for(let a=0;a<6.28;a+=.01)for(let r=50;r<99;r+=.5){const x=sin(a)*r,z=cos(a)*r,h=height(x,z);if(h>.5&&h<.95&&trees.every(t=>hypot(t.x-x,t.z-z)>14)&&relics.every(t=>hypot(t.x-x,t.z-z)>25)){b=[x,z];break}}out.plaz=top(...b)}
    // skály: nejvyšší bod domovského ostrova
    {let best=-1,b;for(let x=-95;x<95;x+=2)for(let z=-95;z<95;z+=2){const h=height(x,z);if(h>best&&relics.every(t=>hypot(t.x-x,t.z-z)>25)){best=h;b=[x,z]}}out.skaly=top(...b)}
    // džungle: nejhustší místo stromů mimo vesnici, pláž a skály
    {let best=-1,b;for(const t of trees){if(hypot(t.x,t.z)>90||hypot(t.x,t.z-17)>60||hypot(t.x,t.z-17)<38)continue;const h=height(t.x,t.z);if(h<1.8||h>4.5||relics.some(s=>hypot(s.x-t.x,s.z-t.z)<25))continue;const n=trees.filter(c=>hypot(c.x-t.x,c.z-t.z)<10).length;if(n>best){best=n;b=[t.x+1,t.z+1]}}out.dzungle=top(...b)}
    out.more=top(105,105);
    out.totem=top(relics[0].x+2,relics[0].z);
    const names=["","volcano","frost","blossom","canyons","lagoon","mushroom","dunes","crystal"];
    out.ostrovy=realms.slice(1).map((a,i)=>{let b=null;for(let f=0;f<6.28&&!b;f+=.05)for(let r=20;r<80&&!b;r+=3){const x=a.x+sin(f)*r,z=a.z+cos(f)*r;if(height(x,z)>1.5&&relics.every(t=>hypot(t.x-x,t.z-z)>25))b=[x,z]}return [names[i+1],...top(...b)]});
    // plynulost: přechod z vesnice přes džungli na pláž a do moře rychlostí běhu (8 m/s), změna barvy mlhy za snímek
    let worst=0;const last=new T.Color(),fogA=[];
    const fogAm=water.material.uniforms.fogAmount;
    L.apply(0,17,1/60,fogAm);
    for(let i=0;i<=900;i++){const z=17-i*8/60;
      atmosphere(cam.position);lightCycle();L.apply(0,z,1/60,fogAm);
      const c=scene.fog.color;if(i){worst=max(worst,abs(c.r-last.r),abs(c.g-last.g),abs(c.b-last.b))}last.copy(c)}
    out.nejvetsiZmenaMlhyZaSnimek=+worst.toFixed(4);
    // skok o víc než 30 m (cestování) = okamžité přepnutí, žádné dlouhé doznívání cizí nálady
    atmosphere(cam.position);lightCycle();L.apply(realms[1].spawn.x,realms[1].spawn.z,1/60,fogAm);const afterJump=scene.fog.color.getHex();
    for(let i=0;i<300;i++){atmosphere(cam.position);lightCycle();L.apply(realms[1].spawn.x,realms[1].spawn.z,1/60,fogAm)}
    out.poCestovaniHned=afterJump===scene.fog.color.getHex();
    // barvy mlhy v jednotlivých oblastech (pro kontrolu, že se opravdu liší)
    const fogs={};for(const [k,p] of [["vesnice",[0,17]],["sopka",[realms[1].spawn.x,realms[1].spawn.z]],["laguna",[realms[5].spawn.x,realms[5].spawn.z]],["houby",[realms[6].spawn.x,realms[6].spawn.z]],["duny",[realms[7].spawn.x,realms[7].spawn.z]]]){atmosphere(cam.position);lightCycle();L.apply(p[0],p[1],1/60,fogAm);fogs[k]=scene.fog.color.getHexString()}
    out.mlha=fogs;
    return out}`);
  console.log("nálady oblastí:", JSON.stringify(r));
  test.info().annotations.push({ type: "nálady oblastí", description: JSON.stringify(r) });
  expect(r.vesnice[0]).toBe("village");
  expect(r.plaz[0]).toBe("beach");
  expect(r.skaly[0]).toBe("rocks");
  expect(r.dzungle[0]).toBe("jungle");
  expect(r.more[0]).toBe("neutral");
  expect(r.totem[0]).toBe("mystic");
  for (const [want, got, weight, sum] of r.ostrovy) { expect(got, "ostrov " + want).toBe(want); expect(weight).toBeGreaterThan(0.6); expect(sum).toBeCloseTo(1, 3); }
  for (const k of ["vesnice", "plaz", "skaly", "dzungle", "more", "totem"]) expect(r[k][2], "součet vah " + k).toBeCloseTo(1, 3);
  expect(r.nejvetsiZmenaMlhyZaSnimek, "barva mlhy se za snímek změní nejvýš o 1 %").toBeLessThan(0.01);
  expect(r.poCestovaniHned).toBe(true);
  expect(new Set(Object.values(r.mlha)).size, "pět oblastí = pět různých barev oparu").toBe(5);
  noErrors(errors);
});

test("kontaktní stíny: jedno volání kreslení, leží na terénu pod každým stromem a kamenem", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const L=look(),c=L.contact,m=new T.Matrix4(),p=V(),q=new T.Quaternion(),s=V();
    let worstGap=0,floating=0;
    for(let i=0;i<c.count;i++){c.getMatrixAt(i,m);m.decompose(p,q,s);const gap=p.y-height(p.x,p.z);worstGap=max(worstGap,abs(gap-.07));if(gap<0||gap>.2)floating++}
    const expected=trees.filter(a=>a.y>.4).length+rocks.filter(a=>a.y>.4).length;
    // rozdíl volání kreslení a trojúhelníků se stíny a bez nich (stejný záběr)
    P.set(0,height(0,17),17);nearby();camera(true);
    const measure=()=>{renderer.info.reset();renderer.render(scene,cam);return [renderer.info.render.calls,renderer.info.render.triangles]};
    const auto=renderer.info.autoReset;renderer.info.autoReset=false;
    c.visible=false;const off=measure();c.visible=true;const on=measure();renderer.info.autoReset=auto;
    return {instanci:c.count,ocekavano:expected,nejvetsiOdchylkaM:+worstGap.toFixed(3),mimoTeren:floating,volaniNavic:on[0]-off[0],trojuhelnikuNavic:on[1]-off[1],volaniCelkem:on[0],trojuhelnikuCelkem:on[1]}}`);
  console.log("kontaktní stíny:", JSON.stringify(r));
  test.info().annotations.push({ type: "kontaktní stíny", description: JSON.stringify(r) });
  expect(r.instanci).toBe(r.ocekavano);
  expect(r.instanci).toBeGreaterThan(100);
  expect(r.mimoTeren).toBe(0);
  expect(r.volaniNavic, "kontaktní stíny přidají právě jedno volání kreslení").toBe(1);
  noErrors(errors);
});

test("nálada oblasti nealokuje paměť ve smyčce snímků", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    const L=look(),fogAm=water.material.uniforms.fogAmount,src=L.apply.toString()+L.moodAt.toString();
    // zdroj funkcí volaných každý snímek nesmí vytvářet objekty, pole ani funkce
    return {novychObjektu:(src.match(/new\\s+[A-Z]|=>|\\[\\s*\\]|\\{\\s*\\}/g)||[]).filter(m=>m!=="=>").length,sipek:(L.apply.toString().match(/=>/g)||[]).length}}`);
  console.log("alokace nálady:", JSON.stringify(r));
  expect(r.novychObjektu).toBe(0);
  expect(r.sipek).toBe(0);
  noErrors(errors);
});
