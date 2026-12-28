import * as T from './three.module.min.js'

// The sky, the reflection probe and the shadow camera share one sun.
export const key=new T.Vector3(-39,23,-9)
const sat=x=>Math.max(0,Math.min(1,x))
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y)
 let u=x-i,v=y-j
 u*=u*(3-2*u);v*=v*(3-2*v)
 function hash(a,b){
  let k=Math.imul(a,15485863)^Math.imul(b,86028121)
  k=Math.imul(k^(k>>>16),0x45d9f3b)
  return ((k^(k>>>16))>>>0)/4294967296
 }
 return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}

// Linear, unclamped radiance. Bake once. Three's PMREM convolution supplies
// the different specular lobes and diffuse irradiance for standard materials.
export function panorama(){
 const w=1024,h=w/2,data=new Uint16Array(w*h*4),half=T.DataUtils.toHalfFloat
 const light=key.clone().normalize()
 for(let j=0,k=0;j<h;j++){
  const pitch=((j+.5)/h-.5)*Math.PI,y=Math.sin(pitch),r=Math.cos(pitch)
  for(let i=0;i<w;i++){
   const a=((i+.5)/w-.5)*2*Math.PI,x=r*Math.cos(a),z=r*Math.sin(a)
   const cos=Math.max(0,light.x*x+light.y*y+light.z*z)
   const haze=Math.exp(-Math.max(y,0)*14)
   let red=.036+.92*haze,green=.24+.99*haze,blue=.61+.55*haze
   if(y<0){
    const row=noise(i*.085,8)
    const ground=y<-.08-.22*row
    red=ground?.23:.09+row*.21;green=ground?.165:.12+row*.18;blue=ground?.103:.16+row*.18
   }else{
    let cloud=0,scale=1.66/(y+.31)
    for(let b=.55;b>.02;b*=.51,scale*=2.06)cloud+=b*noise(x*scale+21,z*scale)
    const cover=sat((cloud-.555)*6)*sat(y*11)
    red+=(1.04+cloud*.4-red)*cover;green+=(1.04+cloud*.35-green)*cover;blue+=(1.04+cloud*.3-blue)*cover
    const glow=.65*cos**7+3*cos**80+240*cos**7500
    red+=glow;green+=glow*.72;blue+=glow*.38
   }
   data[k++]=half(red);data[k++]=half(green);data[k++]=half(blue);data[k++]=half(1)
  }
 }
 const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
 t.mapping=T.EquirectangularReflectionMapping
 t.magFilter=t.minFilter=T.LinearFilter;t.colorSpace=T.LinearSRGBColorSpace;t.needsUpdate=true
 return t
}

function finishMap(kind){
 const n=256,size=n*n,heights=new Float32Array(size),rgb=new Uint8Array(size*4)
 const normals=new Uint8Array(size*4),rough=new Uint8Array(size*4)
 const paving=kind==='pavers',field=kind==='field',water=kind==='sea'
 let seed=173
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<size;i++){
  const x=i%256,y=i>>8,u=(x+32*(y>>6))%64,v=y%64
  const coarse=noise(x/12,y/12),fine=rand(),fleck=rand()
  const edge=Math.min(u,63-u,v,63-v)+.9*fine
  const rim=paving?sat((edge-.25)/2.6):1
  const block=noise(Math.floor((x+32*(y>>6))/64)%4,y>>6)
  const albedo=paving?(.65+.21*block+.08*coarse+.06*fine)*(.54+.46*rim):
   field?.71+.15*coarse+.13*fine:1
  heights[i]=water?Math.sin(.32*y+3*Math.sin(x*Math.PI/64))+.6*coarse:
   (paving?rim*1.35:0)+fine*.14+coarse*.25+(fleck>.987?.2:0)
  rgb.set([255*albedo,255*albedo,255*albedo,255],i*4)
  rough.set([255,Math.floor(255*(paving?.92-.4*rim+.17*coarse+.1*fine:.72+.17*coarse+.11*fine)),255,255],i*4)
 }
 const at=(x,y)=>heights[(x&255)+(y&255)*256]
 const normal=new T.Vector3()
 for(let i=0;i<size;i++){
  const x=i%256,y=i>>8
  normal.set(at(x-1,y)-at(x+1,y),at(x,y-1)-at(x,y+1),1).normalize()
  normals.set([128+127*normal.x,128+127*normal.y,128+127*normal.z,255],i*4)
 }
 function map(bytes){
  const t=new T.DataTexture(bytes,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.anisotropy=paving?2:1
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
  if(water)t.repeat.set(35,35)
  return t
 }
 return {normalMap:map(normals),roughnessMap:map(rough),map:paving||field?map(rgb):null}
}

