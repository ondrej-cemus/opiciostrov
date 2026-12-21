import common
from common import *
from pathlib import Path
common.url=url.replace('test','before')
pg=page("base",init="Element.prototype.requestPointerLock=()=>Promise.reject(Error())")
ev=lambda s:pg.evaluate('s=>__inspect(s)',s)
print(ev('''()=>[realms.map(a=>[a.id,a.name,a.spawn,height(a.spawn.x,a.spawn.z)]),npcs.map(a=>[a.x,a.z]),trees.slice(0,6).map(a=>[a.x,a.z]),walls.filter(a=>Math.abs(a.x)<12&&a.z>10&&a.z<44).map(a=>[a.x,a.z])]'''))
Path('old411.json').write_text(ev('''()=>{start(0);p.score=411;return snapshot()}'''))
print(ev("""()=>{let turn=0,jerk=0;for(let i=0;i<1800;i++){let f=animals.map(a=>a.o.rotation.y);t+=1/60;ai(1/60,true);for(let j=0;j<24;j++){const u=animals[j].o.rotation.y-f[j];turn=max(turn,abs(Math.atan2(sin(u),cos(u))));if(abs(Math.atan2(sin(u),cos(u)))>2)jerk++}}return [turn,jerk]}"""))
pg.evaluate('localStorage.clear()')
pg.close();common.url=url.replace('test','v4');pg=page('v4')
Path('old4.json').write_text(ev('''()=>{start(0);p.score=400;return snapshot()}'''))
b.close()
