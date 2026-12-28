import {limitX,limitZ} from './land.js?v=squadflight1'
import {onRoad} from './village-roads.js?v=squadflight1'
import {ground} from './chassis.js?v=hills1'

const supported=k=>k==='bench'||k==='step'
const overlap=(b,x,z,r)=>Math.abs(x-b[1])<b[3]/2+r&&Math.abs(z-b[2])<b[4]/2+r
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export function floorAt(plan,x,z,y){
 let top=plan.indoors?0:ground(x,z)
 for(const b of plan.blocks)if(supported(b[0])&&b[5]<=y+.001&&overlap(b,x,z,.32))top=Math.max(top,b[5])
 return top
}
export function clear(s,plan,x,z,y,ignore=null){
 if(Math.abs(x)>=limitX(plan)-.32||Math.abs(z)>=limitZ(plan)-.32)return false
 if(plan.blocks.some(b=>b!==ignore&&(!supported(b[0])||y<b[5]-.001)&&overlap(b,x,z,b[0]==='ebs'?.18*b[6]:.32)))return false
 return !s.cars.some(c=>Math.hypot(x-c.x,z-c.z)<1.79&&y<c.y+2*c.pivot)
}
// Only the simulation picks a face, landing point and traversal time.
// The client runs this same query for its contextual hint.
export function ledge(s,plan,p,a){
 const fx=Math.sin(a),fz=-Math.cos(a),y=p.y??ground(p.x,p.z)
 const nx=Math.abs(fx)>Math.abs(fz)?Math.sign(fx):0,nz=nx?0:Math.sign(fz)
 if(fx*nx+fz*nz<.80)return null
 for(const b of plan.blocks){
  const [kind,x,z,w,d,top]=b
  if(!supported(kind)||top-y<.12||top-y>2.15)continue
  const depth=nx?w:d,width=nx?d:w
  const gap=(x-p.x)*nx+(z-p.z)*nz-depth/2
  if(gap<.29||gap>(p.air?.64:1.08)||Math.abs(nx?p.z-z:p.x-x)>width/2-.26)continue
  const vault=kind==='bench'
  if(vault&&(depth>1.1||p.air))continue
  const reach=gap+(vault?depth+.74:.64)
  const tx=p.x+nx*reach,tz=p.z+nz*reach
  const ty=vault?ground(tx,tz):top
  if(!clear(s,plan,tx,tz,ty)||s.players.some(o=>o&&o!==p&&Math.hypot(o.x-tx,o.z-tz)<.65))continue
  if(p.car==null&&[...(s.bots||[]),...(s.people||[])].some(o=>o!==p&&o.traverse&&
   Math.hypot(o.traverse.tx-tx,o.traverse.tz-tz)<.68))continue
  if(!clear(s,plan,p.x+nx*gap,p.z+nz*gap,top,b))continue
  return {kind:vault?'vault':'climb',x:p.x,y,z:p.z,tx,ty,tz,nx,nz,gap,top,t:0,hang:false}
 }
 return null
}
export function resetMotion(p){
 p.air=false;p.vy=0;p.traverse=null;p.edge=p.queue=0;p.noGrab=false
 p.y=ground(p.x,p.z)
}
function drop(p){
 p.traverse=null;p.air=true;p.vy=0;p.queue=p.edge=0;p.noGrab=true
}
function traverse(s,plan,p,hold,cancel,dt){
 const m=p.traverse,vault=m.kind==='vault'
 if(!vault&&cancel&&m.t<=.32){drop(p);return}
 m.t+=dt/(vault?.51:.72)
 if(!vault&&hold&&m.t>=.32&&m.t-dt/.72<=.320001)m.t=.32
 m.hang=!vault&&hold&&m.t===.32
 const t=Math.min(1,m.t)
 let progress
 if(vault){
  progress=smooth(t)
  p.y=m.y+(m.ty-m.y)*progress+(m.top-m.y+.32)*Math.sin(Math.PI*t)
 }else{
  const grab=Math.max(m.y,m.top-1.56)
  const grip=Math.max(0,m.gap-.36)
  const rise=smooth(t/.32),pull=smooth((t-.32)/.48)
  const step=smooth((t-.64)/.36)
  p.y=m.y+(grab-m.y)*rise+(m.top-grab)*pull+.09*Math.sin(step*Math.PI)
  progress=(grip*rise+(m.gap+.64-grip)*step)/(m.gap+.64)
 }
 const x=m.x+(m.tx-m.x)*progress,z=m.z+(m.tz-m.z)*progress
 if(!clear(s,plan,m.tx,m.tz,m.ty)||s.players.some(o=>o&&o!==p&&Math.hypot(o.x-m.tx,o.z-m.tz)<.65)){
  // If the exit became occupied, keep the body clear of the obstacle.
  if(p.y<m.top&&progress*(m.gap+.64)>m.gap-.32){
   p.x=m.x+m.nx*(m.gap-.36);p.z=m.z+m.nz*(m.gap-.36)
  }
  drop(p);return
 }
 p.x=x;p.z=z
 if(t>=1){
  p.y=m.ty;p.traverse=null;p.edge=.09;p.noGrab=hold
 }
}
export function onFoot(s,plan,p,input,action,carrying,dt){
 const a=input.angle,mag=Math.hypot(input.f,input.r),sin=Math.sin(a),cos=Math.cos(a)
 const jump=action==='jump',hold=!!input.hold
 p.y??=plan.indoors?0:ground(p.x,p.z)
 if(!hold)p.noGrab=false
 if(p.traverse){
  traverse(s,plan,p,hold,action==='letGo',dt)
  return
 }
 if(carrying&&jump)p.notice='Set the crate down before jumping.'
 if(!carrying&&jump)p.queue=.15
 else p.queue=Math.max(0,(p.queue||0)-dt)
 if(!p.air)p.edge=.09
 else p.edge=Math.max(0,(p.edge||0)-dt)
 const sprint=input.boost&&input.f>.55
 const catchEdge=p.air&&hold&&!p.noGrab&&input.f>.15
 if(!carrying&&(jump||catchEdge||(!p.air&&sprint))){
  const m=ledge(s,plan,p,a)
  if(m&&(jump||catchEdge||(m.kind==='vault'&&m.gap<.8))){
   p.traverse=m;p.a=Math.atan2(m.nx,-m.nz);p.vx=p.vz=p.vy=p.queue=0
   p.walking=p.air=false
   traverse(s,plan,p,hold,false,dt);return
  }
 }
 if(p.queue>0&&p.edge>0&&!carrying){
  p.air=true;p.vy=6.25;p.queue=p.edge=0;p.a=a
 }
 const paved=!p.air&&onRoad(s.work?.roads,p.x,p.z)
 const speed=(input.boost?8.25:5.6)*(paved?1.12:1)/Math.max(1,mag)
 const vx=p.vx||0,vz=p.vz||0
 const dx=(input.f*sin+input.r*cos)*speed-vx,dz=(input.r*sin-input.f*cos)*speed-vz
 const rate=p.air?(mag?17:3):mag?44:58
 const step=Math.min(1,dt*rate/Math.max(.0001,Math.hypot(dx,dz)))
 p.vx=vx+step*dx;p.vz=vz+step*dz
 const x=p.x+dt*p.vx,z=p.z+dt*p.vz
 if(clear(s,plan,x,p.z,p.y))p.x=x
 else p.vx=0
 if(clear(s,plan,p.x,z,p.y))p.z=z
 else p.vz=0
 const floor=floorAt(plan,p.x,p.z,p.y)
 // A continuous downhill grade is not a ledge.
 const stepDown=plan.lab&&!plan.indoors?.45*Math.hypot(p.vx,p.vz)*dt:0
 if(p.y>floor+.045+stepDown)p.air=true
 if(p.air){
  p.vy=(p.vy||0)-18.5*dt
  p.y+=p.vy*dt
  if(p.y<=floor&&p.vy<=0){p.air=false;p.vy=0;p.y=floor}
 }else p.y=floor
 p.walking=!p.air&&Math.hypot(p.vx,p.vz)>.02
 if(mag)p.a=a
}
