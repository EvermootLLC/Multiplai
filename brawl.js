import {preferredRange} from './field-brain.js?v=settle1'
import {clear,onFoot} from './traversal.js?v=high1'
import {terrain} from './terrain.js?v=high1'

// Timing in seconds. Only the contact frame can cause damage. A missed
// haymaker still leaves its owner committed through the recovery.
const blows={
 jab:  {duration:.36,contact:.42,power:13,delay:.43},
 hook: {duration:.49,contact:.50,power:19,delay:.58},
 kick: {duration:.62,contact:.55,power:23,delay:.78},
 heavy:{duration:.69,contact:.57,power:31,delay:.91}
}
const facing=(o,b)=>Math.atan2(b.x-o.x,o.z-b.z)
const clamp=(v,limit)=>Math.min(limit,Math.max(-limit,v))
const pending=f=>f&&f.phase<f.contact
export function windup(o,w,target,reach,move,side){
 const spec=blows[move]
 o.cool=spec?.delay??w.delay
 o.fight={move,side,phase:0,reach,contact:spec?.contact??(w.speed?0:.47),
  duration:spec?.duration??(w.speed?Math.min(.32,w.delay):Math.min(.83,w.delay*.9)),
  target,weapon:w.name,power:spec?.power??w.power,yaw:o.a}
}
export function cancelFight(o){
 delete o.fight
 if(o.tactic)delete o.tactic.bout
}
export function advanceFight(o,dt,contact){
 if(o.hit&&(o.hit.phase+=dt/.25)>=1)delete o.hit
 const f=o.fight
 if(!f)return
 if(f.move==='stance'){f.phase=(f.phase+dt*1.8)%1;return}
 const was=pending(f)
 f.phase+=dt/f.duration
 if(was&&!pending(f))contact(f)
 if(f.phase>=1)delete o.fight
}
// Combat is expressed through the same collision, slope and acceleration
// solver as manual movement. Lateral footwork never turns the back to a foe.
function step(s,plan,o,b,dt,forward,lateral){
 onFoot(s,plan,o,{angle:facing(o,b),f:forward/5.6,r:lateral/5.6},'',false,dt)
 if(!o.traverse)o.a=facing(o,b)
}
function room(s,plan,o,side){
 const x=o.x+Math.cos(o.a)*side*.72,z=o.z+Math.sin(o.a)*side*.72
 return clear(s,plan,x,z,o.y??0)&&Math.abs((o.y??0)-terrain(x,z))<.45
}
// A scrum can include several independent duels crossing paths. Keep a
// small personal radius even while committed to a strike. One short pass,
// fixed displacement budget per actor, no change to ordinary duels.
export function separate(s,plan,threats,dt){
 if(threats.length<3)return
 const bodies=threats.filter(([,o])=>o.tactic&&!o.air&&!o.traverse&&!o.fall)
 const budget=new Float32Array(bodies.length).fill(3.6*dt)
 function shift(i,o,dx,dz,amount){
  const step=Math.min(budget[i],amount)
  if(!step)return
  const x=o.x+dx*step,z=o.z+dz*step,y=terrain(x,z)
  if(Math.abs(y-o.y)>.1||!clear(s,plan,x,z,y))return
  o.x=x;o.z=z;o.y=y;budget[i]-=step
 }
 for(let i=0;i<bodies.length;i++){
  const o=bodies[i][1]
  for(let j=i+1;j<bodies.length;j++){
   const b=bodies[j][1],dx=b.x-o.x,dz=b.z-o.z
   if(dx*dx+dz*dz>=.72**2||Math.abs(o.y-b.y)>.85)continue
   const d=Math.hypot(dx,dz),x=d?dx/d:1,z=d?dz/d:0,gap=(.72-d)*.5
   shift(i,o,-x,-z,gap);shift(j,b,x,z,gap)
  }
 }
}
function defend(s,plan,o,b,key,brain,d){
 const incoming=b.fight
 if(brain.rest>0||!pending(incoming)||incoming.target!==key||incoming.phase<.09)return
 const window=(incoming.contact-incoming.phase)*incoming.duration
 if(window>.23)return
 // Slips need room and time. A pinned fighter has to cover up.
 const side=brain.side
 const slip=window>.095&&(incoming.move==='heavy'||brain.guards%2===1)&&room(s,plan,o,side)
 brain.guards++
 // Repeated defenses cost more recovery, breaking an endless guard loop.
 brain.rest=brain.guards%3===0?1.95:1.15
 brain.side=-side
 o.fight={move:slip?'dodge':'block',phase:0,side,contact:0,reach:d,duration:window+.14}
}
// Only an active defense facing the blow can stop it. A slip must actually
// move off the committed line. A successful read opens a short counter.
export function defense(o,f,dx,dz){
 const g=o.fight,brain=o.tactic?.bout
 if(!brain||!g||g.phase<.12||g.phase>.91||dx*Math.sin(o.a)-dz*Math.cos(o.a)>-.2)return
 if(g.move==='dodge'){
  if(Math.abs(Math.sin(f.yaw)*dz+Math.cos(f.yaw)*dx)<.18)return
 }else if(g.move!=='block')return
 brain.counter=.52;o.cool=0
 return g.move
}
function choose(b,brain,d){
 if(brain.counter>0)return d>1.35?'kick':brain.guards%2===0?'jab':'hook'
 if(b.hit&&!b.hit.blocked||b.fight?.move==='block')return 'heavy'
 if(d>1.36&&brain.last!=='kick')return 'kick'
 if(brain.last==='jab')return 'hook'
 if((b.hp??100)<=30&&brain.last!=='heavy')return 'heavy'
 if(brain.last==='hook')return brain.quick?'kick':'heavy'
 return brain.quick||brain.last?'jab':'hook'
}
// Returns a strike request to the field authority, which checks range and
// occlusion again at impact. Long/obstructed approaches use normal routing.
export function engage(s,plan,o,b,key,target,w,d,dt,threats){
 const t=o.tactic
 if(t.bout?.target!==target){
  const seed=(s.field.round??0)+(o.id??(key==='pip'?0:1))
  t.bout={target,side:seed%2?1:-1,quick:!(seed%2),guards:seed%2,rest:0,counter:0,age:0}
 }
 const brain=t.bout
 brain.age+=dt;brain.rest-=dt;brain.counter-=dt
 const fists=w.name==='fists',ranged=!!w.speed
 o.a=facing(o,b)
 const rush=t.rank&&w.name==='gladius'
 const hurt=o.hit&&!o.hit.blocked&&o.hit.phase<(rush?.35:.76)
 const free=!o.fight||o.fight.move==='stance'
 if(!hurt&&free&&!ranged&&d<3.7)defend(s,plan,o,b,key,brain,d)
 const f=o.fight
 if(hurt||f&&f.move!=='stance'){
  const slip=!hurt&&f?.move==='dodge',lunge=!hurt&&pending(f)&&d>(fists?1.14:w.range*.73)
  step(s,plan,o,b,dt,slip?-.54:lunge?(rush?4.5:.82):0,slip?f.side*3.1:0)
  if(f)f.reach=d
  return
 }
 const ready=!(o.cool>0)&&(ranged||!fists||brain.quick||brain.age>.47)
 const range=fists?1.52:w.range*(rush?.91:.96)
 const spacing=preferredRange(o,w)
 const interval=brain.quick?.77:1.04
 if(Math.floor(brain.age/interval)!==Math.floor((brain.age-dt)/interval))brain.side*=-1
 // Keep a firing lane, circle outside punching distance, then close in.
 let across=brain.side*(ranged?1.25:1.02)
 let closing=clamp((d-spacing)*4,ranged?1.95:4.5),crowded=false
 // Fighters converging on one target fan out. Give a nearby teammate
 // already in the middle of a strike room to finish before stepping in.
 for(const [,ally] of threats){
  if(ally===o||ally===b||ally.tactic?.target!==target)continue
  const dx=ally.x-o.x,dz=ally.z-o.z,gap=Math.hypot(dx,dz)
  if(gap>=1.16)continue
  const lateral=dx*Math.cos(o.a)+dz*Math.sin(o.a)
  across-=(Math.sign(lateral)||brain.side)*(1.16-gap)*6
  if(dx*Math.sin(o.a)-dz*Math.cos(o.a)>0)closing-=(1.16-gap)*5
  if(gap<.8)crowded=true
 }
 const fire=ready&&d<=range&&!crowded
 step(s,plan,o,b,dt,rush&&d>1.39&&!crowded?4:fire?0:closing,fire?0:across)
 if(!f)o.fight={move:'stance',phase:0,side:brain.side,contact:0,reach:d}
 if(!fire)return
 const move=fists?choose(b,brain,d):ranged?'shoot':'swing'
 brain.last=move;brain.counter=0
 return {move,side:move==='jab'?-1:1}
}
