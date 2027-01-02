import * as T from './three.module.min.js'
import {prefs} from './quay-shell.js?v=ops12'
import {ground} from './chassis.js?v=ops10'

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
 // Reject distant blocks before rotating the ray or running any slab tests.
 // Query the current list each frame so newly placed buildings block the lens.
 const minX=origin.x+Math.min(0,delta.x)-.21,maxX=origin.x+Math.max(0,delta.x)+.21
 const minZ=origin.z+Math.min(0,delta.z)-.21,maxZ=origin.z+Math.max(0,delta.z)+.21
 for(const block of blocks){
  const kind=block[0],x=block[1],z=block[2],w=block[3],d=block[4],h=block[5]
  const rx=kind==='tree'?Math.max(w/2,1.78):w/2,rz=kind==='tree'?Math.max(d/2,1.35):d/2
  if(kind==='estate'&&block.length>=10){
   const [dx,dz,nx,nz]=block.slice(6)
   const base=ground(x,z)
   test(dx+nx,base+3.14,dz+nz,nx?1:2.59,.54,nx?2.59:1)
   test(x+nx*.525,base+h/2,z+nz*.525,rx+Math.abs(nx)*.525,h/2,rz+Math.abs(nz)*.525)
   continue
  }
  const front=kind==='estate'?1.05:0
  if(x+rx<minX||x-rx>maxX||z+rz<minZ||z-rz-2*front>maxZ)continue
  if(front&&Number.isFinite(block[6]))test(block[6],3.14,z-rz-1,2.59,.54,1)
  // Entrance trim extends past the collision footprint on the street side.
  // A focus already in the trim margin must still be able to look away.
  if(front&&delta.z>0&&origin.z<=z-rz&&origin.z>=z-rz-front-.21&&
     Math.abs(origin.x-x)<=rx+.21&&origin.y<h+.21)return 0
  test(x,h/2,z-front/2,w/2,h/2,(d+front)/2)
  if(kind==='tree')test(x+.17,3.61,z,1.61,1.65,1.35)
 }
 cars.forEach((c,i)=>{
  if(i===seat)return
  test(c.x,c.y+c.pivot,c.z,1,c.pivot,2,c.a)
 })
 return limit
}

