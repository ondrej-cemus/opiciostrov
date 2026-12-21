before('    $("volley").innerHTML = b.lanes', '''    b.surge=n%4===2;b.air=0;b.leapt=false;
    if(b.surge){
      b.safe=n%8===2?0:2;b.solar=b.slide=b.jump=false;
      for(let j=0;j<3;j++)b.lanes[j]=j===b.safe?"empty":"thorn";
    }
    $("track").classList.toggle("surge",b.surge);
    $("leap").hidden=!b.surge;
    $("runner").style.translate="";
    $("chain").classList.remove("fireworks");''')
rep('      (b.solar ? "Chyť slunce" : "Uhni do mezery");','      (b.surge?"Vlna! Uhni nebo skoč":b.solar ? "Chyť slunce" : "Uhni do mezery");')
rep(' · &nbsp; Klepni na dráhu</div>', ' · &nbsp; Klepni na dráhu <button hidden id="leap" data-action="chronicle.leap">Skok ↑</button></div>')
rep('Chytej slunce a vyhni se trnům.', 'Chytej slunce a vyhni se trnům. Vlnu přeskoč mezerníkem těsně před nárazem.')
before('  function lane(j) {','''  function leap(){
    const b=battle;
    if(!b?.surge||b.held||b.resolved||b.leapt)return;
    b.leapt=true;b.air=.54;tone(265,.21,655);
  }''')
before('    lane,','    leap,')
rep('["book","depart"','["leap","book","depart"')
after('  function key(e) {\n    if (!visible()) return false;\n    const c = e.code;','    if(battle?.surge&&!battle.held&&["Space","ArrowUp","KeyW"].includes(c)){e.preventDefault();if(!e.repeat)leap();return true}')
after('    if (battle && !battle.held) {','      if(c==="Space")return leap();')
after('    b.time += min(0.085, dt);','''    if(b.air>0){
      b.air=max(0,b.air-min(.085,dt));
      $("runner").style.translate="0 -"+(sin(PI*b.air/.54)*105)+"%";
    }''')
rep('const failed = item === "thorn" ||','const cleared=b.surge&&b.air>0&&item==="thorn";\n    const failed = (item === "thorn"&&!cleared) ||')
rep('          : "Úskok!";','''          : cleared?"Přeskočeno!":"Úskok!";
    if(catchSun&&b.streak>=3){
       $("chain").classList.add("fireworks");
       $("call").textContent="✦ Kombo ×"+b.streak+" ✦";
       tone(920,.32,1560);
    }''')
before('];\nlet guideDevice = null;', '''  ["Souboje","Pěst, zásah a vítězství","Při švihu se ukáže oblouk. Číslo znamená zásah. Sleduj ukazatel zdraví šelmy. Po vítězství získáš 8 banánů a 20 zkušeností.",[
   ["Vybrat pěst","1","Batoh → Pěst","Kříž ← →"],["Udeřit zblízka","Levé tlačítko","Útok","RT"],
   ["Aréna · chyť slunce, uhni trnům","← / →","Klepni na dráhu","Kříž ← →"],
   ["Vlna přes dvě dráhy","Mezerník před dopadem","Skok ↑","A před dopadem"],
   ["Zlaté kombo","Chyť tři slunce v řadě"]]],
  ["Výzvy","Opičí stezka a poklady","V deníku vyber Výzvy a mapy pokladů. Zvol Navigovat a jdi za šipkou. U kříže pípání zrychlí. U Dědy přijmi dopis pro Perlu. Tobimu v háji najdi tři objektivy.",[
   ["Výzvy a šatník","N","Pauza → Výzvy a odměny","Start → Výzvy a odměny"],
   ["Oslovit, vykopat nebo spustit stezku","E","Akce","X"],
   ["Žlutá brána","Skoč těsně před ní"],
   ["Odrazový kruh","Drž skok až po další bránu"],
   ["Přistání na surfu","Pusť skok a jeď dál"],
   ["Druhý odraz na vodě","Po doručení dopisu skoč znovu ve vzduchu"]]],
  ["Focení","Zastav čas a vyber záběr","V pauze vyber Režim focení. Snímek se uloží bez ukazatelů. Po skrytí lišty ji vrátíš kliknutím.",[
   ["Otáčet","Táhni myší","Táhni prstem"],["Přiblížit","Kolečko","+ / −"],["Pohyb a výška","WASD a E / Q","Táhni pro oblet"],
   ["Skrýt lištu","H","Skrýt lištu"],["Uložit snímek","P","Uložit snímek"],["Zpět do pauzy","Esc","Pauza"],["Přeskočit film","Mezerník","Přeskočit"]]],
''')


