import {citizen} from './character-names.js?v=roster1'
import {advanceStop,aimCar} from './itinerary.js?v=wait1'
import {address,veto} from './amp-language.js?v=squadflight1'
import {exitRide,requestCar} from './guides.js?v=settle1'
import {endFlight,leaveFlight,resumeFlight} from './air-taxi.js?v=sprout1'
import {members,capacity,enlist,unassign} from './squad.js?v=ranks1'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const ready=o=>!o.fall&&!o.grip&&!o.building&&!o.resident?.inside&&!o.boarding&&!o.onFinch&&!(o.ride>=0)
export function stopRequest(s,plan,p,m){
 const hold=p.gps.hold,h=s.airTaxi,b=s.bots[hold.bot],j=b.job,c=s.cars[j?.car]
 const seated=!!p.onFinch||p.ride>=0
 const {line}=address(m.text||'')
 const op=m.lab?.op
 if(veto(m.text||'')&&/continue|go|next|resume|cancel|drop|pick/.test(line))return 'Still waiting.'
 const end=()=>{
  if(hold.air)return endFlight(s,plan,h,p)
  requestCar(s,p,0,hold.bot,'cancelCar',plan)
  delete p.gps
  return 'Route ended.'
 }
 if(['airCancel','clearWaypoint','endRoute'].includes(op)||/^(?:cancel|clear|end|stop|finish|remove|delete) (?:my |the )?(?:gps )?(?:ride|route|trip|flight|navigation|waypoints?)$/.test(line))return end()
 if(op==='leaveStop'||/^(?:get out|let (?:me|us) out|disembark|exit|hop out|drop (?:me|us) off)(?: here)?$/.test(line)){
  if(!seated)return 'Already outside.'
  if(hold.air){
   if(!leaveFlight(s,plan,h,p))return 'Exit obstructed.'
  }else exitRide(s,plan,b,c,p)
  return 'I’ll wait here. Come back and say “continue route”.'
 }
 const walker=line.match(/^(pick up|recruit|drop off|leave) (?:walker|passenger) (\d+)(?: here)?$/)
 if(walker||op==='stopWalker'){
  if(seated||p.room)return 'Step outside first.'
  const id=walker?Number(walker[2])-1:m.lab.id
  const o=Number.isInteger(id)&&s.people[id]
  if(!o||!ready(o))return 'Walker unavailable.'
  const join=walker?['pick up','recruit'].includes(walker[1]):m.lab.join
  if(join===false&&o.leader===0){
   unassign(s,o);o.labHold=true
   return citizen(id)+' will stay here.'
  }
  if(join!==true||o.leader!=null||distance(o,p)>12)return 'Approach an available walker within 12 m.'
  o.labHold=false;enlist(o,0)
  return citizen(id)+' joined your squad.'
 }
 if(/^(?:wait|wait here|stay here|hold on|are you waiting|status|route status)$/.test(line))
  return 'Waiting here · Say “continue route” when ready.'
 if(!['continueRoute','airBoard'].includes(op)&&!/^(?:(?:drive|fly|take us|go|head) (?:on|to (?:the )?next (?:stop|waypoint|destination))|continue|resume|proceed|next (?:stop|waypoint|destination)|lets go|keep going|carry on)(?: (?:with |to )?(?:my |our |the )?(?:route|ride|trip|flight|next stop))?$/.test(line)){
  if(['waypoint','travelPin','airPoint','airLot','airCall','airPlaza','travel','fly','pilot'].includes(op))return 'End the route before starting another trip.'
  if(!seated&&hold.air&&/^(?:get|grab|fetch|bring|call|drive|fly|pick|come get|take me)\b/.test(line)&&/\b(?:car|vehicle|ride|truck|van|helicopter|route|waypoint)\b/.test(line))return 'Continue or end this route first.'
  if(seated&&!['moveStop','sortStop','removeStop','addStop'].includes(op))return 'Get out or continue the route.'
  return
 }
 if(!p.gps.next?.length)return end()
 if(!seated){
  if(p.car>=0||p.fall||p.air||p.traverse||p.visit||p.grip||s.crate.holder>=0||
    Object.values(s.work?.economy?.firms||{}).some(f=>f.relief?.id===p.account&&f.relief.task))
   return 'Finish your task and return on foot with empty hands.'
  const team=members(s,0)
  if(team.some(o=>!ready(o)))return 'Wait for your squad to be free.'
  if(!hold.air){
   if(p.room||distance(p,c)>7)return 'Return within 7 m of the shuttle.'
   if(team.length>capacity(c.model,c.shuttle)-2)return 'Drop off passengers to make room.'
   if(c.spin||c.q||c.tipped||c.airborne)return 'Wait for the vehicle to settle.'
   j.onboard=true;p.ride=j.car;p.vx=p.vz=0
  }
 }
 p.marker=null
 if(hold.air)return resumeFlight(s,plan,h,p)
 advanceStop(p);aimCar(j,p.gps);j.boardTime=0
 return 'Next stop · '+p.gps.label
}
