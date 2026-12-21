from common import *
pg=page("track")
ev=lambda s:pg.evaluate('s=>__inspect(s)',s)
print(ev('''()=>[[0,24,105],[0,143,104],[0,-143,-108]].map(([x,s,e])=>{let a=[];for(let z=s;abs(z-s)<=abs(s-e);z+=Math.sign(e-s)*4)a.push([z,+height(x,z).toFixed(1),walls.filter(w=>abs(w.x-x)<2&&abs(w.z-z)<2).length]);return a})'''))
print(ev('''()=>[gates.map(a=>[a.x,a.z]),realms.map(a=>[a.name,a.x,a.z])]'''))
b.close()
