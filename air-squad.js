// One manifest per ship. Only roster IDs are saved, so the same pedestrian
// keeps their identity, formation, job and wallet throughout a flight.
import {navigate,forget} from './navigation.js?v=squadflight1'
import {resetMotion} from './traversal.js?v=squadflight1'
import {safeSpot} from './piloting.js?v=squadflight1'

export const fleet=h=>h.wing?[h,h.wing]:[h]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const followers=s=>s.people.filter(o=>o.leader===0)
export const headcount=h=>fleet(h).reduce((n,c)=>n+(c.riders?.length||0),0)
export function assignSeats(h,team){
 h.riders=[];h.wing.riders=[]
 // The player sits beside the lead pilot. Fill the other front seat first.
 team.forEach((o,i)=>(i%2?h:h.wing).riders.push(o.id))
}
export function reservePilot(s,p,c){
 const b=s.bots[c.bot]
 c.following=b.leader===0
 if(p.guide===c.bot)p.guide=-1
 Object.assign(b,{taxi:true,leader:null,owner:-2,goal:null,patrol:false})
 forget(b)
}
export function releasePilot(s,p,c){
 const b=s.bots[c.bot]
 delete b.taxi;delete b.onFinch;b.owner=null
 if(c.following){b.leader=b.owner=0;p.guide=c.bot}
 forget(b);resetMotion(b)
}
export function positionCrew(s,h){
 for(const c of fleet(h)){
  const b=s.bots[c.bot]
  if(b.onFinch)Object.assign(b,{x:c.x,z:c.z,y:c.y})
  for(const id of c.riders||[]){
   const o=s.people[id]
   if(o.onFinch)Object.assign(o,{x:c.x,z:c.z,y:c.y+.7})
  }
 }
}
export function startLoading(s,h){
 h.stage='loading';h.t=0;h.loaded=0
 for(const c of fleet(h))for(const id of c.riders){
  const o=s.people[id]
  o.boarding=true;forget(o)
 }
}
export function loadStep(s,plan,h,door){
 let pending=0
 for(const c of fleet(h))for(const id of c.riders){
  const o=s.people[id]
  if(o.onFinch)continue
  if(o.fall||o.traverse||o.air){
   if(!o.fall)navigate(s,plan,o,c,5,1/60)
   pending++;continue
  }
  // On a roof pickup the lead passengers enter through Admissions. The
  // second helicopter always has its own clear ground landing beside it.
  const entrance=c===h&&door
  const side=(o.x<c.x?-1:1)
  const target=entrance||{x:c.x+side*1.8,z:c.z+.1}
  if(dist(o,target)>.86&&(entrance||dist(o,c)>2.5||Math.abs(o.z-c.z)>1.5)){
   navigate(s,plan,o,target,7.6,1/60)
   pending++;continue
  }
  delete o.boarding
  Object.assign(o,{onFinch:true,walking:false,vx:0,vy:0,vz:0})
  forget(o);h.loaded++
 }
 return pending===0
}
export function disembark(s,plan,h,playerSpot,door){
 const reserved=[playerSpot],moves=[]
 // Reserve every exit before moving the first walker.
 for(const c of fleet(h))for(const id of c.riders||[]){
  const o=s.people[id]
  if(!o.onFinch)continue
  const origin=c===h&&door?{...door,yaw:0}:c
  const pos=safeSpot(s,plan,origin,moves.length,reserved)
  if(!pos)return false
  reserved.push(pos);moves.push([o,pos])
 }
 for(const [o,pos] of moves){
  Object.assign(o,pos,{grace:1.5,walking:false,vx:0,vz:0})
  delete o.onFinch;forget(o);resetMotion(o)
 }
 for(const c of fleet(h)){
  for(const id of c.riders||[])delete s.people[id].boarding
  delete c.riders
 }
 delete h.loaded
 return true
}
