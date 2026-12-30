import {address,veto} from './amp-language.js?v=squadflight1'
import {vehicle,fleet} from './sandbox.js?v=haul2'
import {station,layout} from './evermoot.js?v=haul2'
import {taxiRequest} from './air-taxi.js?v=haul2'
import {startFieldFlight} from './piloting.js?v=haul2'
import {kitHuey,seatOrder} from './huey.js?v=haul2'
import {timetable} from './transit-lines.js?v=orders1'
import {requestTransit} from './transit.js?v=trade1'
import {capacity,endConvoy,members,unassign,unload} from './squad.js?v=haul2'
import {aimCar} from './itinerary.js?v=wait1'
import {requestCar} from './guides.js?v=haul2'
import {forget} from './navigation.js?v=sides1'
import {resetMotion} from './traversal.js?v=high1'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const stopFirst='Stop on level ground before changing seats.'
const grounded=c=>!c.spin&&!c.q&&!c.tipped&&!c.airborne&&Math.abs(c.v)<.55
const passenger=/^(?:switch|change|move|swap)(?: seats?)? to (?:the )?passenger(?: seat)?$|^(?:take |sit in |ride in )?(?:the )?passenger seat$|^ride as (?:a )?passenger$/
const driver=/^(?:switch|change|move|swap)(?: seats?)? to (?:the )?drivers?(?: seat)?$|^(?:take |sit in )?(?:the )?drivers? seat$|^(?:take the wheel|drive myself)$/
const exit=/^(?:exit(?: (?:the )?(?:car|vehicle|bus|train))?|get out|leave vehicle|cancel my ride|end ride|disembark)$/
function service(s,plan,p,kind,manual,id){
 const table=timetable(s.city),rail=kind==='train'
 const stops=table.all.filter(a=>table.lines[a.line].rail===rail&&(!id||a.line===id.toUpperCase())).sort((a,b)=>gap(a.gate,p)-gap(b.gate,p))
 if(!stops.length)return 'Draw a '+kind+' line with two stops in City builder first.'
 const a=stops[0],line=table.lines[a.line],dir=a.index===line.ids.length-1?-1:1
 if(p.gps||p.car>=0||p.ride>=0||p.fall||p.traverse||p.air||p.grip||p.room||p.onFinch||s.crate.holder===0||s.bots.some(o=>o.job))return 'End other trips and clear your waypoint first.'
 const team=members(s,0).filter(o=>!o.tactic)
 if(team.length>=(rail?32:12)||team.some(o=>o.ride>=0||o.fall||o.building||o.grip))return 'Regroup on foot with a smaller team.'
 forget(p)
 p.transit={legs:[{line:a.line,start:a.id,end:dir>0?line.ids.at(-1):line.ids[0],dir}],size:team.length+1,manual,phase:'Walking to '+a.id}
 return p.transit.phase+' · '+(manual?'Hold forward to depart, release to brake.':'Riding to the terminal.')
}
function handoff(s,p,c,n){
 if(c.ownerId!=null)return 'This resident car is on loan. Change seats to drive it yourself.'
 if(!p.gps)return 'Set a waypoint on the map, then ask a guide to take the wheel.'
 const b=s.bots[n]
 if(b.fall||b.job||b.building||b.grip||b.taxi||b.onTransit||b.onFinch||b.ride>=0&&b.ride!==p.ride)return 'That guide is busy.'
 if(members(s,0).filter(o=>o!==b&&!o.tactic).length>capacity(c.model,c.shuttle)-2)return 'Too many followers. Dismiss some or use a larger van.'
 const seated=b.ride===p.ride,rejoin=b.leader===0
 unassign(s,b)
 Object.assign(b,{owner:0,ride:-1,goal:null,patrol:false,job:{car:p.ride,onboard:true,driving:seated,elapsed:0,ride:true,rejoin}})
 if(seated)c.driver=-2-n
 aimCar(b.job,p.gps);c.reserved=n
 delete p.freeSeat
 return (n?'Bolt':'Pip')+' will drive to '+p.gps.label+'.'
}
export function vehicleOrder(s,plan,p,text,input,target){
 if(!text||veto(text))return
 // A scene click refers to one parked car. Reject a stale selection if it
 // moved, was removed or acquired a driver while the menu was open.
 let selected
 if(target){
  selected=Number.isInteger(target.index)&&s.cars[target.index]
  if(!selected||!fleet.includes(selected.model)||selected.model!==target.model||selected.freighter||
     selected.driver!==-1||selected.reserved!=null||!grounded(selected)||!(gap(selected,target)<1))
   return 'That car is no longer available.'
  if(p.car>=0||p.ride>=0||p.transit||p.room||p.onFinch)return 'Finish your current trip first.'
 }
 const {bot,line}=address(text)
 const change=/^(?:change|swap|switch) seats?$/.test(line)
 const wheel=driver.test(line)||change&&p.ride>=0
 const ride=passenger.test(line)||change&&p.car>=0
 if(p.transit){
  if(exit.test(line))return requestTransit(s,plan,p,{op:'endTransit'})
  if(wheel||ride||change){
   p.transit.manual=change?!p.transit.manual:!!wheel
   return p.transit.manual?'Hold forward to depart. Release to brake.':'Automatic service resumed.'
  }
  return
 }
 if(p.room){
  if(p.room.flight?.manual){
   const stationChange=seatOrder(s,plan,p.room.flight,line)
   if(stationChange)return stationChange
   if(exit.test(line))return station(s,plan,p,{op:'exitPilot'})
   if(line==='land')return station(s,plan,p,{op:'land'})
  }
  if(/^pilot (?:a |the )?(helicopter|finch|chopper)$/.test(line))return station(s,plan,p,{op:'pilot'})
  return
 }
 if(p.onFinch||s.airTaxi&&!['idle','return'].includes(s.airTaxi.stage)||p.gps?.hold)return
 if(p.ride>=0&&p.freeSeat&&bot>=0&&/^(?:take the wheel|drive|drive me|drive us)(?: and drive (?:me|us))?(?: to (?:my |the )?(?:waypoint|pin|destination))?$/.test(line)){
  const c=s.cars[p.ride]
  if(!grounded(c)||c.driver!==-1)return stopFirst
  return handoff(s,p,c,bot)
 }
 if(bot>=0&&!ride&&!change)return
 const huey=line.match(/^(pilot|drive|fly|board|spawn|spawn and pilot|get in|man|use|take|operate|ride in) (?:a |the |my )?(?:huey|uh 1|uh1)(?: helicopter| chopper)?(?: (?:with (?:a |the )?|as (?:a |the )?)?(?:side |door )?(?:50 cal )?(?:minigun|gun|gunner|gunner seat|turret))?$/)
 if(huey){
  if(p.car>=0||p.ride>=0)return 'Exit your vehicle first.'
  const message=startFieldFlight(s,plan,p,layout,true)
  if(!p.room?.flight)return message
  return kitHuey(s,plan,p.room.flight,/^(man|take|use|ride in)$/.test(huey[1])||/ as (?:a |the )?(?:side |door )?gunner/.test(line))
 }
 const match=line.match(/^(drive|pilot|operate|fly|ride|ride in|ride on|ride as a passenger in|board|get in as a passenger in|let me drive|let me pilot|spawn and drive|spawn and pilot) (?:a |an |the |my |nearest |the nearest )?(car|vehicle|van|truck|resident car|traffic|traffic car|comet|outpost|rivet|parcel|anvil|howler|finch|helicopter|chopper|heli|bus|train)(?: ([bt]\d+))?( as a passenger)?$/)
 const current=s.cars[p.car]||s.cars[p.ride]
 if(!match&&!wheel&&!ride&&!change&&!(current&&exit.test(line)))return
 if(current&&exit.test(line)){
  if(p.ride>=0&&!p.freeSeat)return requestCar(s,p,0,0,'cancelCar',plan)
  if(p.freeSeat&&current.npc&&!grounded(current)){p.leaveTraffic=true;return 'Stopping for a safe exit.'}
  input.action='enter';return 'Checking the exit.'
 }
 if(p.fall||p.air||p.traverse||p.grip||s.crate.holder===0)return 'Stand on the ground with empty hands.'
 const asPassenger=ride||match&&(/^(ride|board|get in)/.test(match[1])||!!match[4])
 const type=match?.[2]
 if(['bus','train'].includes(type))return service(s,plan,p,type,!asPassenger,match[3])
 if(['helicopter','chopper','finch','heli'].includes(type)){
  if(current)return 'Exit your car first.'
  if(asPassenger)return taxiRequest(s,plan,p,{text:'Pick me up in a helicopter'})
  if(s.sites?.some(t=>t.finch&&gap(p,t.finch)<4.8||t.docked&&gap(p,{x:0,z:-23})<4.3))return station(s,plan,p,{op:'pilot'})
  return startFieldFlight(s,plan,p,layout)
 }
 if(p.ride>=0&&!p.freeSeat){
  const b=s.bots[current.reserved]
  if(!(wheel&&b?.job?.onboard&&b.job.car===p.ride))return 'End the guide ride before changing seats.'
  if(!grounded(current))return stopFirst
  Object.assign(b,{job:null,leader:0,owner:0,ride:p.ride,seat:1})
  p.guide=current.reserved
 }
 if(s.bots.some(b=>b.job))return 'Cancel the car request first.'
 if(change&&!current)return 'Enter a vehicle first.'
 const model=fleet.find(m=>m.toLowerCase()===type)||({van:'Parcel',truck:'Rivet'})[type]
 if(current&&model&&model!==current.model)return 'Exit this vehicle first.'
 const traffic=type?.startsWith('traffic'),resident=type==='resident car'
 let c=selected||current||s.cars.filter(o=>(!model||o.model===model)&&!o.q&&!o.spin&&!o.airborne&&!o.tipped&&
   (traffic?o.npc?.street:resident?o.ownerId!=null&&(asPassenger||o.driver===-1&&grounded(o)):o.driver===-1&&o.reserved==null&&grounded(o))).sort((a,b)=>gap(p,a)-gap(p,b))[0]
 if(!c){
  if(resident)return 'Wait for a resident to park a car.'
  if(traffic)return 'Start traffic on a connected road first.'
  const n=s.cars.length,msg=vehicle(s,plan,p,model||'Comet')
  if(s.cars.length===n)return msg
  c=s.cars[n]
 }
 if(current&&!grounded(c)&&!c.npc)return stopFirst
 if(current?.ownerId!=null&&current.driver< -1&&!asPassenger)return 'Wait for the resident to finish driving.'
 if(p.convoy)return 'Exit and regroup before changing convoy seats.'
 const idx=s.cars.indexOf(c)
 if(asPassenger){
  if(p.ride===idx)return 'Already in the passenger seat.'
  if(p.car===idx){
   endConvoy(s,0)
   const riders=members(s,0).filter(o=>o.ride===idx)
   if(riders.length>capacity(c.model,c.shuttle)-2){unload(s,plan,0);if(riders.some(o=>o.ride===idx))return 'No safe space for passengers to step out.'}
   else riders.forEach((o,j)=>o.seat=j+2)
   c.driver=-1
  }
  if(c.ownerId==null)c.reserved=-8
  p.car=-1;p.ride=idx;p.freeSeat=true
 }else{
  if(c.npc){delete c.npc;s.roadTraffic=Math.max(0,s.roadTraffic-1)}
  c.driver=0
  if(c.ownerId==null)c.reserved=null
  p.car=idx;p.ride=-1;delete p.freeSeat;delete p.leaveTraffic
  members(s,0).filter(o=>o.ride===idx).forEach((o,j)=>o.seat=j+1)
 }
 Object.assign(p,{x:c.x,z:c.z,a:c.a,vx:0,vz:0});resetMotion(p)
 if(p.marker==='car')p.marker=null
 return c.model+(asPassenger?c.ownerId!=null?' · Resident passenger':c.npc?' · Riding with '+(c.npc.name||'traffic'):' · Passenger · Set a waypoint and say “Pip, take the wheel”.':' · Driver · Steer with WASD or the stick.')
}
