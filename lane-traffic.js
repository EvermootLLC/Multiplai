// Tiny Town only. Lane samples are steering targets, never vehicle poses.
import {hillCircuit,returnCircuit} from './hill-roads.js?v=lanes1'
import {elevation} from './terrain.js?v=high1'
const length=hillCircuit.length
const at=(lane,i)=>lane[(i+length)%length]
const direction=n=>n.direction===-1?-1:1
export const laneFor=n=>direction(n)<0?returnCircuit:hillCircuit
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const wrap=d=>(d+length*1.5)%length-length*.5
const half=2.08
const people=o=>o&&!(o.car>=0||o.ride>=0||o.job?.driving||o.onFinch||o.transit?.aboard||o.resident?.inside)
const junction=p=>Math.abs(p.x)<94&&Math.abs(p.x-44*Math.round(p.x/44))<=3.2
const stopSpeed=d=>Math.sqrt(13*Math.max(0,d))
const mark=(lane,n)=>lane[n.index].station
const advance=(lane,n,k)=>at(lane,n.index+k)
const along=(lane,n,other)=>direction(n)*wrap(mark(laneFor(other),other)-mark(lane,n))

// Require room to move out, clear the rear bumper and return before the
// next crossing. Reject blind crests and the tight end turns of the loop.
function passingRoom(lane,n,gap,v){
 const run=Math.ceil((gap+7)*8/Math.max(1,8-v)+7)
 if(run>41)return 0
 const start=lane[n.index],end=advance(lane,n,run)
 const y=elevation(start.x,start.z),rise=elevation(end.x,end.z)-y
 for(let k=-3;k<=run;k++){
  const p=advance(lane,n,k)
  if(junction(p)||Math.abs(p.x)>109||p.z>0&&Math.abs(p.x-10)<3)return 0
  if(k>0&&elevation(p.x,p.z)>y+rise*k/run+1.1)return 0
 }
 return run
}

function clearToPass(s,plan,c,n,lane,lead,run,walkers){
 const end=run+6
 for(const o of s.cars){
  if(o===c||o===lead)continue
  if(o.npc&&o.driver===-4-o.npc.id){
   const d=along(lane,n,o.npc)
   if(d< -7)continue
   // An approaching car may accelerate during the pass.
   if(d<end+(direction(o.npc)!==direction(n)?(run/7+1)*12:0))return false
  }else{
   for(let k=0;k<=end;k+=2){
    const p=advance(lane,n,k)
    if(distance(o,p)<7+Math.abs(o.v||0)*(k/7+.6))return false
   }
  }
 }
 for(let k=0;k<=end;k+=2){
  const p=advance(lane,n,k)
  const x=p.x+half*p.nx,z=p.z+half*p.nz
  if(walkers.some(o=>Math.hypot(x-o.x,z-o.z)<5.4))return false
  if(plan.blocks.some(([,u,v,w,d])=>Math.abs(x-u)<w/2+4&&Math.abs(z-v)<d/2+4))return false
 }
 return true
}

// Crossing traffic has priority over the through loop. Compare arrival
// windows at the lane conflict point, including a car already in the box.
function crossing(lane,n,c,o){
 const speed=o.v||0
 const vx=Math.sin(o.a+(o.slip||0))*speed,vz=-Math.cos(o.a+(o.slip||0))*speed
 for(let k=1;k<=24;k++){
  const p=advance(lane,n,k)
  if(!junction(p)||Math.abs(vx*p.nx+vz*p.nz)<.65)continue
  const x=p.x-o.x,z=p.z-o.z,t=(x*vx+z*vz)/(speed*speed)
  if(t<0||t>4||Math.hypot(x-t*vx,z-t*vz)>2.4)continue
  if(Math.abs(t-k/Math.max(4,c.v))<1.65)return k
 }
 return Infinity
}

