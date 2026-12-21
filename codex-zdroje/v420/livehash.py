from common import *
import hashlib
pg=page('hash')
ev=lambda s:pg.evaluate('s=>__inspect(s)',s)
arr=ev('''()=>[loot,walls,platforms,relics,trees,animals].map(a=>a.map(v=>[v.x,v.y??v.o?.position.y??height(v.x,v.z),v.z])).map(a=>JSON.stringify(a))''')
h=hashlib.sha1(('['+','.join(arr)+']').encode()).hexdigest()
print(pg.title(),[(len(json.loads(a)),hashlib.sha1(a.encode()).hexdigest()) for a in arr],h)
assert h=='ee204b91fb176468abc6f292865c50c719dbb7cd'
b.close()
