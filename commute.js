import {parcel} from './land.js?v=squadflight1'
import {steerToPin} from './gps-driver.js?v=lanes1'
import {groundRoute} from './gps-route.js?v=lanes1'
import {car} from './physics.js?v=hills1'
import {navigate,forget} from './navigation.js?v=hills1'

const distance=(p,c)=>Math.hypot(p.x-c.x,p.z-c.z)
const bay=(plot,id)=>{
 const q=parcel(plot-6)
 return {x:q.x+[-13,-6,6,13][id%4],z:q.z-3.6}
}
export function parkingClear(s,plot,index){
 const spot=bay(plot,index)
 return ![...s.cars,...s.players,...s.bots].some(o=>o&&distance(spot,o)<4)
}
export function assignCar(s,p,index){
 const r=p.resident,spot=bay(r.home,index)
 if(s.cars.length>=15||!parkingClear(s,r.home,index))return
 const c=car(['Comet','Outpost','Howler','Rivet'][index],spot.x,spot.z,0)
 c.ownerId=p.id;c.reserved=-10-p.id
 r.schedule={start:420+index*60,end:840+index*60,index,day:-1,park:r.home}
 s.cars.push(c)
}
export function due(s,r){
 const t=r.schedule
 if(!t)return true
 const day=Math.floor(s.minutes/1440),now=s.minutes%1440
 return t.day<day&&now>=t.start&&now<t.end
}
// Keep the normal payroll, shopping and front-door walking steps. Only
// replace the long pavement leg between two addresses with a car trip.
export function commute(s,plan,p,h){
 const r=p.resident,t=r.schedule
 if(!t)return false
 if(t.until>s.minutes)return true
 const plot=r.phase==='to work'?r.shop:r.phase==='to market'?r.store:r.phase==='heading home'?r.home:null
 if(plot==null||!parcel(plot-6))return false
 if(plot===t.park){
  if(r.steps.length>1)r.steps=r.steps.slice(-1)
  return false
 }
 const c=s.cars.find(o=>o.ownerId===p.id)
 if(!c)return false
 if(!t.ride){
  if(distance(p,c)>2.35){
   navigate(s,plan,p,c,2.8,h)
   return true
  }
  // Reserve the single-width stretches and junctions still ahead of
  // other commuters. Wait at the curb instead of backing up in traffic.
  t.retry=(t.retry||0)-h
  if(t.retry>0)return true
  const dest=bay(plot,t.index),path=groundRoute(s,plan,c,dest,{traffic:true})
  const occupied=s.people.some(o=>{
   const other=o.resident?.schedule?.ride
   if(!other?.path?.length||other.still>4)return false
   for(let i=0;i<other.path.length;i+=3){
    const [x,z]=other.path[i]
    for(let j=0;j<path.length;j+=3)if(Math.abs(x-path[j][0])<6&&Math.abs(z-path[j][1])<6)return true
   }
   return false
  })
  if(occupied){t.retry=.6;return true}
  forget(p)
  t.ride={onboard:true,bay:dest,path,refresh:1.3}
  c.driver=c.reserved
  r.inside="car";p.walking=false
 }
 p.x=c.x;p.z=c.z;p.a=c.a
 const result=steerToPin(s,plan,p,c,p,t.ride,h)
 if(result==='blocked'){
  // Retry a changed route when a driveway is obstructed.
  delete t.ride.path;t.ride.still=0;t.ride.blocked=0
 }
 if(result==='arrived'){
  t.park=plot
  delete t.ride;delete r.inside;c.driver=-1
  p.z+=1.95
  r.steps=r.steps.slice(-1)
  forget(p)
 }
 return true
}
