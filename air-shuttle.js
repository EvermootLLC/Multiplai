import {walkPath,walkStep} from './bakehouse.js?v=squadflight1'
import {hospitalPad,level} from './floors.js?v=squadflight1'
import {clear,resetMotion} from './traversal.js?v=squadflight1'
import {parcel} from './land.js?v=squadflight1'

// -1 is the surveyed plaza pad. Never accept coordinates or altitude from UI.
export const plazaPad={x:0,y:.14,z:-23}
export const hospital=t=>t.ready&&t.id==='Medical/hospital'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function nearestHospital(sites,layout,from=plazaPad){
 return sites.filter(hospital).sort((a,b)=>distance(layout(a).door,from)-distance(layout(b).door,from))[0]
}
function free(s,plan,p){
 const {x,z}=plazaPad
 return clear(s,plan,x+2,z,0)&&![...s.cars,...s.people,...s.bots,...s.players,...s.props,s.crate].some(o=>
  o&&o!==p&&!o.hidden&&!o.room&&!o.resident?.inside&&distance(o,plazaPad)<(o.model?6:4.4))
}
function leg(start,end,to){
 return {start,end,to,tick:0,duration:360+Math.ceil(distance(start,end)*2.4)}
}
export function board(s,plan,p,to,layout){
 const q=p.room
 const origin=s.sites.find(t=>hospital(t)&&t.lot+6===q?.plot)
 const target=s.sites.find(t=>hospital(t)&&t.lot===to)
 if(!target&&to!==-1||target===origin||p.visit||q?.trip||q?.flight)return 'Choose an available hospital or plaza pad.'
 if(!free(s,plan,p)&&(!origin||!target))return 'Clear the plaza landing pad first.'
 if(!q){
  if(Object.values(s.work?.economy?.firms||{}).some(f=>f.relief?.id===p.account&&f.relief?.task))return 'Finish your shift first.'
  if(!target||distance(p,plazaPad)>4.3||p.car>=0||p.ride>=0||p.air||p.fall||p.traverse||p.grip||s.crate.holder>=0||s.bots.some(b=>b.job))return 'Approach the plaza pad on foot with empty hands.'
  const end=level(layout(target),3)
  p.room={plot:target.lot+6,floor:3,...end.board,y:0,a:0,vx:0,vz:0,car:-1,ride:-1,flight:leg(plazaPad,end.pad,to)}
  plan.interior=end.interior
 }else{
  if(!origin||q.floor!==3)return 'Board from Air rescue on L4.'
  const l=level(layout(origin),3)
  const path=walkPath(l.interior,q,l.board)
  if(!path)return 'Move closer to the west terrace.'
  q.route=[...path,l.board]
  q.flight=leg(l.pad,target?hospitalPad(layout(target).exterior):plazaPad,to)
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
export function fly(s,plan,p,input,layout){
 const q=p.room,f=q.flight
 if(q.route?.length){
  if(Math.hypot(input.f,input.r)>.12||!walkStep(plan.interior,q,1/60)){
   delete q.flight;delete q.route;p.notice='Boarding cancelled.'
  }
  return
 }
 if(f.to===-1&&f.tick>=f.duration-176&&!free(s,plan,p)){
  const here=aircraft(f)
  q.flight=leg(here,f.start,q.plot-6)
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
  p.x=l.door.x;p.z=l.door.z-1.45
  p.notice='Hospital '+parcel(f.to).code+' · L4 Air rescue'
 }
 p.visitSeq=(p.visitSeq||0)+1
}
