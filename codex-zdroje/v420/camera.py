# articulated knees
rep('      ball(a, fur, 0, -0.213, 0, r, j ? 0.247 : 0.32 + l * 0.013, r);','''      const lower=j?group(a,0,-.205,0):a;
      if(j){
        a.knee=lower;
        ball(a,fur,0,-.102,0,r,.157,r);
        ball(lower,fur,0,-.085,0,r*.95,.146,r*.95);
      }else ball(a,fur,0,-.213,0,r,.32+l*.013,r);''')
rep('let y = j ? -0.39 : -0.53','let y = j ? -0.185 : -0.53')
rep('ball(a, skin, 0, y, 0.045','ball(lower, skin, 0, y, 0.045')
rep('          a,\n          skin,\n          k * 0.067,','          lower,\n          skin,\n          k * 0.067,')
before('      limbs.push(a);','      if(j)packParts(lower,"shin"+l);')
# space for unscaled heads
i=s.index('function hut(');j=s.index('hut(-6',i)
q=s[i:j].replace('h:h+5.35','h:h+6.40').replace('h / 2,','h / 2+.525,').replace('h + 5,','h + 6.05,').replace('h + 2.5,','h + 3.55,').replace('h + 4,','h + 5.05,').replace('h + 2.6,','h + 3.65,')
s=s[:i]+q+s[j:]
s=s.replace('w.deck+2.385','w.deck+3.435').replace('w.deck+2.65','w.deck+3.70').replace('w.deck+2.815','w.deck+3.865').replace('a.deck+5.35','a.deck+6.4').replace('?2.385:2.65','?3.435:3.70').replace('deck+2.6)','deck+3.65)')
s=s.replace('player.scale.y','bodySize')
rep('player=heroes[l];bodySize=player.scale.x;','player=heroes[l];bodySize=player.scale.x;')
before('function fitUnderRoof()', '''let bodySize=1,duck=0;
function crouchPose(o){
 const b=o.body,c=duck;
 if(c>0){
   b.position.y=T.MathUtils.lerp(b.position.y,.535+.022*abs(sin(pose.stride)),c);
   b.rotation.x=T.MathUtils.lerp(b.rotation.x,1.175,c);
   b.rotation.z*=1-c;
   o.head.rotation.x=T.MathUtils.lerp(o.head.rotation.x,-1.02,c);
   o.head.position.y=.68-.08*c;
 }else o.head.position.y=.68;
 for(let j=1;j<=3;j+=2){
    const leg=o.limbs[j],cycle=sin(pose.stride)*(j===1?1:-1)*min(1,pose.speed*.24);
    leg.knee.rotation.x=(1.87-.25*cycle)*c;
    leg.position.y=-.31+c*.08;
    leg.position.z=.19*c;
    leg.rotation.x=T.MathUtils.lerp(leg.rotation.x,-.94-b.rotation.x+.24*cycle,c);
    const arm=o.limbs[j-1];arm.rotation.x-=c*.65;arm.rotation.z+=c*(j===1?-.30:.30);
 }
}''')
rep('    const limit=a.high&&P.y<a.deck-1?1.38:1.04;','    const limit=a.high&&P.y<a.deck-1?1.49:1.51;')
rep('  bodySize=sy;','''  bodySize=sy;
  duck=clamp((scale-sy)/max(.3,scale-1.49),0,1);''')
rep(' const stretch=1+(!ground&&!mode&&!glide?clamp(vy*.012,0,.14):.013*sin(t*3))-r.land;\n b.scale.y+=(stretch-b.scale.y)*k;b.scale.x=b.scale.z=1/Math.sqrt(b.scale.y);',' const stretch=1+(!ground&&!mode&&!glide?clamp(vy*.012,0,.14):.013*sin(t*3))-r.land;')
after(' if(t<until&&act==="wave")o.head.rotation.z=.27;',' crouchPose(o);')
rep('  if(!first&&!aim && tilt>.096)tilt+=(.096-tilt)*shelter;', '''  if(!first&&!aim)tilt=T.MathUtils.lerp(tilt,clamp(tilt,-.08,.104),shelter);
  const orbit=cinema?sin(PI*cinema.f)**2:0;
  const heading=yaw+(cinema?orbit*(cinema.boss>=0?1.3:.85):0);
  if(cinema){first=false;offset.set(0,0,0);tilt=T.MathUtils.lerp(tilt,.15,orbit)}''')
rep('    sin(yaw) * cos(tilt),','    sin(heading) * cos(tilt),')
rep('    cos(yaw) * cos(tilt),','    cos(heading) * cos(tilt),')
before('  let desired = camRay.copy(v)', '''  if(!first&&!aim)r=T.MathUtils.lerp(r,min(r,3.55+scale*.52),shelter);
  if(cinema){r=T.MathUtils.lerp(view===1?0:r,cinema.boss>=0?6.6:4,orbit);pivot.y+=orbit*(cinema.boss>=0?1.1:.34)}
  offset.multiplyScalar(1-.8*shelter);''')
