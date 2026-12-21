from common import *
from pathlib import Path
pg=page("trials",init="Element.prototype.requestPointerLock=()=>Promise.reject(Error())")
ev=lambda s,a=None:pg.evaluate('([s,a])=>__inspect(s,a)',[s,a])
pg.set_default_timeout(12000)
for k in ['old4','old411']:
 pg.reload()
 v=ev('''raw=>{localStorage.opice=raw;start(1);return [p.score,p.side,parseSave(snapshot()).gameVersion]}''',Path(k+'.json').read_text())
 assert v[0] in [400,411] and v[1]['track']==-1 and v[2]=='4.2.0'
 print('Load',k,v[0])
ev('''()=>{window.goToSite=q=>{P.set(q.x,q.y??height(q.x,q.z),q.z);nearby();mode="";interact()};goToSite(npcs[0])}''')
pg.click('[data-action="job:0"]')
ev('goToSite(side.spots[1])')
pg.click('[data-action="job:1"]')
ev('goToSite(side.spots[2])')
pg.click('[data-action="job:2"]')
ev('''()=>{for(const q of side.shells)goToSite(q);goToSite(side.spots[2])}''')
pg.click('[data-action="job:2"]')
print('unlock',ev('''()=>{for(const q of side.treasures)goToSite(q);side.equip(3);const s=parseSave(snapshot()).side;play();return s}'''))
assert ev('p.side.hat===3&&p.side.mail===2&&p.side.pearls===2')
print('invalid',ev('''()=>{let x=JSON.parse(snapshot()),r=0;for(let patch of [{dug:[1]},{seconds:-1},{track:1,gate:6,left:5},{hat:8},{pieces:0}]){try{parseSave(JSON.stringify({...x,side:{...x.side,...patch}}))}catch{r++}}return r}'''))
ev('goToSite(side.routes[0].start)')
pg.click('[data-action="race:0"]')
assert ev('!!cinema')
pg.keyboard.press('Space')
assert ev('!cinema&&p.side.track===0')
ev('''()=>{side.travelReset();for(const b of realms[5].stones){P.set(b.x,b.y,b.z);nearby();resolveWalls();expeditionStep();if(!cinema)throw Error("seal film");endFilm()}chronicle.advance()}''')
pg.click('#fight')
assert ev('!!cinema')
ev('tick(prev+46)')
pg.keyboard.press('Space')
assert ev('!!$("track")&&state==="pause"')
ev('''()=>{window.advanceRow=(idx,leap=false)=>{
 let row=$("volley").firstChild;chronicle.lane(idx);let i=0;
 while(row===$("volley").firstChild&&i++<40){
   if(leap&&i===21)document.querySelector("#leap").click();
   chronicle.frame(.083);
   if($("call").textContent==="Přeskočeno!")window.jumped=true
 }
};advanceRow(1);advanceRow(0)}''')
print('wave',pg.locator('#call').inner_text())
assert pg.is_visible('#leap')
ev('advanceRow(2,true)')
assert pg.evaluate('window.jumped')
print("surge jump OK")
b.close()
