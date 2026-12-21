const armWalls=[],armFloors=[],reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
let lastHeading=0,bankAngle=0,cinema=null,photo=null;
const sceneStrip=document.createElement("div");
sceneStrip.id="sceneStrip";sceneStrip.hidden=true;
sceneStrip.innerHTML='<strong></strong><button> Přeskočit › </button>';
document.body.append(sceneStrip);
sceneStrip.lastChild.onclick=endFilm;
function film(title,boss=-1,done=null){
 if(reduceMotion.matches||state!=="play"||cinema){if(done)done();return}
 cinema={f:0,boss,duration:boss>=0?1.72:1.28,done};
 sceneStrip.firstChild.textContent=title;sceneStrip.hidden=false;
 $("hud").hidden=true;resetInput();
}
function endFilm(){
 if(!cinema)return;
 const cb=cinema.done;cinema=null;sceneStrip.hidden=true;$("hud").hidden=false;ui=0;
 if(cb)cb();else chronicle.advance();
}
const photoTarget=V(),photoDir=V();
function startPhoto(){
 if(state!=="pause"||photo)return;
 const panel=document.createElement("section");panel.id="studio";
 panel.innerHTML='<div><button id="leavePic">‹ Pauza</button><button id="togglePic">Skrýt lištu</button><button id="snapPic">Uložit snímek</button></div><div><button id="picMinus">−</button><span>Táhni pro otočení · WASD pohyb · Q/E výška</span><button id="picPlus">+</button></div>';
 document.body.append(panel);
 photo={panel,down:null,keys:{},yaw,pitch:clamp(pitch,-.7,1.42),zoom:clamp(camLength,3,18)};
 photoTarget.copy(P);photoTarget.y+=1.2*bodySize;
 $("panel").hidden=true;$("hud").hidden=true;player.visible=true;arcOff();
 panel.onpointerdown=e=>{
  if(e.target!==panel)return;
  panel.setPointerCapture(e.pointerId);photo.down={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 panel.onpointermove=e=>{
   const d=photo?.down;if(!d||d.id!==e.pointerId)return;
   photo.yaw-=(e.clientX-d.x)*.006;
   photo.pitch=clamp(photo.pitch+(e.clientY-d.y)*.006,-1.1,1.5);
   d.x=e.clientX;d.y=e.clientY;
 };
 panel.onlostpointercapture=()=>{if(photo)photo.down=null};
 panel.onwheel=e=>{e.preventDefault();photoZoom(Math.sign(e.deltaY))};
 panel.onclick=e=>{if(e.target===panel&&panel.classList.contains("clean"))panel.classList.remove("clean")};
 $("leavePic").onclick=leavePhoto;
 $("togglePic").onclick=()=>panel.classList.toggle("clean");
 $("picPlus").onclick=()=>photoZoom(-1);$("picMinus").onclick=()=>photoZoom(1);
 $("snapPic").onclick=takePicture;
}
function arcOff(){combat.frame()}
function leavePhoto(){
 if(!photo)return;
 photo.panel.remove();photo=null;resetInput();camera(true);drawCrowd();renderer.render(scene,cam);page("Pauza");
}
function photoZoom(n){photo.zoom=clamp(photo.zoom*Math.exp(n*.14),.65,60)}
function photoKey(e){
 if(e.code==="Tab")return;
 if(e.key==="Enter"&&e.target.tagName==="BUTTON")return;
 e.preventDefault();
 if(e.code==="Escape")return leavePhoto();
 if(e.repeat)return;
 if(e.code==="KeyH")photo.panel.classList.toggle("clean");
 if(e.code==="KeyP")takePicture();
 photo.keys[e.code]=1;
}
addEventListener("keyup",e=>{if(photo)photo.keys[e.code]=0});
function photoFrame(dt){
 const a=photo,k=a.keys,step=dt*(k.ShiftLeft?19:6),x=(k.KeyD||0)-(k.KeyA||0),z=(k.KeyS||0)-(k.KeyW||0);
 photoTarget.x+=step*(cos(a.yaw)*x+sin(a.yaw)*z);
 photoTarget.z+=step*(cos(a.yaw)*z-sin(a.yaw)*x);
 photoTarget.y=clamp(photoTarget.y+step*((k.KeyE||0)-(k.KeyQ||0)),.3,95);
 photoDir.set(sin(a.yaw)*cos(a.pitch),sin(a.pitch),cos(a.yaw)*cos(a.pitch));
 cam.position.copy(photoTarget).addScaledVector(photoDir,a.zoom);
 cam.position.y=max(cam.position.y,.33,cameraFloor(cam.position.x,cam.position.z)+.4);
 cam.lookAt(photoTarget);cam.fov=52;cam.updateProjectionMatrix();protectNearPlane();drawCrowd();renderer.render(scene,cam);
}
function takePicture(){
 photoFrame(0);
 screenEl.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Opici-ostrov-4.2.0-"+Date.now()+".png";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 },"image/png");
}
