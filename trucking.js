// Haulage shares the street graph, driver seats and vehicle physics. The
// load is a view of the existing invoice or project escrow, never new stock.
import {network} from './street-network.js?v=ops11'
import {car,drive} from './physics.js?v=ops11'
import {specs} from './catalog.js'
import {signalBrake} from './signals.js?v=blank1'
import {vehicles} from './capacity.js?v=density1'
import {disembark} from './squad.js?v=ops12'
import {forget,navigate,rest} from './navigation.js?v=ops10'
import {waypoints} from './walk-to.js?v=ops11'
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const dt=1/60
const truckFor=(s,r)=>s.cars.find(c=>c.freighter===r.id)
const roads=new WeakMap()
function streets(city){
 const {nodes}=network(city)
 if(roads.has(nodes))return roads.get(nodes)
 // Destination trips also use spurs leading off the through-traffic core.
 const links=nodes.map(n=>n.next.slice())
 for(const p of nodes)for(const k of p.next)if(!links[k].includes(p.i))links[k].push(p.i)
 const graph={nodes,links};roads.set(nodes,graph)
 return graph
}
function closest(graph,point,r){
 let q
 for(const n of graph.nodes){
  if(n.size<3.5||Math.abs(n.x-point.x)>r||Math.abs(n.z-point.z)>r)continue
  const d=gap(n,point)
  if(d<r){q=n;r=d}
 }
 return q
}
export function roadTrip(city,start,end,radius=29){
 const graph=streets(city),{nodes,links}=graph
 const a=closest(graph,start,radius),b=closest(graph,end,12)
 if(!a||!b||a.group!==b.group||gap(a,b)<7)return
 const seen=new Int32Array(nodes.length).fill(-1),queue=[a.i]
 seen[a.i]=a.i
 for(const k of queue){
  if(k===b.i)break
  for(const j of links[k])if(seen[j]===-1&&nodes[j].size>=3.5){
   seen[j]=k;queue.push(j)
  }
 }
 if(seen[b.i]<0)return
 const path=[b]
 while(path.at(-1)!==a)path.push(nodes[seen[path.at(-1).i]])
 path.reverse()
 if(path.length<8||path.length>gap(start,end)*2+18)return
 // Ease onto the shoulder only at the two loading bays.
 const line=path.map((n,i)=>{
  const u=path[Math.max(i-2,0)],v=path[Math.min(path.length-1,i+2)]
  const angle=Math.atan2(v.x-u.x,u.z-v.z)
  const edge=Math.max(0,1-Math.min(i,path.length-1-i)/9)
  const off=Math.min(1.45,n.size*.19)+edge*Math.min(2.1,n.size*.4)
  return [n.x+off*Math.cos(angle),n.z+off*Math.sin(angle)]
 })
 return {line,start:{x:line[0][0],z:line[0][1]},end:{x:line.at(-1)[0],z:line.at(-1)[1]}}
}
function available(s,plan,pt){
 return !plan.blocks.some(([,x,z,w,d])=>Math.abs(x-pt.x)<w/2+2.45&&Math.abs(z-pt.z)<d/2+2.45)&&
 ![...s.players,...s.people,...s.bots,...s.cars,...s.props,s.crate,...s.camp.items].some(q=>q&&!q.hidden&&!q.resident?.inside&&gap(pt,q)<(q.model?5:q.communal?3.7:2.7))
}
function assign(s,plan,o,trip){
 if(s.scenario==='western')return
 const pool=s.cars.filter(c=>c.freighter)
 const parked=pool.filter(c=>!c.run&&c.driver===-1&&!c.q&&!c.spin&&Math.abs(c.v)<.2)
  .sort((a,b)=>gap(a,trip.start)-gap(b,trip.start))
 let truck=parked.find(c=>gap(c,trip.start)<10)
 if(!truck&&pool.length<2&&s.cars.length<vehicles){
  for(let j=0;j<Math.min(12,trip.line.length-6);j+=2){
   const [x,z]=trip.line[j],next=trip.line[j+3]
   if(!available(s,plan,{x,z}))continue
   truck=car('Anvil',x,z,Math.atan2(next[0]-x,z-next[1]))
   truck.freighter=(s.camp.crew.truckCount=(s.camp.crew.truckCount||0)+1)
   truck.shared=true
   truck.reserved=-1000-truck.freighter
   s.cars.push(truck)
   break
  }
 }
 return truck
}
const rear=c=>({x:c.x-2.86*Math.sin(c.a),z:c.z+2.86*Math.cos(c.a)})
const walking=new WeakMap()
function approach(s,plan,o,r,c){
 const bay=rear(c)
 if(gap(o,bay)<.76&&!o.air&&!o.traverse){
  walking.delete(r)
  rest(s,plan,o,dt);o.a=Math.atan2(c.x-o.x,o.z-c.z)
  return true
 }
 let path=walking.get(r)
 if(!path||gap(path.end,bay)>.8){
  const via=waypoints(s,plan,o,bay)
  if(!via)return false
  walking.set(r,path={end:bay,via})
 }
 while(path.via.length&&gap(o,path.via[0])<.34)path.via.shift()
 navigate(s,plan,o,path.via[0]||bay,6.6,dt)
}
function alight(s,plan,o,c){
 if(!(o.ride>=0))return true
 if(!disembark(s,plan,o,c))return false
 c.driver=-1
 delete o.freightRide
 return true
}
function park(c){
 if(!c)return
 c.driver=-1;c.stopping=true
 delete c.run;delete c.load;delete c.freightRoute
}
export function stopTruck(s,plan,o,r){
 if(!r?.id||r.done)return
 const c=truckFor(s,r)
 if(c?.run===o.name){
  if(o.ride===s.cars.indexOf(c)){
   if(!alight(s,plan||{blocks:[]},o,c)){
    o.ride=-1;o.seat=null;delete o.freightRide
    o.x=c.x+2.3*Math.cos(c.a);o.z=c.z+2.3*Math.sin(c.a)
    o.vx=o.vz=o.vy=0
   }
  }
  park(c)
 }
 delete o.campWork
 r.done=true;r.phase='On foot'
 walking.delete(r);forget(o)
}
function guide(s,c,o,j){
 // Follow successive road samples even after a construction edit. At a
 // dead end the driver can back out without a U-turn across a pavement.
 const path=j.path
 const range=([x,z])=>Math.hypot(x-c.x,z-c.z)
 let k=0
 for(let i=1;i<Math.min(13,path.length);i++)if(range(path[i])<range(path[k]))k=i
 if(k)path.splice(0,k)
 const d=gap(c,j.bay),speed=Math.abs(c.v)
 const stop=()=>drive(c,{brake:true,f:0,r:0},dt)
 if(d<1.35&&path.length<6){
  stop()
  if(speed<.12)return 'arrived'
  return
 }
 const aim=path.find((q,i)=>i>=4&&range(q)>3.6+speed*.12)||path.at(-1)
 const angle=Math.atan2(aim[0]-c.x,c.z-aim[1])-c.a
 const gear=Math.cos(angle)<(j.reverse?.1:-.38)?-1:1
 j.reverse=gear<0
 const error=Math.atan2(Math.sin(angle)*gear,Math.cos(angle)*gear)
 const spec=specs[c.model],lock=Math.min(.79,spec.lock*1.43)/(1+.006*speed*speed)
 const turn=gear*Math.atan2(2*spec.base*Math.sin(error),Math.max(2,range(aim)))/lock
 const a=path[Math.min(10,path.length-1)],bend=Math.abs(Math.sin(Math.atan2(a[0]-c.x,c.z-a[1])-angle))
 const v=Math.min(gear<0?5.7:9.4,Math.abs(error)>.44||bend>.29?4.1:10,Math.max(1.5,(d-.65)*1.32))
 const u=Math.sin(c.a)*gear,w=-Math.cos(c.a)*gear
 const ahead=q=>{
  if(!q||q===c||q===o||q.ride>=0||q.car>=0||q.onTransit||q.onFinch||q.job?.driving||q.resident?.inside)return false
  const x=q.x-c.x,z=q.z-c.z,l=x*u+z*w
  return l>0&&l<(q.model?5:3)+speed*speed/14&&Math.abs(x*w-z*u)<(q.model?2.06:1.5)
 }
 const red=signalBrake(s,c,gear<0)
 const brake=red||s.cars.some(ahead)||s.bots.some(ahead)||s.people.some(ahead)||s.players.some(ahead)||speed>v+.6
 drive(c,{brake,f:gear*v/(gear<0?Math.min(6,spec.limit*.35):spec.limit),r:Math.max(-1,Math.min(1,turn))},dt)
 if(!j.check||j.check.n>path.length+1||red)j.check={n:path.length,at:s.streetTick}
 if(s.streetTick-j.check.at>300)return 'blocked'
}
export function returnOption(s,o,offer){
 if(s.camp.crew.trucksOff)return
 for(const c of s.cars)if(c.freighter&&c.depot&&!c.run&&c.driver===-1&&!c.q&&!c.spin&&gap(c,c.depot)>15&&gap(o,c)<65&&
   s.streetTick>=(c.retry||0))offer('returnTruck'+c.freighter,Math.max(28,74-gap(o,c)*.65),'Return truck','Park at loading bay',c,0,{back:c.freighter,bay:true})
}
export function returnTruck(s,plan,o,t){
 const c=s.cars.find(q=>q.freighter===t.back)
 if(!c||c.driver>=0||c.run&&c.run!==o.name||s.camp.crew.trucksOff)return 'skip'
 if(!t.truck){
  const trip=roadTrip(s.city,c,c.depot,6)
  c.retry=s.streetTick+2400
  if(!trip||s.cars.some(q=>q!==c&&gap(q,trip.end)<5))return 'skip'
  t.truck={id:t.back,started:s.streetTick,phase:'To truck'}
  c.run=o.name;c.freightRoute={onboard:true,bay:trip.end,path:trip.line,rev:s.city.rev}
 }
 const r=t.truck
 if(c.settled||s.streetTick-r.started>2700)return 'skip'
 if(c.q||c.spin)return
 if(r.phase==='To truck'){
  const ready=approach(s,plan,o,r,c)
  if(ready===false)return 'skip'
  if(!ready)return
  r.phase='Returning';o.ride=s.cars.indexOf(c);o.seat=0;o.freightRide=true
  c.driver=c.reserved;c.stopping=false;forget(o);o.walking=false
  return
 }
 const j=c.freightRoute
 if(j.rev!==s.city.rev){
  const trip=roadTrip(s.city,c,c.depot,6)
  if(!trip)return 'skip'
  j.path=trip.line;j.rev=s.city.rev;j.bay=trip.end;delete j.check
 }
 const end=guide(s,c,o,j)
 if(end==='blocked')return 'skip'
 if(end==='arrived'&&alight(s,plan,o,c)){
  c.retry=s.streetTick+360;park(c);r.done=true
  return 'parked'
 }
}
function dispatch(s,plan,o,job,dest,goods,label){
 const n=Object.values(goods).reduce((v,k)=>v+k,0)
 if(n<4||n>12||gap(o,dest)<10||s.camp.crew.trucksOff)return
 const trip=roadTrip(s.city,o,dest)
 if(!trip||trip.line.length<10||gap(o,trip.start)+gap(dest,trip.end)>gap(o,dest)*.83)return
 const c=assign(s,plan,o,trip)
 if(!c)return
 // Bypass parked or loading vehicles on the opposite half of the road.
 for(const q of s.cars)if(q!==c&&q.driver===-1){
  for(let i=1;i<trip.line.length-1;i++){
   const line=trip.line,[x,z]=line[i],d=Math.hypot(x-q.x,z-q.z)
   if(d>9)continue
   const [u,v]=line[i-1],[a,b]=line[i+1],yaw=Math.atan2(a-u,v-b)
   const side=Math.cos(yaw)*(q.x-x)+Math.sin(yaw)*(q.z-z)
   if(side>-.4&&side<2.6){
    const shift=(2.65-side)*Math.min(1,(9-d)/5)
    line[i]=[x-shift*Math.cos(yaw),z-shift*Math.sin(yaw)]
   }
  }
 }
 const r=job.truck={id:c.freighter,phase:'Loading',manifest:{...goods},qty:n,label,started:s.streetTick,wait:0}
 c.depot=trip.start;c.retry=s.streetTick+300
 c.run=o.name;c.freightRoute={onboard:true,started:s.streetTick,bay:trip.end,path:trip.line,refresh:999,rev:s.city.rev}
 forget(o)
 return r
}
// A courier physically approaches the tailgate, transfers bundles, boards,
// drives, disembarks and collects the cargo before the last walking leg.
export function byTruck(s,plan,o,job,dest,goods,label){
 if(!job.checkedTruck){
  job.checkedTruck=true
  dispatch(s,plan,o,job,dest,goods,label)
 }
 const r=job.truck
 if(!r||r.done)return false
 const c=truckFor(s,r)
 const cancel=()=>{stopTruck(s,plan,o,r);return false}
 if(!c||c.run!==o.name||s.camp.crew.trucksOff||s.streetTick-r.started>2700)return cancel()
 if(o.fall)return true
 c.stopping=false
 const j=c.freightRoute
 if(r.phase==='Driving'){
  delete o.haul
  if(c.driver!==c.reserved||o.ride!==s.cars.indexOf(c))return cancel()
  if(c.spin||c.q){
   if(c.settled)return cancel()
   return true
  }
  if(j.rev!==s.city.rev){
   j.rev=s.city.rev
   const trip=roadTrip(s.city,c,dest,5)
   if(trip){j.path=trip.line;j.bay=trip.end;delete j.check}
   else if(gap(c,j.bay)>4)r.divert=true
  }
  if(r.divert){drive(c,{brake:true,r:0,f:0},dt);if(Math.abs(c.v)>.15)return true}
  else{
   const result=guide(s,c,o,j)
   if(result==='blocked'||!j.path.length||s.streetTick-r.started>2100){r.divert=true;return true}
   if(result!=='arrived')return true
  }
  if(!alight(s,plan,o,c))return true
  r.phase='Unloading';r.wait=0
  return true
 }
 const loading=r.phase==='Loading'
 if(!loading)delete o.haul
 const ready=approach(s,plan,o,r,c)
 if(ready===false||s.streetTick-r.started>1200&&loading)return cancel()
 if(!ready)return true
 o.campWork=true
 r.wait++
 const units=Math.min(r.qty,Math.floor(r.wait/10)*2)
 c.load={kind:goods.planks?'planks':goods.wood?'wood':goods.iron?'iron':'stone',units:loading?units:r.qty-units}
 if(r.wait<12+Math.ceil(r.qty/2)*10)return true
 delete o.campWork;delete o.haul
 if(loading){
  r.phase='Driving';r.loaded=s.streetTick
  o.freightRide=true;o.ride=s.cars.indexOf(c);o.seat=0;o.walking=false;o.vx=o.vz=0
  c.driver=c.reserved;forget(o)
 }else{
  r.unloaded=s.streetTick;r.done=true;r.phase='To door'
  const stats=s.camp.crew.haulage??={loads:0,units:0}
  if(!r.divert){stats.loads++;stats.units+=r.qty}
  r.transfer=!!r.divert
  c.retry=s.streetTick+300
  stats.last=(r.divert?'On foot · ':'')+o.name+' · '+r.qty+' units → '+r.label
  park(c);forget(o)
 }
 return true
}
