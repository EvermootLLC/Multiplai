// The 32 catalog filters use the existing final linear frame. Numeric order
// is shared by the JS weights and GLSL, starting with catalog ID 80.
const keys=[
 'bloom','wide-bloom','soft-bloom','channel-shift','reverse-channel-shift',
 'color-split','strong-color-split','soft-color-split','high-contrast','deep-contrast',
 'color-grade','depth-focus','deep-focus-blur','light-focus-blur','exposure',
 'film-grain','coarse-grain','profile-blend','strong-profile-blend',
 'lens-warp','wide-lens-warp','gentle-lens-warp','motion-blur','long-shutter',
 'cylindrical-projection','wide-projection','filter-sweep','vignette',
 'dark-vignette','soft-vignette','warmth','golden-tint'
]
const moving=new Set([85,86,87,95,96,99,100,101,102,103,104,105,106])

export function createFeelFilm(){
 const active=[],weights=new Float32Array(keys.length),adapters={}
 const film={active,weights,adapters,clock:0,progress:0,reset(){
  active.length=0
  weights.fill(0)
  film.clock=film.progress=0
 }}
 keys.forEach((key,index)=>{
  const id=index+80
  adapters[key]=()=>({draw({power,t,u,time,reduce}){
   if(reduce&&moving.has(id))return
   // Ease from and back to the untouched film. Concurrent copies of the
   // same cue keep the stronger envelope, so repeats never strobe or stack.
   const amount=Math.sin(Math.PI*t)*Math.min(1,power)*(reduce?.55:1)
   if(!(amount>weights[index]))return
   if(!weights[index])active.push(id)
   weights[index]=amount
   if(id===95||id===96)film.clock=time
   if(id===106)film.progress=u
  }})
 })
 return film
}

// Included only in the active presentation materials. Effects sample linear
// radiance before the single display transform. They never enter history.
export const feelShader=`
 uniform float ef[32],efTime,efProgress;
 const vec3 efLuma=vec3(.2126,.7152,.0722);
 vec3 efRead(vec2 uv){return texture2D(frame,uv).rgb;}
 vec3 efBright(vec2 uv,float low){
  vec3 c=min(efRead(uv),vec3(3.5));
  return c*smoothstep(low,low+.52,max(c.r,max(c.g,c.b)));
 }
 float efNoise(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
 }
 vec2 efLens(vec2 uv){
  vec2 d=uv-.5;
  float curve=min(.42,.23*ef[19]+.36*ef[20]+.12*ef[21]);
  d*=1.-dot(d,d)*curve;
  float cylinder=min(.62,.28*ef[24]+.48*ef[25]);
  d.x*=inversesqrt(1.+d.x*d.x*cylinder*2.);
  d.y*=1.+.32*cylinder*d.x*d.x;
  return .5+d;
 }
 vec3 efDevelop(vec3 c,vec2 uv){
  vec2 d=uv-.5;
  float radius=length(d);
  // Tight, wide, and low-threshold bloom. A sparse eight-tap halo avoids
  // pyramid allocations on the battery-saver and performance presets.
  float bloom=min(1.,ef[0]+ef[1]+ef[2]);
  if(bloom>0.){
   vec2 b=px*(3.5+10.*ef[1]+4.*ef[2]);
   float low=.50-.33*ef[2];
   vec3 sum=vec3(0.);
   for(int k=0;k<8;k++){
    float a=float(k)*.785398;
    sum+=efBright(uv+vec2(cos(a),sin(a))*b,low);
   }
   c+=sum*bloom*(.031-.012*ef[2]);
  }
  c=mix(c,c.brg,.21*ef[3]);
  c=mix(c,c.gbr,.21*ef[4]);
  float split=min(.022,.011*ef[5]+.019*ef[6]+.006*ef[7]);
  if(split>0.){
   vec2 s=d*split*(.4+radius);
   vec3 raw=efRead(uv);
   c.rb+=vec2(efRead(uv+s).r,efRead(uv-s).b)-raw.rb;
  }
  float punch=min(1.,.57*ef[8]+.93*ef[9]);
  vec3 grey=vec3(dot(c,efLuma));
  c=mix(c,(mix(grey,c,.63)-.18)*1.34+.18,punch);
  vec3 graded=c*vec3(1.18,1.04,.83)+vec3(.028,.009,.053)*(1.-smoothstep(.03,.36,grey.x));
  c=mix(c,graded,ef[10]);

  float aperture=min(10.,5.*ef[11]+9.*ef[12]+3.*ef[13]);
  if(aperture>0.){
   float z=rangeAt(uv),focus=rangeAt(vec2(.5,.48));
   float blur=smoothstep(.03,.48,abs(z-focus)/max(.001,max(z,focus)));
   vec3 sum=vec3(0.);
   for(int k=0;k<8;k++){
    float a=float(k)*2.4;
    vec2 offset=vec2(cos(a),sin(a))*sqrt((float(k)+1.)*.125);
    sum+=efRead(uv+offset*px*aperture*blur);
   }
   c+=(sum*.125-efRead(uv))*blur*.77;
  }
  c*=exp2(.63*ef[14]);
  if(ef[15]+ef[16]>0.){
   vec2 pixel=uv/px+floor(efTime*21.);
   float fine=efNoise(floor(pixel))-.5,coarse=efNoise(floor(pixel/3.))-.5;
   c+=(fine*.06*ef[15]+coarse*.092*ef[16])*(.2+sqrt(max(0.,dot(c,efLuma))));
  }
  float profileMix=min(1.,.44*ef[17]+.76*ef[18]);
  vec3 profileColor=mix(c,c.gbr,.28)*vec3(1.15,.96,1.09);
  c=mix(c,profileColor*(1.-.4*smoothstep(.19,.71,radius)),profileMix);

  float shutterWidth=min(24.,10.*ef[22]+20.*ef[23]);
  if(shutterWidth>0.){
   vec3 sum=vec3(0.);
   for(int j=0;j<8;j++)sum+=efRead(uv-vec2(px.x*float(j)*shutterWidth/7.,0.));
   c+=(sum*.125-efRead(uv))*.78;
  }
  float band=1.-smoothstep(.045,.18,abs(uv.x-efProgress));
  c=mix(c,vec3(dot(c,efLuma))*vec3(.55,1.18,1.65),band*.57*ef[26]);
  float edge=smoothstep(.11,.68,radius);
  c*=1.-min(.67,(.39*ef[27]+.60*ef[28])*edge+.26*ef[29]*edge*edge);
  c*=1.+vec3(.17,.032,-.20)*ef[30]+vec3(.33,.08,-.36)*ef[31];
  return max(c,vec3(0.));
 }
`
