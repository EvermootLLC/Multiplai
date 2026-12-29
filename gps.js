import {address,veto} from './amp-language.js?v=squadflight1'
import {width,depth,byMap,parcel} from './land.js?v=plots1'
import {approach} from './subdivision.js?v=orders1'
import {layout} from './evermoot.js?v=orders1'
import {vehicle,labAction} from './sandbox.js?v=orders1'
import {requestCar,rideCar} from './guides.js?v=orders1'
import {members} from './squad.js?v=orders1'
import {advanceStop,aimCar,routeOrder,stopCount,maxStops,progress} from './itinerary.js?v=wait1'
import {ridgeZ} from './hill-roads.js?v=lanes1'
import {groundRoute,bends} from './gps-route.js?v=orders1'

const names=['Pip','Bolt']
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const active=s=>s.bots.find(b=>b.job?.gps&&b.owner===0)
const missing='Open the map and tap a destination to set a waypoint first.'

// Only coordinates are accepted from the map. Resolve doors, labels and
// navigable bounds from the worker's own world, including after a rebuild.
function resolve(s,plan,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>width/2||Math.abs(z)>depth/2)return
 for(const t of s.sites||[])if(t.ready){
  const {b}=layout(t),{door,exterior:e}=t.placement||layout(t)
  if(Math.abs(x-e.x)<=e.w/2&&Math.abs(z-e.z)<=e.d/2)
   return {...approach(door,t.placement?1.6:3),lot:t.lot,id:t.id,label:b.name+' · '+parcel(t.lot).code}
 }
 for(const [kind,u,v,w,d] of plan.blocks){
  if(Math.abs(x-u)>w/2||Math.abs(z-v)>d/2)continue
  if(kind==='house'||kind==='counter'){x=u;z=v+d/2+2.7;break}
 }
 const q=!s.freeLand&&byMap.find(q=>Math.abs(q.x-x)<=22&&Math.abs(q.z+13-z)<=18)
 const bound=(v,length)=>Math.max(3-length/2,Math.min(length/2-3,v))
 return {x:bound(x,width),z:bound(z,depth),label:q?'Waypoint · '+q.code:'Map waypoint'}
}

function editRoute(s,plan,p,m){
 const pin=p.gps,flight=s.airTaxi
 const flying=flight&&!['idle','return'].includes(flight.stage)
 const locked=!!active(s)||flying
 if(flying&&!flight.dest?.gps)return 'Finish the flight before planning a route.'
 if(m.done!=null&&m.done!==(pin?.done||0))return 'Route advanced. Choose the stop again.'
 const list=pin?[pin,...(pin.next||[])]:[]
 const i=m.index
 if(m.op==='addStop'){
  if(stopCount(pin)>=maxStops)return 'This route already has '+maxStops+' stops.'
  const stop=resolve(s,plan,m.x,m.z)
  if(!stop)return 'Choose a point inside Tiny Town.'
  list.push(stop)
 }else{
  if(!Number.isInteger(i)||i<0||i>=list.length||locked&&i===0)return 'Select an upcoming stop.'
  if(m.op==='removeStop')list.splice(i,1)
  else if(m.op==='moveStop'){
   const stop=resolve(s,plan,m.x,m.z)
   if(!stop)return 'Choose a point inside Tiny Town.'
   list[i]=stop
  }else{
   if(![-1,1].includes(m.by)||i+m.by<(locked?1:0)||i+m.by>=list.length)return 'Choose a valid position.'
   list.splice(i+m.by,0,list.splice(i,1)[0])
  }
 }
 if(!list.length){delete p.gps;return 'Route cleared.'}
 if(list.some((stop,k)=>k&&distance(stop,list[k-1])<3))return 'Choose stops at least 3 m apart.'
 // Rebuild only the edited connections. Never put a nested queue in a stop.
 const [first,...rest]=list
 const next=rest.map(({x,z,label,lot,id,path},k)=>{
  const start=list[k],old=pin?.next?.indexOf(rest[k])??-1
  const previous=old>0?pin.next[old-1]:pin
  if(old<0||previous!==start)path=bends(groundRoute(s,plan,start,{x,z}))
  return {x,z,label,lot,id,path}
 })
 const done=pin?.done||0
 p.gps={...first,done,next}
 if(first!==pin){p.gps.refresh=0;delete p.gps.away}
 p.marker=null
 return 'GPS · '+(progress(p.gps)||p.gps.label)
}

function ride(s,plan,p,bot){
 const pin=p.gps
 if(!pin)return missing
 const current=s.bots.find(b=>b.owner===0&&b.job)
 if(current){
  if(bot>=0&&s.bots[bot]!==current)return 'Cancel your current ride before switching drivers.'
  const j=current.job
  if(!j.ride)return 'Finish or cancel the car delivery first.'
  if(j.pause)return 'Say “continue route” when ready.'
  aimCar(j,pin)
  return names[s.bots.indexOf(current)]+' · Destination set to '+pin.label
 }
 if(p.car>=0||p.ride>=0||p.fall||p.traverse||p.air||p.grip||s.crate.holder>=0)return 'Call for a ride on foot with empty hands.'
 if(Object.values(s.work?.economy?.firms||{}).some(f=>f.relief?.id===p.account&&f.relief.task))return 'Finish your shift first.'
 const free=b=>!b.job&&!b.taxi&&!b.building&&!b.fall&&!b.grip&&!(b.ride>=0)&&(b.owner==null||b.owner===0)
 const n=bot>=0?bot:p.guide>=0&&free(s.bots[p.guide])?p.guide:s.bots.findIndex(free)
 if(n<0||!free(s.bots[n]))return (names[n]||'Both guides')+' busy. Try again when free.'
 // The blank sandbox has no parked cars. Use Motorworks' clearance checks
 // to supply one near the guide, never move or commandeer an occupied car.
 const team=members(s,0).filter(o=>o!==s.bots[n])
 if(team.some(o=>o.fall||o.grip||o.building||o.onFinch||o.ride>=0||o.resident?.inside))return 'Wait for everyone to be free on foot.'
 const seats=pin.next?.length?9:team.length
 if(!s.cars.some(c=>rideCar(c,seats))){
  const before=s.cars.length
  const result=vehicle(s,plan,s.bots[n],seats>2?'Parcel':'Comet',p)
  if(before===s.cars.length)return result
  if(seats>4)s.cars.at(-1).shuttle=true
 }
 return requestCar(s,p,0,n,'pickupRide',plan,null,pin)
}

