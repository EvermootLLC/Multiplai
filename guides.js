import {keys} from './vehicle-access.js?v=keys1'
import {signalBrake} from './signals.js?v=blank1'
import {limitX,limitZ} from './land.js?v=plots1'
import {aimCar,advanceStop,holdStop} from './itinerary.js?v=wait1'
import {steerToPin} from './gps-driver.js?v=ward2'
import {groundRoute} from './gps-route.js?v=ward2'
import {drive} from './physics.js?v=guild2'
import {navigate,rest,forget} from './navigation.js?v=sides1'
import {unassign,members,capacity} from './squad.js?v=keys1'
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const patrol=[[5,-5.6],[18,-4],[18,5],[5,5]]
export function exitRide(s,plan,b,c,p){
 if(b.job.onboard&&p){
  p.ride=-1;delete p.y;delete p.seat
  const pin=b.job.gps&&b.job.bay
  const base=pin?Math.atan2(c.z-pin.z,c.x-pin.x):c.a
  exit:for(const r of [2.2,3,4,6])for(let k=0;k<16;k++){
   const a=base+(pin?(k%2?Math.ceil(k/2):-k/2):k)*Math.PI/8,x=c.x-r*Math.cos(a),z=c.z-r*Math.sin(a)
   if(Math.abs(x)>=limitX(plan)-.32||Math.abs(z)>=limitZ(plan)-.32)continue
   if(plan.blocks.some(([,bx,bz,w,d])=>Math.abs(x-bx)<w/2+.32&&Math.abs(z-bz)<d/2+.32))continue
   if(s.cars.some(other=>Math.hypot(other.x-x,other.z-z)<1.8))continue
   p.x=x;p.z=z;break exit
  }
 }
 b.job.onboard=false
}
function finish(s,plan,b,message){
 const c=s.cars[b.job.car],p=s.players[b.owner]
 c.reserved=null
 b.goal=null
 exitRide(s,plan,b,c,p)
 c.board=null
 if(b.job.driving){
  c.driver=-1;c.v=0
  b.x=c.x+2*Math.cos(c.a);b.z=c.z+2*Math.sin(c.a)
  if(b.job.gps){
   for(let k=0;k<16;k++){
    const a=c.a+k*Math.PI/8,x=c.x+2.25*Math.cos(a),z=c.z+2.25*Math.sin(a)
    if(p&&Math.hypot(x-p.x,z-p.z)<.85||s.cars.some(o=>Math.hypot(x-o.x,z-o.z)<1.9))continue
    if(plan.blocks.some(([,u,v,w,d])=>Math.abs(x-u)<w/2+.4&&Math.abs(z-v)<d/2+.4))continue
    b.x=x;b.z=z;break
   }
  }
 }
 if(p&&b.job.pause&&p.gps)delete p.gps.hold
 if(p)p.notice=message
 const rejoin=b.job.rejoin
 b.job=null;b.owner=null
 if(rejoin&&p){b.leader=b.owner=s.players.indexOf(p);if(p.guide<0)p.guide=s.bots.indexOf(b)}
}
export function rideCar(c,passengers){
 return !c.npc&&c.driver===-1&&c.reserved==null&&!c.q&&!c.spin&&!c.airborne&&!c.tipped&&Math.abs(c.v)<.5&&
  capacity(c.model,c.shuttle)>=passengers+2
}
export function requestCar(s,p,i,n,id,plan,model,pin){
 const b=s.bots[n],working=s.bots.find(q=>q.job&&q.owner===i)
 if(id==='carStatus'||id==='cancelCar'||working){
  if(!working)return 'No active request.'
  if(id==='cancelCar'){
   const paused=working.job.pause
   if(paused&&!advanceStop(p))delete p.gps
   const message=paused?'Ride ended at '+working.job.bay.label:'Request cancelled.'
   finish(s,plan,working,message);return message
  }
  if(working.job.pause)return 'Waiting at '+working.job.bay.label+' · Say “continue route”.'
  if(working.job.waiting)return 'Board with Ride or E within 30 seconds.'
  if(working.job.onboard)return working.job.gps?'Driving to '+working.job.bay.label:'Returning to the pickup car’s bay.'
  return (working.job.driving?'Delivering ':'Collecting ')+s.cars[working.job.car].model
 }
 if(s.crate.holder===i)return 'Put down the crate first.'
 if(p.car>=0)return 'Exit the car first.'
 if(b.owner!=null&&b.owner!==i)return 'That guide is helping someone else.'
 const matches=c=>!model||(model==='truck'?['Rivet','Anvil'].includes(c.model):c.model==='Parcel')
 const source=pin?b:p
 const passengers=pin?.next?.length?9:pin?members(s,i).filter(o=>o!==b).length:0
 const c=s.cars.filter(c=>matches(c)&&(!s.freeLand||keys(s,p,c).allowed)&&(pin?rideCar(c,passengers):c.driver===-1&&c.reserved==null&&!c.q))
  .sort((a,b)=>near(a,source)-near(b,source))[0]
 if(!c)return model?'No free '+model+' is available.':'All cars are in use.'
 const rejoin=b.leader===i
 if(rejoin)unassign(s,b)
 forget(b);b.owner=i;b.goal=null;b.patrol=false
 c.reserved=n
 b.job={car:s.cars.indexOf(c),elapsed:0,driving:false,ride:id==='pickupRide',bay:{x:c.x,z:c.z}}
 if(pin){b.job.rejoin=rejoin;aimCar(b.job,pin)}
 return (n?'Bolt':'Pip')+' is collecting '+c.model+'.'
}
import {route} from './road.js?v=squadflight1'
export function guideStep(s,plan,b,n,dt){
 const j=b.job
 if(j){
  const c=s.cars[j.car],p=s.players[b.owner]
  if(c.settled){finish(s,plan,b,'Car overturned. Take the wheel and use Right car or E.');return}
  if(c.q||c.spin)return
  if(j.pause){
   c.v=0
   if(!p.gps?.hold)holdStop(p,n,false)
   return
  }
  j.elapsed+=dt
  if(j.waiting){
   if(j.elapsed>=30)finish(s,plan,b,'Pickup expired.')
   return
  }
  if(j.elapsed>(j.gps?150:40)||p.car>=0){finish(s,plan,b,'Collection ended. Try a clear stretch of road.');return}
  if(!j.driving){
   if(j.gps&&near(c,b)>3){
    if(!j.walk||j.walkTime<=0){
     j.walk=groundRoute(s,plan,b,c,{walk:true});j.walkTime=3
    }
    j.walkTime-=dt
    while(j.walk.length&&near(b,{x:j.walk[0][0],z:j.walk[0][1]})<1.2)j.walk.shift()
    b.goal=j.walk[0]||[c.x,c.z]
   }else b.goal=[c.x,c.z]
   if(near(c,b)<2.1&&!b.air&&!b.traverse){forget(b);b.vx=b.vz=0;b.walking=false;delete b.y;j.driving=true;c.driver=-2-n;b.goal=null}
  }
  if(j.driving){
   if(j.onboard){
    const team=members(s,b.owner).filter(o=>!o.tactic),slots=capacity(c.model,c.shuttle)-2
    if(j.gps&&team.length>slots){finish(s,plan,b,'Squad grew. Call again for a larger vehicle.');return}
    if(team.slice(0,slots).some(o=>o.ride!==j.car)){
     j.boardTime=(j.boardTime||0)+dt
     if(j.gps&&j.boardTime>45){finish(s,plan,b,'Boarding timed out. Regroup and try again.');return}
     if(j.gps||j.boardTime<5){c.v=0;return}
    }
   }
   if(j.gps){
    const state=steerToPin(s,plan,b,c,p,j,dt)
    b.x=c.x;b.z=c.z
    if(state==='blocked')finish(s,plan,b,'Route blocked. Choose open ground or try a flight.')
    if(state==='arrived'){
     if(j.onboard&&p.gps?.next?.length){
      j.pause=true;c.v=0
      holdStop(p,n,false)
     }else if(j.onboard){
      delete p.gps
      finish(s,plan,b,'Arrived at '+j.bay.label+'.')
     }else{
      j.waiting=true;j.elapsed=0;c.v=0;c.board=b.owner
      p.notice=(n?'Bolt':'Pip')+' is here · Tap Ride or press E.'
     }
    }
    return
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
   if(!j.path||j.refresh<=0){j.path=s.freeLand?groundRoute(s,plan,c,destination,{traffic:true}):route(s,plan,c,destination);j.refresh=1.1}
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
   drive(c,{f:reverse?-speed/6:speed/22,r:Math.max(-1,Math.min(1,steer*2)),brake:signalBrake(s,c,reverse)||pedestrian||d<2.95||!j.path.length},dt)
   b.x=c.x;b.z=c.z
   return
  }
 }
 if(b.patrol&&!b.goal){b.goal=patrol[b.index];b.index=(b.index+1)%4}
 if(!b.goal&&b.campDuty)return
 if(!b.goal)return rest(s,plan,b,dt)
 const target={x:b.goal[0],z:b.goal[1]}
 if(near(b,target)<(b.order==='come'?1.1:.19)&&!b.air&&!b.traverse){
  b.goal=null;forget(b);if(!b.patrol&&!b.job)b.owner=null
  return rest(s,plan,b,dt)
 }
 navigate(s,plan,b,target,5,dt)
}
