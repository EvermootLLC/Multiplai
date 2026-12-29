import {timetable,vehicle,planRide} from './transit-lines.js?v=orders1'
import {connect} from './careers.js?v=orders1'
import {stops,nearestStop,lines,train,journey,service} from './network.js?v=blank1'
import {forget,navigate} from './navigation.js?v=orders1'
import {resetMotion,clear} from './traversal.js?v=high1'
import {groundRoute,bends} from './gps-route.js?v=orders1'

const followers=(s,p)=>{
 const id=s.players.indexOf(p)
 return [...s.bots,...s.people].filter(o=>o.leader===id&&!o.tactic)
}
export function requestTransit(s,plan,p,m){
 if(m.op==='travelMode'){
  s.privateCars=m.value==='car'
  return s.privateCars?'Residents will drive or walk on their next outing.':'Residents will use public transport on their next outing.'
 }
 if(m.op==='endTransit'){
  if(p.transit?.aboard){p.transit.exit=true;return 'Leaving at the next station.'}
  delete p.transit;forget(p);return 'Trip cancelled.'
 }
 if(p.gps||p.transit||p.room||p.fall||p.air||p.traverse||p.car>=0||p.ride>=0||p.grip||p.onFinch||
    s.crate.holder>=0||s.bots.some(o=>o.job))return 'Start on foot with empty hands. End rides first.'
 const team=followers(s,p)
 if(team.some(o=>o.ride>=0||o.onFinch||o.boarding||o.building||o.grip||o.fall||o.transit?.aboard))
  return 'Wait for everyone to be free and on foot.'
 if(s.freeLand){
  const dest=timetable(s.city).stops[m.value]
  if(!dest)return 'Choose a destination stop.'
  p.transit=planRide(s.city,p,dest.gate,dest.id)
  if(!p.transit)return 'No ride from here. Move closer to a connected stop.'
 }else{
 if(!Number.isInteger(m.value)||!stops[m.value])return 'Choose a station.'
 const a=nearestStop(p)
 if(a.id===m.value)return 'Already near '+a.code
 p.transit=journey(a.id,m.value)
 }
 p.transit.size=1+team.length
 for(const o of team){
  // A recruited commuter can resume walking to their own goal after dismissal.
  if(o.transit){delete o.transit;if(o.resident)o.resident.walkTrip=true}
 }
 forget(p)
 return p.transit.phase
}
function leave(s,plan,party,station){
 const gate=(s.freeLand?timetable(s.city).stops:stops)[station].gate,spots=[]
 // Find space for everybody before releasing a single seat.
 for(const dz of [0,.95,1.9,2.85]){
  for(const d of [0,1,-1,2,-2,3,-3,4,-4]){
   const x=gate.x+d,z=gate.z+dz
   if(!clear(s,plan,x,z,0))continue
   spots.push({x,z})
   if(spots.length!==party.length)continue
   party.forEach((o,i)=>{
    Object.assign(o,spots[i],{vx:0,vz:0,walking:false})
    delete o.onTransit
    resetMotion(o);forget(o)
   })
   return true
  }
 }
 return false
}
export function transitStep(s,plan,p,h){
 const j=p.transit,l=j.legs[0],table=s.freeLand?timetable(s.city):null
 const stations=table?.stops??stops,routes=table?.lines??lines,line=routes[l.line],name=line.name
 const ride=unit=>table?vehicle(line,unit,s.streetTick,s.players[0]?.serviceOffsets):service(l.line,unit,s.streetTick)
 const rail=table?line.rail:l.line===train
 const team=j.size>1?followers(s,p).filter(o=>!j.aboard||o.onTransit):[]
 if(!j.aboard){
  const gate=stations[l.start].gate
  // The plaza boulevard is wider. Don't accept an approach in the traffic lane.
  if(Math.hypot(p.x-gate.x,p.z-gate.z)>1.4||!table&&stations[l.start].z===6&&p.z<10.08){
   if(!j.path||!(j.ttl-->0)){
    j.path=bends(groundRoute(s,plan,p,gate,{walk:true})).map(([x,z])=>({x,z}))
    j.ttl=150
   }
   if(j.path.length&&Math.hypot(p.x-j.path[0].x,p.z-j.path[0].z)<.65)j.path.shift()
   navigate(s,plan,p,j.path[0]??gate,p.resident?2.8:4,h)
   if((j.walk=(j.walk||0)+h)>(table?65:35)){
    delete p.transit;forget(p)
    if(p.resident)p.resident.walkTrip=true
    else p.notice='Stop inaccessible. Move closer and try again.'
   }
   return
  }
  p.walking=false;p.vx=p.vz=0
  const ready=team.filter(o=>!o.fall&&!o.air&&!o.traverse&&Math.hypot(o.x-gate.x,o.z-gate.z)<5.5).length
  if(ready<team.length){
   j.phase='Gathering at '+stations[l.start].code+' · '+(ready+1)+'/'+(team.length+1)
   return
  }
  j.phase=(j.full?'Waiting for seats · ':'Waiting for ')+name+' · '+stations[l.start].code
  for(let unit=0;unit<(line.units??4);unit++){
   const v=ride(unit)
   if(v.station!==l.start||v.dir!==l.dir)continue
   let count=0
   for(const o of [...s.people,...s.players]){
    const ride=o?.transit
    if(ride?.aboard&&ride.unit===unit&&ride.legs[0].line===l.line)count+=ride.size||1
   }
   if(count+team.length+1>(rail?32:12)){j.full=true;continue}
   delete j.full
   for(const o of team){
    forget(o)
    Object.assign(o,{onTransit:true,walking:false,vx:0,vz:0,vy:0})
   }
   j.aboard=true;j.unit=unit;delete j.path
   if(p.resident)p.resident.inside='transit'
   const stats=s.boardings??={bus:0,train:0}
   stats[rail?'train':'bus']+=1+team.length
   break
  }
  if(!j.aboard)return
 }
 const v=ride(j.unit)
 Object.assign(p,{x:v.x,z:v.z,y:v.y+1,a:table?v.angle+Math.PI/2:l.line===train?(v.dir===1?Math.PI:0):v.dir*Math.PI/2})
 for(const o of team){o.x=p.x;o.y=p.y;o.z=p.z;o.a=p.a}
 j.phase=name+' → '+stations[l.end].code+(j.manual&&!j.exit?' · Hold forward to drive, release to brake':'')
 if(v.station==null||v.station!==l.end&&!(j.exit&&v.station!==l.start))return
 if(!leave(s,plan,[p,...team],v.station)){
  j.phase='Platform blocked · '+stations[v.station].code
  return
 }
 j.legs.shift();j.aboard=false;j.walk=0
 if(p.resident)delete p.resident.inside
 if(j.exit||!j.legs.length){
  if(!j.exit&&p.career){p.career.trips++;p.career.dirty=true;for(const q of team)connect(s,p,q,'Travelled together')}
  delete p.transit
  if(p.resident){p.resident.steps=p.resident.steps.slice(-1);p.resident.walkTrip=true}
  else p.notice=(team.length?'Squad arrived · ':'Arrived · ')+stations[v.station].code
 }else j.phase='Transfer · '+routes[j.legs[0].line].name
}
export function publicTrip(s,plan,p,plot,h){
 const r=p.resident
 if(p.transit){transitStep(s,plan,p,h);return true}
 if(r.walkTrip||!s.lab||r.schedule?.ride)return false
 // Finish an outing using the original mode, keeping a private car with
 // its owner until they return home even if the preference changes.
 if(r.byCar)return false
 if(s.freeLand){
  if(!s.city.lines?.length||!r.steps?.length)return false
  const dest=r.steps.at(-1)
  const trip=planRide(s.city,p,dest)
  if(!trip){r.walkTrip=true;return false}
  p.transit=trip
  forget(p);transitStep(s,plan,p,h);return true
 }
 const custom=plot>36&&s.sites?.find(o=>o.lot===plot-6)?.placement
 const end=custom?nearestStop(custom.door):stops.find(o=>o.lot===plot-6)
 if(!end)return false
 const start=nearestStop(p)
 if(start.id===end.id)return false
 p.transit=journey(start.id,end.id)
 forget(p);transitStep(s,plan,p,h);return true
}