const driveOrder=/^(?:(?:grab|get|fetch|bring|take|use) (?:me )?(?:a |the )?(?:car|vehicle|ride)(?: and| then)? )?(?:(?:come )?(?:pick (?:me|us) up|come get (?:me|us))(?: and| then)? )?(?:drive|take|bring|drop|give (?:me|us) a ride)(?: me| us)?(?: off)? (?:to |at |towards )?(?:(?:my|our|the|that|this) )?(?:(?:gps|map) )?(?:there|way ?point|pin|marker|marked (?:spot|location)|destination)(?: by car| in a car)?$/
export function gpsRequest(s,plan,p,m){
 const op=m.lab?.op
 const {bot,line}=address(m.text||'')
 if(veto(m.text||''))return
 if(['addStop','moveStop','removeStop','sortStop'].includes(op))return editRoute(s,plan,p,m.lab)
 if(op==='hillTour'&&!s.freeLand){
  if(p.gps||active(s))return 'Finish or clear the current route first.'
  const stop=(x,label)=>({x,z:ridgeZ(x)-5.5,label})
  const west=stop(-104,'West ridge'),east=stop(104,'East ridge')
  east.path=bends(groundRoute(s,plan,west,east))
  p.gps={...west,done:0,refresh:0,next:[east]}
  p.marker=null
  return 'GPS · West ridge then East ridge. Drive or ask a guide.'
 }
 if(op==='waypoint'){
  const pin=resolve(s,plan,m.lab.x,m.lab.z)
  if(!pin)return 'Choose a point inside Tiny Town.'
  if(p.gps?.next?.length||p.gps?.done)Object.assign(pin,{done:p.gps.done,next:p.gps.next})
  p.gps=pin;p.marker=null
  const driver=active(s)
  if(driver)ride(s,plan,p,s.bots.indexOf(driver))
  return 'GPS · '+pin.label
 }
 if(op==='travelPin'){
  const pin=p.gps
  if(!pin)return missing
  if(s.bots.some(b=>b.job))return 'Finish or cancel your ride first.'
  const site=pin.lot!=null&&s.sites?.find(t=>t.ready&&t.lot===pin.lot&&t.id===pin.id)
  const seq=p.visitSeq
  const result=labAction(s,plan,0,site?{op:'visitSite',lot:pin.lot}:{op:'travel',x:pin.x,z:pin.z})
  if(seq!==p.visitSeq)delete p.gps
  return result
 }
 if(op==='clearWaypoint'||p.gps&&/^(?:clear|remove|delete|cancel|stop) (?:my |the )?(?:(?:gps|map) )?(?:gps|way ?point|route|directions|pin|marker|navigation)$/.test(line)){
  if(active(s))requestCar(s,p,0,0,'cancelCar',plan)
  delete p.gps
  return 'Waypoint cleared.'
 }
 if(driveOrder.test(line)||routeOrder(line)==='road')return ride(s,plan,p,bot)
 if(/^(?:show|open) (?:the |my )?(?:gps|waypoint)$/.test(line))return 'map'
}

export function gpsStep(s,plan,p){
 const pin=p.gps
 if(!pin||pin.hold||p.room||p.onFinch||s.airTaxi?.dest?.gps&&!['return','idle'].includes(s.airTaxi.stage))return
 const driver=active(s),j=driver?.job
 if(p.marker&&!driver){delete p.gps;return}
 if(j?.onboard){
  pin.blocked=!!j.blocked
  pin.path=bends(j.path||[])
  pin.refresh=0
  return
 }
 if(distance(p,pin)>2.2)pin.away=true
 if(!driver&&pin.away&&distance(p,pin)<2){
  if(!advanceStop(p))delete p.gps
  p.notice='Reached '+pin.label+(p.gps?' · Next '+p.gps.label:'')
  return
 }
 // Trim passed corners and replan when the player deviates, changes
 // vehicles or encounters new construction. Never pathfind in the renderer.
 const c=s.cars[p.car]||s.cars[p.ride]
 if(pin.path&&--pin.refresh>0&&pin.car===!!c&&Math.hypot(pin.ox-p.x,pin.oz-p.z)<4){
  while(pin.path.length&&Math.hypot(pin.path[0][0]-p.x,pin.path[0][1]-p.z)<2)pin.path.shift()
  return
 }
 const path=groundRoute(s,plan,c||p,pin,{walk:!c&&!!s.city?.items.length})
 pin.path=bends(!path.length&&!c?groundRoute(s,plan,p,pin,{walk:true}):path)
 pin.blocked=!pin.path.length&&distance(p,pin)>4
 pin.ox=p.x;pin.oz=p.z;pin.car=!!c;pin.refresh=120
}
