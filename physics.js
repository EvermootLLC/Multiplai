import {specs} from './catalog.js'
const clamp=(x,m)=>Math.min(m,Math.max(-m,x))
const approach=(x,y,d)=>x+clamp(y-x,d)
export function car(model,x,z,a){
 return {model,x,z,a,driver:-1,v:0,steer:0,yaw:0,slip:0,lateral:0,roll:0,pitch:0,damage:0,dx:0,dz:0}
}
// Flat-course adaptation of vehicle_dynamics.corner. Forward is -Z here.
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
 const front=capacity*Math.sqrt(1-usage**2)
 const rear=capacity*Math.sqrt(1-Math.min(.94,usage*(s.sport&&c.acceleration>0?1.32:1))**2)*(drift?.13:1)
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
 const spec=specs[c.model],old=c.v,boost=input.boost&&c.damage<65
 const power=1-.006*c.damage
 c.steer=approach(c.steer,input.r,h*(!input.r||input.r*c.steer<0?12:Math.max(5.5,10-.23*Math.abs(old))))
 let goal=input.f*(input.f>0?(boost?spec.boost:spec.limit)*power:Math.min(6,spec.limit*.35))
 let rate=3
 if(input.brake||c.stopping||old*goal<0){goal=0;rate=1.12*spec.brake}
 else if(input.drift){goal=0;rate=Math.min(9,spec.brake*.43)}
 else if(goal){
  rate=spec.accel*(boost?1.28:1)*power*(1+.33*Math.max(0,1-Math.abs(old)/12))
  if(!boost)goal-=Math.max(0,goal-9.5)*c.steer**2
  rate*=1-.26*Math.min(1,Math.abs(c.lateral)/15)**2
 }
 c.brake=input.brake||c.stopping||old*input.f<0
 c.drift=!!input.drift
 c.v=approach(old,goal,rate*h)
 if(!c.v)c.stopping=false
 c.acceleration=(c.v-old)/h
 corner(c,h,spec,input.drift)
 c.a+=c.yaw*h
 c.roll+=(clamp(-c.lateral*(spec.sport?.006:.01),.22)-c.roll)*(1-Math.exp(-8*h))
 c.pitch+=(clamp(c.acceleration*.004,.1)-c.pitch)*(1-Math.exp(-10*h))
}
function hit(c,speed){
 c.damage=Math.min(100,c.damage+Math.max(0,speed-4)*1.45)
}
export function integrate(cars,blocks,h){
 for(const c of cars){
  if(c.driver===-1){c.v=0;c.pitch*=.9;c.roll*=.9}
  const vx=Math.sin(c.a+c.slip)*c.v+c.dx,vz=-Math.cos(c.a+c.slip)*c.v+c.dz
  c.dx*=Math.exp(-3*h);c.dz*=Math.exp(-3*h)
  if(Math.abs(vx)+Math.abs(vz)<.001)continue
  const x=c.x+vx*h,z=c.z+vz*h
  if(blocks.some(([,bx,bz,w,d])=>Math.abs(x-bx)<w/2+1.55&&Math.abs(z-bz)<d/2+1.55)){
   hit(c,Math.hypot(vx,vz));c.v=0;c.dx=-vx*.18;c.dz=-vz*.18
  }else{c.x=x;c.z=z}
 }
 for(let i=0;i<cars.length;i++)for(const b of cars.slice(i+1)){
  const a=cars[i],d=Math.hypot(a.x-b.x,a.z-b.z)
  if(d>=3.2||d<.001)continue
  const nx=(b.x-a.x)/d,nz=(b.z-a.z)/d
  const normal=c=>nx*(Math.sin(c.a+c.slip)*c.v+c.dx)+nz*(-Math.cos(c.a+c.slip)*c.v+c.dz)
  const speed=normal(a)-normal(b)
  if(speed<=0)continue
  const impulse=1.2*speed/(1/specs[a.model].mass+1/specs[b.model].mass)
  for(const c of [a,b]){
   const dv=(c===a?-1:1)*impulse/specs[c.model].mass
   const x=Math.sin(c.a+c.slip),z=-Math.cos(c.a+c.slip)
   const along=c.driver===-1?0:dv*(nx*x+nz*z)
   c.v+=along;c.dx+=nx*dv-x*along;c.dz+=nz*dv-z*along
   hit(c,Math.abs(dv))
  }
 }
}
