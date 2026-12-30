import {blockShape} from './quay-art.js?v=freight1'

// Tiny Town's game meshes, mixers, inventory and collision objects stay private.
// Each overlapping cue owns its own set of materials, on shared immutable stamps.
const spriteId=id=>id===5||(id>=121&&id<=125)
const relayId=id=>(id>=41&&id<=48)||[56,67,68,73,74].includes(id)
const worldId=id=>[65,70,71,72].includes(id)
const actorId=id=>(id>=1&&id<=4)||[38,48,49,50,51,52,53,54,55,56,57,58,66,112,114,115,116,117,119,126].includes(id)||
 (id>=75&&id<=79)||(id>=129&&id<=133)||(id>=149&&id<=166)
export const needsFeelRig=ids=>ids.some(id=>actorId(id)||spriteId(id)||relayId(id)||worldId(id)||id===127||id===128)
const navy=0x123349,sea=0x138780,mint=0x82f5d1,white=0xfff6d9,sky=0x81dcff
const amber=0xffbf42,copper=0xcd6922,clay=0xff8057

function kindFor(name){
 if(/^(pay|wage|reward|goal|levelUp|finish|star|contract|property|shop|application)/.test(name))return 'coin'
 if(/^(vehicle|drive|ride|drift|brake|board|convoy|transfer|traffic|topSpeed|rollover|recovery|transit)/.test(name))return 'wheel'
 if(/^(building|build|foundation|district|enter|floor|door|site|stairs|elevator|crew|use|indoor)/.test(name))return 'home'
 if(/^(grab|throw|place|handoff|helper|supply|props|scrap|rotate|adjust|oven|work|shift|step)/.test(name))return 'parcel'
 if(/^(guide|follow|recruit|dismiss|staff|formation|walker)/.test(name))return 'helper'
 return 'compass'
}

// Bake the same chamfered blocks as the town guides into a single colored mesh.
function stamp(T,kind){
 const xyz=[],rgb=[],color=new T.Color(),v=new T.Vector3()
 const source=blockShape().getAttribute('position')
 function block(hex,x,y,z,w,h,d,a=0){
  color.setHex(hex)
  const c=Math.cos(a),s=Math.sin(a)
  for(let j=0;j<source.count;j++){
   v.fromBufferAttribute(source,j)
   xyz.push(x+c*v.x*w-s*v.y*h,y+s*v.x*w+c*v.y*h,z+v.z*d)
   rgb.push(color.r,color.g,color.b)
  }
 }
 function rim(hex,r,w,d,z){
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   block(hex,r*Math.sin(a),r*Math.cos(a),z,r*.6,w,d,-a)
  }
 }
 if(kind==='coin'){
  rim(copper,.215,.07,.087,0)
  rim(amber,.21,.066,.065,.039)
  block(amber,0,0,0,.35,.35,.065)
  block(amber,0,0,0,.35,.35,.065,Math.PI/4)
  block(copper,0,0,.042,.195,.195,.025,Math.PI/4)
  block(white,0,.015,.058,.13,.13,.025,Math.PI/4)
 }else if(kind==='wheel'){
  rim(navy,.197,.104,.14,0)
  rim(sky,.152,.041,.039,.067)
  for(let j=0;j<3;j++)block(white,0,0,.01,.29,.043,.054,j*Math.PI/3)
  block(amber,0,0,.046,.12,.12,.082,Math.PI/4)
 }else if(kind==='home'){
  block(white,0,-.054,0,.37,.287,.24)
  block(sea,0,-.116,.124,.11,.156,.028)
  block(amber,.11,-.065,.126,.065,.072,.022)
  block(clay,0,.08,0,.265,.265,.23,Math.PI/4)
  for(const k of [-1,1])block(navy,k*.11,.14,0,.33,.069,.31,-k*Math.PI/4)
  block(mint,0,-.211,0,.43,.058,.30)
 }else if(kind==='helper'){
  block(sea,0,0,0,.46,.36,.28)
  block(navy,0,0,.133,.39,.26,.056)
  for(const k of [-1,1])block(mint,.09*k,.013,.167,.059,.109,.035)
  block(amber,0,.18,0,.24,.075,.18)
  block(white,0,-.065,.167,.062,.017,.018)
  block(clay,0,-.17,.025,.38,.062,.31)
 }else if(kind==='parcel'){
  block(copper,0,0,0,.42,.36,.34)
  block(amber,0,.127,0,.444,.12,.365)
  block(white,0,0,0,.078,.38,.38)
  block(sea,.11,-.04,.175,.102,.067,.02,.09)
 }else{
  block(navy,0,0,0,.356,.356,.12,Math.PI/4)
  block(mint,0,0,.063,.292,.292,.048,Math.PI/4)
  for(const k of [-1,1])block(sea,k*.054,.032,.1,.185,.065,.053,-k*Math.PI/4)
  block(white,0,-.062,.1,.062,.062,.045,Math.PI/4)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.computeVertexNormals()
 return geo
}