// Human and guide drivers have no lane index. Only treat them as a lead
// vehicle while they are aligned with this lane, never while crossing it.
function localGap(lane,n,o){
 let gap=Infinity,best=1.55
 for(let k=-10;k<=25;k++){
  const p=advance(lane,n,k),d=distance(p,o)
  if(d<best&&(o.driver===-1||Math.cos(p.a-o.a)>.94)){gap=k;best=d}
 }
 return gap
}
export function planLane(s,plan,c,n,lane){
 // Broad phase for the 21-sample steering corridor.
 const nearby=o=>Math.abs(o.x-c.x)<32&&Math.abs(o.z-c.z)<32
 const walkers=[...s.players,...s.bots,...s.people].filter(o=>people(o)&&nearby(o)&&o.resident?.phase!=='home')
 const obstacles=s.cars.filter(o=>o!==c&&!o.airborne&&
  (Math.abs(o.x-c.x)<32+Math.abs(o.v)&&Math.abs(o.z-c.z)<32+Math.abs(o.v)))
 if(!s.crate.hidden&&s.crate.holder===-1)walkers.push(s.crate)
 let speed=n.cruise||9.5,lead=null,gap=Infinity,stop=Infinity
 n.yielding=false
 const here=lane[n.index]
 for(let k=0;k<12;k++){
  const p=advance(lane,n,k)
  if(p.curve)speed=Math.min(speed,7.6)
  if(junction(p))speed=Math.min(speed,6.8)
 }
 for(const o of s.cars){
  if(o===c||o.airborne)continue
  if(o.npc&&direction(o.npc)===direction(n)&&o.driver===-4-o.npc.id&&!o.q&&!o.spin){
   const d=along(lane,n,o.npc)
   if(d>0&&d<gap&&d<30){lead=o;gap=d}
  }
  if(distance(c,o)>42)continue
  if(!o.npc&&!o.q&&!o.spin&&o.v>=0&&o.v<4){
   const d=localGap(lane,n,o)
   if(d>0&&d<gap){lead=o;gap=d}
  }
  const conflict=crossing(lane,n,c,o)
  if(conflict<Infinity){n.yielding=true;stop=Math.min(stop,conflict-5)}
 }
 const other=n.passing<0?s.cars[-1-n.passing]:s.cars.find(o=>o.npc&&o.npc.id===n.passing)
 if(other){
  const d=other.npc?along(lane,n,other.npc):localGap(lane,n,other)
  if(d< -6||d>20||other.npc?.passing!=null||other.npc&&other.driver!==-4-other.npc.id){
   delete n.passing
  }else if(d>6&&!clearToPass(s,plan,c,n,lane,other,Math.ceil(d+13),walkers)){
   delete n.passing
  }
 }else delete n.passing
 if(n.passing==null&&lead&&gap>=6.4&&gap<=14&&!n.yielding&&lead.npc?.passing==null&&
    speed>6&&lead.v>=0&&lead.v<4.3&&
    (!lead.npc||!lead.npc.yielding&&lead.npc.speed>1&&lead.npc.speed<4.5)){
  const run=passingRoom(lane,n,gap,lead.v)
  if(run&&clearToPass(s,plan,c,n,lane,lead,run,walkers))n.passing=lead.npc?.id??(-1-s.cars.indexOf(lead))
 }
 const pass=n.passing!=null
 const next=pass?half*2:0
 if(next!==n.offset){n.indicator=pass?-1:1;n.signalTime=1.35}
 n.offset=next
 if(pass)speed=8
 else if(lead)speed=Math.min(speed,Math.max(0,lead.v+(gap-9)*.85))
 const shift=(c.x-here.x)*here.nx+(c.z-here.z)*here.nz
 for(let k=1;k<=21;k++){
  const p=advance(lane,n,k)
  const u=Math.min(1,k/9),off=shift+(n.offset-shift)*u*u*(3-2*u)
  const x=p.x+p.nx*off,z=p.z+p.nz*off
  if(walkers.some(o=>(x-o.x)**2+(z-o.z)**2<2.55**2)||
     plan.blocks.some(([,a,b,w,d])=>Math.abs(x-a)<w/2+1.48&&Math.abs(z-b)<d/2+1.48)){
   stop=Math.min(stop,k-1.7);break
  }
  for(const o of obstacles){
   if(pass&&o===other)continue
   if(o.npc&&o.driver===-4-o.npc.id&&!o.q&&!o.spin&&o.npc.passing==null&&
      distance(o,laneFor(o.npc)[o.npc.index])<1.15)continue
   const t=Math.min(.9,k/Math.max(5,c.v))
   const travel=(o.v||0)*t,a=o.a+(o.slip||0)
   if((x-o.x-travel*Math.sin(a))**2+(z-o.z+travel*Math.cos(a))**2<3.4**2)stop=Math.min(stop,k-2)
  }
 }
 n.speed=Math.min(speed,stopSpeed(stop))
}
