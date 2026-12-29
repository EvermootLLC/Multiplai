import {motion} from './motion.js?v=harbor2'
import {feelShader} from './feel-film.js?v=feel4'
import * as T from './three.module.min.js'

// All passes operate on linear radiance. Only the presentation pass applies
// the display transform. The HTML interface is never a history or blur input.
const vertexShader=`
 varying vec2 v;
 void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }
`
const common=`
 varying vec2 v;
 uniform vec2 px,clipRange,jitter;
 uniform sampler2D frame,depths,history,halo,actors;
 uniform bool moving;
 uniform mat4 previous;
 uniform float persistence,shutter,phase;
 float rangeAt(vec2 p){
  float z=texture2D(depths,p).r;
  return clipRange.x/(1.-z*(1.-clipRange.x/clipRange.y));
 }
`
const resolve=common+`
 // Compare opposite angular slopes. On an unoccluded sloping plane
 // they cancel out, leaving only short-range contact darkening.
 float slope(vec2 uv,float z,float span){
  float d=z-rangeAt(uv);
  return clamp(d/span,-1.,1.)*(1.-smoothstep(.14,.68,abs(d)));
 }
 void main(){
  float z=rangeAt(v);
  vec3 c=texture2D(frame,v).rgb;
  vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
  vec3 a=texture2D(frame,v+dx).rgb,b=texture2D(frame,v-dx).rgb;
  vec3 d=texture2D(frame,v+dy).rgb,e=texture2D(frame,v-dy).rgb;
  vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));
  float shade=1.;
  #ifndef LIGHT_PASS
  if(z<36.){
   vec2 axis=vec2(cos(phase),sin(phase));
   for(int i=0;i<4;i++){
    float radius=clamp((.048+float(i)*.055)/(z*px.y),2.,25.);
    vec2 o=axis*radius*px;
    float span=z*radius*px.y;
    shade-=.105*max(0.,slope(v+o,z,span)+slope(v-o,z,span)-.12);
    axis=mat2(.362,.932,-.932,.362)*axis;
   }
  }
  #endif
  c*=max(.4,shade);
  vec4 prev=previous*vec4(v*2.-1.,texture2D(depths,v).r*2.-1.,1.);
  vec2 last=.5+.5*prev.xy/max(.0001,prev.w);
  float priorZ=z*prev.w;
  if(moving){
   vec4 obj=texture2D(actors,v);
   if(abs(obj.w-z)<z*.0025 && obj.z>0.){
    last=obj.xy;
    priorZ=obj.z;
   }
  }
  vec2 speed=(v-last-jitter)/px;
  // History is resolved on a stable grid. Filtering at the jittered
  // coordinates on every pass diffuses text and thin geometry.
  vec4 old=texture2D(history,last+jitter);
  float valid=float(prev.w>0.&&all(lessThan(abs(last-.5),vec2(.5))));
  float confidence=1.-smoothstep(.014,.06,abs(old.a-max(.001,priorZ))/max(.1,z));
  vec3 historyColor=clamp(old.rgb,lo*.78-.005,hi+.005);
  float velocity=length(speed);
  float slow=1.-smoothstep(.4,4.,velocity);
  float w=persistence*valid*mix(.35,.73,slow)*max(.67*slow,confidence);
  vec3 detail=c-(a+b+d+e)*(.25*max(.4,shade));
  vec3 result=mix(max(c*.72,c+.21*detail),historyColor,w);
  if(velocity>1.5 && shutter>0. && z<clipRange.y*.99){
   vec2 stepUV=px*speed*min(1.,12./velocity)*shutter;
   vec3 sum=vec3(0.);float weight=0.;
   for(int i=1;i<=4;i++){
    vec2 q=v-stepUV*(float(i)*.25-.5);
    float w=1.-smoothstep(.025,.09,abs(rangeAt(q)-z)/z);
    sum+=texture2D(frame,q).rgb*w;weight+=w;
   }
   result=mix(result,sum/max(weight,1.)*max(.4,shade),.52*smoothstep(1.5,5.,velocity));
  }
  gl_FragColor=vec4(result,z);
 }
`
const extract=common+`
 void main(){
  vec3 bright=vec3(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec3 rgb=texture2D(frame,v+vec2(float(i),float(j))*px*2.).rgb;
   float peak=max(rgb.r,max(rgb.g,rgb.b));
   bright+=min(rgb,vec3(6.))*smoothstep(.94,2.1,peak);
  }
  gl_FragColor=vec4(bright/9.,1.);
 }
`
const present=common+`
 #ifdef FEEL_FILM
 ${feelShader}
 #endif
 void main(){
  #ifdef FEEL_FILM
  vec2 uv=efLens(v);
  vec3 radiance=efDevelop(texture2D(frame,uv).rgb,uv);
  #else
  vec2 uv=v;
  vec3 radiance=texture2D(frame,uv).rgb;
  #endif
  #ifdef DIRECT_FILM
  gl_FragColor=vec4(radiance,1.);
  #else
  #ifdef LIGHT_PASS
  vec3 glow=vec3(0.);
  #else
  vec2 u=px*5.;
  vec3 glow=texture2D(halo,uv).rgb*.4;
  glow+=(texture2D(halo,uv+u).rgb+texture2D(halo,uv-u).rgb+
         texture2D(halo,uv+vec2(u.x,-u.y)).rgb+texture2D(halo,uv+vec2(-u.x,u.y)).rgb)*.15;
  #endif
  vec2 edge=v-.5;
  radiance=mix(vec3(dot(radiance,vec3(.2126,.7152,.0722))),radiance,1.12);
  gl_FragColor=vec4(max(vec3(0.),radiance*(1.-.42*dot(edge,edge))+.115*glow),1.);
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`
const offsets=[[0,-.167],[-.25,.167],[.25,-.389],[-.375,-.056],[.125,.278],[-.125,-.278],[.375,.056],[0,.389]]
export function film(renderer){
 const supported=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const vectors=motion()
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),ortho=new T.OrthographicCamera()
 quad.frustumCulled=false
 const target=(depth=false)=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:depth,
  depthTexture:depth?new T.DepthTexture(1,1,T.UnsignedIntType):null})
 const raw=target(true),light=target()
 let read=target(),write=target(),last=null,index=0
 // Only scale scene buffers. Menus, the map and the canvas CSS viewport
 // keep native sizing. A wide dead band prevents constant reallocations.
 let scale=1,elapsed=0,frames=0,preset
 function resolution(quality,dt){
  if(quality!==preset){preset=quality;scale=1;elapsed=frames=0;last=null}
  if(dt<=0||document.hidden)return
  frames++;elapsed+=Math.min(dt,.08)
  if(frames<48||elapsed<1.6)return
  const mean=elapsed/frames
  const balanced=quality==='balanced'
  if(mean>(balanced?.0166:.027))scale=Math.max(balanced?.76:.7,scale-(balanced?.12:.15))
  else if(mean<(balanced?.0115:.0135))scale=Math.min(1,scale+(balanced?.12:.15))
  elapsed=frames=0
 }
 const u={}
 for(const k of ['actors','moving','frame','history','depths','halo','px','clipRange','jitter','previous','phase','shutter','persistence'])u[k]={value:null}
 const px=u.px.value=new T.Vector2(),clip=u.clipRange.value=new T.Vector2(),delta=u.jitter.value=new T.Vector2()
 const prev=u.previous.value=new T.Matrix4(),old=new T.Matrix4(),vp=new T.Matrix4(),projection=new T.Matrix4()
 const pass=fragmentShader=>new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,depthWrite:false,depthTest:false})
 const temporal=pass(resolve),bloom=pass(extract),output=pass(present)
 const leanResolve=pass(resolve),leanOutput=pass(present)
 leanResolve.defines=leanOutput.defines={LIGHT_PASS:1}
 // The normal and balanced paths reuse the current scene and depth targets.
 // Direct quality only allocates a buffer on its first filtered frame.
 u.ef={value:null};u.efTime={value:0};u.efProgress={value:0}
 const graded=pass(present),leanGraded=pass(present),directGraded=pass(present)
 graded.defines={FEEL_FILM:1}
 leanGraded.defines={FEEL_FILM:1,LIGHT_PASS:1}
 directGraded.defines={FEEL_FILM:1,DIRECT_FILM:1}
 let direct
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const eye=new T.Vector3(),rotation=new T.Quaternion()
 function draw(material,to){
  quad.material=material;renderer.setRenderTarget(to);renderer.render(quad,ortho)
 }
 return (scene,camera,quality,wire,dt,feel)=>{
  renderer.info.autoReset=false;renderer.info.reset()
  const filtered=!wire&&camera.isPerspectiveCamera&&!!feel?.active.length
  if(filtered){
   u.ef.value=feel.weights;u.efTime.value=feel.clock;u.efProgress.value=feel.progress
  }
  if(!supported||(quality==='low'||quality==='fast')||wire||!camera.isPerspectiveCamera){
   if((quality==='low'||quality==='fast')&&raw.width>1){
    for(const t of [raw,read,write,light])t.setSize(1,1)
    preset=null
   }
   last=null
   if(!filtered){renderer.render(scene,camera);return}
   const {width:w,height:h}=renderer.domElement
   if(!w||!h)return
   direct??=new T.WebGLRenderTarget(w,h,{
    type:supported?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)
   })
   direct.setSize(w,h);px.set(1/w,1/h);clip.set(camera.near,camera.far)
   try{
    renderer.setRenderTarget(direct);renderer.render(scene,camera)
    const {triangles,points,lines}=renderer.info.render
    u.frame.value=direct.texture;u.depths.value=direct.depthTexture
    draw(directGraded,null)
    Object.assign(renderer.info.render,{triangles,lines,points})
   }finally{renderer.setRenderTarget(null)}
   return
  }
  if(direct){direct.dispose();direct=null}
  resolution(quality,dt)
  const w=Math.round(renderer.domElement.width*scale),h=Math.round(renderer.domElement.height*scale)
  if(!w||!h)return
  if(w!==raw.width||h!==raw.height){
   for(const t of [raw,read,write])t.setSize(w,h)
   light.setSize(Math.ceil(w/5),Math.ceil(h/5))
   last=null
  }
  const valid=last===scene&&eye.distanceToSquared(camera.position)<9&&Math.abs(rotation.dot(camera.quaternion))>.94
  eye.copy(camera.position);rotation.copy(camera.quaternion)
  px.set(1/w,1/h);clip.set(camera.near,camera.far)
  const [x,y]=offsets[index],prior=offsets[(index+7)%8]
  delta.set((prior[0]-x)/w,(prior[1]-y)/h)
  u.phase.value=index*2.4
  index=(index+1)%8
  projection.copy(camera.projectionMatrix)
  camera.projectionMatrix.elements[8]+=2*x/w
  camera.projectionMatrix.elements[9]+=2*y/h
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  renderer.setRenderTarget(raw)
  renderer.render(scene,camera)
  // Keep the game's geometry counter independent of velocity and screen passes.
  const {triangles,points,lines}=renderer.info.render
  u.moving.value=quality==='high'
  u.actors.value=vectors(renderer,u.moving.value?scene:null,camera,old,w,h,valid)||null
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  prev.copy(vp).invert().premultiply(valid?old:vp);old.copy(vp)
  camera.projectionMatrix.copy(projection)
  camera.projectionMatrixInverse.copy(projection).invert()
  u.frame.value=raw.texture;u.depths.value=raw.depthTexture;u.history.value=read.texture
  u.persistence.value=valid?1:0
  const lean=quality==='balanced'
  u.shutter.value=!lean&&valid&&!reduced.matches?Math.min(.55,.009/Math.max(dt,.001)):0
  draw(lean?leanResolve:temporal,write)
  u.frame.value=write.texture
  if(!lean){
   draw(bloom,light)
   u.halo.value=light.texture
  }
  draw(filtered?(lean?leanGraded:graded):(lean?leanOutput:output),null)
  Object.assign(renderer.info.render,{triangles,lines,points})
  const swap=read;read=write;write=swap;last=scene
 }
}
