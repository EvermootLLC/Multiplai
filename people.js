import {citizen} from './character-names.js?v=roster1'
import {population} from './capacity.js?v=density1'
import {clear as freeStep} from './traversal.js?v=ops10'
import {limitX,limitZ} from './land.js?v=plots1'
import {settle,residentStep,publicResident} from './village-life.js?v=ops11'
import {ground} from './chassis.js?v=ops10'
import {specs} from './catalog.js'

import {navigate,rest,forget} from './navigation.js?v=ops10'
// Short waterfront walks. The third coordinate marks a crossing destination.
const routes=[
 [[-28,-22.94],[-12,-22.94],[10,-22.94],[10,-11.4,true],[10,-22.94,true]],
 [[29,-22.92],[16,-22.92],[4,-22.92]],
 [[-30,24.35],[-12,24.35],[5,24.35]],
 [[27,24.1],[10,24.1],[10,11.45,true],[10,24.1,true]],
 [[-31,-5],[-20,-5],[-20,6],[-31,6]],
 [[18,6],[28,6],[28,-3],[18,-3]],
 [[5,3],[-6,3],[-6,8],[5,8]],
 [[-19,-11.45],[-5,-11.45],[10,-11.45]]
]
export function walkers(size=routes.length){
 return Array.from({length:size},(_,i)=>{
  const route=routes[i%routes.length],start=Math.floor(i/routes.length)%route.length
  return {x:route[start][0],z:route[start][1],a:0,id:i,name:citizen(i),next:(start+1)%route.length,pace:1.3+.12*(i%4),wait:0,walking:false}
 })
}
export const townWalkers=()=>walkers(population)
function free(plan,x,z,r){
 return Math.abs(x)<limitX(plan)-r&&Math.abs(z)<limitZ(plan)-r&&!plan.blocks.some(([,bx,bz,w,d])=>Math.abs(x-bx)<w/2+r&&Math.abs(z-bz)<d/2+r)
}
const clearCar=(s,x,z,r)=>!s.cars.some(c=>Math.abs(c.x-x)<r&&Math.hypot(c.x-x,c.z-z)<r)
export function walk(s,plan,h){
 settle(s,h,townWalkers,plan)
 for(const p of s.people){
  if(p.onFinch||p.boarding)continue
  if(p.resident&&residentStep(s,plan,p,h))continue
  if(p.building||p.leader!=null||p.ride>=0||p.campDuty)continue
  p.walking=false
  if(p.fall)continue
  if(p.labHold){rest(s,plan,p,h);continue}
  if(p.wait>0){rest(s,plan,p,h);p.wait-=h;continue}
  const route=routes[p.id%routes.length],[x,z,cross]=route[p.next]
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
  if(d<.15&&!p.air&&!p.traverse){forget(p);
   p.next=(p.next+1)%route.length;p.wait=.6+.18*(p.id%3);continue
  }
  // Look both ways at the curb. Once committed, clear the lane promptly.
  if(cross&&d>10.7&&s.cars.some(c=>Math.abs(c.z-15*Math.sign(z))<5.6&&
    Math.abs(c.x-x)<Math.max(4,Math.abs(c.v)*2.1)))continue
  navigate(s,plan,p,{x,z},cross?2.55:p.pace,h)
 }
}

