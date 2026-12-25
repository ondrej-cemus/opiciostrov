// testovací robot: na ostrově id dojde od místa přistání ke každému úlomku a pak k majáku, který rozsvítí
window.lightBot=async(id)=>{const L=await import('/src/lights.js');const a=lights.towers[id-1],sp=a.realm.spawn;
  const near=q=>Math.abs(q.x-sp.x)<90&&Math.abs(q.z-sp.z)<90,ws=solidWalls.filter(near),ts=trees.filter(near);
  const world={height,blocked:(x,z,r)=>{for(const w of ws)if(Math.abs(x-w.x)<(w.rx||w.r)+r&&Math.abs(z-w.z)<(w.rz||w.r)+r)return true;for(const q of ts)if(Math.abs(x-q.x)<r+.7&&Math.abs(z-q.z)<r+.7)return true;return false}};
  const map=L.survey(sp,world),out={id,shards:[],lit:false};
  const walk=(path,done)=>{let wp=0,ticks=0,stuck=0,last=[P.x,P.z];
    P.set(sp.x,height(sp.x,sp.z),sp.z);vy=0;ground=true;nearby();camera(true);
    while(!done()&&ticks<4000){
      while(wp<path.length-1&&Math.hypot(path[wp][0]-P.x,path[wp][1]-P.z)<2.2)wp++;
      const q=path[Math.min(path.length-1,wp+1)];
      yaw=Math.atan2(-(q[0]-P.x),-(q[1]-P.z));keys.KeyW=1;keys.ShiftLeft=1;
      tick(prev+16.7);ticks++;
      if(ticks%60===0){const moved=Math.hypot(P.x-last[0],P.z-last[1]);last=[P.x,P.z];if(moved<.6){stuck++;if(stuck>4)break}else stuck=0}
    }
    keys={};return {ok:!!done(),ticks,n:path.length,at:[Math.round(P.x),Math.round(P.z)]}};
  a.shards.forEach((q,k)=>{const path=map.path(q.x,q.z);out.shards.push(path.length?walk(path,()=>L.hasShard(p.lights,a.i,k)):{ok:false,why:"bez cesty"})});
  let best=[];for(const [dx,dz] of [[3,0],[-3,0],[0,3],[0,-3],[2,2],[-2,2],[2,-2],[-2,-2]]){const c=map.path(a.x+dx,a.z+dz);if(c.length&&(!best.length||c.length<best.length))best=c}
  out.tower=best.length?walk(best,()=>lights.nearbyAction(false)==="Rozsvítit maják"):{ok:false,why:"bez cesty"};
  if(out.tower.ok){lights.nearbyAction(true);out.lit=p.lights.lit[a.i]}
  return out};
