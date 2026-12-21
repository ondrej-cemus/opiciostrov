from common import *
pg=page("roof",init="Element.prototype.requestPointerLock=()=>Promise.reject(Error())")
ev=lambda s,a=None:pg.evaluate('([s,a])=>__inspect(s,a)',[s,a])
print('menu',ev('''()=>{return [state,renderer.info.render.calls]}'''))
print('roof',ev("""()=>{start(2);let a=huts.find(b=>b.x===7&&b.z===22);p.b=levels[9];evolve();P.set(7,a.deck,22);yaw=0;pitch=.21;ground=true;vy=0;nearby();fitUnderRoof();for(let j=0;j<20;j++)physics(1/60);
 camera(true);tick(prev+35);
 let heights=[];
 for(let i=0;i<4;i++){p.side.hat=i;p.side.dug.fill(true);p.side.best[0]=6;side.mount();player.updateMatrixWorld(true);const box={min:{y:999},max:{y:-999}},v=player.position.clone();player.traverseVisible(o=>{if(!o.isMesh)return;let a=o.geometry.attributes.position;for(let j=0;j<a.count;j++){v.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);box.min.y=Math.min(box.min.y,v.y);box.max.y=Math.max(box.max.y,v.y)}});heights.push([box.min.y-P.y,box.max.y-P.y])}
 return [l,duck,bodySize,player.scale.toArray(),player.visible,heights,P.toArray(),a.deck,cam.position.toArray()]
}"""))
pg.screenshot(path='hut.png')
print("max frame steps",ev("""()=>{
let a=huts.find(b=>b.x===7&&b.z===22);
frameTime=1/60;let logs=[];
for(let viewIdx of [0,2,3,4]){
  view=viewIdx;pitch=views[view][2];yaw=0;P.set(7,height(7,29),29);ground=true;keys.KeyW=1;nearby();fitUnderRoof();camera(true);let old=cam.position.clone(),worst=0,steps=[];
  for(let i=0;i<120;i++){t+=frameTime;physics(frameTime);camera(false);let d=cam.position.distanceTo(old);if(d>worst)worst=d;if(d>.7)steps.push([i,d,P.z]);old.copy(cam.position)}
  logs.push([view,worst,steps.slice(0,4)]);
}
return logs
}"""))
b.close()
