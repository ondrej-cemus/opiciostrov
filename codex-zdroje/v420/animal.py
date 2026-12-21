rep('for(const a of animals)if(a.k===7)resetGait(a);','for(const a of animals)resetGait(a);')
rep('if(a.k===7)resetGait(a);','resetGait(a);',2)
rep(' const head=o.head.rotation.y;\n animate(o,t,a.gait', ''' if(a.k!==7){
   o.rotation.z=.049*sin(a.stride*1.6)*min(1,a.gait*.38);
   o.rotation.x+=(clamp((q.y-floor)*.36,-.22,.22)+.032*sin(a.stride)*min(1,a.gait)-o.rotation.x)*min(1,dt*11);
   o.position.y+=.018*min(1,a.gait)*abs(sin(a.stride));
   return;
 }
 const head=o.head.rotation.y;
 animate(o,t,a.gait''')
rep('    const gorilla=a.k===7;\n','')
rep('if(gorilla){a.pace=0;gorillaStep(a,o.rotation.y,0,dt)}','gorillaStep(a,o.rotation.y,0,dt);')
rep('    if(gorilla){\n      a.returning','    {\n      a.returning')
rep('if (gorilla?a.returning:r>15)', 'if (a.returning)')
rep('(gorilla?!a.hunting:d>8)','!a.hunting')
rep('if(gorilla&&a.close','if(a.close')
rep('if(gorilla&&gap<.65)','if(gap<.65)')
rep('    if(gorilla)gorillaStep(a,f,s,dt);\n    else {walk(o,f,s,dt);o.rotation.z=.052*sin(t*9)*s*.4}', '    gorillaStep(a,f,s,dt);')
rep('gorillaStep','wildlifeStep',s.count('gorillaStep'))
cut('    place(o, a.x + 2.1 * cos(f)', '      if (active) {\n        let b = lootNear', '''    const h=sin(f*.5),climb=T.MathUtils.smoothstep(h,.33,.62);
    const x=a.x+T.MathUtils.lerp(2.1*cos(f),1,climb),z=a.z+2.1*sin(f)*(1-climb);
    place(o,x,z);
    o.position.y=T.MathUtils.lerp(o.position.y,a.y+max(0,h-.5)*12,climb);
    const turn=(climb>.65?-PI/2:f+PI/2)-o.rotation.y;
    o.rotation.y+=clamp(Math.atan2(sin(turn),cos(turn)),-dt*6,dt*6);
    animate(o,t,3+climb,climb>.64?"climb":"",t*9+i);
    if(climb<.2){
''')
before('function damage(a, n)',file('combat.js'))
rep('  a.hp -= n * (gift(1) ? 1.3 : 1);','''  if(a.dead)return;
  const amount=n*(gift(1)?1.3:1),before=a.hp;
  a.hp=max(0,a.hp-amount);combat.hit(a,before);''')
rep('    msg(beasts[a.k] + " • vítězství!");','    combat.win(a);')
rep('  action("hit");\n  tone(160','  action("hit");combat.swing(k);\n  tone(160')
rep('      action("hit");\n      tone(100','      action("hit");combat.swing(0,true);\n      tone(100')
rep('    if (!o.visible) return;\n    if (d > 68', '''    if (!o.visible) {
      if(a.dead>27.4){const f=(28-a.dead)/.6;o.rotation.z=1.48*T.MathUtils.smoothstep(f,0,.52);
        o.scale.setScalar(a.unit*(1-T.MathUtils.smoothstep(f,.45,1)*.99));}
      return;
    }
    if (d > 68''')
rep('      place(o, a.x, a.z);resetGait(a);','      place(o, a.x, a.z);resetGait(a);o.scale.setScalar(a.unit);o.rotation.z=0;')
rep('a.o.visible = !(a.dead > 0) &&','a.o.visible = (!a.dead||a.dead>27.4) &&')
before('  if (!intro) play();','  combat.reset();')
before('    drawCrowd();','    combat.frame();')
after('          a.cool = 1.23;', '          combat.hurt(a);')
rep('    gorillaStep(a,f,s,dt);' if False else '    wildlifeStep(a,f,s,dt);','''    wildlifeStep(a,f,s,dt);
    if(a.flash>t)o.rotation.z+=.28*sin((a.flash-t)*PI/.26);''')
rep('  if (state !== "play") return;\n  keys[c] = 1;', '  if (state !== "play") return;\n  keys[c] = 1;')

