// 4.4.5: vozidla – kola se točí podle ujeté dráhy, přední se natáčejí do zatáčky, stojí na terénu;
// karoserie nepřesahuje kolizi a nic nepřekáží na střeše.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { bodyParts, wheelParts, steerAngle, axles, WHEEL_R } from "../../src/vehicles.js";

test("díly karoserie: stejné při každém výpočtu, drží se v kolizi a nechávají volnou střechu", () => {
  expect(steerAngle(2.4, 0.21, 3.57)).toBeGreaterThan(0.1);
  expect(steerAngle(2.4, -0.21, 3.57)).toBeLessThan(-0.1);
  expect(steerAngle(2.4, 5, 0.01)).toBe(0);
  expect(Math.abs(steerAngle(4, 50, 1))).toBeLessThanOrEqual(0.45);
  for (const d of [3.9, 6.4]) {
    const parts = bodyParts(d, 0xf9ae23);
    expect(parts).toEqual(bodyParts(d, 0xf9ae23));
    let side = 0, top = 0, front = 0;
    for (const q of parts) {
      if (q.kind === "stick") { top = Math.max(top, q.from[1] + q.r, q.to[1] + q.r); continue; }
      side = Math.max(side, Math.abs(q.x) + q.w / (q.kind === "box" ? 2 : 1));
      top = Math.max(top, q.y + q.h / (q.kind === "box" ? 2 : 1));
      front = Math.max(front, Math.abs(q.z) + q.d / (q.kind === "box" ? 2 : 1));
    }
    console.log("karoserie", d, JSON.stringify({ dilu: parts.length, pulSirka: +side.toFixed(2), vrch: +top.toFixed(2), pulDelka: +front.toFixed(2) }));
    expect(side, "nejširší díl (zrcátko) nepřesáhne kolizní půlšířku 1,15 m o víc než 16 cm").toBeLessThanOrEqual(1.31);
    expect(top, "nic nevyčnívá nad střechu (2,195 m) o víc než 8 cm – po střeše se chodí").toBeLessThanOrEqual(2.275);
    expect(front, "nárazník nepřesáhne délku vozidla o víc než 20 cm").toBeLessThanOrEqual(d / 2 + 0.2);
    expect(axles(d).base).toBeCloseTo(d * 0.62, 5);
  }
  expect(wheelParts().length).toBe(8);
});