// A real RGBA atlas for the sprite player. The 16 frames turn a diamond into
// a four-point spark. A separate green check is used on sprite swaps.
function badgeMap(T,kind){
 const cells=kind==='atlas'?4:1,n=32,size=n*cells
 const data=new Uint8Array(size*size*4)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x%n+.5)/16-1,v=(y%n+.5)/16-1
  const phase=((cells-1-Math.floor(y/n))*cells+Math.floor(x/n))*Math.PI/8
  const a=Math.atan2(v,u)-phase*.5,r=Math.hypot(u,v)
  const d=kind==='check'?Math.abs(v-(u<-.15?-u-.52:u-.22)):r-(.53+.24*Math.cos(4*a))
  const lit=kind==='check'?d<.16&&Math.abs(u)<.74:d<0
  const outer=kind==='check'?r<.88:r<.89
  const c=lit?[255,248,204]:outer?(kind==='check'?[30,172,151]:[244,147,39]):[0,0,0]
  data.set([...c,outer||lit?255:0],4*(x+size*y))
 }
 const tex=new T.DataTexture(data,size,size)
 tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

function poses(T){
 const times=[0,.25,.5,.75,1]
 return [[0,.24,0,-.24,0],[0,-.33,.12,.41,0],[0,.46,-.2,.12,0]].map((angles,index)=>{
  const rot=angles.flatMap(a=>[0,0,Math.sin(a/2),Math.cos(a/2)])
  const size=times.flatMap(t=>{
   const squeeze=1+(.08+.05*index)*Math.sin(2*Math.PI*t)
   return [1/Math.sqrt(squeeze),squeeze,1/Math.sqrt(squeeze)]
  })
  return new T.AnimationClip(['stride','spring','salute'][index],1,[
   new T.QuaternionKeyframeTrack('.quaternion',times,rot),
   new T.VectorKeyframeTrack('.scale',times,size)
  ])
 })
}