// Some of the merged block meshes only carry positions and vertex colours.
// Project each flat face in local space so moving objects keep their grain.
function project(g){
 const {position:p,normal:n,uv}=g.attributes
 if(uv||!p||!n)return
 const a=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){
  const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i))
  a[i*2]=x>y&&x>z?p.getZ(i):p.getX(i)
  a[i*2+1]=y>x&&y>z?p.getZ(i):p.getY(i)
 }
 g.setAttribute('uv',new T.BufferAttribute(a,2))
}

export function lighting(world,sky){
 const done=new WeakSet(),cache=new WeakMap(),maps=new Map()
 function surface(src,kind){
  if(!src.isMeshLambertMaterial&&!src.isMeshStandardMaterial)return src
  let variants=cache.get(src)
  if(!variants){variants=new Map();cache.set(src,variants)}
  if(variants.has(kind))return variants.get(kind)
  const grain=['sea','pavers','field'].includes(kind)?kind:'grain'
  if(!maps.has(grain))maps.set(grain,finishMap(grain))
  const detail=maps.get(grain)
  const m=src.isMeshStandardMaterial?src.clone():new T.MeshStandardMaterial({
   color:src.color,vertexColors:src.vertexColors,side:src.side,flatShading:src.flatShading,
   transparent:src.transparent,opacity:src.opacity,depthWrite:src.depthWrite,
   roughness:kind==='bot'?.29:kind==='pavers'?.78:kind==='sea'?.19:.88,
   metalness:kind==='bot'?.32:kind==='pavers'?.055:0
  })
  if(src.userData.roadPaint)m.onBeforeCompile=src.onBeforeCompile
  m.map=detail.map||src.map
  m.roughnessMap=src.roughnessMap||detail.roughnessMap
  m.normalMap=src.normalMap||detail.normalMap
  if(kind==="field")m.color.setRGB(.72,.88,.84)
  m.normalScale.setScalar(kind==='pavers'?.9:kind==='field'?.82:kind==='sea'?.46:.22)
  if(kind==='sea')m.color.setHex(0x0c5c72)
  if(kind==='bot'){
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     vec3 dye=diffuseColor.rgb;
     if ((dye.g>.95 && dye.b>.8) || (dye.r>.97 && dye.g>.79 && dye.b<.33))
       totalEmissiveRadiance+=dye*dye*vec3(.95,1.,1.)*2.7;
     if (dye.r<.006 && dye.g<.02){roughnessFactor=.125;metalnessFactor=.62;}
    `)
   }
  }
  variants.set(kind,m)
  return m
 }
 const hemi=world.children.find(o=>o.isHemisphereLight)
 if(hemi){hemi.color.setHex(0xbed8ff);hemi.groundColor.setHex(0xffb780);hemi.intensity=.28}
 world.fog=new T.FogExp2(0x9ac7ed,.0058)
 const indoors=new WeakMap()
 return (scene,focus)=>{
  if(indoors.has(scene)&&focus){
   const lamp=indoors.get(scene)
   lamp.target.position.set(Math.round(focus.x),0,Math.round(focus.z))
   lamp.position.copy(lamp.target.position).add(lamp.userData.offset)
  }
  if(!done.has(scene)){
   scene.environment=sky;scene.environmentIntensity=scene===world?.72:.43
   if(scene!==world){
    const lamp=scene.children.find(o=>o.isDirectionalLight)
    if(lamp&&!lamp.castShadow){
     lamp.castShadow=true
     lamp.userData.offset=lamp.position.clone().normalize().multiplyScalar(28)
     lamp.intensity=2.4
     lamp.shadow.mapSize.set(768,768)
     Object.assign(lamp.shadow.camera,{near:.5,far:65,left:-14,right:14,top:14,bottom:-14})
     lamp.shadow.camera.updateProjectionMatrix()
     lamp.shadow.bias=-.00045;lamp.shadow.normalBias=.026
     scene.add(lamp.target)
     indoors.set(scene,lamp)
    }
   }
   done.add(scene)
  }
  scene.traverseVisible(o=>{
   if(!o.isMesh||done.has(o))return
   done.add(o)
   const a=Array.isArray(o.material)?o.material:[o.material]
   if(!a.some(m=>m.isMeshLambertMaterial||m.isMeshStandardMaterial))return
   if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals()
   project(o.geometry)
   const land=o.userData.terrain
   const kind=o.name==='Pip'||o.name==='Bolt'?'bot':o.userData.sea?'sea':'solid'
   o.material=Array.isArray(o.material)?a.map((m,i)=>surface(m,land?(i?'pavers':'field'):kind)):surface(a[0],kind)
   if(o.userData.inlay&&!Array.isArray(o.material))Object.assign(o.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
   o.receiveShadow=true
   if(!land&&kind!=='sea'&&!o.userData.horizon&&!a[0].transparent&&
    (o.isInstancedMesh||o.scale.y>.08)&&!o.userData.inlay)o.castShadow=true
  })
 }
}
