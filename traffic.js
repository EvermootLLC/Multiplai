import {driverName} from './character-names.js?v=roster1'
import {streetStep} from './street-network.js?v=ops11'
import {signalBrake} from './signals.js?v=blank1'
import {vehicles,trafficId} from './capacity.js?v=density1'
import {laneFor,planLane} from './lane-traffic.js?v=high1'
import {car,drive,recover} from './physics.js?v=ops11'
import {specs} from './catalog.js'
import {ramp} from './chassis.js?v=ops10'

// Classic course loop sampled about every metre. Positions are steering targets only.
// Positive offsets point inside the loop, into the passing lane.
const path=[],radius=8,X=37.7,Z=19
function segment(x,z,a,length,curve=false){
 const count=Math.round(length)
 for(let i=0;i<count;i++){
  const d=i*length/count,b=curve?a-d/radius:a
  path.push({x:x+(curve?radius*(Math.cos(b)-Math.cos(a)):d*Math.sin(a)),
    z:z+(curve?radius*(Math.sin(b)-Math.sin(a)):-d*Math.cos(a)),
    nx:-Math.cos(b),nz:-Math.sin(b),a:b,curve})
 }
}
for(const s of [1,-1]){
 const a=s===1?-Math.PI/2:Math.PI/2
 segment(s*(X-radius),-s*Z,a,2*(X-radius))
 segment(-s*(X-radius),-s*Z,a,radius*Math.PI/2,true)
 segment(-s*X,-s*(Z-radius),a-Math.PI/2,2*(Z-radius))
 segment(-s*X,s*(Z-radius),a-Math.PI/2,radius*Math.PI/2,true)
}
const at=(path,i)=>path[(i+path.length)%path.length]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(v,m)=>Math.max(-m,Math.min(m,v))
const roster=['Outpost','Comet','Howler']
const cruise=[3.25,10.8,9.6,3.5,10,9.3]
export function populate(s,target=6){
 if(s.scenario==='western')return
 if(!s.lab&&s.cars.some(c=>c.npc))return
 if(s.lab)for(const c of s.cars){
  if(c.npc&&c.npc.direction==null)Object.assign(c.npc,{
   direction:1,cruise:cruise[c.npc.id],offset:0,think:0,hold:0
  })
 }
 const van=s.cars[3]
 if(!s.lab&&van?.model==='Parcel'&&van.driver===-1&&van.reserved==null&&van.x===-23&&
    (van.z===20.5||(!van.wheels&&van.z===15))&&
    ![...s.players,...s.cars].some(o=>o&&o!==van&&dist(o,{x:-23,z:22.5})<3.3))van.z=22.5
 const fleet=s.lab?[...roster,'Parcel','Rivet','Anvil']:roster
 if(s.lab&&target>6)fleet.push('Comet','Rivet','Parcel','Howler','Outpost','Anvil')
 fleet.forEach((model,slot)=>{
  const id=trafficId(slot)
  if(s.cars.some(c=>c.npc?.id===id)||s.cars.length>=vehicles)return
  const direction=slot%6>=3?-1:1,course=s.lab?laneFor({direction}):path
  let index=s.lab?[135,116,355,51,32,327,35,220,449,142,235,424][slot]:20+id*Math.floor(course.length/3)
  for(let i=0;i<course.length;i++,index++){
   const p=at(course,index)
   if([...s.cars,...s.players,...s.bots,...s.people,s.crate].some(o=>o&&dist(o,p)<(slot>=6?10:5)))continue
   const c=car(model,p.x,p.z,p.a)
   c.driver=-4-id
   c.npc={id,name:driverName(slot),index:index%course.length,offset:0,hold:0,think:0,speed:0,rest:0,stuck:0,reverse:0}
   if(s.lab)Object.assign(c.npc,{direction,cruise:cruise[slot]??8.5+slot%3*.45})
   s.cars.push(c)
   break
  }
 })
}
function nearest(path,c,n){
 const far=dist(c,at(path,n.index))>7
 let best=Infinity,index=n.index
 for(let k=far?0:-5;k<(far?path.length:6);k++){
  const i=(n.index+k+path.length)%path.length,d=dist(c,path[i])
  if(d<best){best=d;index=i}
 }
 n.index=index
 return best
}
function scan(path,s,plan,c,n){
 const traffic=[]
 for(const o of s.cars)if(o!==c&&!o.airborne&&dist(c,o)<26)
  traffic.push([o,3.4,Math.abs(o.v)>1.2])
 for(const o of [...s.players,...s.bots,...s.people])if(o&&!(o.car>=0||o.ride>=0||o.job?.driving)&&dist(c,o)<25)
  traffic.push([o,2.7,false])
 if(s.crate.holder===-1)traffic.push([s.crate,2.25,false])
 const start=at(path,n.index),current=(c.x-start.x)*start.nx+(c.z-start.z)*start.nz
 const horizon=22
 function clearance(offset){
  for(let k=1;k<=horizon;k++){
   const p=at(path,n.index+k),u=Math.min(1,k/9),shift=current+(offset-current)*u*u*(3-2*u)
   const x=p.x+p.nx*shift,z=p.z+p.nz*shift
   if(ramp.height&&Math.abs(x-ramp.x)<ramp.run+1&&Math.abs(z-ramp.z)<ramp.width+.15)return k
   if(plan.blocks.some(([,bx,bz,w,d])=>Math.abs(x-bx)<w/2+1.72&&Math.abs(z-bz)<d/2+1.72))return k
   for(const [o,r,moving] of traffic){
    const t=moving?Math.min(1,k/Math.max(5,c.v)):0
    const dx=o.x+(moving?Math.sin(o.a+o.slip)*o.v*t:0)-x,dz=o.z-(moving?Math.cos(o.a+o.slip)*o.v*t:0)-z
    if(dx*dx+dz*dz<r*r)return k
   }
  }
  return horizon+1
 }
 const clear=clearance(0)
 let room=clear
 if(n.offset&&(n.hold>0||clear<=horizon))room=clearance(n.offset)
 else n.offset=0
 if(room<=horizon){
  for(const offset of [4.6,6.2,7.85,0]){
   const space=clearance(offset)
   if(space>room+2){n.offset=offset;room=space;n.hold=1.65}
  }
 }
 let bend=false
 for(let k=0;k<10;k++)if(at(path,n.index+k).curve){bend=true;break}
 const cruise=n.offset?5.8:bend?6.9:10.8
 n.speed=Math.min(cruise,Math.sqrt(2*8*Math.max(0,room-2.5)))
}
export function trafficStep(s,plan,c,h){
 const n=c.npc
 if(!n||c.driver!==-4-n.id)return
 if(n.street)return streetStep(s,plan,c,h)
 if(c.settled){
  n.rest+=h
  if(n.rest>6&&!s.players.some(p=>p&&dist(c,p)<2.2)){recover(c);n.rest=0;n.think=0}
  return
 }
 n.rest=0
 if(n.signalTime>0)n.signalTime-=h
 if(c.q||c.spin){n.think=0;return}
 const course=plan.lab?laneFor(n):path
 const away=nearest(course,c,n)
 n.think-=h;n.hold-=h
 if(n.think<=0){
  if(plan.lab)planLane(s,plan,c,n,course)
  else scan(course,s,plan,c,n)
  n.think=.1
 }
 const look=plan.lab?4:Math.round(4+Math.max(0,c.v)*.21),p=at(course,n.index+look)
 const dx=p.x+n.offset*p.nx-c.x,dz=p.z+n.offset*p.nz-c.z
 const diff=Math.atan2(dx,-dz)-c.a,error=Math.atan2(Math.sin(diff),Math.cos(diff))
 const spec=specs[c.model],lock=Math.min(.79,spec.lock*1.43)/(1+.006*c.v*c.v)
 const goal=Math.min(n.speed,away>6||Math.abs(error)>.85?3.5:Infinity)
 const steering=Math.atan2(2*spec.base*Math.sin(clamp(error,1.57)),Math.max(2,Math.hypot(dx,dz)))/lock
 n.stuck=goal>1&&Math.abs(c.v)<.45?n.stuck+h:0
 if((!plan.lab&&n.stuck>1.5)||Math.abs(error)>2.25&&n.reverse<=0&&Math.abs(c.v)<1){
  n.reverse=1;n.stuck=0
 }
 const reverse=n.reverse>0
 n.reverse=Math.max(0,n.reverse-h)
 const block=[...s.cars,...s.players,...s.bots,...s.people].some(o=>{
  if(!o||o===c||o.car>=0||o.ride>=0||o.job?.driving||o.resident?.inside||o.transit?.aboard||o.airborne)return false
  if(plan.lab&&n.passing!=null&&(o.npc?n.passing===o.npc.id:s.cars[-1-n.passing]===o)&&dist(c,o)>4)return false
  const x=o.x-c.x,z=o.z-c.z
  const ahead=(x*Math.sin(c.a)-z*Math.cos(c.a))*(reverse?-1:1)
  return ahead>0&&ahead<(o.model?3.6:2.6)+c.v*c.v/25&&Math.abs(x*Math.cos(c.a)+z*Math.sin(c.a))<(o.model?(plan.lab?2.7:3.08):2.1)
 })
 drive(c,{f:reverse?-.46:goal/spec.limit,r:clamp(reverse?-Math.sign(error):steering,1),
  brake:signalBrake(s,c,reverse)||block||(!reverse&&(goal===0||c.v>goal+1.3))},h)
}
