import {contact,shapes,block} from './hulls.js?v=ops11'
import {terrain} from './terrain.js?v=high1'
import {specs} from './catalog.js'
import {ramp,setup,velocity,releaseBody,damage,suspension,flight} from './chassis.js?v=ops10'
const clamp=(x,m)=>Math.min(m,Math.max(-m,x))
const approach=(x,y,d)=>x+clamp(y-x,d)
export function registerLivery(){
 if(specs.Horse)return
 specs.Horse={...specs.Outpost,mass:520,base:1.2,limit:8,boost:13,accel:6,lock:.76,brake:13}
 specs.Wagon={...specs.Outpost,mass:1350,base:2.6,limit:6,boost:9,accel:3.5,brake:9}
}
export function car(model,x,z,a){
 if(model==='Horse'||model==='Wagon')registerLivery()
 const c={model,x,z,a,driver:-1,v:0,steer:0,yaw:0,slip:0,lateral:0,roll:0,pitch:0,damage:0,dx:0,dz:0}
 setup(c);return c
}
// Load-sensitive adaptation of vehicle_dynamics.corner. Forward is -Z here.
function corner(c,h,s,drift){
 const v=c.v,lock=Math.min(.79,s.lock*1.43)/(1+.006*v*v)
 const wheel=lock*c.steer,k=Math.tan(wheel)/s.base
 if(!v){c.yaw=c.slip=c.lateral=0;return}
 if(v<=4){
  c.yaw+=(v*k-c.yaw)*(1-Math.exp(-23*h))
  c.slip=approach(c.slip,Math.atan(.5*s.base*k)*Math.min(1,Math.abs(v)/2),3.5*h)
  c.lateral=v*c.yaw
  return
 }
 const twist=s.base*.5*c.yaw,side=v*Math.sin(c.slip),forward=v*Math.cos(c.slip)
 const capacity=s.sport?8.1:7.6,usage=Math.min(.87,Math.abs(c.acceleration)/24)
 const grip=i=>Math.min(1.08,(Math.sqrt(c.loads[i])+Math.sqrt(c.loads[i+1]))*.5)
 const front=grip(0)*capacity*Math.sqrt(1-usage**2)
 const rear=grip(2)*capacity*Math.sqrt(1-Math.min(.94,usage*(s.sport&&c.acceleration>0?1.32:1))**2)*(drift?.13:1)
 const f=front*Math.tanh(10*(wheel-Math.atan2(side+twist,forward)))
 const r=rear*Math.tanh(-12*Math.atan2(side-twist,forward))
 c.lateral=f+r
 let moment=(f-r)*1.65/s.base+(drift?3:s.sport?14:19)*c.slip-1.6*c.yaw
 if(!drift){
  const goal=clamp(v*k,Math.min(2.05,(front+rear)*.94/v))
  moment+=clamp((goal-c.yaw)*6.5,6)*Math.max(0,1-Math.abs(c.slip)/.35)
 }
 c.yaw=clamp(c.yaw+h*moment,2.45)
 c.slip=clamp(c.slip+h*(c.lateral/v-c.yaw),.82)
}
export function drive(c,input,h){
 setup(c)
 if(c.q||c.spin)return
 const spec=specs[c.model],old=c.v,boost=input.boost&&c.damage<65
 const power=1-.006*c.damage
 c.steer=approach(c.steer,input.r,h*(!input.r||input.r*c.steer<0?12:Math.max(5.5,10-.23*Math.abs(old))))
 let goal=input.f*(input.f>0?(boost?spec.boost:spec.limit)*power:Math.min(6,spec.limit*.35))
 // Autonomous drivers look ahead for rising ground and ease off before a crest.
 const hill=c.driver< -1&&goal>8&&[0,6,14,22].some(d=>
  terrain(c.x+Math.sin(c.a)*d,c.z-Math.cos(c.a)*d)>.12)
 if(hill)goal=8
 let rate=3
 if(input.brake||c.stopping||old*goal<0){goal=0;rate=1.12*spec.brake}
 else if(input.drift){goal=0;rate=Math.min(9,spec.brake*.43)}
 else if(goal){
  rate=spec.accel*(boost?1.28:1)*power*(1+.33*Math.max(0,1-Math.abs(old)/12))
  if(!boost)goal-=Math.max(0,goal-9.5)*c.steer**2
  rate*=1-.26*Math.min(1,Math.abs(c.lateral)/15)**2
 }
 if(hill&&old>goal)rate=Math.max(rate,8)
 c.brake=input.brake||c.stopping||old*input.f<0||hill&&old>goal+.5
 c.drift=!!input.drift
 const support=c.loads.reduce((a,b)=>a+b,0)/4
 c.v=approach(old,goal,h*Math.min(rate,support*spec.brake))
 if(old&&!c.brake&&!c.drift&&terrain(c.x,c.z)>0){
  const x=Math.sin(c.a),z=-Math.cos(c.a)
  const grade=(terrain(c.x+x,c.z+z)-terrain(c.x-x,c.z-z))*.5
  const adjusted=c.v-h*9.81*grade/Math.hypot(1,grade)
  c.v=old*adjusted>0?clamp(adjusted,Math.max(Math.abs(old),spec.boost)):0
 }
 if(!c.v)c.stopping=false
 c.acceleration=(c.v-old)/h
 corner(c,h,spec,input.drift)
 c.a+=c.yaw*h
}
// Resolve velocity changes along the collision normal. Keep tangent speed.
function strike(c,nx,nz,dv,arm=0){
 const v=velocity(c),side=nx*Math.cos(c.a)+nz*Math.sin(c.a)
 const forward=nx*Math.sin(c.a)-nz*Math.cos(c.a)
 damage(c,dv,Math.abs(side)>Math.abs(forward)?side>0?'left':'right':forward>0?'rear':'front')
 const roll=side*dv,spin=clamp(arm*roll*.48,4)
 if(c.q||Math.abs(roll)>8){
  if(c.spin){c.yaw=c.spin;c.spin=0}
  releaseBody(c,!c.q?-Math.sign(roll)*(5.3+Math.min(2,dv*.12)):0)
  c.velocity[0]=(v.x+nx*dv)*.95;c.velocity[2]=(v.z+nz*dv)*.95
  c.omega[1]-=spin
  c.omega[0]+=Math.cos(c.a)*forward*dv*.11
  c.omega[2]+=Math.sin(c.a)*forward*dv*.11
 }else{
  const x=Math.sin(c.a+c.slip),z=-Math.cos(c.a+c.slip)
  const along=c.driver===-1?0:dv*(nx*x+nz*z)
  c.v+=along;c.dx+=nx*dv-x*along;c.dz+=nz*dv-z*along
  c.bankRate+=roll*.17;c.gradeRate+=forward*dv*.13
  if(Math.abs(spin)>1.35&&dv>4){
   // An off-centre blow breaks traction. Rotate the chassis independently
   // of its world momentum until the tyres can grip again.
   c.spin=spin;c.yaw=0
   c.dx+=x*c.v;c.dz+=z*c.v;c.v=c.slip=c.lateral=c.acceleration=0
  }else c.yaw+=spin
 }
}
function extent(c){
 if(!c.q)return c.pivot
 const [x,y,z,w]=c.q
 return .82*Math.abs(2*(x*y+w*z))+c.pivot*Math.abs(1-2*(x*x+z*z))+specs[c.model].base/2*Math.abs(2*(y*z-w*x))
}
// Retain support over a low obstacle crossed from above. Check the
// pre-step underside so a descending chassis cannot hit its vertical face.
function deckAt(c,blocks){
 const bottom=c.y+c.pivot-extent(c)
 const boxes=c.shape&&shapes(c)
 let deck=0
 for(const [kind,x,z,w,d,h] of blocks){
  const height=kind==='camp'?terrain(x,z)+h:h
  if(kind==='rail'||(bottom<height-.01&&height!==c.deck))continue
  if(boxes){if(Math.abs(c.x-x)<w/2+4&&Math.abs(c.z-z)<d/2+4&&contact(boxes,[block(x,z,w,d)]))deck=Math.max(deck,height);continue}
  if(Math.abs(c.x-x)<w/2+1.55&&Math.abs(c.z-z)<d/2+1.55)deck=Math.max(deck,height)
 }
 return deck
}
function walls(c,blocks){
 let boxes=c.shape&&shapes(c)
 const bottom=c.y+c.pivot-extent(c)
 for(const [kind,x,z,w,d,h] of blocks){
  const height=kind==='camp'?terrain(x,z)+h:h
  if(kind!=='rail'&&(bottom>height||c.deck>=height))continue
  if(boxes){
   if(Math.abs(c.x-x)>w/2+4||Math.abs(c.z-z)>d/2+4)continue
   const hit=contact([block(x,z,w,d,height)],boxes)
   if(!hit)continue
   const {nx,nz,depth}=hit
   c.x+=nx*depth;c.z+=nz*depth
   const v=velocity(c),speed=-nx*v.x-nz*v.z
   if(speed>0)strike(c,nx,nz,speed*1.12)
   boxes=shapes(c);continue
  }
  const dx=c.x-x,dz=c.z-z
  const px=w/2+1.55-Math.abs(dx),pz=d/2+1.55-Math.abs(dz)
  if(px<=0||pz<=0)continue
  const nx=px<pz?Math.sign(dx)||1:0,nz=px<pz?0:Math.sign(dz)||1
  c.x+=nx*px;c.z+=nz*pz
  const v=velocity(c),speed=-nx*v.x-nz*v.z
  if(speed>0)strike(c,nx,nz,speed*1.12)
 }
}
function pair(a,b){
 const compound=a.shape&&b.shape
 const span=compound?a.shape.radius+b.shape.radius:3.2
 if(Math.abs(a.x-b.x)>=span||Math.abs(a.z-b.z)>=span)return
 const d=Math.hypot(a.x-b.x,a.z-b.z)
 if(d>=span||!compound&&Math.abs(a.y+a.pivot-b.y-b.pivot)>=extent(a)+extent(b))return
 const hit=compound?contact(shapes(a),shapes(b)):{nx:d?(b.x-a.x)/d:1,nz:d?(b.z-a.z)/d:0,depth:3.2-d}
 if(!hit)return
 const {nx,nz,depth}=hit
 const va=velocity(a),vb=velocity(b)
 const speed=nx*(va.x-vb.x)+nz*(va.z-vb.z)
 const ma=specs[a.model].mass,mb=specs[b.model].mass
 for(const c of [a,b]){
  const sign=c===a?-1:1,k=(c===a?mb:ma)/(ma+mb)
  c.x+=sign*nx*k*depth;c.z+=sign*nz*k*depth
  if(speed>0){
   const arm=-sign*1.55*(nx*Math.sin(c.a)-nz*Math.cos(c.a))
   strike(c,sign*nx,sign*nz,1.2*speed*k,arm)
  }
 }
}
export function recover(c){
 if(!c.settled)return
 const fresh=car(c.model,c.x,c.z,c.a)
 Object.assign(c,fresh,{driver:c.driver,damage:c.damage,impact:c.impact,
  acceleration:0,stopping:false,brake:false,drift:false})
}
export function integrate(cars,blocks,h,aircraft=[]){
 const airborne=aircraft.map(c=>({c,boxes:shapes(c)}))
 const steps=Math.ceil(h*120),dt=h/steps
 for(const c of cars){
  setup(c)
  c.cooldown=Math.max(0,c.cooldown-h)
  if(c.driver===-1&&!c.q){
   c.v=c.lateral=c.acceleration=c.yaw=c.slip=0
   // Release the previous driver's controls without cancelling collision
   // impulses or wheel travel. A parked commuter can now use the shared pose.
   c.brake=c.drift=c.stopping=false
   c.steer=approach(c.steer,0,12*h)
  }
 }
 for(let k=0;k<steps;k++){
  for(const c of cars){
   if(c.spin){
    c.a+=c.spin*dt;c.spin=approach(c.spin,0,3.2*dt)
    if(c.q)c.spin=0
   }
   if(c.q||c.deck)c.deck=deckAt(c,blocks)
   // Flat, fully settled cars still participate in collisions and walls.
   // A change in position, support or impulse wakes suspension immediately.
   const still=c.driver===-1&&!c.q&&!c.spin&&!c.dx&&!c.dz&&!c.vy&&!c.bankRate&&!c.gradeRate&&
    !c.roll&&!c.pitch&&!c.y&&!c.deck&&!c.grace&&!c.overload
   if(still&&c.restX===c.x&&c.restZ===c.z&&c.restA===c.a&&Math.abs(c.z-ramp.z)>ramp.width+3)continue
   if(still){c.restX=c.x;c.restZ=c.z;c.restA=c.a}
   else c.restX=null
   if(!c.q)suspension(c,dt)
   if(c.q)flight(c,dt)
   else{
    const v=velocity(c)
    c.x+=v.x*dt;c.z+=v.z*dt
    c.dx*=Math.exp(-(c.spin?1.15:3)*dt);c.dz*=Math.exp(-(c.spin?1.15:3)*dt)
   }
  }
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)pair(cars[i],cars[j])
  for(const c of cars){
   // The flight solver handles aircraft motion. Stop ground vehicles from
   // driving through parked airframes while leaving clearance overhead.
   for(const {c:plane,boxes} of airborne){
    if(!c.shape||Math.hypot(plane.x-c.x,plane.z-c.z)>plane.shape.radius+c.shape.radius)continue
    const hit=contact(boxes,shapes(c))
    if(!hit)continue
    const {nx,nz,depth}=hit
    c.x+=nx*depth;c.z+=nz*depth
    const v=velocity(c),speed=-nx*v.x-nz*v.z
    if(speed>0)strike(c,nx,nz,speed*1.12)
   }
   walls(c,blocks)
  }
 }
}
