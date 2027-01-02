import {terrain} from './terrain.js?v=high1'
// Vehicle coordinates: +X right, -Z forward, Y up. Store plain data for
// worker messages, room snapshots and IndexedDB. Distances in metres.
import {Quaternion,Vector3,Euler} from './three.core.min.js'
import {specs} from './catalog.js'
const G=9.81,track=.79
const limit=(v,m)=>Math.max(-m,Math.min(m,v))
const vec=(...v)=>new Vector3(...v)
const corners=[[-1,1],[1,1],[-1,-1],[1,-1]]
export const ramp={x:0,z:15,run:6,width:2.4,height:.9}
export function ground(x,z){
 const r=ramp
 return terrain(x,z)+r.height*Math.max(0,Math.min(1-Math.abs(x-r.x)/r.run,(r.width-Math.abs(z-r.z))/1.25))
}
export function setup(c){
 if(c.wheels)return
 if(terrain(c.x,c.z)>0){
  const x=Math.sin(c.a),z=-Math.cos(c.a)
  c.pitch=Math.atan((terrain(c.x+x,c.z+z)-terrain(c.x-x,c.z-z))*.5)
  c.roll=Math.atan((terrain(c.x-z,c.z+x)-terrain(c.x+z,c.z-x))*.5)
 }
 const sport=specs[c.model].sport,tall=['Rivet','Outpost','Parcel','Anvil'].includes(c.model)
 Object.assign(c,{pivot:sport?.75:tall?.98:.86,cg:sport?.42:tall?.65:.53,
  y:ground(c.x,c.z),vy:0,bankRate:0,gradeRate:0,wheels:[0,0,0,0],loads:[1,1,1,1],
  q:null,omega:null,velocity:null,airborne:false,tipped:false,settled:false,
  rest:0,grace:0,overload:0,cooldown:0,previous:null})
}
export function velocity(c){
 if(c.q)return vec(...c.velocity)
 return vec(Math.sin(c.a+c.slip)*c.v+c.dx,c.vy,-Math.cos(c.a+c.slip)*c.v+c.dz)
}
function project(c,v){
 const f=v.x*Math.sin(c.a)-v.z*Math.cos(c.a)
 c.v=Math.sign(f||1)*Math.hypot(v.x,v.z)
 c.slip=c.v?Math.atan2((v.x*Math.cos(c.a)+v.z*Math.sin(c.a))*Math.sign(c.v),Math.abs(f)):0
 c.vy=v.y
}
export function releaseBody(c,kick=0){
 if(!c.q){
  c.velocity=velocity(c).toArray()
  c.q=new Quaternion().setFromEuler(new Euler(c.pitch,-c.a,c.roll,'YXZ')).toArray()
  c.omega=vec(c.gradeRate,-c.yaw,c.bankRate).applyAxisAngle(vec(0,1,0),-c.a).toArray()
  c.dx=c.dz=0
 }
 if(kick){
  c.omega=vec(...c.omega).multiplyScalar(.45).add(vec(-Math.sin(c.a)*kick,0,Math.cos(c.a)*kick)).toArray()
  c.velocity[0]*=.91;c.velocity[2]*=.91;c.velocity[1]=Math.max(1.8,c.velocity[1])
  c.tipped=true
 }
 c.rest=0;c.settled=false
}
export function damage(c,speed,face){
 if(speed<4.5||c.cooldown>0)return
 c.damage=Math.min(100,c.damage+Math.max(1,Math.round(.16*(speed**2-4.5**2))))
 c.impact=face;c.cooldown=.16
}
export function suspension(c,h){
 const track=c.shape?.track||.79,base=c.shape?.axle||specs[c.model].base/2,cos=Math.cos(c.a),sin=Math.sin(c.a)
 let lift=0,side=0,fore=0,cross=0
 const heights=[]
 for(let i=0;i<4;i++){
  const [lr,fb]=corners[i],x=track*lr,z=fb*base
  const road=c.deck||ground(c.x+x*cos+z*sin,c.z+x*sin-z*cos)
  heights.push(road)
  const stroke=road-c.y-x*Math.tan(c.roll)-z*Math.tan(c.pitch)
  const rise=c.previous?limit((road-c.previous[i])/h,16):0
  const rate=c.vy+x*c.bankRate+z*c.gradeRate-rise
  c.wheels[i]=Math.max(-.21,Math.min(.19,stroke))
  const force=stroke<-.21?0:Math.max(0,Math.min(46,G+165*stroke-18*rate))
  c.loads[i]=force/G
  lift+=force;side+=x*force;fore+=z*force;cross+=lr*road
 }
 c.previous=heights
 if(!lift&&Math.max(...c.wheels)<-.015){
  c.airborne=true;releaseBody(c);return
 }
 c.vy+=h*(lift/4-G);c.y+=c.vy*h
 c.bankRate+=h*(side/4+c.cg*c.lateral-2*c.bankRate)/(.85*track**2)
 c.gradeRate+=h*(fore/4+c.cg*(c.acceleration||0)-2*c.gradeRate)/(base**2+.16)
 c.roll=limit(c.roll+c.bankRate*h,.98)
 c.pitch=limit(c.pitch+c.gradeRate*h,.73)
 c.grace=Math.max(0,c.grace-h)
 const slope=cross/(4*track),transfer=(c.lateral/G+slope)*c.cg/track
 const risk=Math.max(Math.abs(transfer),Math.abs(slope)/1.15)
 c.overload=risk>1&&!c.grace?c.overload+h*(risk-1):Math.max(0,c.overload-h*.65)
 const slide=c.v*Math.sin(c.slip),barrier=G*(Math.hypot(track,c.cg)-c.cg)
 const trip=!c.drift&&Math.abs(c.slip)>.32&&slide*c.lateral<0&&.06*c.cg*Math.min(1,Math.abs(c.lateral)/G)*slide**2>barrier
 if(!c.grace&&(c.overload>.105||trip||Math.abs(c.roll)>.92))
  releaseBody(c,Math.sign(trip?-slide:transfer||c.roll)*5.3)
}
// Inverse box inertia per unit mass, evaluated in local axes.
function angular(c,q,torque){
 const a=torque.clone().applyQuaternion(q.clone().invert())
 const d=.9**2,l=(specs[c.model].base/2)**2,h=c.pivot**2
 return a.multiply(vec(3/(h+l),3/(d+l),3/(d+h))).applyQuaternion(q)
}
function contact(c,q,v,w,r,n,friction){
 const speed=()=>w.clone().cross(r).add(v)
 const closing=-speed().dot(n)
 if(closing<=0)return 0
 function apply(axis,amount,cap){
  const torque=r.clone().cross(axis),dw=angular(c,q,torque)
  const j=Math.min(cap,amount/(1+torque.dot(dw)))
  v.addScaledVector(axis,j);w.addScaledVector(dw,j)
  return j
 }
 const j=apply(n,closing*(closing>2?1.12:1),Infinity)
 const tangent=speed().projectOnPlane(n),length=tangent.length()
 if(length>.0001)apply(tangent.normalize().negate(),length,friction*j)
 return closing
}
export function flight(c,h){
 if(c.settled)return
 const v=vec(...c.velocity),w=vec(...c.omega),q=new Quaternion(...c.q)
 const spin=w.length()
 if(spin)q.premultiply(new Quaternion().setFromAxisAngle(w.clone().normalize(),spin*h)).normalize()
 const up=vec(0,1,0).applyQuaternion(q),f=vec(0,0,-1).applyQuaternion(q),right=vec(1,0,0).applyQuaternion(q)
 if(Math.abs(f.y)<.999)c.a=Math.atan2(f.x,-f.z)
 c.roll=Math.atan2(right.y,up.y);c.pitch=Math.asin(limit(f.y,1))
 if(up.y<.4)c.tipped=true
 c.x+=v.x*h;c.z+=v.z*h;c.y+=v.y*h-G*h*h/2;v.y-=G*h
 const contacts=[]
 let supported=false
 for(let i=0;i<4;i++)for(const roof of [false,true]){
  const [lr,fb]=corners[i]
  const r=vec(lr*(c.shape?.half||.82),roof?c.pivot:-c.pivot,-fb*(c.shape?.axle||specs[c.model].base/2)).applyQuaternion(q)
  const x=c.x+r.x,z=c.z+r.z,depth=(c.deck||ground(x,z))-c.y-c.pivot-r.y
  if(!roof){
   c.wheels[i]=Math.max(-.21,Math.min(.19,depth))
   if(up.y>.65&&depth>=-.21)supported=true
  }
  if(depth>=-.002)contacts.push({r,depth,x,z,roof})
 }
 c.airborne=!contacts.length&&!supported
 if(contacts.length){
  contacts.sort((a,b)=>b.depth-a.depth)
  c.y+=Math.max(0,contacts[0].depth)
  let peak=0
  // A level four-wheel touchdown has a centred resultant. Solving one
  // corner first would add sideways velocity to a purely vertical drop.
  if(contacts.length===4&&up.y>.99999&&w.length()<.01&&
     contacts[0].depth-contacts[3].depth<.001&&v.y<0){
   peak=-v.y;v.y=peak>2?.12*peak:0
  }
  for(let pass=0;pass<3;pass++)for(const {r,x,z,roof} of contacts){
   const n=vec(ground(x-.1,z)-ground(x+.1,z),.2,ground(x,z-.1)-ground(x,z+.1)).normalize()
   peak=Math.max(peak,contact(c,q,v,w,r,n,roof||up.y<.65?.68:.09))
  }
  damage(c,peak,up.y<0?'roof':up.y<.65?'side':'landing')
  w.multiplyScalar(Math.exp(-h*(up.y<.65?3:1.8)))
 }
 const slow=v.length()<.38&&w.length()<.5
 c.rest=slow&&contacts.length?c.rest+h:0
 if(c.rest>.25&&up.y<.65){
  c.tipped=c.settled=true;v.set(0,0,0);w.set(0,0,0)
 }
 c.velocity=v.toArray();c.omega=w.toArray();c.q=q.toArray()
 project(c,v)
 if(supported&&Math.abs(v.y)<2.5&&w.length()<1.8&&up.y>.65){
  c.bankRate=-w.dot(f);c.gradeRate=w.dot(right);c.yaw=-w.y
  c.q=c.omega=c.velocity=c.previous=null
  c.tipped=c.airborne=false;c.overload=0;c.grace=.35;c.loads.fill(1)
  if(c.driver===-1||Math.abs(c.slip)>.55){
   c.dx=v.x;c.dz=v.z;c.v=c.slip=0
  }
 }
}
