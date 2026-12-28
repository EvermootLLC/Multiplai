import {stops,nearestStop,lines,train,journey,service} from './network.js?v=transit1'
import {forget,navigate} from './navigation.js?v=hills1'
import {resetMotion,clear} from './traversal.js?v=hills1'
import {groundRoute,bends} from './gps-route.js?v=transit1'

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
    s.crate.holder>=0||s.bots.some(o=>o.job||o.leader!=null)||s.people.some(o=>o.leader!=null))return 'Start on foot with empty hands. End rides and dismiss followers first.'
 if(!Number.isInteger(m.value)||!stops[m.value])return 'Choose a station.'
 const a=nearestStop(p)
 if(a.id===m.value)return 'Already near '+a.code
 p.transit=journey(a.id,m.value)
 forget(p)
 return p.transit.phase
}
function leave(s,plan,p,station){
 const gate=stops[station].gate
 for(const d of [0,1,-1,2,-2,3,-3,4,-4]){
  if(!clear(s,plan,gate.x+d,gate.z,0))continue
  Object.assign(p,{x:gate.x+d,z:gate.z,vx:0,vz:0,walking:false})
  resetMotion(p);forget(p);return true
 }
 return false
}
export function transitStep(s,plan,p,h){
 const j=p.transit,l=j.legs[0],name=lines[l.line].name
 if(!j.aboard){
  const gate=stops[l.start].gate
  if(Math.hypot(p.x-gate.x,p.z-gate.z)>1.4){
   if(!j.path||!(j.ttl-->0)){
    j.path=bends(groundRoute(s,plan,p,gate,{walk:true})).map(([x,z])=>({x,z}))
    j.ttl=150
   }
   if(j.path.length&&Math.hypot(p.x-j.path[0].x,p.z-j.path[0].z)<.65)j.path.shift()
   navigate(s,plan,p,j.path[0]??gate,p.resident?2.8:4,h)
   if((j.walk=(j.walk||0)+h)>35){
    delete p.transit;forget(p)
    if(p.resident)p.resident.walkTrip=true
    else p.notice='Stop inaccessible. Move closer and try again.'
   }
   return
  }
  p.walking=false;p.vx=p.vz=0
  j.phase='Waiting for '+name+' · '+stops[l.start].code
  for(let unit=0;unit<4;unit++){
   const v=service(l.line,unit,s.streetTick)
   if(v.station!==l.start||v.dir!==l.dir)continue
   const count=[...s.people,...s.players].filter(o=>o?.transit?.aboard&&o.transit.unit===unit&&o.transit.legs[0].line===l.line).length
   if(count>=(l.line===train?32:12))continue
   j.aboard=true;j.unit=unit;delete j.path
   if(p.resident)p.resident.inside='transit'
   const stats=s.boardings??={bus:0,train:0}
   stats[l.line===train?'train':'bus']++
   break
  }
  if(!j.aboard)return
 }
 const v=service(l.line,j.unit,s.streetTick)
 Object.assign(p,{x:v.x,z:v.z,y:v.y+1,a:l.line===train?(v.dir===1?Math.PI:0):v.dir*Math.PI/2})
 j.phase=name+' → '+stops[l.end].code
 if(v.station==null||v.station!==l.end&&!(j.exit&&v.station!==l.start))return
 if(!leave(s,plan,p,v.station))return
 j.legs.shift();j.aboard=false;j.walk=0
 if(p.resident)delete p.resident.inside
 if(j.exit||!j.legs.length){
  delete p.transit
  if(p.resident){p.resident.steps=p.resident.steps.slice(-1);p.resident.walkTrip=true}
  else p.notice='Arrived · '+stops[v.station].code
 }else j.phase='Transfer · '+lines[j.legs[0].line].name
}
export function publicTrip(s,plan,p,plot,h){
 const r=p.resident
 if(p.transit){transitStep(s,plan,p,h);return true}
 if(r.walkTrip||!s.lab||r.schedule?.ride)return false
 // Finish an outing using the original mode, keeping a private car with
 // its owner until they return home even if the preference changes.
 if(r.byCar)return false
 const end=stops.find(o=>o.lot===plot-6)
 if(!end)return false
 const start=nearestStop(p)
 if(start.id===end.id)return false
 p.transit=journey(start.id,end.id)
 forget(p);transitStep(s,plan,p,h);return true
}
