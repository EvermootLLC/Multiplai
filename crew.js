import {waypoints} from './walk-to.js?v=ops11'
const mix=(a,b,t)=>a+(b-a)*t
const side=i=>i?1:-1
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
export const staffed=(v,i)=>v.staff.some(o=>o.phase==='ready'&&o.seat===i)
export function station(v,i){
 const {kind:k,shape}=v
 if(v.mount==='Horse')return [0,1.61,.09]
 if(v.mount==='Wagon')return i?[0,1.31,.52]:[0,1.2,-.88]
 const h=[.7,shape.key==='hover'?1.66:1.18,.9,1.32][k]
 return i?[0,k===2?.91:h+(k===0?.56:.25),k===2?-2.02:.42]:[-.35,h,k===2?-.83:-.57]
}
function door(v,i,extra=0){
 const a=v.c.a,x=(v.kind===2?1.08:v.shape.half+.46)+extra,z=station(v,i)[2]
 return {x:v.c.x+side(i)*x*Math.cos(a)-z*Math.sin(a),z:v.c.z+side(i)*x*Math.sin(a)+z*Math.cos(a)}
}
export function resetCrew(v){
 v.staff=v.crew.map((_,i)=>({...door(v,i,1.8),seat:i,from:i,phase:'approach',t:0,stride:0,name:v.drivers[i],a:v.c.a}))
}
function move(o,goal){
 const dx=goal.x-o.x,dz=goal.z-o.z,d=Math.hypot(dx,dz)
 if(d<.075)return true
 const speed=Math.min(d,.052)
 o.x+=dx*speed/d;o.z+=dz*speed/d;o.a=Math.atan2(dx,-dz);o.stride+=speed*4.9
 return false
}
function change(o,phase){o.phase=phase;o.t=0;delete o.path}
export function crewStep(m,v){
 const c=v.c,parked=!c.q&&Math.abs(v.speed)<3&&(v.kind!==2||c.landed)
 // Keep a trained operator aboard during a human seat swap. A spare
 // waiting outside never takes over remotely.
 // At a secured point a parked driver dismounts for a short watch.
 if(v.kind!==2&&parked&&v.crew.every(i=>i==null)&&staffed(v,0)&&m.ticks>(v.nextWatch||780)&&
  m.battle.flags.some(f=>!f.hot&&f.owner===(v.red?-1:1)&&Math.hypot(c.x-f.x,c.z-f.z)<6)){
  v.watch=m.ticks+270;v.nextWatch=m.ticks+1800
 }
 if(v.crew.some(i=>i!=null))v.watch=0
 const wants=[0,1].slice(0,v.crew.length).filter(i=>v.crew[i]==null&&(i||!(v.watch>m.ticks)))
 const assigned=new Set()
 const priority=o=>(['ready','board','swap'].includes(o.phase)?0:2)+(wants.includes(o.seat)?0:1)
 const order=v.staff.slice().sort((a,b)=>priority(a)-priority(b))
 for(const o of order){
  const wanted=wants.find(i=>i===o.seat&&!assigned.has(i))??wants.find(i=>!assigned.has(i))
  if(wanted!=null)assigned.add(wanted)
  const aboard=['ready','swap','board'].includes(o.phase)
  if(aboard&&wanted==null&&parked){change(o,'exit')}
  else if(aboard&&wanted!=null&&wanted!==o.seat){
   o.from=o.seat;o.seat=wanted;change(o,'swap')
  }
  if(o.phase==='ready')continue
  if(o.phase==='board'||o.phase==='swap'||o.phase==='exit'){
   o.t=Math.min(1,o.t+1/(o.phase==='swap'?43:63))
   if(o.t===1){
    if(o.phase==='exit'){
     Object.assign(o,door(v,o.seat));o.goal=door(v,o.seat,2);change(o,'away')
    }else change(o,'ready')
   }
   continue
  }
  if(o.phase==='away'){if(move(o,o.goal))change(o,'idle');continue}
  if(wanted==null||!parked){change(o,'idle');continue}
  if(o.seat!==wanted||o.phase!=='approach'){o.seat=wanted;change(o,'approach')}
  const dest=door(v,wanted)
  if(!o.path||Math.hypot(o.end.x-dest.x,o.end.z-dest.z)>.5){
   o.path=waypoints(m.s,m.plan,o,dest)||[];o.end=dest
  }
  if(o.path.length&&move(o,o.path[0]))o.path.shift()
  if(Math.hypot(o.x-dest.x,o.z-dest.z)<.14)change(o,'board')
 }
}
// World-space hip and facing shared by the skeleton and the seat animation.
export function posture(v,o){
 const {c}=v,i=o.seat,dir=side(i),stage=o.phase,t=o.t*o.t*(3-2*o.t)
 if(['idle','approach','away'].includes(stage))return [o.x,.89,o.z,o.a,0,stage==='idle'?0:Math.sin(o.stride)]
 let [x,y,z]=station(v,i),sit=1,yaw=0
 const edge=v.kind===2?1.08:v.shape.half+.46
 if(stage==='board'||stage==='exit'){
  const u=stage==='board'?t:1-t
  sit=u
  const reach=Math.sin(u*Math.PI)
  x=mix(dir*edge,x,u);y=mix(.89,y,u)+reach*(v.kind===1?.84:.43)
  yaw=-dir*(1-u)*Math.PI/2
 }else if(stage==='swap'){
  const old=station(v,o.from)
  x=mix(old[0],x,t)+dir*.21*Math.sin(t*Math.PI)
  y=mix(old[1],y,t)+.34*Math.sin(t*Math.PI)
  z=mix(old[2],z,t);sit=1-.45*Math.sin(t*Math.PI)
 }
 if(i&&v.kind!==2){
  yaw=angle(v.turret-c.a)*sit
  const off=z* Math.sin(yaw)
  x-=off;z*=Math.cos(yaw)
 }
 return [c.x+x*Math.cos(c.a)-z*Math.sin(c.a),c.y+y,c.z+x*Math.sin(c.a)+z*Math.cos(c.a),c.a+yaw,sit,0]
}
