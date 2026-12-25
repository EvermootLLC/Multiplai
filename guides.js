import {drive} from './physics.js?v=squad1'
import {navigate,rest,forget} from './navigation.js?v=squad1'
import {unassign,members,capacity} from './squad.js?v=squad1'
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const patrol=[[5,-5.6],[18,-4],[18,5],[5,5]]
function finish(s,plan,b,message){
 const c=s.cars[b.job.car],p=s.players[b.owner]
 c.reserved=null
 b.goal=null
 if(b.job.onboard&&p){
  p.ride=-1;delete p.y
  exit:for(const r of [2.2,3,4,6])for(let k=0;k<16;k++){
   const a=c.a+k*Math.PI/8,x=c.x-r*Math.cos(a),z=c.z-r*Math.sin(a)
   if(Math.abs(x)>=42.68||Math.abs(z)>=38.68)continue
   if(plan.blocks.some(([,bx,bz,w,d])=>Math.abs(x-bx)<w/2+.32&&Math.abs(z-bz)<d/2+.32))continue
   if(s.cars.some(other=>Math.hypot(other.x-x,other.z-z)<1.8))continue
   p.x=x;p.z=z;break exit
  }
 }
 c.board=null
 if(b.job.driving){
  c.driver=-1;c.v=0
  b.x=c.x+2*Math.cos(c.a);b.z=c.z+2*Math.sin(c.a)
 }
 if(p)p.notice=message
 b.job=null;b.owner=null
}
export function requestCar(s,p,i,n,id,plan){
 const b=s.bots[n],working=s.bots.find(q=>q.job&&q.owner===i)
 if(id==='carStatus'||id==='cancelCar'||working){
  if(!working)return 'No active request.'
  if(id==='cancelCar'){finish(s,plan,working,'Request cancelled.');return 'Request cancelled.'}
  if(working.job.waiting)return 'Board with Ride or E within 30 seconds.'
  if(working.job.onboard)return 'Returning to the pickup car’s bay.'
  return (working.job.driving?'Delivering ':'Collecting ')+s.cars[working.job.car].model
 }
 if(s.crate.holder===i)return 'Put down the crate first.'
 if(p.car>=0)return 'Exit the car first.'
 if(b.owner!=null&&b.owner!==i)return 'That guide is helping someone else.'
 const c=s.cars.filter(c=>c.driver===-1&&c.reserved==null&&!c.q).sort((a,b)=>near(a,p)-near(b,p))[0]
 if(!c)return 'All cars are in use.'
 if(b.leader===i)unassign(s,b)
 forget(b);b.owner=i;b.goal=null;b.patrol=false
 c.reserved=n
 b.job={car:s.cars.indexOf(c),elapsed:0,driving:false,ride:id==='pickupRide',bay:{x:c.x,z:c.z}}
 return (n?'Bolt':'Pip')+' is collecting '+c.model+'.'
}
// A clearance grid steers the driver around parked cars, trees and buildings.
// Rebuild only when the previous path expires. The player may keep walking.
function route(s,plan,c,p){
 const start=[Math.round(c.x),Math.round(c.z)]
 const people=[...s.players,...s.bots,...s.people].filter(o=>o&&o!==p&&!(o.ride>=0||o.car>=0||o.job?.driving))
 const queue=[start],seen=new Map([[start.join(),null]])
 for(let i=0;i<queue.length;i++){
  const a=queue[i],[x,z]=a
  if(Math.hypot(x-p.x,z-p.z)<2.7){
   const path=[]
   for(let t=a;t;t=seen.get(t.join()))path.push(t)
   return path.reverse()
  }
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
   const u=x+dx,v=z+dz,key=u+','+v
   if(Math.abs(u)>41||Math.abs(v)>37||seen.has(key))continue
   if(plan.blocks.some(([,bx,bz,w,d])=>Math.abs(u-bx)<w/2+2&&Math.abs(v-bz)<d/2+2))continue
   if(s.cars.some(other=>other!==c&&Math.hypot(u-other.x,v-other.z)<3.65))continue
   if(people.some(o=>Math.hypot(u-o.x,v-o.z)<2.25))continue
   seen.set(key,a);queue.push([u,v])
  }
 }
 return []
}
export function guideStep(s,plan,b,n,dt){
 const j=b.job
 if(j){
  const c=s.cars[j.car],p=s.players[b.owner]
  if(c.settled){finish(s,plan,b,'Car overturned. Take the wheel and use Right car or E.');return}
  if(c.q||c.spin)return
  j.elapsed+=dt
  if(j.waiting){
   if(j.elapsed>=30)finish(s,plan,b,'Pickup expired.')
   return
  }
  if(j.elapsed>40||p.car>=0){finish(s,plan,b,'Collection ended. Try a clear stretch of road.');return}
  if(!j.driving){
   b.goal=[c.x,c.z]
   if(near(c,b)<2.1&&!b.air&&!b.traverse){forget(b);b.vx=b.vz=0;b.walking=false;delete b.y;j.driving=true;c.driver=-2-n;b.goal=null}
  }
  if(j.driving){
   if(j.onboard&&(j.boardTime=(j.boardTime||0)+dt)<5&&
      members(s,b.owner).slice(0,capacity(c.model)-2).some(o=>o.ride!==j.car)){
    c.v=0;return
   }
   const destination=j.onboard?j.bay:p
   const d=near(c,destination)
   if(d<3.05&&Math.abs(c.v)<1){
    if(j.onboard){finish(s,plan,b,'Arrived near the bay.');return}
    if(j.ride){
     j.waiting=true;j.elapsed=0;c.v=0;c.board=b.owner
     p.notice='Your ride is here. Use Ride or E within 30 seconds.'
    }else finish(s,plan,b,c.model+' is ready. Use Drive or E.')
    return
   }
   if(!j.path||j.refresh<=0){j.path=route(s,plan,c,destination);j.refresh=1.1}
   j.refresh-=dt
   const [x,z]=j.path.find(([x,z])=>Math.hypot(c.x-x,c.z-z)>2.5)??j.path.at(-1)??[destination.x,destination.z]
   const diff=Math.atan2(x-c.x,c.z-z)-c.a
   const error=Math.atan2(Math.sin(diff),Math.cos(diff))
   const reverse=Math.abs(error)>1.85
   const steer=reverse?Math.sign(error)*Math.PI-error:error
   const speed=Math.min(6,Math.max(.8,d-2),Math.abs(steer)>.6?3:6)
   const pedestrian=[...s.people,...s.players,...s.bots].some(o=>{
    if(!o||o===b||o.ride>=0||o.car>=0||o.job?.driving)return false
    const x=o.x-c.x,z=o.z-c.z
    const ahead=(x*Math.sin(c.a)-z*Math.cos(c.a))*(reverse?-1:1)
    const margin=o===p?2.3:2.55
    return ahead>0&&ahead<margin+c.v*c.v/30&&Math.abs(x*Math.cos(c.a)+z*Math.sin(c.a))<1.35
   })
   drive(c,{f:reverse?-speed/6:speed/22,r:Math.max(-1,Math.min(1,steer*2)),brake:pedestrian||d<2.95||!j.path.length},dt)
   b.x=c.x;b.z=c.z
   return
  }
 }
 if(b.patrol&&!b.goal){b.goal=patrol[b.index];b.index=(b.index+1)%4}
 if(!b.goal)return rest(s,plan,b,dt)
 const target={x:b.goal[0],z:b.goal[1]}
 if(near(b,target)<(b.order==='come'?1.1:.19)&&!b.air&&!b.traverse){
  b.goal=null;forget(b);if(!b.patrol&&!b.job)b.owner=null
  return rest(s,plan,b,dt)
 }
 navigate(s,plan,b,target,5,dt)
}
