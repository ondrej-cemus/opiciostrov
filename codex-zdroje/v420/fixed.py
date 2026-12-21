from common import *
import common,statistics
for n in ('before','test'):
 common.url=url.replace('test',n)
 pg=page("fixed",init="Element.prototype.requestPointerLock=()=>Promise.reject(Error())")
 ev=lambda s:pg.evaluate('s=>__inspect(s)',s)
 print(n,ev('''()=>{start(2);quality=3;size(true);renderer.setSize(240,135,false);let stats=[];P.set(7,2.4,22);tick(prev+5);
 for(let i=0;i<4;i++){const a=i*PI/2;cam.position.set(7+5.9*sin(a),4.08,22+5.9*cos(a));cam.lookAt(7,3.5,22);cam.fov=62;cam.updateProjectionMatrix();if(typeof drawCrowd==="function")drawCrowd();renderer.render(scene,cam);stats.push([renderer.info.render.calls,renderer.info.render.triangles])}return stats}'''))
 pg.close()
b.close()