test("kola ve hře: točí se podle dráhy, přední zatáčejí správným směrem, stojí na zemi, při stání se netočí", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    // volání kreslení ve stejném záběru a okamžiku jako v předchozích verzích (hned po startu)
    P.set(0,height(0,17),17);nearby();camera(true);
    renderer.info.autoReset=false;renderer.info.reset();fallingLeaves().points.visible=false;renderer.render(scene,cam);
    const calls=renderer.info.render.calls,tris=renderer.info.render.triangles;renderer.info.autoReset=true;
    // hráč daleko od silnice, ať vozidla nikdo nezdržuje; první krok vozidla teprve postaví na silnici
    P.set(-70,height(-70,-60),-60);nearby();t+=1/60;ai(1/60,true);
    const before=cars.map(c=>({spin:c.wheels[0].angle,x:c.o.position.x,z:c.o.position.z,path:0,yaw:c.o.rotation.y,turn:0,steerSum:0,n:0,worstGap:0,worstTilt:0}));
    for(let i=0;i<900;i++){t+=1/60;ai(1/60,true);
      cars.forEach((c,k)=>{const b=before[k],q=c.o.position;b.path+=hypot(q.x-b.x,q.z-b.z);b.x=q.x;b.z=q.z;
        let d=c.o.rotation.y-b.yaw;d-=Math.round(d/(2*PI))*2*PI;b.turn+=d;b.yaw=c.o.rotation.y;
        if(i>120){b.steerSum+=c.steer;b.n++}
        const cs=cos(c.o.rotation.y),sn=sin(c.o.rotation.y);
        for(const w of c.wheels){const wx=q.x+cs*w.x+sn*w.z,wz=q.z-sn*w.x+cs*w.z,bottom=q.y+w.lift;
          const lift=height(wx,wz)-q.y;if(abs(lift)<.3)b.worstGap=max(b.worstGap,abs(bottom-height(wx,wz)))}
        b.worstTilt=max(b.worstTilt,abs(c.shell.rotation.x),abs(c.shell.rotation.z))})}
    const out=cars.map((c,k)=>{const b=before[k];return {d:c.d,drahaM:+b.path.toFixed(1),otoceniKolRad:+(c.wheels[0].angle-b.spin).toFixed(1),pomer:+((c.wheels[0].angle-b.spin)*${WHEEL_R}/b.path).toFixed(3),
      zataceni:+b.turn.toFixed(2),prumernyRejdStupne:+(b.steerSum/b.n*180/PI).toFixed(1),mezeraKolaM:+b.worstGap.toFixed(3),naklonRad:+b.worstTilt.toFixed(3),kol:c.wheels.length}});
    // stání: hráč před prvním autem → auto zastaví a kola se přestanou točit
    const c=cars[1],f=c.o.rotation.y;P.set(c.o.position.x+sin(f)*(c.d/2+1.6),c.o.position.y,c.o.position.z+cos(f)*(c.d/2+1.6));nearby();
    for(let i=0;i<240;i++){t+=1/60;P.set(c.o.position.x+sin(c.o.rotation.y)*(c.d/2+1.6),c.o.position.y,c.o.position.z+cos(c.o.rotation.y)*(c.d/2+1.6));ai(1/60,true)}
    const s0=c.wheels[0].angle,p0=c.o.position.clone();for(let i=0;i<60;i++){t+=1/60;ai(1/60,true)}
    // kola zprůhledněného vozidla se skryjí, ostatní zůstanou (jedna instancovaná síť)
    cars[2].fade=1;placeWheels();const m=new T.Matrix4();let hidden=0,shown=0;for(let i=0;i<20;i++){wheelMesh.getMatrixAt(i,m);if(m.elements[0]===0&&m.elements[5]===0)hidden++;else shown++}cars[2].fade=0;
    return {skrytychKol:hidden,viditelnychKol:shown,out,stojiciAutoUjelo:+hypot(c.o.position.x-p0.x,c.o.position.z-p0.z).toFixed(3),stojiciKolaOtocila:+(c.wheels[0].angle-s0).toFixed(4),volani:calls,trojuhelniku:tris,kolize:[CAR_HALF_WIDTH,CAR_ROOF]}}`);
  console.log("vozidla 4.4.5:", JSON.stringify(r));
  test.info().annotations.push({ type: "vozidla 4.4.5", description: JSON.stringify(r) });
  for (const c of r.out) {
    expect(c.drahaM, "vozidlo jede").toBeGreaterThan(20);
    expect(c.pomer, "otočení kol × poloměr = ujetá dráha (± 6 %)").toBeGreaterThan(0.94);
    expect(c.pomer).toBeLessThan(1.06);
    expect(Math.sign(c.prumernyRejdStupne), "přední kola jsou natočená ve směru zatáčení").toBe(Math.sign(c.zataceni));
    expect(Math.abs(c.prumernyRejdStupne)).toBeGreaterThan(3);
    expect(Math.abs(c.prumernyRejdStupne)).toBeLessThan(26);
    expect(c.mezeraKolaM, "kolo stojí na terénu").toBeLessThan(0.02);
    expect(c.naklonRad, "náklon karoserie je mírný (do 4°)").toBeLessThanOrEqual(0.0701);
    expect(c.kol).toBe(4);
  }
  expect(Math.abs(r.stojiciKolaOtocila), "stojící vozidlo netočí koly").toBeLessThan(0.02);
  expect(r.kolize, "kolizní rozměry vozidel beze změny").toEqual([1.15, 2]);
  expect([r.skrytychKol, r.viditelnychKol], "kola průhledného vozidla se skryjí").toEqual([4, 16]);
  expect(r.volani, "volání kreslení ve vesnici (4.4.4: 272; +2 za kola a jejich stín)").toBeLessThanOrEqual(274);
  noErrors(errors);
});
