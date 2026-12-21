from common import *
import common
from pathlib import Path
if os.getenv('LOCAL'):common.url=Path(os.environ['LOCAL']).resolve().as_uri()
pg=page("campaign",init='Element.prototype.requestPointerLock=()=>Promise.reject(Error())')
if os.getenv("LOCAL"):pg.context.set_offline(True)
pg.set_default_timeout(45000)
ev=lambda s,a=None:pg.evaluate('([s,a])=>__inspect(s,a)',[s,a])
kb=pg.keyboard
def saveDone():
 ev('()=>navigator.locks?.request("opice.save.v2",()=>true)')
def check(s):
 assert ev(s),s
pg.locator('#newGame').click()
check('state==="pause"&&!!$("depart")&&!free')
pg.locator('#depart').click()
check('state==="play"&&p.destination===5')
print('direct path',ev('''()=>{keys.KeyW=1;let positions=[];for(let i=0;i<1510;i++){t+=1/60;physics(1/60);if(i%240===0)positions.push([...P.toArray(),surf]);if(p.seals.some(Boolean))break}keys={};return [positions,p.seals.filter(Boolean).length]}'''))
kb.press("b")
check('!!$("closeBook")')
kb.press('b')
check('state==="play"')
ev('''()=>{window.runTrial=(win=true)=>{
 let total=0;
 while($("track")&&total<32){
  let row=$("volley"),i=0;
  while(row===$("volley")&&$("track").dataset.feedback==="" && i++<9)tick(prev+80)
  let safe=[...row.children].findIndex(x=>x.classList.contains("light"))
  if(safe<0)safe=[...row.children].findIndex(x=>x.classList.contains("empty"))
  let bad=[...row.children].findIndex(x=>x.classList.contains("thorn"))
  if(safe<0||bad<0)throw Error('lane')
  let next=win?safe:bad, k='Digit'+(next+1)
  if(total%2)document.querySelector('[data-lane="'+next+'"]').click();
  else window.dispatchEvent(new KeyboardEvent('keydown',{code:k,bubbles:true}))
  let before=row.children[0]
  for(let n=0;$("track")&&before===$("volley").children[0]&&n<42;n++)tick(prev+80)
  total++
 }
 if(total>=32)throw Error("stuck")
 return total
}}''')
for i in [5,6,7,8,1,2,3,4]:
 ev('''i=>{for(let b of realms[i].stones){P.set(b.x,b.y,b.z);nearby();resolveWalls();expeditionStep()}chronicle.advance()}''',i)
 check('!!$("fight")&&state==="pause"&&!$("saga").innerText.includes("#")')
 if i==5:
  pg.get_by_role('button',name='Později').click()
  kb.press("b")
  pg.get_by_role('button',name='Vyzvat strážce').click()
  pg.locator('#fight').click()
  check('getComputedStyle($("duelPause")).display==="none"')
  kb.press('Escape')
  check('!$("duelPause").hidden')
  kb.press('Escape')
  before=ev('[p.time,p.hp,p.score]')
  print('failed round',ev('runTrial(false)'))
  check('$("saga").innerText.includes("Ještě jednou")')
  assert before==ev('[p.time,p.hp,p.score]')
  pg.get_by_role('button',name="Zkusit znovu").click()
 else:ev('$("fight").click()')
 print('island',i,ev('runTrial()'),ev('p.guardians.filter(Boolean).length'))
 check('p.guardians['+str(i-1)+']')
 saveDone()
 check('JSON.parse(localStorage.opice).guardians['+str(i-1)+']')
 if i!=4:ev('$("sagaBack").click()')
check('p.seals.every(Boolean)&&p.guardians.every(Boolean)&&!p.crowned')
pg.get_by_role('button',name='Zpět do vesnice').click()
kb.press('e')
check('!!$("fight")')
ev('$("fight").click()')
print('final',ev('runTrial()'))
check('p.crowned&&!!player.diadem&&$("saga").innerText.includes("Vládce")')
saveDone()
ev('$("sagaBack").click()')
pg.reload()
pg.locator('#resume').click()
check('p.crowned&&!!player.diadem&&p.guardians.every(Boolean)')
ev('tick(prev+17)')
pg.screenshot(path='winner.png')
# Resolve hard trials through the same game buttons on the reloaded page
for i in range(1,9):
 ev('''i=>{chronicle.book(i);$("saga").querySelector(".primary").click();$("fight").click()}''',i)
 print('star',i,ev('''()=>{let n=0;while($("track")&&n++<18){let row=$("volley"),start=row.firstChild;for(let k=0;k<8;k++)tick(prev+80);let lane=[...row.children].findIndex(x=>!x.classList.contains("thorn"));document.querySelector('[data-lane="'+lane+'"]').click();for(let j=0;$("track")&&start===row.firstChild&&j<36;j++)tick(prev+80)}return p.stars.filter(Boolean).length}'''))
 check('p.stars['+str(i-1)+']')
 saveDone()
check('JSON.parse(localStorage.opice).stars.every(Boolean)')
print('validation',ev('''()=>{let x=JSON.parse(localStorage.opice),out=[];for(let obj of [{guardians:[]},{crowned:"yes"},{seals:[]},{crowned:false},{stars:[1]},{stars:Array(9).fill(false)}]){try{checkedSave({...x,...obj});out.push(false)}catch{out.push(true)}}return out}'''))
check('''(()=>{const x=JSON.parse(localStorage.opice);delete x.guardians;delete x.crowned;delete x.stars;localStorage.opice=JSON.stringify(x);start(1);chronicle.book();return !p.crowned&&!p.guardians.some(Boolean)&&p.seals.every(Boolean)&&$("saga").innerText.includes("Vyzvat strážce")})()''')
check('''(()=>{let raw=localStorage.opice;start(2);for(let b of realms[5].stones){P.set(b.x,b.y,b.z);expeditionStep()}chronicle.advance();hud();save();return $("objective").hidden&&state==="play"&&localStorage.opice===raw})()''')
print('CROWN, STARS, MIGRATION, FREE PLAY OK')
b.close()