rep('  clearSlope(pivot, desired, v, length, r, snap, k);\n  desired.normalize();','  clearSlope(pivot, desired, v, length, r, snap, k);\n  length=desired.length();desired.normalize();')
cut('  const nearWalls = cameraWalls.filter(', '  for (let j = 0.08;', '''  armWalls.length=armFloors.length=0;
  for(const w of cameraWalls)if(abs(P.x-w.x)<length+10&&abs(P.z-w.z)<length+10)armWalls.push(w);
  for(const b of cameraFloors)if(abs(P.x-b.x)<length+b.w&&abs(P.z-b.z)<length+b.d)armFloors.push(b);
  const nearWalls=armWalls,nearFloors=armFloors;
  let vehicleLimit=length;
''')
rep('      inVehicle(q) ||\n      nearWalls.some', '      nearWalls.some')
before('      q.y < cameraFloor(q.x, q.z) + 0.22 ||','')
rep('    let q = probe.copy(pivot).addScaledVector(desired, j);','''    let q = probe.copy(pivot).addScaledVector(desired, j);
    if(j>2*scale && j<vehicleLimit && !ride&&inVehicle(q))vehicleLimit=max(scale*1.93,j-.23);''')
cut('  // If a wall is directly behind', '  cam.position.copy(pivot)', '''  const goal=min(length,vehicleLimit);
  const ease=1-Math.exp(-(goal<camLength?16:7)*frameTime);
  if(first||snap)camLength=goal;
  else camLength+=clamp((goal-camLength)*ease,-19*frameTime,13*frameTime);
  // A fixed wall always wins over a damped limit. Moving cars never displace the pivot.
  camLength=min(length,camLength);
''')
rep('  player.visible = !first && camLength > scale * 1.65;', '''  const turn=Math.atan2(sin(yaw-lastHeading),cos(yaw-lastHeading))/max(frameTime,.008);
  lastHeading=yaw;
  bankAngle=snap?0:T.MathUtils.lerp(bankAngle,surf||ride?clamp(-turn*.036+(ride?.018:0),-.095,.095):0,1-Math.exp(-5*frameTime));
  cam.rotateZ(bankAngle);
  player.visible = !first && camLength > scale * 1.48;''')
rep('fov + (surf || glide ? 6 : keys.ShiftLeft ? 3 : 0)','fov - orbit*9 + (surf||glide?7:ride?4:(keys.ShiftLeft||keys.ShiftRight||hypot(...joy)>1)&&pose.speed>6?4:0)')
before('function camera(snap)',file('film.js'))
rep('    if (pending && state === "play")','    if (!cinema && pending && state === "play")')
after('      chronicle.acquired(a, done, n);','      film("Sluneční pečeť  ·  "+n+" / 24");')
rep('  function fight(i) {','  function fight(i,enter=false) {')
before('    const hard = p.crowned,','''    if(!enter&&!reduceMotion.matches){
      state="play";$("panel").hidden=true;stage.visible=false;
      film(cast[i][0],i,()=>fight(i,true));return;
    }''')
before('    if (!active || p.crowned) return;', '''    if(cinema&&cinema.boss>=0){
     const m=apparition=makeMask(cinema.boss);
     m.visible=true;m.position.set(P.x-sin(yaw)*2.1,P.y+3.1+.18*sin(PI*cinema.f),P.z-cos(yaw)*2.1);
     m.rotation.y=Math.atan2(cam.position.x-m.position.x,cam.position.z-m.position.z);
     m.scale.setScalar(.91);return;
    }''')
before('  readPad(dt);\n  chronicle.frame(dt);','''  if(photo){photoFrame(dt);nextFrame();return}
  if(cinema){
    cinema.f+=dt/cinema.duration;
    if(cinema.f>=1)endFilm();
  }
  if(!cinema)''')
rep('    acc += dt;', '    if(!cinema)acc+=dt;')
rep('    while (acc >= 1 / 60) {','    while (!cinema&&acc >= 1 / 60) {')
rep('    if (t > ui) {','    if (!cinema&&t > ui) {')
before('  if(contextLost||panelTab(e)||chronicle.key(e))return;', '''  if(photo){photoKey(e);return}
  if(cinema){e.preventDefault();if(!e.repeat)endFilm();return}''')
after('function press(c) {','  if(cinema){endFilm();return}')
after('function pause() {','  if(photo){leavePhoto();return}if(cinema){endFilm();if($("track")){chronicle.hold();return}}')
rep('  if (state !== "play"||contextLost) return;', '  if (state !== "play"||contextLost||cinema) return;')
after('screenEl.onpointerdown = (e) => {','  if(cinema){endFilm();return}')
rep('      (free ? "" : btn("Deník výpravy", "chronicle.book")) +', '''      btn("Režim focení","startPhoto")+
      (free ? "" : btn("Deník výpravy", "chronicle.book")) +''')
rep(' start,newAdventure,library,page,mute,atlas,openGuide,pause,play,home,travel,',' startPhoto,start,newAdventure,library,page,mute,atlas,openGuide,pause,play,home,travel,')

