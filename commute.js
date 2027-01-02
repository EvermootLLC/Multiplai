import {disembark} from './squad.js?v=ops12'
import {linked} from './street-network.js?v=ops11'
import {publicTrip} from './transit.js?v=ops11'
import {vehicles} from './capacity.js?v=density1'
import {parcel} from './land.js?v=plots1'
import {steerToPin} from './gps-driver.js?v=ops11'
import {groundRoute} from './gps-route.js?v=ops11'
import {car,recover} from './physics.js?v=ops11'
import {navigate,forget} from './navigation.js?v=ops10'

const distance=(p,c)=>Math.hypot(p.x-c.x,p.z-c.z)
const bay=(s,plot,id)=>{
 const q=parcel(plot-6,s.sites)
 if(q?.door){
  const {x,z,nx,nz}=q.door,side=[-5,5,-10,10][id%4]
  return {x:x+nx*4-nz*side,z:z+nz*4+nx*side}
 }
 return {x:q.x+[-13,-6,6,13][id%4],z:q.z-3.6}
}
function clearBay(s,plot,spot){
 if(plot<=36)return true
 if(Math.abs(spot.x)>128||Math.abs(spot.z)>116)return false
 return !s.sites.some(t=>{
  const b=t.placement?.exterior
  if(b)return Math.abs(spot.x-b.x)<b.w/2+2.8&&Math.abs(spot.z-b.z)<b.d/2+2.8
  const q=parcel(t.lot)
  return Math.abs(spot.x-q.x)<21&&spot.z>q.z-2.8&&spot.z<q.z+29
 })
}
export function parkingClear(s,plot,index){
 if(!parcel(plot-6,s.sites))return false
 const spot=bay(s,plot,index)
 // Avoid materializing a new car on top of a walker arriving at the
 // adjacent property. The buyer keeps their money and retries later.
 if(s.people?.some(o=>!o.resident?.inside&&!(o.ride>=0)&&!o.onTransit&&!o.onFinch&&distance(spot,o)<2.8))return false
 return clearBay(s,plot,spot)&&![...s.cars,...s.players,...s.bots].some(o=>o&&distance(spot,o)<4)
}
// Keep a stable slot for each household member, even when jobs change.
// Existing saves already have reserved cars and must never be charged twice.
const models=['Comet','Outpost','Howler','Rivet']
export function planDay(s,p,index){
 const r=p.resident
 if(!r.schedule){
  const start=420+index%8*60+Math.floor(index/8)*15
  r.schedule={start,end:start+420,index,day:-1,park:r.home}
 }
 const t=r.schedule
 if(!t.model){
  const owned=s.cars.find(c=>c.ownerId===p.id)
  if(owned){t.model=owned.model;return}
  t.target=models[t.index%4]
  t.price=[6,7,8,7][t.index%4]
  // Neighbors with a short walk can spend the first payday locally.
  t.shortWalk=distance(parcel(r.home-6,s.sites),parcel(r.shop-6,s.sites))<=48
 }
}
export function buyCar(s,p){
 if(s.scenario==='western')return
 const r=p.resident,t=r.schedule
 if(s.freeLand&&!s.city.items.some(o=>o.kind==='road'))return
 if(!s.privateCars||!t?.target||r.phase!=='home'||!r.moved||r.shop==null||s.work.economy.firms[r.shop]?.closed)return
 // Off-site commuters have no parking bay. Keep their savings and model
 // preference intact until they move into a new home.
 if(!parcel(r.home-6,s.sites)){t.wait='Waiting for a home';return}
 if((r.cash||0)-(r.due||0)<t.price)return
 t.wait=s.cars.length>=vehicles?'Fleet full':!parkingClear(s,r.home,t.index)?'Parking blocked':null
 if(t.wait||s.cars.some(c=>c.ownerId===p.id))return
 const spot=bay(s,r.home,t.index)
 const c=car(t.target,spot.x,spot.z,0)
 c.ownerId=p.id;c.reserved=-10-p.id
 s.cars.push(c)
 r.cash-=t.price
 t.model=c.model;t.paid=t.price;t.bought=s.minutes;t.park=r.home
 delete t.target
 const e=s.work.economy
 e.imports+=t.price
 e.vehicleSales=(e.vehicleSales||0)+1
 e.log.unshift({id:p.id,kind:c.model,amount:-t.price,plot:r.home})
 e.log.length=Math.min(e.log.length,8)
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
 // A demolition can retire a destination while its occupant is en route.
 // Use the normal exit clearance checks, retrying if every side is blocked.
 if(r.phase==='away'&&r.inside==='car'){
  const car=s.cars.find(c=>c.ownerId===p.id)
  if(car){
   if(car.driver===car.reserved)car.driver=-1
   if(!disembark(s,plan,p,car))return true
  }
  delete t.ride;delete t.park;delete r.inside
  r.byCar=false
  return true
 }
 if(r.phase==='away'&&p.transit?.aboard){
  p.transit.exit=true
  return publicTrip(s,plan,p,null,h)
 }
 if(t.until>s.minutes)return true
 const plot=r.phase==='to work'?r.shop:r.phase==='to market'?r.store:r.phase==='heading home'?r.home:null
 if(plot==null||!parcel(plot-6,s.sites))return false
 if(publicTrip(s,plan,p,plot,h))return true
 if(s.freeLand&&r.byCar&&!t.ride&&r.steps?.length&&r.connectedAt!==s.city.rev){
  r.connectedAt=s.city.rev
  if(!linked(s.city,p,r.steps.at(-1)))r.byCar=false
 }
 if(!t.model||!r.byCar)return false
 if(plot===t.park){
  if(r.steps.length>1)r.steps=r.steps.slice(-1)
  return false
 }
 const c=s.cars.find(o=>o.ownerId===p.id)
 if(!c)return false
 if(!t.ride&&s.players.some(o=>o&&(s.cars[o.car]===c||s.cars[o.ride]===c)))return false
 if(!t.ride){
  if(distance(p,c)>2.35){
   navigate(s,plan,p,c,2.8,h)
   return true
  }
  // Reserve the single-width stretches and junctions still ahead of
  // other commuters. Wait at the curb instead of backing up in traffic.
  t.retry=(t.retry||0)-h
  if(t.retry>0)return true
  // Eight households share four bays per destination. Reserve a free
  // one before leaving and retry from the curb when all four are taken.
  let dest
  for(let n=0;n<4;n++){
   const spot=bay(s,plot,t.index+n)
   if(clearBay(s,plot,spot)&&!s.cars.some(o=>o!==c&&distance(o,spot)<4)&&
      !s.people.some(o=>o.resident?.schedule?.ride&&distance(o.resident.schedule.ride.bay,spot)<4)){
    dest=spot;break
   }
  }
  if(!dest){t.retry=1;return true}
  const path=groundRoute(s,plan,c,dest,{traffic:true})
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
 if(c.q||c.spin){
  t.rest=c.settled?(t.rest||0)+h:0
  if(t.rest>6&&!s.players.some(o=>o&&distance(o,c)<2.2)){
   recover(c);t.rest=0;delete t.ride.path
  }
  return true
 }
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
