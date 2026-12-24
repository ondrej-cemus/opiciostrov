// testovací robot: projede trať po nalezené cestě (běh s výdrží, úroveň 0) a vrátí čas
window.runBot=(k)=>{const a=trials.tracks[k];start(0);renderer.render=()=>{};immortal=true;
  P.set(a.start.x+.6,a.start.y,a.start.z+.6);vy=0;ground=true;nearby();camera(true);
  trials.begin(k);if(cinema)endFilm();if(!trials.run)return {k,id:a.id,ok:false,why:"nezačala"};
  let wp=0,ticks=0,stuck=0,last=[P.x,P.z];const path=a.path,log=[];
  while(trials.run&&ticks<9000){
    while(wp<path.length-1&&Math.hypot(path[wp][0]-P.x,path[wp][1]-P.z)<2.2)wp++;
    const q=path[Math.min(path.length-1,wp+1)];
    yaw=Math.atan2(-(q[0]-P.x),-(q[1]-P.z));keys.KeyW=1;keys.ShiftLeft=1;
    tick(prev+16.7);ticks++;
    if(ticks%60===0){const moved=Math.hypot(P.x-last[0],P.z-last[1]);last=[P.x,P.z];if(moved<.6){stuck++;if(stuck>4)break}else stuck=0}
  }
  keys={};const best=p.runs.best[a.slot];
  return {k,id:a.id,ok:!trials.run&&best>0,time:+best.toFixed(2),gate:trials.run?trials.run.gate:null,at:[Math.round(P.x),Math.round(P.z)],wp,n:path.length,surf:!!surf,mode:String(mode||""),ticks,medal:p.runs.medals[a.index]}};
