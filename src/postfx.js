// 5.1.0 (studie grafiky): zpracování obrazu po vykreslení scény – zastínění koutů, záře, tónování a barvy.
// Úrovně: 0 = vypnuto (hra kreslí přímo jako dosud), 1 = tónování a barvy, 2 = + záře, 3 = + zastínění koutů.
// Modul nic neví o hře; dostane renderer, scénu a kameru. Při úrovni 0 se nic nevytváří.
import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Pass, FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

export const POST = {
  names: ["vypnuto", "tónování a barvy", "tónování, barvy a záře", "tónování, barvy, záře a zastínění koutů"],
  exposure: 1.0,
  tone: "none", // none | aces | agx | neutral – scéna je malovaná pro obraz bez tónování, viz docs
  bloom: { strength: 0.2, radius: 0.6, threshold: 0.92 },
  ao: { radius: 1.1, strength: 1.0, far: 60 },
  grade: { saturation: 1.12, contrast: 1.06, vignette: 0.22, warmth: 0.025 },
};
export const clampPost = (v) => Math.max(0, Math.min(3, Math.round(Number(v) || 0)));

const vertex = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";

// zastínění koutů jen z hloubky: poloha z hloubky, normála z rozdílů sousedních bodů, 10 vzorků ve spirále
const aoFragment = `
uniform sampler2D tDepth;uniform mat4 inverseProjection;uniform mat4 projection;
uniform vec2 texel;uniform float radius;uniform float strength;uniform float farLimit;
varying vec2 vUv;
vec3 viewPos(vec2 uv){float d=texture2D(tDepth,uv).x;vec4 p=inverseProjection*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
float noise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  float depth=texture2D(tDepth,vUv).x;
  if(depth>=.9999){gl_FragColor=vec4(1.);return;}
  vec3 p=viewPos(vUv);
  float dist=-p.z;
  if(dist>farLimit){gl_FragColor=vec4(1.);return;}
  vec3 px=viewPos(vUv+vec2(texel.x,0.))-p,nx=p-viewPos(vUv-vec2(texel.x,0.));
  vec3 py=viewPos(vUv+vec2(0.,texel.y))-p,ny=p-viewPos(vUv-vec2(0.,texel.y));
  vec3 dx=abs(px.z)<abs(nx.z)?px:nx,dy=abs(py.z)<abs(ny.z)?py:ny;
  vec3 n=normalize(cross(dx,dy));
  // odstup proti samozastínění roste se vzdáleností (přesnost hloubky klesá) a se sklonem plochy vůči pohledu
  float slope=1.-abs(dot(n,normalize(p)));
  float bias=.035+dist*.012+slope*dist*.02;
  float angle=noise(gl_FragCoord.xy)*6.2831853,occlusion=0.;
  vec3 t=normalize(abs(n.y)<.99?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t);
  for(int i=0;i<10;i++){
    float k=(float(i)+.5)/10.,a=angle+float(i)*2.39996;
    vec2 d2=vec2(cos(a),sin(a))*sqrt(k)*.92;
    vec3 dir=vec3(d2,sqrt(max(0.,1.-dot(d2,d2))));
    vec3 s=p+(t*dir.x+b*dir.y+n*dir.z)*radius*(.3+.7*k)+n*bias;
    vec4 c=projection*vec4(s,1.);vec2 uv=c.xy/c.w*.5+.5;
    if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)continue;
    float seen=viewPos(uv).z;
    float range=smoothstep(0.,1.,radius/max(abs(p.z-seen),.0001));
    occlusion+=(seen>=s.z+bias?1.:0.)*range;
  }
  float ao=1.-strength*occlusion/10.;
  ao=mix(ao,1.,smoothstep(farLimit*.6,farLimit,dist));
  gl_FragColor=vec4(ao,dist/farLimit,0.,1.);
}`;
// rozmazání zastínění 4×4 jen mezi body ve stejné hloubce (hrany zůstanou ostré) a vynásobení obrazu
const aoBlendFragment = `
uniform sampler2D tDiffuse;uniform sampler2D tAo;uniform vec2 aoTexel;
varying vec2 vUv;
void main(){
  vec4 color=texture2D(tDiffuse,vUv);
  vec2 mid=texture2D(tAo,vUv).xy;float sum=0.,weight=0.;
  for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){
    vec2 s=texture2D(tAo,vUv+(vec2(float(x),float(y))+.5)*aoTexel).xy;
    float w=1.-smoothstep(0.,.02+mid.y*.05,abs(s.y-mid.y));
    sum+=s.x*w;weight+=w;
  }
  float ao=weight>0.?sum/weight:mid.x;
  gl_FragColor=vec4(color.rgb*ao,color.a);
}`;

// barvy v lineárním prostoru před tónováním: sytost, kontrast kolem střední šedé, teplejší světla, ztmavení rohů
const gradeFragment = `
uniform sampler2D tDiffuse;uniform float saturation;uniform float contrast;uniform float vignette;uniform float warmth;uniform float exposure;
varying vec2 vUv;
void main(){
  vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb*exposure;
  float l=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(l),col,saturation);
  col=max(vec3(0.),(col-.18)*contrast+.18);
  col*=mix(vec3(1.),vec3(1.+warmth*2.,1.+warmth*.6,1.-warmth*2.),smoothstep(.15,1.,l));
  vec2 q=vUv-.5;col*=1.-vignette*smoothstep(.25,.95,dot(q,q)*2.);
  gl_FragColor=vec4(col,c.a);
}`;

