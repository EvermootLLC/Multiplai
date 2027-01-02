import {express} from './express-view.js?v=ops12'
import {livery} from './livery.js?v=ops11'
import * as T from './three.module.min.js'
export function frontline(m,scene,ring){
 const space=m.id==='marine',west=m.id==='western'
 const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,12)
 const ink=0x212636,iron=0x677284,wood=0x905339,brass=0xeeb356
 function part(root,color,x,y,z,w,h,d,round=false){
  const g=new T.Mesh(round?cylinder:box,new T.MeshLambertMaterial({color}))
  g.position.set(x,y,z);g.scale.set(w,h,d);root.add(g)
  return g
 }
 const posts=m.battle.flags.map(f=>{
  const area=ring(f.x,f.z,8,0xffffff,.24,.092)
  part(scene,iron,f.x+2,3,f.z,.1,6,.1)
  const flag=part(scene,0xffffff,f.x+3.1,5.3,f.z,2.2,1.18,.11)
  const stripe=part(scene,ink,f.x+2.22,5.3,f.z,.14,1.18,.13)
  return ()=>{const c=f.hot?0xffaf26:f.owner===1?0x30bbff:f.owner===-1?0xff493f:0xfaf2d3
   flag.material.color.setHex(c);area.material.color.setHex(c)
   stripe.position.y=flag.position.y=3.1+Math.abs(f.meter)*.022}
 })
 // Game export contains only quantized triangle positions and palette samples.
 const cache=new Map(),art=m.battle.art
 function geometry(model,label){
  const key=model+label
  if(cache.has(key))return cache.get(key)
  const bytes=Uint8Array.from(atob(art[model][label]),c=>c.charCodeAt(0))
  const data=new DataView(bytes.buffer),n=bytes.length/21
  const pos=new Float32Array(n*9),color=new Float32Array(n*9),c=new T.Color()
  for(let i=0;i<n;i++){
   const k=i*21
   c.setRGB(bytes[k+18]/255,bytes[k+19]/255,bytes[k+20]/255,T.SRGBColorSpace)
   for(let j=0;j<9;j++)pos[9*i+j]=data.getInt16(k+2*j,true)/1000
   for(let j=0;j<3;j++)c.toArray(color,9*i+3*j)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('color',new T.BufferAttribute(color,3))
  g.computeVertexNormals();g.computeBoundingBox()
  const center=g.boundingBox.getCenter(new T.Vector3())
  if(label==='hull'||label==='turret')center.set(0,0,0)
  g.translate(-center.x,-center.y,-center.z)
  cache.set(key,{g,center});return {g,center}
 }
 m.battle.catalog=[]
 const rigs=m.battle.fleet.map(v=>{
  const {kind,red}=v,air=kind===2,tank=kind===1
  const model=(space?['buggy','hover','heli','apc']:['jeep','tank','heli','apc'])[kind]
  const root=new T.Group(),turret=new T.Group(),paint=red?0xe64035:0x249dfa
  scene.add(root);root.add(turret)
  if(west){
   root.userData.wagon=!!kind
   const pose=livery(root,!!kind,red)
   if(!red)m.battle.catalog.push(root)
   return ()=>{
    const c=v.c
    root.visible=!v.actor.down&&!(m.p.unit===v.id&&m.plan.scopeView)
    root.position.set(c.x,c.y,c.z)
    if(c.q){root.quaternion.fromArray(c.q);root.position.y+=c.pivot;root.translateY(-c.pivot)}
    else root.rotation.set(c.pitch||0,-c.a,c.roll||0,'YXZ')
    pose(v.rot,v.speed,c.a-v.turret,v.flash>0)
   }
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,color:space?0xbedbff:0xffffff})
  const wheels=[],rotors=[]
  for(const label in art[model]){
   const {g,center}=geometry(model,label)
   const node=new T.Mesh(g,mat)
   node.position.copy(center)
   ;(label==='turret'?turret:root).add(node)
   if(label.length===2)wheels.push({node,center})
   if(['tail','rotor'].includes(label))rotors.push({node,label})
  }
  const top=[1.53,space?1.52:1.62,1.85,1.85][kind]
  if(!tank){
   turret.position.y=air?.38:top
   part(turret,paint,0,.06,0,.73,.34,.73,true)
   part(turret,ink,0,.1,-.81,.14,.15,1.43)
   part(turret,iron,0,.1,-1.42,.24,.23,.36)
  }
  for(const n of [-1,1]){
   if(space&&air)part(root,iron,n*1.41,1.1,0,.58,.49,3.1)
   part(root,paint,n*(air?.61:.68),top*.74,air?.1:1.05,.14,.32,air?2:1.28)
   if(space)part(root,red?0xff7255:0x65fcff,n*.78,top*.53,.22,.24,.14,2.62)
  }
  if(!air){part(root,ink,.39,top+.1,.74,.043,.88,.043);part(root,paint,.54,top+.43,.74,.32,.21,.05)}
  const flash=part(turret,0xffd165,0,tank?1.1:.12,tank?(space?-2.33:-3.77):-1.83,.34,.34,.6)
  flash.visible=false
  if(!red)m.battle.catalog.push(root)
  return ()=>{
   const c=v.c
   root.visible=!v.actor.down&&!v.actor.onFinch&&!(m.p.unit===v.id&&m.plan.scopeView)
   if(!root.visible)return
   root.position.set(c.x,c.y,c.z)
   if(c.q){
    root.quaternion.fromArray(c.q)
    const pivot=c.pivot??.86
    root.position.y+=pivot;root.translateY(-pivot)
   }else root.rotation.set(c.pitch||0,-c.a,c.roll||0,'YXZ')
   turret.rotation.y=c.a-v.turret
   for(const {node,center} of wheels){
    const front=center.z<0,i=(front?0:2)+(center.x>0?1:0)
    node.position.y=center.y+(c.wheels?.[i]||0)
    node.rotation.set(-v.rot,front?-(c.steer||0)*.49:0,0,'YXZ')
   }
   for(const {node,label} of rotors)node.rotation[label==='tail'?'x':'y']=v.rot
   flash.visible=v.flash>0
  }
 })
 const train=m.battle.rail&&express(m.battle.rail,scene)
 return ()=>{train?.();for(const update of posts)update();for(const update of rigs)update()}
}
