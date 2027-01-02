import {address,veto} from './amp-language.js?v=squadflight1'
import {vehicle,fleet} from './sandbox.js?v=ops12'
import {station,layout} from './evermoot.js?v=ops12'
import {taxiRequest} from './air-taxi.js?v=ops12'
import {startFieldFlight} from './piloting.js?v=ops12'
import {kitHuey,seatOrder} from './huey.js?v=ops12'
import {timetable} from './transit-lines.js?v=orders1'
import {requestTransit} from './transit.js?v=ops11'
import {capacity,endConvoy,members,unassign,unload} from './squad.js?v=ops12'
import {aimCar} from './itinerary.js?v=wait1'
import {requestCar} from './guides.js?v=ops12'
import {forget} from './navigation.js?v=ops10'
import {resetMotion} from './traversal.js?v=ops10'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const stopFirst='Stop on level ground before changing seats.'
import {vehicleAccess,keys,boardSeat,takeWheel,canBoard,stopped as grounded} from './vehicle-access.js?v=ops11'
const passenger=/^(?:switch|change|move|swap)(?: seats?)? to (?:the )?passenger(?: seat)?$|^(?:take |sit in |ride in )?(?:the )?passenger seat$|^ride as (?:a )?passenger$/
const driver=/^(?:switch|change|move|swap)(?: seats?)? to (?:the )?drivers?(?: seat)?$|^(?:take |sit in )?(?:the )?drivers? seat$|^(?:take the wheel|drive myself)$/
const exit=/^(?:exit(?: (?:the )?(?:car|vehicle|bus|train|truck|delivery truck))?|get out|let me out|leave vehicle|cancel my ride|end ride|disembark)$/
function selectedCar(s,t){
 const c=Number.isInteger(t.index)&&s.cars[t.index]
 if(!c||c.model!==t.model||!(s.scenario==='western'?['Horse','Wagon']:fleet).includes(c.model))return
 if(t.freighter!=null)return c.freighter===t.freighter?c:null
 return !c.freighter&&gap(c,t)<1?c:null
}
export function shareVehicle(s,p,t){
 const c=selectedCar(s,t)
 if(!c||!keys(s,p,c).mine||typeof t.share!=='boolean')return 'You can only change sharing on your own vehicle.'
 c.shared=t.share
 return c.model+(c.shared?' · Shared':' · Private')
}
const byDistance=p=>(a,b)=>gap(p,a)-gap(p,b)
function failure(a){
 if(!a.allowed)return 'Private vehicle. You need the owner to share it or join your squad.'
 if(a.active)return 'The crew needs the wheel. Ride along or wait until the delivery is complete.'
 if(!a.ready)return stopFirst
 return 'That seat is in use or reserved.'
}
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
 if(c.freighter)return 'This truck is for deliveries. Use “Switch to driver” when the crew is finished.'
 if(!vehicleAccess(s,p,c).drive)return 'This vehicle is unavailable.'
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
 let selected
 if(target){
  selected=selectedCar(s,target)
  if(!selected)return 'That car is no longer available.'
  if(!canBoard(s,p))return 'Finish your current trip and stand on the ground with empty hands.'
 }
 const {bot,line}=address(text)
 const share=line.match(/^(share|unshare|make) (?:my |this |the )?(?:car|truck|vehicle)(?: (private|shared))?$/)
 if(share&&bot<0&&(share[1]!=='make'||share[2])){
  const c=s.cars[p.car]||s.cars[p.ride]||s.cars.filter(o=>keys(s,p,o).mine).sort(byDistance(p))[0]
  if(!c||!keys(s,p,c).mine)return 'Choose a vehicle you own.'
  return shareVehicle(s,p,{index:s.cars.indexOf(c),model:c.model,x:c.x,z:c.z,share:share[2]?share[2]==='shared':share[1]==='share'})
 }
 if(/^(?:cancel|stop) (?:my )?(?:ride along|delivery ride|waiting for a truck)$/.test(line)||p.awaitTruck&&exit.test(line)){
  if(s.cars[p.ride]?.freighter)return vehicleOrder(s,plan,p,'exit vehicle',input)
  delete p.awaitTruck
  return 'Delivery ride cancelled.'
 }
 const request=line.replace(/^(?:let me |i want to )/,'').replace(/^ride along with (pip|bolt) on (?:a |the )?(next )?delivery$/,'ride along on $2$1 delivery')
 const delivery=request.match(/^(?:(ride(?: along)?|board|hop (?:on|in)|join|drive|pilot|take the wheel of)(?: (?:on|in|with|for))? (?:a |the |my |the next |next )?(?:(?:pip|bolt)s? )?(?:(?:delivery|haul|freight|cargo)(?: truck| vehicle)?|truck (\d+))|ride along(?: with (?:pip|bolt))?)(?: (\d+))?$/)
 if(delivery&&(p.car>=0||p.ride>=0))return 'Exit your current vehicle first.'
 if(delivery&&!p.room&&!p.transit&&!p.onFinch){
  const passenger=delivery[1]!=='drive'&&delivery[1]!=='pilot'&&delivery[1]!=='take the wheel of'
  if(!canBoard(s,p))return 'Finish your current trip and stand on the ground with empty hands.'
  const num=Number(delivery[2]||delivery[3]),named=line.match(/\b(pip|bolt)s?\b/)?.[1]||['pip','bolt'][bot]
  const truck=s.cars.filter(o=>o.freighter&&(!num||o.freighter===num)&&(!named||o.run?.toLowerCase()===named))
   .sort((a,b)=>Number(!!b.load)-Number(!!a.load)||Number(!!b.run)-Number(!!a.run)||gap(p,a)-gap(p,b))
  const available=truck.find(c=>{
   const a=vehicleAccess(s,p,c)
   return passenger?a.seat&&(num||c.freightRoute?.started!=null||line.includes('truck')&&!line.includes('next')):a.drive
  })
  if(available&&!/\bnext\b/.test(line)){
   return vehicleOrder(s,plan,p,passenger?'ride in car':'drive car',input,{index:s.cars.indexOf(available),model:available.model,freighter:available.freighter})
  }
  if(num||!passenger||truck.length&&truck.every(c=>!keys(s,p,c).allowed))return truck.length?failure(vehicleAccess(s,p,truck[0])):'No matching haul truck yet.'
  p.awaitTruck={name:named,after:s.streetTick}
  return 'Joining '+(named?named[0].toUpperCase()+named.slice(1)+'’s ':'the ')+'next delivery. Say “Cancel ride along” to stay here.'
 }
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
 const accessType=line.match(/\b(shared|squad|team|my) (?:car|vehicle|truck|van)\b/)?.[1]
 const match=line.replace(/\b(?:shared|squad|team) (?=car|vehicle|truck|van)/,'').match(/^(drive|pilot|operate|fly|ride|ride in|ride on|ride as a passenger in|board|get in as a passenger in|let me drive|let me pilot|spawn and drive|spawn and pilot) (?:a |an |the |my |nearest |the nearest )?(horse|wagon|car|vehicle|van|truck|resident car|traffic|traffic car|comet|outpost|rivet|parcel|anvil|howler|finch|helicopter|chopper|heli|bus|train)(?: ([bt]\d+))?( as a passenger)?$/)
 const current=s.cars[p.car]||s.cars[p.ride]
 if(!match&&!wheel&&!ride&&!change&&!(current&&exit.test(line)))return
 if(current&&exit.test(line)){
  if(p.ride>=0&&!p.freeSeat)return requestCar(s,p,0,0,'cancelCar',plan)
  if(p.freeSeat&&current.freighter&&!grounded(current)){p.leaveTruck=true;return 'Getting out at the next delivery stop.'}
  if(p.freeSeat&&current.npc&&!grounded(current)){p.leaveTraffic=true;return 'Stopping for a safe exit.'}
  input.action='enter';return 'Checking the exit.'
 }
 if(p.fall||p.air||p.traverse||p.grip||s.crate.holder===0)return 'Stand on the ground with empty hands.'
 const asPassenger=match?.[2]!=='horse'&&(ride||match&&(/^(ride|board|get in)/.test(match[1])||!!match[4]))
 const type=match?.[2]
 if((type==='horse'||type==='wagon')&&s.scenario!=='western')return
 if(s.scenario==='western'&&type&&!['horse','wagon','train','vehicle'].includes(type))return 'Use a horse, wagon or train.'
 if(current?.model==='Horse'&&asPassenger)return 'One rider per horse.'
 if(['bus','train'].includes(type))return service(s,plan,p,type,!asPassenger,match[3])
 if(['helicopter','chopper','finch','heli'].includes(type)){
  if(current)return 'Exit your car first.'
  if(asPassenger)return taxiRequest(s,plan,p,{text:'Pick me up in a helicopter'})
  if(s.sites?.some(t=>t.finch&&gap(p,t.finch)<4.8||t.docked&&gap(p,{x:0,z:-23})<4.3))return station(s,plan,p,{op:'pilot'})
  return startFieldFlight(s,plan,p,layout)
 }
 const model=({horse:'Horse',wagon:'Wagon'})[type]||fleet.find(m=>m.toLowerCase()===type)||({van:'Parcel',truck:'Rivet'})[type]
 if(current&&model&&model!==current.model)return 'Exit this vehicle first.'
 if(p.convoy)return 'Exit and regroup before changing convoy seats.'
 if(p.ride>=0&&!p.freeSeat){
  const b=s.bots[current.reserved]
  if(!(wheel&&b?.job?.onboard&&b.job.car===p.ride))return 'End the guide ride before changing seats.'
  if(!grounded(current))return stopFirst
  if(!keys(s,p,current).allowed)return 'That car is private.'
  Object.assign(b,{job:null,leader:0,owner:0,ride:p.ride,seat:1})
  p.guide=current.reserved
  current.driver=-1;current.reserved=null
 }
 if(s.bots.some(b=>b.job))return 'Cancel the car request first.'
 if(change&&!current)return 'Enter a vehicle first.'
 const traffic=type?.startsWith('traffic'),resident=type==='resident car'
 let c=selected||current
 if(!c){
  const list=s.cars.filter(o=>{
   if(model&&o.model!==model&&!(type==='truck'&&o.model==='Anvil'))return false
   if(traffic)return o.npc?.street
   if(resident)return o.ownerId!=null
   const k=keys(s,p,o)
   if(accessType==='my')return k.mine
   if(accessType==='shared')return k.shared
   if(accessType)return k.squad
   return !o.npc
  }).sort(byDistance(p))
  c=list.find(o=>{
   const a=vehicleAccess(s,p,o)
   return asPassenger?a.seat:a.drive
  })
  if(!c){
   if(list.length&&!line.startsWith('spawn and '))return failure(vehicleAccess(s,p,list[0]))
   if(resident||accessType)return 'No matching vehicle is available.'
   if(traffic)return 'Start traffic on a connected road first.'
   const n=s.cars.length,msg=vehicle(s,plan,p,model||'Comet')
   if(s.cars.length===n)return msg
   c=s.cars[n]
  }
 }
 const access=vehicleAccess(s,p,c)
 if(current&&!grounded(c))return access.active?failure(access):stopFirst
 if(!access.allowed||(!asPassenger&&!access.drive))return failure(access)
 const idx=s.cars.indexOf(c)
 if(asPassenger){
  if(p.ride===idx)return 'Already in the passenger seat.'
  if(p.car===idx){
   endConvoy(s,0)
   const riders=members(s,0).filter(o=>o.ride===idx)
   if(riders.length>capacity(c.model,c.shuttle)-2){unload(s,plan,0);if(riders.some(o=>o.ride===idx))return 'No safe space for passengers to step out.'}
   else riders.forEach((o,j)=>o.seat=j+2)
   c.driver=-1
  }else if(!access.seat)return failure(access)
  boardSeat(s,p,c,p.car===idx?1:access.seat)
 }else{
  takeWheel(s,p,c)
  members(s,0).filter(o=>o.ride===idx).forEach((o,j)=>o.seat=j+1)
 }
 Object.assign(p,{x:c.x,z:c.z,a:c.a,vx:0,vz:0});resetMotion(p)
 if(p.marker==='car')p.marker=null
 if(c.freighter)return 'Truck '+c.freighter+(asPassenger?c.run?' · Riding with '+c.run:' · Passenger':' · Driver')
 if(c.model==='Horse')return 'Horse · Ride with WASD or the stick.'
 return c.model+(asPassenger?c.ownerId!=null?' · Resident passenger':c.npc?' · Riding with '+(c.npc.name||'traffic'):' · Passenger · Set a waypoint and say “Pip, take the wheel”.':' · Driver · Steer with WASD or the stick.')
}