rep('    {\n      a.returning=r>15','      a.returning=r>15')
rep('a.hunting&&d<9;\n    }','a.hunting&&d<9;')
rep('while (!cinema&&acc >= 1 / 60) {','while (acc >= 1 / 60) {\n      if(cinema)break;')
rep(r'[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]',r'[\p{Cc}\u202a-\u202e\u2066-\u2069]')
rep(r'[^\x00-\x7F]',r'[^\p{ASCII}]')
rep(r'/[^\p{ASCII}]/g',r'/[\u0080-\uffff]/g')
rep(r'[\p{Cc}\u202a-\u202e\u2066-\u2069]/g',r'[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu')
rep('    const name = goal(target()),','    const name = side.pointer()?(p.side.track>=0?"Opičí stezka · projdi brány":"Sleduj vybraný cíl"):goal(target()),')
rep('  if(p.side.track<0)slalom();','  if(p.side.track<0&&p.side.goal<0)slalom();')
rep('    if (!enter', '    if (!enter',s.count('    if (!enter'))
rep('          if (!immortal) {','          if (!immortal) {',s.count('          if (!immortal) {'))
# Culling and instance buffers shared by birds and the moving cloud banks.
before('for(const g of crowdGroups.values()){\n  const m=g.mesh=', '''const skyFlocks=[...birds,...clouds];
for(const flock of skyFlocks){
 scene.remove(flock);
 for(const part of flock.children)bindPart(part);
}''')
before('  for(const a of people)if(a.o.visible)a.o.updateMatrixWorld(true);','  for(const flock of skyFlocks)flock.updateMatrixWorld(true);')
# Skip cinematics from a controller too.
rep('  if(!cinema)\n  readPad(dt);','  readPad(dt);')
before('  let axis = (i) => (abs(gp.axes[i]) < 0.17 ? 0 : gp.axes[i]);','''  if(cinema){
    const confirm=gp.buttons[0]?.pressed;
    if(confirm&&!lastGamepad[0])endFilm();
    lastGamepad[0]=confirm;return;
  }''')
before('  function navigate(i) {','')
after('  function navigate(i) {','    side.travelReset();p.side.goal=-1;')
rep('destination:i=>{p.destination=i;play()}', 'destination:i=>{side.travelReset();p.side.goal=-1;p.destination=i;play()}')
# Bring the camera up gently during a close fight, so the hero does not cover the target.
before('function camera(snap) {','let fightingView=0;')
before('  if(!first&&!aim)tilt=', '''  const battleView=!cinema&&!aim&&!first&&combat.engaged()?1-shelter:0;
  fightingView=snap?battleView:T.MathUtils.lerp(fightingView,battleView,1-Math.exp(-7*frameTime));
  if(!first&&!aim)tilt+=fightingView*clamp(.53-tilt,0,.24);''')
rep(' return {swing,hit,win,hurt,frame,reset};',' return {swing,hit,win,hurt,frame,reset,engaged:()=>enemy&&t<showUntil-.9&&dist(P,enemy.o.position)<4};')
rep(' const trailLight=put(scene', ''' const prize=banana(scene,0,0,0,true);packParts(prize,"goldPrize");prize.visible=false;
 let prizeEnd=0;
 const trailLight=put(scene''')
