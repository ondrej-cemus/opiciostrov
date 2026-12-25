// testovací robot: na ostrově id dojde od místa přistání ke každému úlomku, pak donese lucernu od ohniště k majáku
window.lightBot=async(id)=>{const L=await import('/src/lights.js');const a=lights.towers[id-1],sp={...a.realm.spawn};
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
  // 5.5.1: s celou čočkou vezme lucernu u ohniště a donese ji k majáku
  const world2={height,blocked:(x,z,r)=>{for(const w of solidWalls)if(Math.abs(w.x-a.x)<130&&Math.abs(w.z-a.z)<130&&Math.abs(x-w.x)<(w.rx||w.r)+r&&Math.abs(z-w.z)<(w.rz||w.r)+r)return true;for(const q of trees)if(Math.abs(x-q.x)<r+.7&&Math.abs(z-q.z)<r+.7)return true;return false}};
  const path=L.pitPath([a.pit.x,a.pit.z],[a.x,a.z],world2);
  if(!path.length){out.tower={ok:false,why:"bez cesty"};return out}
  sp.x=a.pit.x;sp.z=a.pit.z; // další chůze začíná u ohniště
  P.set(a.pit.x+.5,a.pit.y,a.pit.z+.5);vy=0;ground=true;nearby();for(let i=0;i<3;i++)tick(prev+16.7);
  out.label=lights.nearbyAction(false);lights.nearbyAction(true);out.carrying=!!lights.run;out.limit=lights.run&&lights.run.limit;const t0=t;
  const start=[P.x,P.z];
  out.tower=(()=>{let wp=0,ticks=0,stuck=0,last=[P.x,P.z];
    while(!p.lights.lit[a.i]&&lights.run&&ticks<4000){
      while(wp<path.length-1&&Math.hypot(path[wp][0]-P.x,path[wp][1]-P.z)<2.2)wp++;
      const q=path[Math.min(path.length-1,wp+1)];
      yaw=Math.atan2(-(q[0]-P.x),-(q[1]-P.z));keys.KeyW=1;keys.ShiftLeft=1;
      tick(prev+16.7);ticks++;
      if(ticks%60===0){const moved=Math.hypot(P.x-last[0],P.z-last[1]);last=[P.x,P.z];if(moved<.6){stuck++;if(stuck>4)break}else stuck=0}
    }
    keys={};return {ok:p.lights.lit[a.i],ticks,n:path.length,time:+(t-t0).toFixed(2),at:[Math.round(P.x),Math.round(P.z)]}})();
  out.lit=p.lights.lit[a.i];
  return out};
