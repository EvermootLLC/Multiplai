import {forget} from './navigation.js?v=ops10'
import {walkPath,walkStep} from './bakehouse.js?v=squadflight1'
import {roofPad,level} from './floors.js?v=ops11'
import {clear,resetMotion} from './traversal.js?v=ops10'
import {parcel} from './land.js?v=plots1'

// -1 is the surveyed plaza pad. Never accept coordinates or altitude from UI.
export const plazaPad={x:0,y:.14,z:-23}
export const hospital=t=>t.ready&&t.id==='Medical/hospital'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
import {approach} from './subdivision.js?v=ops11'
export function nearestHospital(sites,layout,from=plazaPad){
 return sites.filter(hospital).sort((a,b)=>distance((a.placement||layout(a)).door,from)-distance((b.placement||layout(b)).door,from))[0]
}
// A squad can use the shuttle together. Save roster indices, never copies of actors.
function passengers(s,p){
 const id=s.players.indexOf(p),crew=[]
 if(id<0)return crew
 for(const group of ['bots','people'])s[group].forEach((o,index)=>{
  if(o.leader===id&&distance(o,p)<=9&&!o.hidden&&!o.room&&!o.resident?.inside&&!o.fall&&!o.air&&!o.traverse&&!o.grip&&
    !o.job&&!o.building&&!o.taxi&&!o.onFinch&&!o.boarding&&!o.onTransit&&!(o.ride>=0))crew.push({group,index})
 })
 return crew
}
function obstruction(s,plan,p,crew=[]){
 const {x,z}=plazaPad
 const outside=o=>o&&o!==p&&!o.hidden&&!o.room&&!o.onTransit&&!o.onFinch&&!o.resident?.inside&&o.resident?.phase!=='home'
 if(s.cars.some(o=>outside(o)&&distance(o,plazaPad)<6))return 'Move the vehicle away from the plaza helipad.'
 if(!clear(s,plan,x+2,z,0))return 'Clear the east exit of the plaza helipad.'
 const inside=o=>outside(o)&&distance(o,plazaPad)<4.4
 if(s.props.some(inside)||inside(s.crate))return 'Move the loose cargo off the plaza helipad.'
 for(const o of [...s.bots,...s.people,...s.players]){
  if(!inside(o)||crew.some(r=>s[r.group][r.index]===o))continue
  const bot=s.bots.indexOf(o)
  return bot>=0?['Pip','Bolt'][bot]+' is on the pad. Ask them to follow you or move away.':'Someone is on the plaza helipad. Wait for them to move.'
 }
}
function leg(start,end,to){
 return {start,end,to,tick:0,duration:360+Math.ceil(distance(start,end)*2.4)}
}
export function board(s,plan,p,to,layout){
 if(s.scenario==='western')return 'Use the livery or railroad.'
 const q=p.room
 const origin=s.sites.find(t=>hospital(t)&&t.lot+6===q?.plot)
 const target=s.sites.find(t=>hospital(t)&&t.lot===to)
 if(!target&&to!==-1||target===origin||p.visit||q?.trip||q?.flight)return 'Choose an available hospital or plaza pad.'
 if(!origin||!target){
  const problem=obstruction(s,plan,p,q?[]:passengers(s,p))
  if(problem)return problem
 }
 if(!q){
  if(Object.values(s.work?.economy?.firms||{}).some(f=>f.relief?.id===p.account&&f.relief?.task))return 'Finish your shift first.'
  if(!target||distance(p,plazaPad)>4.3||p.car>=0||p.ride>=0||p.air||p.fall||p.traverse||p.grip||s.crate.holder>=0||s.bots.some(b=>b.job))return 'Approach the plaza pad on foot with empty hands.'
  const end=level(layout(target),3)
  p.room={plot:target.lot+6,floor:3,...end.board,y:0,a:0,vx:0,vz:0,car:-1,ride:-1,flight:leg(plazaPad,roofPad(target,layout),to)}
  plan.interior=end.interior
 }else{
  if(!origin||q.floor!==3)return 'Board from the hospital helipad.'
  const l=level(layout(origin),3)
  const path=walkPath(l.interior,q,l.board)
  if(!path)return 'Move closer to the west terrace.'
  q.route=[...path,l.board]
  q.flight=leg(roofPad(origin,layout),target?roofPad(target,layout):plazaPad,to)
 }
 return target?'Flight to Hospital · '+parcel(to).code:'Flight to Central plaza'
}
const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
export function aircraft(f){
 const {start:a,end:b,tick:t,duration:n}=f
 const climb=ease((t-26)/150),cruise=ease((t-176)/(n-352)),descent=ease((t-n+176)/150)
 return {x:a.x+(b.x-a.x)*cruise,z:a.z+(b.z-a.z)*cruise,
  y:a.y+(36-a.y)*climb+(b.y-36)*descent,
  yaw:Math.atan2(b.x-a.x,b.z-a.z)*climb*(1-descent)}
}
export function fly(s,plan,p,input,layout,safeSpot){
 const q=p.room,f=q.flight
 if(q.route?.length){
  if(Math.hypot(input.f,input.r)>.12||!walkStep(plan.interior,q,1/60)){
   delete q.flight;delete q.route;p.notice='Boarding cancelled.'
  }
  return
 }
 // Start only after the walk to the roof, so cancelling never strands a follower.
 if(!f.tick&&!f.crew){
  f.crew=passengers(s,p)
  for(const {group,index} of f.crew){
   const o=s[group][index]
   forget(o)
   Object.assign(o,{onFinch:true,walking:false,vx:0,vy:0,vz:0})
  }
 }
 const crew=(f.crew||[]).map(r=>s[r.group][r.index]).filter(o=>o?.onFinch)
 if(crew.length){
  const {x,y,z}=aircraft(f)
  for(const o of crew)Object.assign(o,{x,y,z})
 }
 if(f.to===-1&&f.tick>=f.duration-176&&obstruction(s,plan,p)){
  const here=aircraft(f)
  q.flight={...leg(here,f.start,q.plot-6),crew:f.crew}
  p.notice='Plaza pad blocked. Returning to hospital.'
  return
 }
 if(++f.tick<f.duration)return
 if(f.to===-1){
  delete p.room;delete plan.interior
  Object.assign(p,{x:plazaPad.x+2,z:plazaPad.z,a:Math.PI,vx:0,vz:0});resetMotion(p)
  p.notice='Central plaza · Use the pad to fly back.'
 }else{
  const l=layout(s.sites.find(t=>t.lot===f.to)),deck=level(l,3)
  Object.assign(q,deck.board,{plot:f.to+6,floor:3,y:0,a:Math.PI,vx:0,vz:0,walking:false})
  delete q.flight;delete q.route
  plan.interior=deck.interior
  Object.assign(p,approach(s.sites.find(t=>t.lot===f.to).placement?.door||l.door))
  p.notice='Hospital '+parcel(f.to).code+' · Helipad'
 }
 // Rejoin at the plaza or outside Admissions, where squad navigation runs.
 const origin=f.to===-1?{...plazaPad,yaw:0}:{x:p.x,z:p.z,yaw:0}
 const reserved=[p]
 for(const o of crew){
  const pos=safeSpot(s,plan,origin,reserved.length,reserved)||{x:p.x,z:p.z}
  reserved.push(pos)
  delete o.onFinch
  Object.assign(o,pos,{grace:1,walking:false,vx:0,vz:0})
  resetMotion(o);forget(o)
 }
 if(crew.length)p.notice+=' · Squad +'+crew.length
 p.visitSeq=(p.visitSeq||0)+1
}
