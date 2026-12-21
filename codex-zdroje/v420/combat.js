const combat=(()=>{
 const hud=document.createElement("section");
 hud.id="battleFX";hud.setAttribute("aria-live","polite");hud.hidden=true;
 hud.innerHTML='<div id="foe"><strong></strong><span></span><i><em></em><b></b></i></div><div id="victory"><small>✦ &nbsp; VÍTĚZSTVÍ &nbsp; ✦</small><strong></strong><span>+8 banánů　+20 XP　+4 kamínky　+1 kokos</span></div><div id="incoming"></div>';
 document.body.append(hud);
 const foe=$("foe"),winEl=$("victory"),incoming=$("incoming"),pos=V(),arc=new T.Mesh(new T.RingGeometry(.79,1,32,1,0,2.52),new T.MeshBasicMaterial({color:0xffe684,transparent:true,side:T.DoubleSide,depthWrite:false}));
 // Tapered swipe and short impact rays are drawn from reusable geometry.
 const points=arc.geometry.attributes.position;
 for(let j=0;j<=32;j++){
   const k=1-.145*Math.sin(j*PI/32);
   points.setXYZ(j,points.getX(j+33)*k,points.getY(j+33)*k,0);
 }
 arc.renderOrder=8;arc.material.depthTest=false;
 const rays=[],scheme=[0,1.3,1.86,2.4,3.55,4.6,5.25,5.85];
 for(const a of scheme){
   for(const [offset,len] of [[-.09,.33],[.016,.87],[.1,.38]])rays.push(cos(a+offset)*len,sin(a+offset)*len,0);
 }
 const burstGeo=new T.BufferGeometry();
 burstGeo.setAttribute("position",new T.Float32BufferAttribute(rays,3));
 const spark=new T.Mesh(burstGeo,new T.MeshBasicMaterial({color:0xffe576,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false}));
 spark.renderOrder=9;let impactAt=-1;
 scene.add(arc,spark);arc.visible=spark.visible=false;
 const labels=Array.from({length:8},()=>{
   const div=document.createElement("div");div.className="hitNumber";hud.append(div);div.hidden=true;
   return {div,start:-10,q:V()};
 });
 for(const a of animals)a.unit=a.o.scale.x;
 let cursor=0,enemy=null,showUntil=0,winTo=0,swingAt=-2,flip=1,sweep=false;
 function reset(){
   impactAt=-1;spark.visible=arc.visible=false;hud.hidden=true;enemy=null;winTo=showUntil=0;swingAt=-2;
   for(const a of animals){a.flash=0;a.o.scale.setScalar(a.unit);a.o.rotation.z=0}
   for(const b of labels)b.start=-10;
 }
 function focus(a){
   enemy=a;showUntil=t+3.6;
   foe.firstChild.textContent=beasts[a.k];
   foe.children[1].textContent=Math.ceil(a.hp)+" / "+(65+a.k*12);
   foe.lastChild.lastChild.style.width=(100*a.hp/(65+a.k*12))+"%";
 }
 function swing(k,big=false){
   swingAt=t;flip*=-1;sweep=big;
   arc.material.color.setHex(k?0x9deffd:big?0xff822c:0xffea8a);
 }
 function hit(a,old){
   a.flash=t+.26;focus(a);
   spark.position.copy(a.o.position);spark.position.y+=a.k===7?1.83:1.04;impactAt=t;
   spark.material.color.setHex(a.hp?0xffef99:0xffbb39);
   const v=labels[cursor++%labels.length];v.q.copy(a.o.position);v.q.y+=a.k===7?2.45:1.9;v.start=t;
   v.div.textContent="−"+Math.round(old-a.hp);v.div.classList.toggle("lastHit",!a.hp);
   foe.lastChild.firstChild.getAnimations().forEach(x=>x.cancel());foe.lastChild.firstChild.style.width=100*old/(65+12*a.k)+"%";
   foe.lastChild.firstChild.animate([{width:100*old/(65+12*a.k)+"%"},{width:100*a.hp/(65+12*a.k)+"%"}],{duration:420,fill:"forwards"});
   if(P.distanceTo(a.o.position)<4&&!aim)player.rotation.y=Math.atan2(a.o.position.x-P.x,a.o.position.z-P.z);
   tone(100,.1,37,"triangle",.09);buzz(24);
 }
 function win(a){
   winEl.children[1].textContent=beasts[a.k]+" poražen"+(a.k===3||a.k===7?"a":"");
   if(notice<t+1.3)$("toast").textContent="";winTo=t+3;burst(a.o.position,38);tone(720,.46,1320);buzz(62);
   winEl.animate([{opacity:0,transform:"translate(-50%,18px) scale(.8)"},{opacity:1,transform:"translate(-50%,0) scale(1)"}],240);
 }
 function hurt(a){
   if(!immortal&&!free){incoming.animate([{opacity:.95},{opacity:0}],380);if(enemy!==a){focus(a);foe.lastChild.firstChild.style.width="0"}}
 }
 function frame(){
   hud.hidden=state!=="play";arc.visible=spark.visible=false;
   if(hud.hidden)return;
   const h=(t-impactAt)/.31;
   if(h>=0&&h<1){
      spark.visible=true;spark.quaternion.copy(cam.quaternion);spark.scale.setScalar(.44+.96*h);
      spark.material.opacity=1-h*h;
   }
   const f=(t-swingAt)/.32;
   if(f>=0&&f<1){
     const u=sin(PI*f),y=player.rotation.y;
     const arm=player.limbs[flip>0?0:2];arm.rotation.x=-2.05*u;arm.rotation.z=flip*.6*u;
     arc.visible=true;arc.position.copy(P);arc.position.y+=player.scale.y*(1.15+.23*u);
     arc.rotation.set(PI/2-flip*.32,y,flip*(f-.5)*2.9-1.25,"YXZ");arc.rotation.z+=PI/2;
     if(first){
       arc.position.x-=sin(yaw)*1.25;arc.position.z-=cos(yaw)*1.25;
     }
     arc.scale.setScalar(sweep?1+4.8*f:(1.12+.66*u)*max(.97,player.scale.x));arc.material.opacity=.88*u;
   }
   foe.hidden=!enemy||showUntil<t||!!enemy.dead;
   winEl.hidden=t>winTo||!winTo;
   cam.updateMatrixWorld();
   if(!foe.hidden){
     pos.copy(enemy.o.position);pos.y+=enemy.k===7?3.5:2.55;pos.project(cam);
     const on=abs(pos.x)<.85&&abs(pos.y)<.72&&abs(pos.z)<1;
     foe.style.left=(on?clamp(50+pos.x*50,22,78):50)+"%";
     foe.style.top=(on?clamp(50-pos.y*50,24,71):28)+"%";
   }
   for(const v of labels){
     const f=(t-v.start)/.82;v.div.hidden=f>=1||f<0;if(v.div.hidden)continue;
     pos.copy(v.q).project(cam);const on=abs(pos.z)<1&&abs(pos.x)<.92;
     v.div.style.left=(on?clamp(50+50*pos.x,8,90):57)+"%";
     v.div.style.top=(on?clamp(50-50*pos.y,33,75):46)+"%";
     v.div.style.transform="translate(-50%,"+(-44*f)+"px) scale("+(1+.36*sin(f*PI))+")";
     v.div.style.opacity=min(1,(1-f)*3);
   }
 }
 return {swing,hit,win,hurt,frame,reset};
})();
