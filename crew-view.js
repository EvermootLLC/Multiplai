import * as T from './three.module.min.js'
import {posture} from './crew.js?v=ops11'

// One draw call for all crew. Two-bone chains reach the wheel, grips
// and running boards while the hips move through the hatch.
export function crewView(m,scene,cam){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),720)
 mesh.count=0;mesh.frustumCulled=false;scene.add(mesh)
 const root=new T.Object3D(),bone=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0)
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 let index=0
 function paint(c){
  bone.updateMatrix()
  mesh.setMatrixAt(index,bone.matrix.premultiply(root.matrix))
  mesh.setColorAt(index++,color.setHex(c))
 }
 function cube(c,x,y,z,w,h,d,tilt=0){
  bone.position.set(x,y,z);bone.rotation.set(tilt,0,0);bone.scale.set(w,h,d);paint(c)
 }
 function segment(c,a,b,width){
  const dir=b.clone().sub(a)
  bone.position.lerpVectors(a,b,.5);bone.scale.set(width,dir.length()+.025,width)
  bone.quaternion.setFromUnitVectors(up,dir.normalize());paint(c)
 }
 function limb(a,b,pole,len,w,cloth,trim){
  const axis=b.clone().sub(a),d=axis.length();axis.normalize()
  const middle=a.clone().lerp(b,.5)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  middle.addScaledVector(pole,Math.sqrt(Math.max(0,len*len-d*d/4)))
  segment(cloth,a,middle,w);segment(trim,middle,b,w*.88)
 }
 function pose(v,o){
  const [x,y,z,a,sit,walk]=posture(v,o)
  if(Math.hypot(cam.position.x-x,cam.position.z-z)>48)return
  const gun=o.seat===1||v.mount==='Horse',red=v.red
  const cloth=red?0x993930:0x326793,trim=red?0xff6b42:0x52caf6
  const suit=m.id==='western'?0x754325:m.id==='marine'?0x394863:0x515e39
  const skin=gun?0xad7353:0xe0a67b,ink=0x202535
  const kick=gun&&v.flash>0?.074:0
  root.position.set(x,y+.032*Math.abs(walk),z);root.rotation.set(0,-a,0);root.updateMatrix()
  cube(suit,0,.24,kick,.41,.54,.29,-.1*sit)
  cube(cloth,0,.36,.02+kick,.46,.27,.34)
  cube(ink,0,.05,0,.43,.09,.31)
  cube(skin,0,.64,-.04+kick,.276,.285,.258)
  cube(suit,0,.8,-.024+kick,.343,.15,.35)
  cube(trim,0,.747,-.03+kick,.35,.05,.36)
  if(m.id==='western')cube(suit,0,.72,-.04,.52,.045,.52)
  else cube(ink,0,.653,-.17+kick,.28,.09,.05)
  if(gun&&sit>.8){
   cube(ink,0,.39,-.54+kick,.22,.18,.59)
   cube(0x535d64,0,.39,-1.1+kick,.09,.09,.74)
  }
  for(const n of [-1,1]){
   const swing=walk*n,reach=Math.sin(Math.PI*sit)
   const boot=V(n*.143,-.8+.39*sit+.17*Math.max(0,swing)+.26*reach*(n===1?1:0),-.38*sit-.33*swing)
   limb(V(n*.117,0,0),boot,V(0,.25,-1),.421,.167,suit,ink)
   cube(ink,boot.x,boot.y,boot.z-.04,.166,.136,.26)
   const hand=V(n*(.255-.11*sit),-.11+sit*(gun?.5:.42)+.49*reach+(gun?0:n*(v.c.steer||0)*.09*sit)+.11*Math.abs(swing),-.46*sit+.32*swing-.26*reach+kick)
   limb(V(n*.216,.429,kick),hand,V(n,-1,.45),.323,.14,cloth,suit)
   cube(ink,hand.x,hand.y,hand.z,.12,.136,.147)
  }
 }
 return ()=>{
  index=0
  for(const v of m.battle.fleet){
   if(v.actor.down||v.c.q||m.p.unit===v.id&&m.plan.scopeView)continue
   for(const o of v.staff)pose(v,o)
   v.crew.forEach((id,seat)=>{if(id!=null)pose(v,{seat,phase:'ready',t:1})})
  }
  mesh.count=index;mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}

export function portraits(b,renderer){
 const studio=new T.Scene(),sun=new T.DirectionalLight(0xfff2de,2.9)
 studio.background=new T.Color(0x243747)
 sun.position.set(-3,6,-4)
 studio.add(sun,new T.HemisphereLight(0xffffff,0xb0bfd2,2.1))
 renderer.setSize(288,154,false)
 b.photos=b.catalog.map((model,k)=>{
  const copy=model.clone()
  studio.add(copy)
  const h=model.userData.wagon?2.6:[1.68,2.14,3.54,1.8][k],w=h*288/154
  const cam=new T.OrthographicCamera(-w,w,h,-h,.1,60)
  cam.position.set(-11,5.4,-7);cam.lookAt(0,model.userData.wagon?1:k===2?1.2:.87,model.userData.wagon?-1.3:k===2?1:0)
  renderer.render(studio,cam)
  const src=renderer.domElement.toDataURL('image/webp',.9)
  studio.remove(copy)
  return src
 })
 delete b.catalog
}
