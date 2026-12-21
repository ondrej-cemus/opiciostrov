from common import *
import common,statistics
names=['before','test']
pages=[]
for n in names:
 common.url=url.replace('test',n)
 pg=page('perf'+n,init='Element.prototype.requestPointerLock=()=>Promise.reject(Error())')
 pg.evaluate('''()=>__inspect('()=>{start(2);P.set(39,height(39,29.5),29.5);yaw=0;pitch=.26;nearby();window.bench=()=>{const st=performance.now();for(let j=0;j<400;j++){t+=1/60;ai(1/60,true);physics(1/60);camera(false)}return [performance.now()-st,localWalls.length,P.toArray()]}}')''')
 pages.append(pg)
results=[[],[]]
for j in range(10):
 for i in ([0,1] if j%2==0 else [1,0]):
  v=pages[i].evaluate('bench()')
  if j>1:results[i].append(round(v[0],1))
  if j==9:print(names[i],v)
for r in results:print(r,statistics.median(r))
b.close()
