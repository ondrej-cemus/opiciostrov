from common import *
for mobile in (True,False):
 pg=page("sizes",ctx=b.new_context(has_touch=mobile,viewport={"width":960,"height":620}),init='Element.prototype.requestPointerLock=()=>Promise.reject(Error())')
 ev=lambda s:pg.evaluate('s=>__inspect(s)',s)
 pg.locator('#newGame').click();pg.locator('#depart').click()
 ev('''()=>{tick(prev+20);$("mouseNote").hidden=true;$("hint").textContent="E • šplhat"; $("toast").textContent="Druhá pečeť v laguně · Nad poslední pečetí hledej masku."}''')
 for w,h in [(320,568),(360,640),(390,844),(412,915),(540,720),(600,1024),(768,1024),(820,1180),(1024,768),(1280,720),(1920,1080),(3440,1440),(568,320),(640,360),(667,375),(740,360),(844,390),(915,412),(800,500),(1024,512),(680,530),(480,800),(360,740),(320,480),(480,320)]:
  pg.set_viewport_size(dict(width=w,height=h))
  overlap=pg.evaluate('''()=>{let a=[...document.querySelectorAll('#stats,#items,#meters,#route,#nav,#objective,#radar,#quickGuide,#touchBar,#keys,#pad,#toast,#hint,#mouseNote')].map(e=>[e.id,e.getBoundingClientRect()]).filter(o=>o[1].width),errors=[];a.forEach(([id,r],j)=>{
   if(r.left<-.2||r.right>innerWidth+.2||r.top<-.2||r.bottom>innerHeight+.2)errors.push(id+' clipped')
   for(let [key,b] of a.slice(j+1))if(Math.min(b.right,r.right)-Math.max(b.left,r.left)>.2&&Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>.2)errors.push(id+' '+key)
  });return errors}''')
  if overlap: print(mobile,w,h,overlap)
  if (w,h) in [(390,844),(568,320),(320,480),(480,320),(1024,512),(844,390)] and mobile:pg.screenshot(path='touch'+str(w)+'.png')
 pg.close()
 print('done',mobile)
b.close()