export function createFeelRig(T){
 const resources=new Set(),geometry=new Map(),textures=new Map(),live=new Set(),idle=[]
 const actions=poses(T)
 let disposed=false
 function own(value){resources.add(value);return value}
 function geo(key){
  if(!geometry.has(key))geometry.set(key,own(key==='chip'?new T.OctahedronGeometry(1):stamp(T,key)))
  return geometry.get(key)
 }
 function texture(key){
  if(!textures.has(key))textures.set(key,own(badgeMap(T,key)))
  return textures.get(key)
 }
 function materials(){
  const material=own(new T.MeshStandardMaterial({vertexColors:true,roughness:.54,emissive:0x171207}))
  const alternateMaterial=own(new T.MeshStandardMaterial({color:sky,metalness:.4,roughness:.26,emissive:0x064051}))
  const accents=[mint,amber,white].map(color=>own(new T.MeshBasicMaterial({color})))
  return {material,alternateMaterial,accents}
 }
 function acquire(name,data,ids){
  if(disposed)throw Error('EverFeel rig disposed')
  const set=idle.pop()||materials()
  const root=new T.Group()
  root.name='EverFeel '+name
  const anchor=new T.Vector3(data.x,data.y,data.z)
  root.position.copy(anchor)
  const context={position:anchor.clone(),actions,alternateMaterial:set.alternateMaterial}
  const target=context.target=new T.Mesh(geo(kindFor(name.replace(/^quay\./,''))),set.material)
  target.name='Badge'
  if(ids.some(actorId))root.add(target)
  function chip(i,x,y,z,size){
   const mesh=new T.Mesh(geo('chip'),set.accents[i%3])
   mesh.position.set(x,y,z);mesh.scale.setScalar(size)
   root.add(mesh)
   return mesh
  }
  if(ids.some(spriteId)){
   set.sprite??=own(new T.SpriteMaterial({map:texture('spark'),transparent:true,depthWrite:false}))
   const sprite=context.sprite=new T.Sprite(set.sprite)
   context.atlas=texture('atlas');context.alternateMap=texture('check')
   sprite.scale.setScalar(.54)
   if(target.parent)sprite.position.set(.23,.19,.16)
   root.add(sprite)
  }
  if(ids.some(relayId)){
   context.targets=[0,1,2].map(i=>chip(i,(i-1)*.2,target.parent ? .33 : 0,.02,.09))
   context.receivers=set.accents.map((mat,i)=>({phase,amount})=>{
    mat.color.setHex([mint,amber,white][i]).multiplyScalar(phase==='end'?1:1+1.6*amount)
   })
  }
  if(ids.includes(49)||ids.includes(50))context.probe=chip(1,-.5,0,0,.078)
  if(ids.includes(75)||ids.includes(76)){
   context.bodies=Array.from({length:7},(_,i)=>{
    const a=i*2*Math.PI/7
    return chip(i,.2*Math.cos(a),.2*Math.sin(a),.06*Math.cos(3*a),.056)
   })
  }
  if(ids.includes(127)||ids.includes(128)){
   const layer=context.layer=new T.Group()
   root.add(layer)
   for(const k of [-1,0,1]){
    const house=new T.Mesh(geo('home'),set.material)
    house.position.set(.32*k,0,-.14*Math.abs(k))
    house.scale.setScalar(k ? .57 : .81)
    layer.add(house)
   }
  }
  if(ids.includes(151)||ids.includes(152))context.destination=chip(0,.41,.21,.16,.067)
  if(ids.includes(163))context.carrier=chip(1,.3,.08,0,.095)
  const clock=ids.some(i=>[38,52,149,150].includes(i)),trail=ids.includes(126),flat=ids.includes(50)
  const handle={root,context,update,release}
  live.add(handle)
  function update(t,reduce=false,cam){
   if(!live.has(handle))return
   const v=Math.min(1,Math.max(0,t))
   const angle=cam?Math.atan2(cam.position.x-anchor.x,cam.position.z-anchor.z):0
   root.rotation.y=angle
   const lateral=data.preview?0:.73
   root.position.set(anchor.x+Math.cos(angle)*lateral,anchor.y+(data.preview?0:1.44),anchor.z-Math.sin(angle)*lateral)
   const size=data.preview?1:Math.min(1.45,Math.max(.72,(cam?.position.distanceTo(root.position)??6)*.16))
   const fade=reduce?1:Math.max(.01,Math.min(1,v*8,(1-v)*6))
   root.scale.setScalar(size*fade)
   if(context.probe){
    // Planar gates ignore world Z. Keep their crossing on the world X axis
    // even while the camera rotates around the player.
    const x=reduce?0:1.38*(v-.5)
    context.probe.position.set(flat?x*Math.cos(angle):x,0,flat?x*Math.sin(angle):0)
   }
   if(clock&&!reduce)target.rotation.y=2*Math.PI*v
   if(trail&&!reduce)target.position.set(1.1*(v-.5),.35*Math.sin(Math.PI*v),0)
   if(context.carrier&&!reduce)context.carrier.position.set(.36*Math.cos(3*v),.25*v,.32*Math.sin(3*v))
   root.updateMatrixWorld(true)
  }
  function release(){
   if(!live.delete(handle))return
   root.removeFromParent()
   set.accents.forEach((mat,i)=>mat.color.setHex([mint,amber,white][i]))
   // Keep a small hot pool. A burst above the steady-state limit can drain.
   if(idle.length<6)idle.push(set)
   else for(const obj of [set.material,set.alternateMaterial,...set.accents,set.sprite]){
    if(obj&&resources.delete(obj))obj.dispose()
   }
  }
  update(0)
  return handle
 }
 function clear(){for(const handle of live)handle.release()}
 function dispose(){
  if(disposed)return
  clear()
  for(const obj of resources)obj.dispose()
  idle.length=0
  resources.clear();geometry.clear();textures.clear();disposed=true
 }
 return {acquire,clear,dispose}
}
