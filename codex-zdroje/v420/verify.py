from common import *
pg=page("finalchecks",init="Element.prototype.requestPointerLock=()=>Promise.reject(Error())")
ev=lambda s,a=None:pg.evaluate('([s,a])=>__inspect(s,a)',[s,a])
pg.set_default_timeout(60000)
ev('''()=>{start(0);quality=1;size(true);renderer.setSize(300,170,false);P.set(25,height(25,19)+.13,19);yaw=-Math.PI*.5;nearby();camera(true);tick(prev+18)}''')
pg.keyboard.press("Escape")
pg.locator('.resumePlay').click()
pg.wait_for_timeout(500)
y0=ev('yaw')
pg.mouse.move(260,240)
print("after movement",y0,ev("[yaw,state,mouseLockDeadline]"));pg.mouse.move(584,220)
assert ev('yaw')!=y0
print("mouse after Esc + denied pointer lock OK")
print("validation",ev('''()=>{
 const slot=parseSave(snapshot());
 const prior={...slot};delete prior.gameVersion;
 const old=parseSave(JSON.stringify(prior));
 let positions=0;
 for(const b of huts)for(let i=0;i<5;i++){
  view=i;pitch=views[view][2];
  for(let j=0;j<8;j++){
    yaw=j*PI/4;P.set(b.x,b.high?height(b.x,b.z):b.deck,b.z);
    nearby();fitUnderRoof();camera(true);
    if(cam.position.y<cameraFloor(cam.position.x,cam.position.z)+.17||b.hut&&intersectsWall(b,cam.position)||!Number.isFinite(cam.position.y))throw Error("bad camera "+b.x+" "+view);
    positions++;
  }
 }
 if(old.score!==p.score||old.gameVersion)throw Error("legacy");
 let cells=0,items=0;
 for(const it of loot){
  if(!lootNear(it).includes(it))throw Error("item");
  items++;
 }
 for(const a of walls){
   if(!spaceNear(a).w.includes(a))throw Error("wall");cells++
 }
 return {positions,cells,items}
}'''))
print("save during storage outage",ev('''()=>{p.score=8765;Storage.prototype.setItem=()=>{throw new DOMException("quota","QuotaExceededError")};pause();library();$("transfer").open=true;return $("backupFile").download}'''))
with pg.expect_download() as e:pg.locator('#backupFile').click()
assert json.load(open(e.value.path()))['score']==8765
print("quota download OK")
b.close()
