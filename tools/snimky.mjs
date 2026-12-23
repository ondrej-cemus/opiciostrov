// Referenční snímky pro porovnání vzhledu mezi verzemi (softwarové kreslení, stejné polohy a čas).
// Použití: node tools/snimky.mjs <výstupní složka>
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";

const out = process.argv[2] || "snimky";
mkdirSync(out, { recursive: true });
const server = spawn("npx", ["vite", "--host", "127.0.0.1"], { env: { ...process.env, OPICE_TEST: "1" }, stdio: "ignore", detached: true });
// úroveň grafiky snímků: GRAFIKA=low|medium|high|ultra (výchozí high, aby šly verze porovnávat)
const base = "http://127.0.0.1:5199/", url = base + "?grafika=" + (process.env.GRAFIKA || "high");
for (let i = 0; i < 60; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ channel: "chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.addInitScript("window.raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.tick=f;Element.prototype.requestPointerLock=()=>Promise.reject(Error('test'));");
await page.goto(url);
await page.waitForFunction(() => typeof window.__inspect === "function", null, { polling: 100 });
const ev = (s) => page.evaluate((s) => window.__inspect(s), s);
await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
if(process.env.ACES)await ev(`()=>{renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=${+process.env.ACES};scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}`);
const only=process.env.ONLY?process.env.ONLY.split(","):null;
// [název, x, z, směr pohledu, pohled, čas dne (p.time)]
const shots = [
  ["01-vesnice", 0, 17, 0.4, 0, 20], ["02-vesnice-siroka", 6, 30, 2.6, 3, 20], ["03-plaz", 0, 0, 0, 3, 20, "beach"],
  ["04-dzungle", 0, 0, 0, 0, 20, "tree"], ["05-skaly", 0, 0, 0, 3, 20, "peak"],
  ["06-sopka", 0, -210, 0, 3, 20, "spawn1"], ["07-mrazive-stity", 0, 0, 0, 3, 20, "spawn2"], ["08-kvetouci-haj", 0, 0, 0, 3, 20, "spawn3"],
  ["09-rude-kanony", 0, 0, 0, 3, 20, "spawn4"], ["10-laguna", 0, 0, 0, 3, 20, "spawn5"], ["11-houbovy-les", 0, 0, 0, 3, 20, "spawn6"],
  ["12-duny", 0, 0, 0, 3, 20, "spawn7"], ["13-kristaly", 0, 0, 0, 3, 20, "spawn8"],
  ["17-vyhled-z-hory", 0, 0, 0, 0, 20, "peakview"], ["18-pres-more", 0, 0, 0, 0, 20, "shore"], ["19-vyhled-laguna", 0, 0, 0, 4, 20, "spawn5"],
  ["20-kamen-doma", 0, 0, 0, 2, 20, "rock0"], ["21-kamen-sopka", 0, 0, 0, 2, 20, "rock1"], ["22-kamen-stity", 0, 0, 0, 2, 20, "rock2"], ["23-kamen-duny", 0, 0, 0, 2, 20, "rock7"], ["24-kamen-laguna", 0, 0, 0, 2, 20, "rock5"], ["25-kamen-houby", 0, 0, 0, 2, 20, "rock6"],
  ["26-altan-zvenku", 0, 0, 0, 0, 20, "hut0"], ["27-altan-uvnitr", -6, 22.6, 3.14, 2, 20], ["28-altan-zezadu", 0, 0, 0, 0, 20, "hutb0"], ["29-altan-laguna", 0, 0, 0, 0, 20, "hut5"],
  ["30-auto", 0, 0, 0, 2, 20, "car1"], ["31-autobus", 0, 0, 0, 2, 20, "car0"], ["32-auto-zepredu", 0, 0, 0, 2, 20, "carf2"],
  ["33-surf", 0, 0, 0.5, 3, 20, "surf"], ["34-surf-zblizka", 0, 0, 2.4, 0, 20, "surf"],
  ["14-vesnice-vecer", 0, 17, 0.4, 0, 250], ["15-vesnice-noc", 0, 17, 0.4, 0, 500], ["16-opice-zblizka", 0, 17, 2.2, 2, 20],
];
for (const [name, x, z, dir, v, time, where] of shots) {
  if (only && !only.some((k) => name.startsWith(k))) continue;
  await ev(`()=>{
    let x=${x},z=${z};const w=${JSON.stringify(where || "")};
    if(w==="beach"){let best=1e9;for(let a=0;a<6.28;a+=.02)for(let r=40;r<99;r+=1){const X=sin(a)*r,Z=cos(a)*r,h=height(X,Z);if(h>.9&&h<1.5&&abs(r-80)<best){best=abs(r-80);x=X;z=Z}}}
    if(w==="tree"){const a=trees.filter(a=>hypot(a.x,a.z)<80&&hypot(a.x,a.z-17)>30).sort((a,b)=>trees.filter(c=>hypot(c.x-b.x,c.z-b.z)<12).length-trees.filter(c=>hypot(c.x-a.x,c.z-a.z)<12).length)[0];x=a.x+3;z=a.z+3}
    if(w==="peak"){let best=-1;for(let X=-95;X<95;X+=3)for(let Z=-95;Z<95;Z+=3){const h=height(X,Z);if(h>best){best=h;x=X;z=Z}}x*=.8;z*=.8}
    if(w==="peakview"){let best=-1;for(let X=-95;X<95;X+=3)for(let Z=-95;Z<95;Z+=3){const h=height(X,Z);if(h>best){best=h;x=X;z=Z}}}
    if(w==="shore"){x=0;for(z=-60;z>-110&&height(x,z)>1.4;z-=1);z+=3}
    if(w.startsWith("rock")){const id=+w.slice(4),c=realms[id],list=rocks.filter(q=>region(q.x,q.z).id===id&&hypot(q.x-c.spawn.x,q.z-c.spawn.z)>8&&!trees.some(t=>hypot(t.x-q.x,t.z-q.z)<5)).sort((a,b)=>hypot(a.x-c.spawn.x,a.z-c.spawn.z)-hypot(b.x-c.spawn.x,b.z-c.spawn.z));const q=list[0];x=q.x-1.4;z=q.z-2.4;window.__lookAt=[q.x+1.6,q.z-.9]}
    if(w.startsWith("hut")){const back=w[3]==="b",q=huts.filter(q=>region(q.x,q.z).id===+w.slice(back?4:3))[0];x=q.x+(back?-6:5.5);z=q.z+(back?-8.5:8);window.__lookAt=[q.x,q.z]}
    if(w.startsWith("car")){const f=w[3]==="f",c=cars[+w.slice(f?4:3)].o,r=c.rotation.y,side=f?[sin(r)*6+cos(r)*3.4,cos(r)*6-sin(r)*3.4]:[cos(r)*6.2-sin(r)*3,-sin(r)*6.2-cos(r)*3];x=c.position.x+side[0];z=c.position.z+side[1];window.__lookAt=[c.position.x+sin(r)*2.6,c.position.z+cos(r)*2.6]}
    if(w.startsWith("spawn")){const a=realms[+w.slice(5)];x=a.spawn.x;z=a.spawn.z}
    P.set(x,height(x,z),z);ground=true;vy=0;mode="";ride=null;p.time=${time};yaw=(w.startsWith("rock")||w.startsWith("hut")||w.startsWith("car")?Math.atan2(window.__lookAt[0]-x,window.__lookAt[1]-z)+PI:${dir})+(w==="peakview"?Math.atan2(-x,-z)+PI:w==="shore"?0:0)+(w.startsWith("spawn")?Math.atan2(realms[+w.slice(5)].x-x,realms[+w.slice(5)].z-z)+PI:0);
    player.rotation.y=PI+yaw;view=${v};first=false;pitch=views[${v}][2];zoom=1;nearby();camera(true);
    if(w==="surf"){let sea=null;for(let x=-300;x<=300&&!sea;x+=12)for(let z=-300;z<=300&&!sea;z+=12){if(hypot(x,z)<90)continue;for(let d=0;d<8&&!sea;d++){const f=d*PI/4;let ok=true;for(let k=-6;k<=75;k+=3)if(height(x+sin(f)*k,z+cos(f)*k)>-1.5){ok=false;break}if(ok)sea=[x,z,f]}}P.set(sea[0],.3,sea[1]);yaw=sea[2]+PI;player.rotation.y=PI+yaw;nearby();camera(true);keys.KeyW=1;for(let i=0;i<130;i++)tick(prev+16);keys.KeyW=0;camera(true)}
    for(let i=0;i<4;i++)tick(prev+16)}`);
  await page.screenshot({ path: `${out}/${name}.jpg`, type: "jpeg", quality: 82 });
}
await browser.close();
process.kill(-server.pid);
console.log("hotovo:", shots.length, "snímků →", out);
