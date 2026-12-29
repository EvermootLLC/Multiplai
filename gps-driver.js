import {signalBrake} from './signals.js?v=blank1'
import {laneAim} from './hill-roads.js?v=lanes1'
import {drive} from './physics.js?v=density1'
import {specs} from './catalog.js'
import {groundRoute} from './gps-route.js?v=lines1'

const range=(c,[x,z])=>Math.hypot(x-c.x,z-c.z)
const clamp=x=>Math.max(-1,Math.min(1,x))

// Drive through the ordinary tyre, suspension and collision model. Consume
// passed nodes so a bend behind the vehicle cannot become its target again.
export function steerToPin(s,plan,b,c,p,j,dt){
 const pickup=!j.onboard,dest=pickup?p:j.bay
 const d=Math.hypot(dest.x-c.x,dest.z-c.z)
 j.refresh=(j.refresh||0)-dt
 if(!j.path||j.refresh<=0||pickup&&Math.hypot(dest.x-j.tx,dest.z-j.tz)>2){
  j.path=groundRoute(s,plan,c,dest,{traffic:true,pickup})
  j.tx=dest.x;j.tz=dest.z;j.refresh=1.3
 }
 const path=j.path
 while(path.length>1&&range(c,path[0])<2.7)path.shift()
 const gap=path.length?range(c,path.at(-1)):Infinity
 const reached=d<(pickup?3.26:2.1)||gap<1.05&&d<(pickup?3.42:7)
 const stop=()=>drive(c,{f:0,r:0,brake:true},dt)
 if(reached||!path.length){
  stop()
  if(!reached){
   j.blocked=(j.blocked||0)+dt
   if(j.blocked>5)return 'blocked'
  }else if(Math.abs(c.v)<.2)return 'arrived'
  return
 }
 j.blocked=0
 const aim=path.find(q=>range(c,q)>3.4+Math.abs(c.v)*.16)??path.at(-1)
 const turn=([x,z])=>{
  const a=Math.atan2(x-c.x,c.z-z)-c.a
  return Math.atan2(Math.sin(a),Math.cos(a))
 }
 const ahead=path.find(q=>range(c,q)>10)??path.at(-1)
 const error=turn(!s.freeLand&&d>12&&!j.turn&&!j.reverse?laneAim(c,aim,ahead):aim)
 // Back out on a short arc when facing away from a long leg. Resume
 // forward driving once the turn is within steering range.
 if(d>12&&!j.turn&&Math.abs(error)>2.1&&Math.abs(c.v)<5.1){
  const clear=plan.blocks.every(([,x,z,w,h])=>Math.abs(x-c.x)>w/2+5||Math.abs(z-c.z)>h/2+5)
  const space=[...s.cars,...s.people,...s.bots,...s.players].every(o=>!o||o===c||o===b||o.ride>=0||o.car>=0||o.job?.driving||Math.hypot(o.x-c.x,o.z-c.z)>6)
  if(clear&&space)j.turn=Math.sign(error)
 }
 if(j.turn&&(Math.abs(error)<1.32||d<9||j.still>.35)){j.turn=0;j.reverse=false}
 j.reverse=!!j.turn||Math.abs(error)>(j.reverse?1.52:2.1)
 const sign=j.reverse?-1:1
 const steer=j.turn?-j.turn:j.reverse?Math.sign(error)*Math.PI-error:error
 const bend=Math.abs(turn(ahead)-error)
 const speed=Math.min(j.turn?2.8:j.reverse?5:11,Math.abs(steer)>.58?3.3:Math.abs(steer)>.28||bend>.47?5.3:11,
  Math.max(1.35,(d-(pickup?2.3:.75))*1.45),Math.max(1.4,gap*1.7))
 const sin=Math.sin(c.a),cos=Math.cos(c.a)
 const obstacle=[...s.cars,...s.people,...s.players,...s.bots].some(o=>{
  if(!o||o===c||o===b||o.ride>=0||o.car>=0||o.job?.driving||o.onFinch||o.transit?.aboard||o.resident?.inside)return false
  const x=o.x-c.x,z=o.z-c.z,along=sign*(x*sin-z*cos),side=Math.abs(x*cos+z*sin)
  const margin=o.model?3.5:o===p?2.28:c.ownerId!=null?2.65:2.05
  return along>0&&along<margin+c.v*c.v/30&&side<(o.model?3.22:c.ownerId!=null?1.85:1.46)
 })
 const red=signalBrake(s,c,j.reverse)
 drive(c,{f:sign*speed/(j.reverse?6:specs[c.model].limit),r:clamp(steer*1.8),
  brake:red||obstacle||Math.abs(c.v)>speed+.8},dt)
 j.still=!red&&Math.abs(c.v)<.15?(j.still||0)+dt:0
 if(j.still>7)return 'blocked'
}
