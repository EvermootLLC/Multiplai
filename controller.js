import * as T from './three.module.min.js'
import {ground} from './chassis.js?v=trades1'

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const ease=(from,to,rate,h)=>from+(to-from)*(1-Math.exp(-rate*h))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

// Sweep the camera from the character to the desired lens position.
// Expanding the obstacles also keeps the near plane out of walls.
export function clearance(origin,delta,blocks,cars,seat){
 let limit=1
 function test(x,y,z,w,h,d,angle=0){
  let lo=0,hi=limit
  function slab(rel,dir,r){
   if(Math.abs(dir)<1e-7)return Math.abs(rel)<=r
   const a=(-r-rel)/dir,b=(r-rel)/dir
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
   return lo<=hi
  }
  const cos=Math.cos(angle),sin=Math.sin(angle),rx=origin.x-x,rz=origin.z-z
  if(slab(rx*cos+rz*sin,delta.x*cos+delta.z*sin,w+.21)&&
     slab(rz*cos-rx*sin,delta.z*cos-delta.x*sin,d+.21)&&
     slab(origin.y-y,delta.y,h+.21)&&hi>0&&lo>0)limit=lo
 }
 for(const [kind,x,z,w,d,h] of blocks){
  test(x,h/2,z,w/2,h/2,d/2)
  if(kind==='tree')test(x+.17,3.61,z,1.61,1.65,1.35)
 }
 cars.forEach((c,i)=>{
  if(i===seat)return
  test(c.x,c.y+c.pivot,c.z,1,c.pivot,2,c.a)
 })
 return limit
}

export function controller(canvas,cam,plan,tap,notify){
 const pointers=new Map(),target=new T.Vector3(),anchor=new T.Vector3(),delta=new T.Vector3()
 let yaw=0,pitch=.32,zoom=5.05,side=1,offset=0,range=0,fraction=1
 let vehicle=false,mix=0,ready=false,aim=false,lastTap=-Infinity
 const locked=()=>document.pointerLockElement===canvas
 function lock(){
  if(locked()){document.exitPointerLock();return}
  const fallback=()=>notify('Mouse lock unavailable. Drag to look around.')
  try{
   if(!canvas.requestPointerLock)return fallback()
   canvas.requestPointerLock()?.catch(fallback)
  }catch{fallback()}
 }
 document.addEventListener('pointerlockerror',()=>notify('Mouse lock unavailable. Drag to look around.'))
 document.addEventListener('pointerlockchange',()=>{
  document.body.classList.toggle('captured',locked())
  pointers.clear();aim=false
 })
 function turn(x,y,touch){
  if(vehicle)return
  const gain=(touch?.0065:locked()?.0026:.005)*(aim?.58:1)
  yaw=wrap(yaw+x*gain)
  pitch=clamp(pitch+y*gain,-.10,1.14)
 }
 function scale(factor){if(!vehicle)zoom=clamp(zoom*factor,2.55,9)}
 function reset(){zoom=5.05;pitch=.32;side=1}
 function swap(){side=-side}
 function cancel(){
  pointers.clear();aim=false;lastTap=-Infinity
  if(locked())document.exitPointerLock()
 }
 function span(){
  const [a,b]=pointers.values()
  return Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey||vehicle)return
  e.preventDefault();scale(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.0014,-.5,.5)))
 },{passive:false})
 canvas.onpointerdown=e=>{
  if(e.button===2)aim=true
  if(locked()){if(e.button===0)tap(innerWidth/2,innerHeight/2);return}
  if(pointers.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0,click:e.button===0})
  if(pointers.size>1)for(const p of pointers.values())p.click=false
 }
 canvas.onpointermove=e=>{
  if(locked()){turn(e.movementX,e.movementY,false);return}
  const p=pointers.get(e.pointerId)
  if(!p)return
  const pinch=pointers.size===2?span():0
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY;p.travel+=Math.hypot(dx,dy)
  if(pinch)scale(pinch/span())
  else if(p.travel>3)turn(dx,dy,e.pointerType==='touch')
 }
 canvas.onpointerup=e=>{
  aim=false
  const p=pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if(!p?.click||p.travel>8)return
  if(tap(p.x,p.y))return
  if(e.pointerType==='touch'){
   if(e.timeStamp-lastTap<320){reset();lastTap=-Infinity}
   else lastTap=e.timeStamp
  }
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);aim=false}
 function update(h,focus,seat,cars,fall){
  const car=cars[seat],portrait=cam.aspect<.8
  vehicle=!!car
  if(car){
   yaw=ready?wrap(yaw+wrap(car.a-yaw)*(1-Math.exp(-13*h))):car.a
   aim=false
  }
  if(plan.interior){
   const tilt=clamp(.97+(pitch-.32)*.45,.78,1.28)
   const radius=clamp(zoom*1.62,5.6,13)+(portrait?2.65:0)
   anchor.copy(focus);anchor.y+=.8
   if(!ready||target.distanceToSquared(anchor)>16)target.copy(anchor)
   else target.lerp(anchor,1-Math.exp(-19*h))
   ready=true;range=radius;fraction=1
   cam.position.copy(target).add(delta.set(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(radius))
   cam.rotation.set(-tilt,-yaw,0,'YXZ')
   return yaw
  }
  mix=ready?ease(mix,vehicle?1:0,10,h):Number(vehicle)
  const distance=(aim?zoom*.72:zoom)+(portrait?3.85:0)
  const ideal=distance+( (portrait?12:10.4)-distance)*mix
  const shoulder=(portrait?.12:.51)*side*(1-mix)
  offset=ready?ease(offset,shoulder,14,h):shoulder
  range=ready?ease(range,ideal,13,h):ideal
  const tilt=pitch+(.42-pitch)*mix
  anchor.copy(focus);anchor.y+=fall?1.08:1.65+.22*mix
  if(!ready||target.distanceToSquared(anchor)>25)target.copy(anchor)
  else target.lerp(anchor,1-Math.exp(-(vehicle?24:28)*h))
  ready=true
  const sin=Math.sin(yaw),cos=Math.cos(yaw),flat=range*Math.cos(tilt)
  delta.set(-flat*sin+offset*cos,range*Math.sin(tilt),flat*cos+offset*sin)
  const safe=clearance(target,delta,plan.interior?.blocks??plan.blocks,plan.interior?[]:cars,seat)
  fraction=Math.min(safe,ease(fraction,safe,8,h))
  cam.position.copy(target).addScaledVector(delta,fraction)
  cam.position.y=Math.max(ground(cam.position.x,cam.position.z)+.28,cam.position.y)
  // This exact horizontal heading is also sent to the authoritative simulation.
  cam.rotation.set(-tilt,-yaw,0,'YXZ')
  return yaw
 }
 return {update,cancel,lock,locked,swap,reset,center(a){reset();yaw=a;ready=false},get close(){return range*fraction<.88}}
}
