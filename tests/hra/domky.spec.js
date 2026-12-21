// Převzato z suite.py: průchod všemi domky ve třech velikostech hráče, skok pod střechou, sloupky, auta.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";

test("průchod domky, skok pod střechou a kolize se sloupky", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("start(2)");
  const r = await ev(`()=>{
 const failures=[];
 let passed=0,maxd=0,under=0,post=0,total=0;
 for(const n of [0,4,9]){
 p.b=levels[n];evolve();for(let it of loot)it.wait=1000;
 for(const a of huts){
  for(let i=0;i<4;i++){
   total++;
   yaw=i*PI/2;let dx=sin(yaw),dz=cos(yaw),x=a.x+dx*4.8,z=a.z+dz*4.8;
   P.set(x,height(x,z),z);ground=true;vy=moveX=moveZ=0;mode="";drift.set(0,0,0);keys.KeyW=1;
   let y0=Infinity;
   for(let j=0;j<125;j++){
    const u=P.x,v=P.z;t+=1/60;physics(1/60);
    maxd=max(maxd,hypot(P.x-u,P.z-v));
    if(dist(a,P)<1)y0=min(y0,abs(P.y-(a.high?height(P.x,P.z):a.deck)));
    if((a.x-P.x)*dx+(a.z-P.z)*dz>4.75)break;
   }
   if((a.x-P.x)*dx+(a.z-P.z)*dz>4.75&&y0<.04)passed++;else failures.push([n,a.x,i,P.x,P.z,P.y,y0]);
  }
  keys.KeyW=0;moveX=moveZ=0;
  P.set(a.x,a.high?height(a.x,a.z):a.deck,a.z);ground=false;vy=16;
  let gap=Infinity;for(let i=0;i<80;i++){t+=1/60;physics(1/60);gap=min(gap,(a.high?a.deck-.35:a.deck+3.70)-P.y-2.2*bodySize)}
  if(gap>=-.002&&ground)under++;else failures.push(['jump',a.x,n,gap,P.y,ground]);
  P.set(a.x+2,a.deck,a.z+3.7);ground=true;yaw=0;keys.KeyW=1;
  for(let i=0;i<32;i++){t+=1/60;physics(1/60)}
  if(P.z>=a.z+2.145+player.scale.x*.37-1e-4)post++;else failures.push(['post',a.x,n,P.z]);
 }
 }
 return {passed,total,under,post,huts:huts.length*3,failures,maxd}
}`);
  test.info().annotations.push({ type: "výsledek", description: JSON.stringify(r) });
  expect(r.failures).toEqual([]);
  expect(r.passed).toBe(r.total);
  expect(r.under).toBe(r.huts);
  expect(r.post).toBe(r.huts);
  const v = await ev(`()=>{
 let a=huts[0];keys={};moveX=moveZ=0;p.b=0;evolve();P.set(a.x+2,a.deck,a.z+2.9);nearby();
 const q=V(a.x+2,a.deck,a.z+1.1);let block=blockedHit(q);P.x=q.x=a.x;
 let clear=!blockedHit(q);
 const car=cars[0],local=V(0,0,0);
 let err=0;for(let i=0;i<100;i++){car.a=i*.1;ai(0,false);const q=car.o.position.clone().add(V(1,2,-1));err=max(err,vehicleCoords(car.o,q,local).distanceTo(car.o.worldToLocal(q.clone())))}
 return {block,clear,err}
}`);
  expect(v.block).toBe(true);
  expect(v.clear).toBe(true);
  expect(v.err).toBeLessThan(1e-4);
  noErrors(errors);
});