// Hips and head, followed by knee/ankle and elbow/wrist pairs on both sides.
// Shared lengths keep the drawn skeleton consistent with the distance solver.
export const bones=[[-.17,0,.34,.34],[-.41,.55,.31,.29],[.17,0,.34,.34],[.41,.55,.31,.29]]
export const spine=.94
export function anchor(points,a,i){
 const [width,h]=bones[i],p=points[0],q=points[1],t=h/spine
 return [p[0]+(q[0]-p[0])*t+width*Math.cos(a),p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t+width*Math.sin(a)]
}
export function launch(p,dx,dz,speed){
 const a=Math.atan2(dx,-dz),y=(p.y??ground(p.x,p.z))+.68
 p.traverse=null;p.air=false;p.queue=p.vy=p.edge=p.vx=p.vz=0;delete p.y
 if(p.car==null)forget(p)
 const points=[[p.x,y,p.z],[p.x,y+spine,p.z]]
 bones.forEach(([, ,l,m],i)=>{
  const [x,y,z]=anchor(points,a,i)
  points.push([x,y-l,z],[x,y-l-m,z])
 })
 const lift=Math.min(5.8,1.2+speed*.32)
 const prev=points.map(([x,y,z],i)=>{
  const v=speed*[1,.69,.56,.28,.78,.54,.62,.33,.92,.69][i]
  const spread=i<2?0:(i<6?-1:1)*(i%2?.32:.09)
  return [x-(dx*v+dz*spread)/120,y-lift/120,z-(dz*v-dx*spread)/120]
 })
 p.fall={points,prev,a,age:0,rest:0,blend:1}
 p.walking=false
}
function constrain(a,b,length,share){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
 const scale=1-length/Math.max(.00001,Math.hypot(x,y,z))
 for(let i=0;i<3;i++){
  const d=(b[i]-a[i])*scale
  a[i]+=share*d;b[i]-=(1-share)*d
 }
}
function solve(s,plan,p,h){
 const f=p.fall
 // Count a combat knockout from impact. Once at rest the pose can sleep
 // through the hold, avoiding hundreds of redundant ragdoll solves.
 if(f.until&&f.rest>.65)f.age+=h
 else for(let k=0;k<2;k++){
  const old=f.points,dt=h/2
  const pts=old.map((q,i)=>q.map((v,j)=>v+(v-f.prev[i][j])*.997-(j===1?12*dt*dt:0)))
  f.prev=old;f.points=pts;f.age+=dt
  for(let pass=0;pass<5;pass++){
   constrain(pts[0],pts[1],spine,.5)
   bones.forEach(([, ,l,m],i)=>{
    const j=2+2*i
    constrain(pts[j],pts[j+1],m,.5)
    constrain(anchor(pts,f.a,i),pts[j],l,0)
   })
   pts.forEach((q,i)=>{
    const r=i===0?.24:i===1?.32:.105
    if(!free(plan,q[0],q[2],r)){q[0]=old[i][0];q[2]=old[i][2]}
    const floor=ground(q[0],q[2])+r
    if(q[1]<floor){
     q[1]=floor
     for(const j of [0,2])q[j]+=(old[i][j]-q[j])*.035
    }
   })
  }
  const [x,y,z]=pts[0]
  p.x=x;p.z=z
  const slow=Math.hypot(x-old[0][0],y-old[0][1],z-old[0][2])<.4*dt
  f.rest=slow&&y<ground(x,z)+.34?f.rest+dt:0
 }
 f.blend=f.until?Math.max(0,Math.min(1,(f.until-f.age-1e-7)/.42)):
  Math.max(0,Math.min(1,(.9-f.rest)/.42,(4.5-f.age)/.42))
 if(!f.blend){
  // Find clear footing if a vehicle stopped over the landing spot.
  for(let ring=0;ring<=14;ring++)for(let i=0;i<(ring?16:1);i++){
   const x=p.x+ring*.45*Math.cos(i*Math.PI/8),z=p.z+ring*.45*Math.sin(i*Math.PI/8)
   if(!free(plan,x,z,.32)||!clearCar(s,x,z,2.14))continue
   p.x=x;p.z=z;p.a=f.a;p.fall=null;p.grace=1;if(f.until){delete p.hp;delete p.heal}return
  }
 }
}
import {shapes,block,contact} from './hulls.js?v=ops11'
export function beforeCars(s){
 return s.cars.map(c=>[c.x,c.z,c.a,c.y??0])
}
export function impacts(s,plan,before,h){
 const people=[...s.players,...s.people,...s.bots]
 for(const p of people){
  if(!p||p.car>=0||p.ride>=0||p.job?.driving)continue
  if(p.fall)solve(s,plan,p,h)
  else if(p.grace>0)p.grace-=h
 }
 s.cars.forEach((c,i)=>{
  const [x,z,a,y]=before[i],dx=c.x-x,dz=c.z-z,d=Math.hypot(dx,dz),speed=d/h
  if(c.shape){
   const boxes=shapes(c)
   for(const p of people){
    if(!p||p.fall||p.room||p.onFinch||p.car>=0||p.ride>=0||Math.hypot(p.x-c.x,p.z-c.z)>5)continue
    const y=p.y||0
    const hit=contact(boxes,[block(p.x,p.z,.64,.64,y+1.75,y)])
    if(!hit)continue
    const {nx,nz,depth}=hit
    if(speed>=3.5&&speed<55&&nx*dx+nz*dz>0&&!(p.grace>0)){
     const kg=specs[c.model].mass
     launch(p,dx/d,dz/d,Math.min(17,speed*.94*kg/(kg+490)))
    }else{
     const u=p.x+nx*(depth+.01),v=p.z+nz*(depth+.01)
     if(freeStep(s,plan,u,v,y)){p.x=u;p.z=v}
    }
   }
   return
  }
  // A braking car can coast into a walker's exclusion radius below
  // ragdoll speed. Restore a legal foot position so both can move again.
  if(s.lab&&speed<3.5&&c.driver!==-1&&!c.airborne){
   for(const p of people){
    if(!p||p.room||p.car>=0||p.ride>=0||p.onFinch||p.job?.driving||p.fall||p.air||
      p.onTransit||p.transit?.aboard||p.resident?.inside||p.resident?.phase==='home'||Math.abs(p.x-c.x)>=1.79)continue
    const dx=p.x-c.x,dz=p.z-c.z,r=Math.hypot(dx,dz)
    if(r>=1.79||!r||Math.abs((p.y||0)-c.y)>1)continue
    const u=c.x+1.85*dx/r,v=c.z+1.85*dz/r
    if(freeStep(s,plan,u,v,p.y||0)){p.x=u;p.z=v}
   }
  }
  if(speed<3.5||speed>55)return
  const kg=specs[c.model].mass
  for(const p of people){
   if(!p||p.onTransit||p.transit?.aboard||p.onFinch||p.room||p.resident?.inside||p.resident?.phase==='home'||p.fall||p.grace>0||p.car>=0||p.ride>=0||p.job?.driving||Math.abs(p.x-x)>3.2||Math.abs(p.z-z)>3.2)continue
   for(const end of [.84,0,-.84]){
    const sx=x+end*Math.sin(a),sz=z-end*Math.cos(a)
    const tx=c.x+end*Math.sin(c.a)-sx,tz=c.z-end*Math.cos(c.a)-sz
    const rx=p.x-sx,rz=p.z-sz
    const t=Math.min(1,Math.max(0,(rx*tx+rz*tz)/Math.max(1e-8,tx*tx+tz*tz)))
    const height=y+(c.y-y)*t-(p.y??ground(p.x,p.z))
    if(height>1.65||height< -1.6||Math.hypot(rx-t*tx,rz-t*tz)>1.23||(rx*dx+rz*dz)/d<-.1)continue
    const side=(rx*dz-rz*dx)/d,angle=Math.atan2(dx,dz)+side*.65
    launch(p,Math.sin(angle),Math.cos(angle),Math.min(17,speed*.94*kg/(kg+490)*(1-.23*Math.abs(side))))
    const player=s.players.indexOf(p)
    if(player>=0){
     p.notice='Hit by '+c.model+' · Getting back up…'
     if(s.crate.holder===player){s.crate.holder=-1;if(p.step===3)p.step=2}
    }
    break
   }
  }
 })
}
// Omit integrator history and route decisions from public snapshots.
export function pose(p){
 const {x,z,a,walking,fall}=p
 const f=p.fight,fight=f&&{move:f.move,phase:f.phase,side:f.side,contact:f.contact,reach:f.reach}
 return {name:p.name,x,z,a,walking,fight,harvest:p.harvest||p.campCut||(p.tactic?.op==='harvest'&&p.tactic.elapsed?{id:p.tactic.id,kind:p.tactic.kind,elapsed:p.tactic.elapsed}:undefined),shieldWall:p.shieldWall,decision:p.decision,hit:p.hit,kit:p.kit,hp:p.hp,swing:p.swing,flash:p.flash,tactic:p.tactic&&{op:p.tactic.op,id:p.tactic.op==='harvest'?p.tactic.id:undefined,target:p.tactic.target,center:p.tactic.center,r:p.tactic.r},onTransit:p.onTransit,onFinch:p.onFinch,boarding:p.boarding,grip:p.grip,resident:publicResident(p),building:p.building,haul:p.haul,campDuty:p.campDuty,atWork:p.atWork||p.campWork||p.resident?.phase==="working",y:p.y,air:p.air,vy:p.vy,traverse:p.traverse,leader:p.leader,ride:p.ride,seat:p.seat,fall:fall?{points:fall.points,a:fall.a,blend:fall.blend,remaining:fall.until?Math.max(0,Math.ceil(fall.until-fall.age-1e-7)):undefined}:null}
}
