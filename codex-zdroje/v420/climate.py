cut('terrainMat.onBeforeCompile=shader=>','let terrain =',r'''terrainMat.onBeforeCompile=shader=>{
 shader.uniforms.windTime=breeze;
 shader.vertexShader="varying vec3 groundPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ngroundPoint=(modelMatrix*vec4(position,1.)).xyz;");
 shader.fragmentShader="varying vec3 groundPoint;\nuniform float windTime;\n"+shader.fragmentShader
 .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(.22,roughnessFactor,smoothstep(.02,.85,groundPoint.y));")
 .replace("#include <color_fragment>","#include <color_fragment>\nvec2 skyUV=(groundPoint.xz-vec2(1.6*windTime,0.))*.115;float cloud=sin(skyUV.x+.43*sin(skyUV.y*1.6))+cos(skyUV.y+.5*sin(skyUV.x*1.4));diffuseColor.rgb*=1.-.145*smoothstep(.71,1.9,cloud);")
 .replace("#include <fog_fragment>","#include <fog_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.28*smoothstep(30.,130.,vFogDepth)*(1.-smoothstep(1.,23.,groundPoint.y)));");
};
''')
rep('    float foam=clamp(wash,0.,1.);','''    float breaker=abs(edge-.63-.19*sin(1.62*t+.84*a)-.074*c);
    float froth=(1.-smoothstep(.012,.115,breaker))*smoothstep(-.85,.56,b+.45*c);
    float foam=clamp(wash+.73*froth,0.,1.);
    float caustic=1.-smoothstep(.02,.19,abs(sin(q.x*4.+t*.72+a)+cos(q.y*3.8-t*.66+b)));
    rgb+=vec3(.16,.29,.215)*caustic*(1.-smoothstep(.36,2.1,depth))*(1.-smoothstep(180.,2200.,distance2));''')
before('function lightCycle()', 'const goldenSun=new T.Color(0xffad59),goldenHaze=new T.Color(0xffae80);')
after(' skyUniforms.night.value=night;', ''' const lowSun=(1-abs(night*2-1))*(1-umbra*.48);
 skyUniforms.horizon.value.lerp(goldenHaze,.47*lowSun);
 sun.color.lerp(goldenSun,.76*lowSun);''')
before('function heroMotion(dt,speed)',file('weather.js'))
after('    details(eye);','    weather(eye);')
rep('    a.mark.position.y = 2.86 + 0.13 * sin(t * 4);','    a.mark.position.y = 2.86 + 0.13 * sin(t * 4);a.mark.scale.setScalar(dist(P,a)<7?1.38+.17*sin(t*5):1);')
cut('    birds.forEach((o, i) => {','    let eye = state ===', '''    const bay=region(cam.position.x,cam.position.z);
    birds.forEach((o,i)=>{
      const a=i/6|0,angle=t*(.22+a*.024)+a*1.72+(i%6)*.099;
      const r=13+a*3+(i%3)*1.5;
      o.position.set((bay.id?bay.spawn.x:4)+r*sin(angle),9+a*2+.34*(i%3)+sin(t+i)*.37,(bay.id?bay.spawn.z:73)+r*cos(angle));
      o.rotation.y=angle+PI/2;o.rotation.z=-.16;
      const flap=.56*sin(t*7+i);
      o.children[0].rotation.z=-flap;o.children[1].rotation.z=flap;
    });
''')
rep('poly(o, i % 2 ? 0xffffff : 0xff6327, s * 0.36','poly(o, i % 2 ? 0xffffff : 0xecf4ff, s * 0.36')