class ShaderStep extends Pass {
  constructor(fragment, uniforms) {
    super();
    this.material = new T.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, ...uniforms }, vertexShader: vertex, fragmentShader: fragment, depthTest: false, depthWrite: false });
    this.quad = new FullScreenQuad(this.material);
    this.before = null;
  }
  render(renderer, writeBuffer, readBuffer) {
    this.material.uniforms.tDiffuse.value = readBuffer.texture;
    if (this.before) this.before(readBuffer);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
  dispose() { this.material.dispose(); this.quad.dispose(); }
}

// zastínění koutů: výpočet v polovičním rozlišení do vlastní textury, pak rozmazání a vynásobení obrazu
class AoStep extends Pass {
  constructor(camera, width, height) {
    super();
    this.camera = camera;
    this.target = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.ao = new T.ShaderMaterial({ uniforms: {
      tDepth: { value: null }, inverseProjection: { value: new T.Matrix4() }, projection: { value: new T.Matrix4() },
      texel: { value: new T.Vector2() }, radius: { value: POST.ao.radius }, strength: { value: POST.ao.strength }, farLimit: { value: POST.ao.far },
    }, vertexShader: vertex, fragmentShader: aoFragment, depthTest: false, depthWrite: false });
    this.blend = new T.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tAo: { value: this.target.texture }, aoTexel: { value: new T.Vector2() } },
      vertexShader: vertex, fragmentShader: aoBlendFragment, depthTest: false, depthWrite: false });
    this.quad = new FullScreenQuad(this.ao);
    this.setSize(width, height);
  }
  setSize(width, height) {
    const w = Math.max(1, Math.round(width / 2)), h = Math.max(1, Math.round(height / 2));
    this.target.setSize(w, h);
    this.ao.uniforms.texel.value.set(1 / w, 1 / h); this.blend.uniforms.aoTexel.value.set(1 / w, 1 / h);
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.ao.uniforms;
    u.tDepth.value = readBuffer.depthTexture; u.inverseProjection.value.copy(this.camera.projectionMatrixInverse); u.projection.value.copy(this.camera.projectionMatrix);
    this.quad.material = this.ao; renderer.setRenderTarget(this.target); this.quad.render(renderer);
    this.blend.uniforms.tDiffuse.value = readBuffer.texture;
    this.quad.material = this.blend; renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
  dispose() { this.target.dispose(); this.ao.dispose(); this.blend.dispose(); this.quad.dispose(); }
}

export function createPostFx(renderer, scene, camera) {
  let level = 0, composer = null, ao = null, bloom = null, grade = null, width = 0, height = 0, failed = "";
  const buffer = new T.Vector2();

  function dispose() {
    if (!composer) return;
    for (const p of composer.passes) p.dispose?.();
    composer.renderTarget1.depthTexture?.dispose(); composer.renderTarget2.depthTexture?.dispose();
    composer.dispose(); composer = ao = bloom = grade = null;
  }
  function build() {
    dispose();
    if (!level) return;
    renderer.getDrawingBufferSize(buffer);
    width = buffer.x; height = buffer.y;
    const samples = 4;
    const target = new T.WebGLRenderTarget(width, height, { type: T.HalfFloatType, samples, depthBuffer: true });
    if (level >= 3) target.depthTexture = new T.DepthTexture(width, height);
    composer = new EffectComposer(renderer, target);
    composer.setPixelRatio(1); composer.setSize(width, height);
    composer.addPass(new RenderPass(scene, camera));
    if (level >= 3) {
      ao = new AoStep(camera, width, height);
      composer.addPass(ao);
    }
    if (level >= 2) {
      bloom = new UnrealBloomPass(new T.Vector2(width / 2, height / 2), POST.bloom.strength, POST.bloom.radius, POST.bloom.threshold);
      composer.addPass(bloom);
    }
    grade = new ShaderStep(gradeFragment, {
      saturation: { value: POST.grade.saturation }, contrast: { value: POST.grade.contrast }, vignette: { value: POST.grade.vignette },
      warmth: { value: POST.grade.warmth }, exposure: { value: POST.exposure },
    });
    composer.addPass(grade);
    composer.addPass(new OutputPass());
  }

  return {
    get level() { return failed ? 0 : level; },
    get failed() { return failed; },
    describe() { return failed ? "vypnuto (" + failed + ")" : POST.names[level]; },
    set(next) { next = clampPost(next); if (next === level) return; level = next; failed = ""; try { build(); } catch (e) { failed = String(e.message || e).slice(0, 80); dispose(); } },
    // vykreslí snímek; při úrovni 0 nebo po chybě přesně jako dřív
    render() {
      if (!level || failed || !composer) { renderer.toneMapping = T.NoToneMapping; renderer.render(scene, camera); return; }
      renderer.getDrawingBufferSize(buffer);
      if (buffer.x !== width || buffer.y !== height) {
        width = buffer.x; height = buffer.y; composer.setSize(width, height);
        if (bloom) bloom.resolution.set(width / 2, height / 2);
      }
      renderer.toneMapping = POST.tone === "aces" ? T.ACESFilmicToneMapping : POST.tone === "agx" ? T.AgXToneMapping : POST.tone === "neutral" ? T.NeutralToneMapping : T.NoToneMapping; renderer.toneMappingExposure = 1;
      // počítadla kreslení se sčítají přes všechny průchody snímku (jinak by diagnostika viděla jen poslední obdélník)
      renderer.info.autoReset = false; renderer.info.reset();
      try { composer.render(); renderer.info.autoReset = true; } catch (e) { renderer.info.autoReset = true; failed = String(e.message || e).slice(0, 80); dispose(); renderer.setRenderTarget(null); renderer.toneMapping = T.NoToneMapping; renderer.render(scene, camera); }
    },
    // ladění ve studii: tune("bloom",{strength:.3}) nebo tune("tone","agx")
    tune(part, values) { if (typeof values === "object") Object.assign(POST[part], values); else POST[part] = values; if (composer) build(); },
    dispose,
  };
}
