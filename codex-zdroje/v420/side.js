// The adventure state is stored inside the v2 snapshot. World objects are allocated once.
const side=(()=>{
 const routes=[
  {title:"Z vesnice na příboj",id:0,limit:29,x:0,z:25,legs:[[0,34,0],[0,44,1],[0,56,0],[-3,65,2],[-4,79,3],[-5,91,4],[-3,102,4]]},
  {title:"Perlový let",id:5,limit:20,x:0,z:145,legs:[[0,138,1],[0,132,2],[0,119,3],[1,110,4],[5,102,4]]}
 ];
 const digs=[
  [0,-15,21,"Za západním domkem hledej kříž v trávě."],
  [5,17,152,"Od jižního mola laguny se dej k východu."],
  [1,13,-156,"Od místa přistání vystoupej na východní úbočí sopky."],
  [3,161,13,"Za růžovým hájem na jih od přístavu."],
  [7,-155,-16,"Za první dunou směrem na severozápad."]
 ];
 const hats=["Bez doplňku","Kapitánská čepice","Maska sopky","Zlatá koruna"];
 const kinds=["Proběhni","Skoč","Odrazový kruh","Drž skok · klouzej","Surfuj"];
 const villagers=[],things=[],treasures=[],shells=[],wear=[null];
 let pulseAt=0,waterJump=0,lastAir=0;
 const spots=[{x:-4,z:13},null,null];
 function fresh(data){
  const stats=data||{};
  return {best:[0,1].map(i=>stats.best?.[i]||0),dug:digs.map((_,i)=>stats.dug?.[i]===true),
   mail:stats.mail||0,seconds:stats.seconds||0,pearls:stats.pearls||0,pieces:stats.pieces||0,hat:stats.hat||0,
   track:stats.track??-1,gate:stats.gate||0,left:stats.left||0,goal:stats.goal??-1};
 }
 function validate(data,save,bad){
   const q=data.side;
   if(q===undefined){save.side=fresh();return}
   if(!q||typeof q!=="object"||Array.isArray(q))bad("výzvy");
   const value=(n,lo,hi,round=true)=>Number.isFinite(n)&&n>=lo&&n<=hi&&(!round||Number.isInteger(n));
   if(!Array.isArray(q.best)||q.best.length!==2||q.best.some((n,i)=>!value(n,0,routes[i].limit,false))||
      !Array.isArray(q.dug)||q.dug.length!==5||q.dug.some(n=>typeof n!=="boolean")||
      !value(q.mail,0,2)||!value(q.seconds,0,95,false)||!value(q.pearls,0,2)||!value(q.pieces,0,7)||
      !value(q.hat,0,3)||!value(q.goal,-1,9)||!value(q.track,-1,1)||!value(q.gate,0,6)||!value(q.left,0,29,false))bad("výzvy");
   if(q.track>=0&&(q.gate>=routes[q.track].legs.length||q.left>routes[q.track].limit||!q.left)||q.mail===1&&!q.seconds||q.pearls===2&&q.pieces!==7)bad("průběh výzvy");
   save.side=fresh(q);if(!unlocked(save.side,q.hat))save.side.hat=0;
 }
 function unlocked(s,i){
  return !i||i===1&&s.best.some(Boolean)||i===2&&s.dug[2]||i===3&&s.dug.every(Boolean);
 }
 function mount(){
  const s=p.side;
  if(!s||!player)return;
  for(let i=1;i<wear.length;i++)wear[i].removeFromParent();
  if(player.diadem)player.diadem.visible=!s.hat;
  if(s.hat&&unlocked(s,s.hat))player.head.add(wear[s.hat]);
 }
 function buildHat(i){
   const g=new T.Group();
   if(i===1){
     mesh(g,rod,0x132c4e,0,.585,.06,.65,.16,.55);
     mesh(g,rod,0xfff6d2,0,.74,-.01,.71,.22,.59);
     ball(g,0x142946,0,.52,.52,.57,.062,.36);
     mesh(g,newGem,0xffc239,0,.704,.59,.133,.16,.061);
   }else if(i===2){
     for(const j of [-1,1]){
       poly(g,0x542139,j*.46,.06,.5,.176,.39,.18).rotation.z=-j*.33;
       mesh(g,cone,0xff742a,j*.52,.48,.32,.19,.68,.19).rotation.z=-j*.48;
       box(g,0xffc14c,j*.26,.26,.56,.47,.12,.15).rotation.z=j*.32;
     }
     mesh(g,newGem,0xfa391a,0,.36,.55,.18,.27,.12);
   }else{
     mesh(g,rod,0xffb12a,0,.56,0,.63,.24,.56);
     for(let j=0;j<9;j++){
       const f=j*PI*2/9;
       mesh(g,cone,0xffdf44,sin(f)*.49,.78,cos(f)*.46,.17,.48,.17);
       mesh(g,newGem,0x15ced1,sin(f)*.61,.56,cos(f)*.56,.072,.095,.075);
     }
   }
   packParts(g,"wear"+i);wear.push(g);
 }
 for(let i=1;i<=3;i++)buildHat(i);
 function site(x,z,name,exact=false){
   for(let j=0;j<80;j++){
     const a=j*2.39,d=.54*Math.sqrt(j),u=x+cos(a)*d,v=z+sin(a)*d,y=height(u,v);
     if(!exact&&(y<.56||walls.some(w=>abs(u-w.x)<(w.rx||w.r)+1.2&&abs(v-w.z)<(w.rz||w.r)+1.2)))continue;
     const o=group(scene,u,y,v);things.push(o);return {x:u,y,z:v,name,o};
   }
   throw Error("Volná plocha nenalezena "+name);
 }
 function icon(a,color){
   a.mark=put(a.o,new T.Mesh(newGem,color===0?glow:turquoise),0,2.7,0);a.mark.scale.set(.22,.38,.22);
 }
 const turquoise=new T.MeshBasicMaterial({color:0x42ffdb});
 const sunny=new T.MeshBasicMaterial({color:0xffe569});
 routes.forEach(r=>{
   r.start=site(r.x,r.z,r.title,true);
   const o=r.start.o;
   for(let j=0;j<3;j++)mesh(o,rod,j===1?0x187577:0x8e4828,0,.31+.53*j,0,.36,.52,.36);
   for(const s of [-1,1])box(o,0xffdc5d,s*.55,1.3,0,.77,.21,.23).rotation.z=s*.36;
   packParts(o,"trailPost");icon(r.start,0);
   put(o,new T.Mesh(ringGeo,sunny),0,1.95,0).scale.setScalar(.54);
   r.nodes=r.legs.map(([x,z,k],j)=>{
     const y=max(.27,height(x,z)),node={x,y,z,k,name:kinds[k]+" "+(j+1)+"/"+r.legs.length};
     const ring=put(scene,new T.Mesh(ringGeo,k===1||k===3?sunny:turquoise),x,y+(k===1?2.45:k===3?4.7:1.75),z);
     ring.scale.setScalar(k===3?2.9:1.76);ring.visible=false;node.ring=ring;
     if(k===2){ring.rotation.x=PI/2;ring.position.y=y+.16}
     return node;
   });
 });
 digs.forEach(([id,x,z])=>{
    const a=site(x,z,"Poklad · "+realms[id].name);
    for(const j of [-1,1])box(a.o,0xf5c070,0,.14,0,1.45,.12,.23).rotation.y=j*.82;
    packParts(a.o,"buried");icon(a,0);
    const chest=group(a.o);
    box(chest,0x904120,0,.31,0,1.36,.63,.81);
    box(chest,0xf5a523,0,.75,-.33,1.42,.65,.18).rotation.x=.32;
    box(chest,0xffdd35,0,.53,0,1.23,.31,.74);
    for(const j of [-1,1])box(chest,0xffce44,j*.45,.31,0,.095,.7,.87);
    packParts(chest,"found");a.chest=chest;treasures.push(a);
 });
 for(const [x,z,name,lvl] of [[-5,145,"Perla",1],[145,5,"Fotograf Tobi",2]]){
   const a=site(x,z,name);a.id=lvl;
   const o=monkey(lvl);a.o.add(o);o.rotation.y=lvl===1?PI:-1.64;
   mesh(o.head,rod,lvl===1?0x16b8c2:0xffae23,0,.54,0,.76,.14,.7);
   mesh(o.head,rod,0xffe7a5,0,.69,0,.49,.28,.47);
   a.actor=o;icon(a,1);villagers.push(a);spots[lvl]=a;
 }
 for(const [x,z] of [[151,9],[158,-5],[147,-12]]){
    const a=site(x,z,"Ztracený objektiv");
    mesh(a.o,rod,0x25445d,0,.92,0,.34,.54,.34).rotation.x=PI/2;
    mesh(a.o,rod,0x43efed,0,.92,.28,.29,.05,.29).rotation.x=PI/2;
    packParts(a.o,"lens");icon(a,1);shells.push(a);
 }
 const trailLight=put(scene,new T.Mesh(newGem,glow),0,0,0);trailLight.visible=false;
 const guideRing=put(scene,new T.Mesh(ringGeo,turquoise),0,0,0);guideRing.rotation.x=PI/2;guideRing.visible=false;
 function reset(){
   p.side??=fresh();pulseAt=waterJump=lastAir=0;
   for(const r of routes)for(const n of r.nodes)n.ring.visible=false;
 }
 function endRace(){
   const s=p.side;s.track=-1;s.left=s.gate=0;gate=0;
 }
 function travelReset(){
   if(p.side.track>=0){endRace();msg("Stezka přerušena",2)}
 }
 function destination(){
   const s=p.side;
   if(s.track>=0)return routes[s.track].nodes[s.gate];
   if(s.goal===7)return s.mail===1?spots[1]:npcs[0];
   if(s.goal===8){
     if(s.pearls===1)for(let i=0;i<3;i++)if(!(s.pieces&(1<<i)))return shells[i];
     return spots[2];
   }
   if(s.goal<0||s.goal===9)return null;
   return s.goal<2?routes[s.goal].start:treasures[s.goal-2];
 }
 function flag(i){
   const s=p.side;
   if(i===9)endRace();
   s.goal=i===9?-1:i;gate=0;play();hud();
   const q=destination();msg(q?"Sleduj šipku · "+(q.name||"Děda Banán"):"Sleduj hlavní příběh");
 }
 function open(){
   const s=p.side;
   const link=(i,title,detail,done=false)=>'<article><div><b>'+title+'</b><span>'+detail+'</span></div>'+(done?'<em>✓</em>':btn(s.goal===i?"Sledovat ›":"Navigovat","flag:"+i))+'</article>';
   let body='<section id="extra"><p>Vyber cíl. Šipka nahoře tě k němu dovede.</p>'+btn(s.track>=0?"Ukončit časovku":"Sledovat hlavní příběh","flag:9")+'<h3>Opičí stezka</h3>';
   routes.forEach((r,i)=>{body+=link(i,r.title,realms[r.id].name+" · "+r.limit+" s · "+(s.best[i]?"Rekord "+s.best[i].toFixed(1)+" s":"Zlatý banán (+25)"))});
   body+='<h3>Pomoc obyvatelům</h3>'+link(7,"Pošta přes moře",s.mail===1?"Doruč dopis Perle · "+Math.ceil(s.seconds)+" s":"Děda Banán · Opičí ostrov",s.mail===2)+link(8,"Ztracené objektivy","Tobi · Kvetoucí háj · "+[1,2,4].filter(i=>s.pieces&i).length+"/3",s.pearls===2);
   body+='<h3>Mapy pokladů · '+s.dug.filter(Boolean).length+'/5</h3>';
   digs.forEach(([id,,,hint],i)=>{body+=link(i+2,realms[id].name,hint,s.dug[i])});
   body+='<h3>Šatník</h3>';
   const requirements=["","Dokonči jednu stezku","Vykopej poklad na sopce","Vykopej všech pět pokladů"];
   hats.forEach((name,i)=>{body+=unlocked(s,i)?btn((s.hat===i?"✓ ":"")+name,"wear:"+i):'<p><b>'+name+'</b> · '+requirements[i]+'</p>'});
   body+='<h3>Schopnosti</h3><p>'+(s.best.some(Boolean)?"✓ ":"")+"Delší klouzání · za časovku<br>"+(s.mail===2?"✓ ":"")+"Druhý odraz na vodě · za dopis<br>"+(s.pearls===2?"✓ ":"")+"Magnet na banány · za objektivy</p></section>";
   page("Výzvy a odměny",body);
 }
 function equip(i){
  if(!unlocked(p.side,i))return;
  p.side.hat=i;mount();save();open();$("panel").scrollTop=$("panel").scrollHeight;
 }
 function begin(i){
   const s=p.side,r=routes[i];
   if(dist(P,r.start)>3.6)return;
   s.track=i;s.gate=0;s.goal=-1;s.left=r.limit;gate=0;autoRun=false;moveX=moveZ=0;
   yaw=i===0?PI:0;pitch=.21;play();camera(true);film(r.title);hud();
 }
 function job(i){
   const s=p.side;
   if(i===0&&s.mail===0){s.mail=1;s.seconds=95;s.goal=7}
   else if(i===1&&s.mail===1){s.mail=2;s.seconds=0;s.goal=-1;reward(35,90);msg("Dopis předán · druhý odraz na vodě!",4);burst(P,35)}
   else if(i===2&&s.pearls===0){s.pearls=1;s.goal=8}
   else if(i===2&&s.pearls===1&&s.pieces===7){s.pearls=2;s.goal=-1;reward(45,100);burst(P,35);msg("Objektivy vráceny · magnet na banány!",4)}
   play();save();hud();
 }
 function mailButton(){
  return p.side.mail===0?btn("Doručit dopis Perle · 95 s","job:0"):p.side.mail===1?btn("Najít Perlu","flag:7"):"";
 }
 function near(a,r=2.6){return dist(P,a)<r&&abs(P.y-a.y)<3.2}
 function nearbyAction(act){
   if(mode)return "";
   const s=p.side;
   for(let i=0;i<routes.length;i++){
     const r=routes[i];
     if(!near(r.start)||s.track>=0)continue;
     if(act)page(r.title,"<p>"+r.limit+" sekund · "+r.nodes.length+" bran</p><p>Přes žlutou bránu skoč. Na vodorovném kruhu tě ostrov vymrští nahoru. Drž skok a klouzej do další brány. Pak skok pusť. Závěr projeď na surfu.</p>"+btn("Spustit časovku","race:"+i));
     return "Opičí stezka";
   }
   for(let i=0;i<5;i++){
    const a=treasures[i];if(s.dug[i]||!near(a))continue;
    if(act){
      s.dug[i]=true;if(s.goal===i+2)s.goal=-1;
      reward(25,60);burst(a.o.position,38);tone(660,.56,1120);
      msg(s.dug.every(Boolean)?"Všech pět truhel · zlatá koruna!":i===2?"Maska sopky odemčena!":"Poklad · +25 banánů · "+s.dug.filter(Boolean).length+"/5",4);save();
    }
    return "Vykopat poklad";
   }
   if(s.pearls===1)for(let i=0;i<3;i++)if(!(s.pieces&(1<<i))&&near(shells[i])){
    if(act){s.pieces|=1<<i;s.goal=8;tone(530,.26,900);msg(s.pieces===7?"Vrať objektivy Tobimu":"Objektiv nalezen");save()}
    return "Zvednout objektiv";
   }
   for(const a of villagers)if(near(a)){
     if(act){
       const text=a.id===1?["Děda Banán mi slíbil zprávu. Zastavíš se za ním ve vesnici?","To je dědova pečeť! Díky, naučím tě podruhé se odrazit od vlny.","Když se na surfu odrazíš, stiskni skok ještě jednou."][s.mail]:
       ["Vichr mi rozmetal brašnu po háji. Najdi tři objektivy a vyměním je za magnet na banány.",s.pieces===7?"Všechny tři! Teď můžu vyfotit úsvit. Tady máš magnet.":"Zkus jít za tyrkysovou září. Šipka tě vždy dovede k dalšímu objektivu.","Nové fotky už visí ve vesnici. Díky!"][s.pearls];
       const label=a.id===1?(s.mail===1?"Předat dopis":null):s.pearls===0?"Přijmout úkol":s.pearls===1&&s.pieces===7?"Vrátit objektivy":null;
       page(a.name,"<p>"+text+"</p>"+(label?btn(label,"job:"+a.id):""));
     }
     return a.name;
   }
   return "";
 }
 function step(dt){
   const s=p.side;
   if(s.mail===1){
     s.seconds=max(0,s.seconds-dt);
     if(!s.seconds){s.mail=0;msg("Dopis se nestihl doručit. Zkus to znovu u Dědy.",3)}
   }
   if(s.track>=0){
    const r=routes[s.track],n=r.nodes[s.gate];s.left=max(0,s.left-dt);
    if(!s.left){endRace();msg("Čas vypršel · vrať se k totemu");return}
    const d=dist(P,n);
    if(d<2.8&& (n.k!==1||!ground&&P.y>n.y+.52) && (n.k!==3||glide&&P.y>n.y+.3) && (n.k!==4||surf)){
     if(n.k===2){vy=16;mode="";ride=null;ground=glide=false;msg("Drž skok pro kluzák!",2)}
     tone(470+s.gate*80,.22,960);burst(P,9);s.gate++;
     if(s.gate===r.nodes.length){
       const time=max(.01,r.limit-s.left),firstWin=!s.best.some(Boolean);
       s.best[s.track]=min(time,s.best[s.track]||Infinity);endRace();reward(25,90);burst(P,36);save();
       msg("Cíl · "+time.toFixed(1)+" s · Zlatý banán (+25)"+(firstWin?" · čepice a delší skluz!":""),5);
     }
    }
   }
   if(s.goal>=2&&s.goal<7&&!s.dug[s.goal-2]){
     const a=treasures[s.goal-2],d=dist(P,a);
     if(d<36&&t>pulseAt){pulseAt=t+.19+d*.043;tone(960-d*13,.075,1150,"sine",.028)}
   }
   if(surf)waterJump=1;
   if(ground&&!surf)waterJump=0;
   if(!ground)lastAir+=dt;else lastAir=0;
 }
 function jump(){
   if(p.side.mail===2&&waterJump&&!ground&&lastAir>.08&&P.y>0&&height(P.x,P.z)<-.4&&!mode){
    waterJump=0;vy=10.4;buffer=0;glide=false;burst(P,14);tone(470,.28,850);return true;
   }
   return false;
 }
 function draw(eye){
   const active=state==="play",s=p?.side;
   const target=active?destination():null;
   for(const o of things)o.visible=active&&dist(o.position,eye)<56;
   for(const a of villagers)if(a.o.visible){
     animate(a.actor,t,0,dist(P,a)<5?"wave":"");const da=Math.atan2(P.x-a.x,P.z-a.z)-a.actor.rotation.y;a.actor.rotation.y+=Math.atan2(sin(da),cos(da))*(1-Math.exp(-7*frameTime));
     a.mark.position.y=2.9+.18*sin(4*t);a.mark.rotation.y=t*2;
   }
   for(let i=0;i<shells.length;i++){
    const a=shells[i];a.o.visible=a.o.visible&&s.pearls===1&&!(s.pieces&(1<<i));a.mark.position.y=1.6+.11*sin(t*4);
   }
   for(let i=0;i<treasures.length;i++){
    const a=treasures[i];if(!a.o.visible)continue;
    const d=dist(a,P);a.chest.visible=s.dug[i];a.o.visible=d<7||s.dug[i];
    a.mark.visible=!s.dug[i];a.mark.position.y=.9+.21*sin(t*5);
    a.mark.scale.setScalar(.19+.08*sin(t*max(3,12-d)));
   }
   for(let i=0;i<routes.length;i++){
     const r=routes[i];r.start.mark.position.y=1.95+.13*sin(t*4);
     for(let j=0;j<r.nodes.length;j++){
       const n=r.nodes[j];n.ring.visible=active&&s.track===i&&j>=s.gate&&j<=s.gate+1;
       if(n.ring.visible)n.ring.scale.setScalar(j===s.gate?(n.k===3?2.92:1.83)+.066*sin(t*6):1.24);
     }
   }
   trailLight.visible=!!(target&&dist(target,eye)<50);
   if(trailLight.visible)trailLight.position.set(target.x,(target.y??height(target.x,target.z))+3.4+.22*sin(t*4),target.z);
   guideRing.visible=false;
   if(active){
    let best=6;
    for(const a of npcs){const d=dist(P,a);if(d<best){best=d;guideRing.visible=true;guideRing.position.copy(a.o.position);guideRing.position.y+=.16}}
    guideRing.scale.setScalar(1.02+.1*sin(t*4));
   }
 }
 function hint(){
   const s=p.side,what=nearbyAction(false);
   if(what)$("hint").textContent="E • "+what;
   if(s.track>=0)$("route").textContent="Stezka · "+s.left.toFixed(1)+" s";
   else if(s.mail===1)$("route").textContent="Dopis · "+Math.ceil(s.seconds)+" s";
   else if(s.goal>=2&&s.goal<7)$("route").textContent="Poklady · "+s.dug.filter(Boolean).length+"/5";
 }
 function pointer(){return destination()}
 return {open,flag,equip,reset,validate,mount,begin,job,mailButton,nearbyAction,step,draw,hint,pointer,jump,travelReset,routes,spots,shells,treasures};
})();