export function controller(canvas,cam,plan,tap,notify,context){
 const pointers=new Map(),target=new T.Vector3(),anchor=new T.Vector3(),delta=new T.Vector3()
 let yaw=0,pitch=.32,zoom=5.05,side=1,offset=0,range=0,fraction=1
 let sightTarget=null,lookVersion=0
 let horizon=0,combat=false,precision=false,kick=0
 let vehicle=false,mix=0,ready=false,aim=false,lastTap=null
 let orbit=0,lift=0,hold=0
 let ring=null,turnAway=false,sideView=0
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
  pointers.clear();aim=false;lastTap=null
 })
 function turn(x,y,touch){
  if(x||y)lookVersion++
  const gain=(plan.lab?prefs.look/100:1)*(touch?.0065:locked()?.0026:.005)*((combat?precision:aim)?.58:1)
  const vertical=y*gain*(plan.lab&&prefs.invert?-1:1)
  if(vehicle){
   orbit=wrap(orbit+x*gain)
   lift=clamp(lift+vertical,-.36,.74)
   hold=locked()?.85:.35
   return
  }
  yaw=wrap(yaw+x*gain)
  pitch=clamp(pitch+vertical,plan.lab?-.92:-.10,1.14)
 }
 function scale(factor){if(!vehicle)zoom=clamp(zoom*factor,2.55,9)}
 function setZoom(){zoom=5.05*(plan.lab?prefs.zoom/100:1)}
 function reset(){setZoom();pitch=.32;side=1;orbit=lift=hold=0}
 function swap(){side=-side}
 function cancel(){
  pointers.clear();aim=false;lastTap=null;hold=0
  if(locked())document.exitPointerLock()
 }
 function span(){
  const [a,b]=pointers.values()
  return Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('wheel',e=>{
  if(ring)turnAway=true
  if(e.ctrlKey||vehicle)return
  e.preventDefault();scale(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.0014,-.5,.5)))
 },{passive:false})
 canvas.onpointerdown=e=>{
  if(ring)turnAway=true
  if(e.button===2&&context&&locked()){cancel();context(innerWidth/2,innerHeight/2);return}
  if(e.button===2&&!context)aim=true
  if(locked()){if(e.button===0)tap(innerWidth/2,innerHeight/2,true);return}
  if(pointers.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,drag:false,click:e.button===0,menu:e.button===2,since:e.timeStamp})
  if(pointers.size>1){
   lastTap=null
   for(const p of pointers.values())p.menu=p.click=false
  }
 }
 const moved=(p,e)=>Math.hypot(e.clientX-p.startX,e.clientY-p.startY)>(e.pointerType==='touch'?8:3)
 canvas.onpointermove=e=>{
  if(locked()){turn(e.movementX,e.movementY,false);return}
  const p=pointers.get(e.pointerId)
  if(!p)return
  const pinch=pointers.size===2?span():0
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY
  if(pinch)scale(pinch/span())
  else if(p.drag||moved(p,e)){
   p.drag=true;lastTap=null;if(p.menu)aim=true
   turn(dx,dy,e.pointerType==='touch')
  }
 }
 canvas.onpointerup=e=>{
  aim=false
  const p=pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if(pointers.size===1){
   const other=pointers.values().next().value
   other.startX=other.x;other.startY=other.y;other.drag=false
  }
  if(context&&p&&!p.drag&&!moved(p,e)&&(p.menu||p.click&&e.pointerType==='touch'&&e.timeStamp-p.since>=480)){
   lastTap=null;context(e.clientX,e.clientY);return
  }
  if(!p?.click||p.drag||moved(p,e)){lastTap=null;return}
  if(tap(e.clientX,e.clientY,e.pointerType==='mouse')){lastTap=null;return}
  if(e.pointerType==='touch'){
   if(lastTap&&e.timeStamp-lastTap.time<320&&Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<42){reset();lastTap=null}
   else lastTap={time:e.timeStamp,x:e.clientX,y:e.clientY}
  }
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return
  aim=false;lastTap=null
 }
 function update(h,focus,seat,cars,fall,duel=null){
  const car=cars[seat],portrait=cam.aspect<.8
  vehicle=!!car
  // Stand beside a nearby sparring pair. Only the lens moves. The player
  // can always take back the normal camera by walking, dragging or zooming.
  if(duel?.cancel||aim||locked()||pointers.size)turnAway=true
  if(!duel)turnAway=false
  if(vehicle||plan.interior||fall){ring=null;sideView=0}
  else if(duel?.battle&&!turnAway){
   const b=duel.battle
   const center=new T.Vector3(b.x,ground(b.x,b.z)+1,b.z)
   if(!ring)ring={center,yaw:0}
   ring.center.lerp(center,1-Math.exp(-4*h))
   ring.yaw+=wrap(b.a-yaw-ring.yaw)*(1-Math.exp(-5*h))
   ring.tilt=portrait?1.04:.68
   const needed=Math.max(10,(b.width+2.75)*.94/cam.aspect+b.depth*.32,(b.depth+3)*(portrait?1.29:.99))
   ring.distance=ease(ring.distance??needed,needed,3.5,h)
   ring.hold=.35
  }else if(duel&&!turnAway){
   const {a,b}=duel,dx=b.x-a.x,dz=b.z-a.z
   const center=new T.Vector3((a.x+b.x)*.5,((a.y??ground(a.x,a.z))+(b.y??ground(b.x,b.z)))*.5+1.21,(a.z+b.z)*.5)
   if(!ring)ring={center,yaw:0}
   ring.center.lerp(center,1-Math.exp(-9*h))
   const angle=Math.atan2(dz,dx)-yaw-ring.yaw
   const deltaAngle=wrap(2*angle)/2
   ring.yaw+=clamp(deltaAngle*(1-Math.exp(-6*h)),-h*1.85,h*1.85)
   ring.distance=Math.max(portrait?6.4:4.35,(Math.hypot(dx,dz)+1.75)/cam.aspect)
   ring.tilt=.23;ring.hold=.7
  }else if(ring)ring.hold=turnAway?0:ring.hold-h
  if(ring){
   sideView=ease(sideView,ring.hold>0?1:0,turnAway?16:7,h)
   if(sideView<.003&&ring.hold<=0){sideView=0;ring=null}
  }
  if(car){
   yaw=ready?wrap(yaw+wrap(car.a-yaw)*(1-Math.exp(-13*h))):car.a
   aim=false
  }
  if(!vehicle)hold=0
  if(!vehicle||!pointers.size){
   hold=Math.max(0,hold-h)
   if(!hold){orbit=ease(orbit,0,6,h);lift=ease(lift,0,6,h)}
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
  const shooting=combat&&!vehicle&&!plan.interior&&!fall
  const distance=shooting?(precision?(portrait?3.25:2.05):(portrait?5.35:3.65)):(aim?zoom*.72:zoom*(plan.lab?(portrait?1.08:1.17):1))+(portrait?3.85:0)
  plan.scopeView=!!(plan.vehicleView&&precision)
  const ideal=plan.vehicleView&&!precision?plan.vehicleView:ring?distance+(ring.distance-distance)*sideView:distance+( (portrait?12:10.4)-distance)*mix
  const shoulder=(shooting?(portrait?.68:.81):(portrait?.12:.51))*side*(1-mix)*(1-sideView)
  offset=ready?ease(offset,shoulder,14,h):shoulder
  range=ready?ease(range,ideal,13,h):ideal
  kick*=Math.exp(-10*h)
  let tilt=pitch-kick+(.42-pitch)*mix+lift*mix+((ring?.tilt??.23)-pitch)*sideView
  anchor.copy(focus);anchor.y+=fall?1.08:plan.lab?1.49+.38*mix:1.65+.22*mix
  if(ring)anchor.lerp(ring.center,sideView)
  if(!ready||target.distanceToSquared(anchor)>25)target.copy(anchor)
  else target.lerp(anchor,1-Math.exp(-(vehicle?24:28)*h))
  ready=true
  // Looking around a vehicle rotates only the lens, never the simulation input.
  if(shooting&&sightTarget){
   const dx=sightTarget.x-target.x,dz=sightTarget.z-target.z,d=Math.max(.95,Math.hypot(dx,dz))
   yaw=Math.atan2(dx,-dz)-Math.asin(clamp(offset*fraction/d,-.95,.95))
   pitch=Math.atan2(target.y-(sightTarget.y??0)-1.1,Math.max(.7,Math.sqrt(Math.max(0,d*d-offset*offset))))
   tilt=pitch-kick
  }
  let heading=yaw+orbit+(ring?ring.yaw*sideView:0)
  // Along a shopfront, swing the lens out over the pavement so the sign
  // doesn't force a close-up. Movement and precision aim keep their heading.
  if(!shooting&&!ring&&plan.siteKey&&!vehicle&&!aim&&Math.abs(Math.cos(heading))<.45){
   let swing=0
   for(const b of plan.blocks){
    if(b[0]!=='estate'||b.length>=10||!Number.isFinite(b[6]))continue
    const gap=b[2]-b[4]/2-target.z
    if(gap<0||gap>3.6)continue
    const weight=clamp((3.6-gap)/1.5,0,1)*clamp((7-Math.abs(target.x-b[6]))/3,0,1)
    swing=Math.max(swing,weight)
   }
   heading+=Math.sign(Math.sin(heading))*.42*swing*clamp((.45-Math.abs(Math.cos(heading)))/.32,0,1)
  }
  const sin=Math.sin(heading),cos=Math.cos(heading),flat=range*Math.cos(tilt)
  delta.set(-flat*sin+offset*cos,range*Math.sin(tilt),flat*cos+offset*sin)
  delta.y=Math.max(.28-target.y,delta.y)
  const safe=clearance(target,delta,plan.blocks,cars,seat)
  fraction=Math.min(safe,ease(fraction,safe,8,h))
  cam.position.copy(target).addScaledVector(delta,fraction)
  cam.position.y=Math.max(ground(cam.position.x,cam.position.z)+.28,cam.position.y)
  // Leave room for the skyline once players start building. Keep the default
  // framing for an empty plaza, interiors, precision aim and the driving camera.
  horizon=ease(horizon,!shooting&&plan.lab&&plan.siteKey&&!vehicle&&!aim&&!fall&&!ring?.12:0,6,h)
  cam.rotation.set(-tilt+horizon,-heading,0,'YXZ')
  return yaw
 }
 function shooting(on,zoomed=false){
  if(combat!==on){pitch=on?.03:.32;combat=on;ready=false;kick=0}
  precision=zoomed
 }
 return {shooting,turn,get shoulder(){return offset<0?-1:1},track(o){sightTarget=o},get lookVersion(){return lookVersion},face(dx,dz){const d=Math.max(1,Math.hypot(dx,dz));yaw=Math.atan2(dx,-dz)-Math.asin(offset*fraction/d);pitch=.31/d;kick=0},kick(amount){kick=Math.min(.09,kick+amount)},update,cancel,lock,locked,swap,reset,setZoom,center(a,tilt){reset();yaw=a;pitch=tilt??(combat?.03:.32);ready=false},get watching(){return sideView>.25},get close(){return range*fraction<.88}}
}
