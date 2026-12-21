// Positions and phases are immutable. The vertex shader drives the lights.
const weather=(()=>{
 const seed=[],spark=[];
 function cluster(x,y,z,n,r,hot){
   for(let j=0;j<n;j++){
     const a=j*2.39996,d=r*Math.sqrt((j+.5)/n);
     seed.push(x+d*sin(a),y+(j%8)*.21,z+d*cos(a));spark.push(j*13.85,hot);
   }
 }
 for(const a of beacons)cluster(a.lamp.position.x,a.lamp.position.y-5,a.lamp.position.z,22,4,0);
 for(let i=0;i<22;i++){const x=17*cos(i*.286),z=-210+17*sin(i*.286);cluster(x,height(x,z),z,8,2,1)}
 cluster(-4,2.35,13,16,3,0);
 const geo=new T.BufferGeometry();
 geo.setAttribute("position",new T.Float32BufferAttribute(seed,3));geo.setAttribute("spark",new T.Float32BufferAttribute(spark,2));
 const mat=new T.ShaderMaterial({uniforms:{time:breeze,night:skyUniforms.night},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:"uniform float time,night;attribute vec2 spark; varying vec4 tint;void main(){float age=fract(time*.28+spark.x);vec3 p=position;p.y+=mix(.64*sin(spark.x+time),age*4.,spark.y);p.xz+=vec2(sin(spark.x+time),cos(spark.x+time*.6))*.47;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(72./max(1.,-q.z),1.,15.);tint=vec4(mix(vec3(1.,.92,.34),vec3(1.,.27,.04),spark.y),(.6+.4*sin(time*4.+spark.x))*mix(.56+.44*night,sin(age*3.14159),spark.y)*(1.-smoothstep(27.,60.,-q.z)));}",
 fragmentShader:"varying vec4 tint;void main(){float r=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.08,.5,r)));}"});
 const lights=new T.Points(geo,mat);lights.frustumCulled=false;scene.add(lights);
 const nut=poly(scene,0x844620,0,0,0,.18,.21,.18);nut.visible=false;
 let due=1,tree=null;
 return eye=>{
  if(t>due){
    due=t+5.6;tree=null;
    for(const a of trees)if(a.palm&&dist(a,eye)<20){tree=a;break}
  }
  nut.visible=false;
  if(tree){
    const age=t-due+5.6;
    if(age<1.6){
      const x=tree.x+.63+age*.42,z=tree.z+.34;
      nut.position.set(x,max(height(x,z)+.16,tree.y+tree.h-.5-age*age*6),z);
      nut.rotation.z=age*6;nut.visible=true;
    }
  }
 };
})();
