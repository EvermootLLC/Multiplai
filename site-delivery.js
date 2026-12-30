import {byTruck,stopTruck} from './trucking.js?v=haul2'
import {navigate,forget,rest} from './navigation.js?v=sides1'
import {waypoints} from './walk-to.js?v=ward2'
import {groundRoute,bends} from './gps-route.js?v=ward2'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const carriers=(s,t)=>[...(t.crew||[]).map(i=>s.people[i]),s.bots[t.bot]].filter(Boolean)
const paths=new WeakMap()
function route(s,plan,o,target,r){
 if(!r)return waypoints(s,plan,o,target)||bends(groundRoute(s,plan,o,target,{walk:true})).map(([x,z])=>({x,z})).concat([target])
 const a=Math.atan2(o.z-target.z,o.x-target.x)
 for(const turn of [0,1.2,-1.2,Math.PI,2.2,-2.2]){
  const path=waypoints(s,plan,o,{x:target.x+r*Math.cos(a+turn),z:target.z+r*Math.sin(a+turn)})
  if(path)return path
 }
}
// The project cost is already in escrow. Track custody here without
// adding another inventory. Preserve the pickup location on a crew change.
export function unload(s,t){
 const f=t.freight
 if(!f||f.arrived)return
 const o=carriers(s,t).find(q=>q.name===f.by)
 if(o){
  stopTruck(s,null,o,f.truck)
  if(f.loaded&&!f.handoff)f.handoff={x:o.x,z:o.z}
  delete o.haul
 }
 delete f.by;delete f.wait;paths.delete(f)
}
export function haulToSite(s,plan,t,goal){
 const f=t.freight
 if(!f||f.arrived)return
 f.elapsed=(f.elapsed||0)+1
 const where=f.handoff?'handoff':!f.loaded?'stockpile':f.boards&&!f.milled?'mill':'site'
 const dest=where==='handoff'?f.handoff:where==='site'?goal:s.camp.items.find(q=>q.communal&&q.kind===where)
 if(!dest)return
 const team=carriers(s,t)
 let o=team.find(q=>q.name===f.by)
 if(!o){
  const eligible=team.filter(q=>!q.fall&&q!==s.bots[t.bot]).sort((a,b)=>dist(a,dest)-dist(b,dest))
  o=eligible[0]||s.bots[t.bot]
  f.by=o.name;forget(o);delete o.atWork
 }
 if(o.fall)return o
 f.stage=where
 if(f.loaded&&!f.handoff)o.haul=f.milled?'planks':'stone'
 if(where==='site'){
  const d=s.camp.crew.town,job=d.current?.lot===t.lot?d.current:d.parallel
  if(job&&byTruck(s,plan,o,f,dest,job.cost,job.name)){paths.delete(f);return o}
 }
 const range=where==='site'||where==='handoff'?1.15:3
 if(dist(o,dest)>range||o.air||o.traverse){
  let path=paths.get(f)
  if(!path||path.rev!==s.city.rev||path.until<=s.streetTick){
   const points=route(s,plan,o,dest,range===3?(where==='mill'?2.66:2.12):0)
   paths.set(f,path={points,rev:s.city.rev,until:s.streetTick+(points?300:60)})
  }
  if(!path.points){navigate(s,plan,o,dest,5.4,1/60);return o}
  while(path.points.length&&dist(o,path.points[0])<.35)path.points.shift()
  const target=path.points[0]||dest
  if(!path.probe||path.probe.target!==target||dist(o,target)<path.probe.d-.15)path.probe={target,d:dist(o,target),at:s.streetTick}
  if(s.streetTick-path.probe.at>90){
   forget(o);paths.delete(f)
   navigate(s,plan,o,dest,4,1/60)
  }else navigate(s,plan,o,target,6.8,1/60)
  return o
 }
 rest(s,plan,o,1/60)
 if((f.wait=(f.wait||0)+1)<21)return o
 delete f.wait;paths.delete(f);forget(o)
 if(where==='handoff')delete f.handoff
 else if(where==='stockpile')f.loaded=s.streetTick
 else if(where==='mill')f.milled=s.streetTick
 else{
  f.arrived=s.streetTick;delete o.haul
  if(o===s.bots[t.bot])delete t.via
  if(t.routes)delete t.routes[o.id]
 }
 return o
}
