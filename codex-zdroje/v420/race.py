from common import *
pg=page("race",init="Element.prototype.requestPointerLock=()=>Promise.reject(Error())")
ev=lambda s,a=None:pg.evaluate('([s,a])=>__inspect(s,a)',[s,a])
ev('start(0)')
for i in [0,1]:
 print(ev("""i=>{
 let r=side.routes[i],s=p.side;
 mode="";vy=grace=buffer=0;drift.setScalar(0);ground=true;P.copy(r.start.o.position);nearby();
 side.begin(i);endFilm();keys.KeyW=1;
 let log=[],jumped=false;
 for(let j=0;j<1100&&s.track>=0;j++){
  const n=r.nodes[s.gate],d=dist(P,n),prev=s.gate;
  if(n.k===1&&d<3.4&&!jumped){press("Space");jumped=true}
  if(n.k===3)keys.Space=1;
  else keys.Space=0;
  if(d>.15)yaw=Math.atan2(P.x-n.x,P.z-n.z);
  t+=1/60;physics(1/60);if(cinema)endFilm();
  if(j%90===0||prev!==s.gate)log.push([j,s.gate,...P.toArray().map(x=>+x.toFixed(2)),glide,surf]);
 }
 return [s.best,log]
}""",i))
b.close()