rep('   p.side??=fresh();pulseAt=', '   p.side??=fresh();prizeEnd=pulseAt=')
rep('endRace();reward(25,90);','endRace();prizeEnd=t+2;reward(25,90);')
after('   const target=active?destination():null;', '''   prize.visible=active&&prizeEnd>t;
   if(prize.visible){
     prize.position.copy(P);prize.position.y+=player.scale.y*2.35+.46;
     prize.scale.setScalar(min(1.48,(prizeEnd-t)*3));prize.rotation.y=t*4;
   }''')
# Keep a side-route navigation cue visible even while the old slalom is active.
rep('  if (gate) {\n    $("nav").textContent', '  if (gate&&!side.pointer()) {\n    $("nav").textContent')
# Raise the feet into the bent-knee stance. Nod and tuck tall accessories below the lintel.
rep('leg.position.z=.19*c;', 'leg.position.z=.026*c;')
rep('o.head.position.y=.68-.08*c;', 'o.head.position.y=.68-.18*c;')
rep('   b.rotation.x=T.MathUtils.lerp(b.rotation.x,1.175,c);','   b.rotation.x=T.MathUtils.lerp(b.rotation.x,1.225,c);')
rep('   o.head.rotation.x=T.MathUtils.lerp(o.head.rotation.x,-1.02,c);', '   o.head.rotation.x=T.MathUtils.lerp(o.head.rotation.x,-1.18,c);')
before(' for(let j=1;j<=3;j+=2){',''' if(o.diadem)o.diadem.position.y=.53-.13*c;
 if(o.headwear)o.headwear.position.y=-.129*c;''')
rep('if(s.hat&&unlocked(s,s.hat))player.head.add(wear[s.hat]);','player.headwear=s.hat&&unlocked(s,s.hat)?wear[s.hat]:null;if(player.headwear){player.headwear.position.y=0;player.head.add(player.headwear)}')
# Start blending a high or long lens earlier. Keep collision probes over the current arm's full extent.
rep('  for (const w of localHuts) {','  for (const w of huts) {')
rep('T.MathUtils.smoothstep(d,4.6,8.5)','T.MathUtils.smoothstep(d,4.6,8.5+clamp((distance*zoom-6)*.76,0,10))')
rep('3.55+scale*.52','3.52+scale*.98')
rep('  offset.multiplyScalar(1-.8*shelter);','''  offset.multiplyScalar(1-.8*shelter);
  if(!first&&!aim&&!cinema&&duck){
    offset.x+=cos(yaw)*duck*.87;offset.z-=sin(yaw)*duck*.87;
  }''')
rep('  length=desired.length();desired.normalize();','''  length=desired.length();desired.normalize();
  const requested=length;
  if(!first&&!snap&&length>.01)length=max(length,camLength);''')
rep('  const goal=min(length,vehicleLimit);','  const goal=min(requested,length,vehicleLimit);')
rep('tilt,-.08,.104','tilt,-.08,.09')
rep('arm.rotation.x-=c*.65;arm.rotation.z+=c*(j===1?-.30:.30);','arm.rotation.x=T.MathUtils.lerp(arm.rotation.x,-1.98+.23*cycle,c);arm.rotation.z=T.MathUtils.lerp(arm.rotation.z,j===1?-.33:.33,c);')
rep('sin(f)*.49,.78,cos(f)*.46,.17,.48,.17','sin(f)*.49,.733,cos(f)*.46,.17,.306,.17')
rep('if(o.diadem)o.diadem.position.y=.53-.13*c;', 'if(o.diadem)o.diadem.position.y=.53-.226*c;')
# Ensure the side quest time and next objective are both visible on touch/desktop.
rep('  if (gate&&!side.pointer()) {','  if (gate&&!side.pointer()) {')
# Do not leave a cutscene when the first storytelling screen is confirmed by the mouse.
rep('if(what)$("hint").textContent="E • "+what;', 'if(what)$("hint").textContent="E • "+what;')
