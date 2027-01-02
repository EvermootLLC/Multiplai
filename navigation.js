import {terrain} from './terrain.js?v=high1'
import {onFoot,ledge,clear} from './traversal.js?v=ops10'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const heading=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
const inside=(b,x,z)=>Math.abs(x-b[1])<b[3]/2+.32&&Math.abs(z-b[2])<b[4]/2+.32
export function forget(actor){
 actor.trail=[];actor.detour=null;actor.retry=0;actor.blocked=0
}
// Remember takeoff and approach points, never copy the leader's pose.
export function remember(s,p,id){
 const m=p.traverse
 const mark=m?{kind:m.kind,x:m.x,z:m.z,a:p.a,tx:m.tx,tz:m.tz}:
  {kind:'jump',x:p.x,z:p.z,a:p.a}
 for(const actor of [...s.bots,...s.people]){
  if(actor.leader!==id)continue
  const list=actor.trail??=[]
  if(m&&list.at(-1)?.kind==='jump'&&distance(mark,list.at(-1))<4)list.pop()
  actor.detour=null
  list.push({...mark,age:0})
  if(list.length>6)list.shift()
 }
}
function occupied(s,p,x,z){
 return [...s.players,...s.bots,...s.people].some(o=>o&&o!==p&&!o.job?.driving&&
  (Math.hypot(o.x-x,o.z-z)<.66||o.traverse&&Math.hypot(o.traverse.tx-x,o.traverse.tz-z)<.68))
}
function open(s,plan,x,z,y){
 return clear(s,plan,x,z,y)&&!s.cars.some(c=>Math.hypot(c.x-x,c.z-z)<1.96)
}
// Bounded local search around a solid obstacle or a blocked landing. Follow
// straight segments when possible and reuse a detour between planning ticks.
function around(s,plan,p,goal){
 const y=p.y||0,queue=[{x:p.x,z:p.z,ix:0,iz:0}],seen=new Set([0])
 let best=queue[0],score=distance(best,goal)
 for(let k=0;k<queue.length&&k<380;k++){
  const node=queue[k],d=distance(node,goal)
  if(d<score){score=d;best=node}
  if(d<.55)break
  for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1],[-1,1],[1,-1]]){
   const ix=node.ix+a,iz=node.iz+b,key=ix*256+iz
   if(seen.has(key))continue
   const x=p.x+ix*.55,z=p.z+iz*.55
   if(!open(s,plan,x,z,y))continue
   if(a&&b&&!open(s,plan,(x+node.x)/2,(z+node.z)/2,y))continue
   seen.add(key);queue.push({x,z,ix,iz,parent:node})
  }
 }
 const result=[]
 while(best.parent){result.push({x:best.x,z:best.z});best=best.parent}
 return result.reverse()
}
function steer(s,plan,p,a,speed,dt,action='',hold=false){
 const boost=speed>5.6
 onFoot(s,plan,p,{f:Math.min(1,speed/(boost?8.25:5.6)),r:0,angle:a,boost,hold},action,false,dt)
}
export function rest(s,plan,p,dt){
 steer(s,plan,p,p.a,0,dt)
}
function face(s,plan,p,goal){
 const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz)
 if(d<.2)return null
 for(const b of plan.blocks){
  if(!['step','bench'].includes(b[0])||b[5]<=(p.y||0)+.12)continue
  for(let t=.2;t<=Math.min(1.65,d+.1);t+=.2){
   if(!inside(b,p.x+dx*t/d,p.z+dz*t/d))continue
   const xEdge=Math.abs(p.x-b[1])-b[3]/2,zEdge=Math.abs(p.z-b[2])-b[4]/2
   const nx=xEdge>zEdge?Math.sign(b[1]-p.x):0,nz=nx?0:Math.sign(b[2]-p.z)
   if((dx*nx+dz*nz)/d<.38||Math.max(xEdge,zEdge)>1.07)break
   return {b,nx,nz,a:Math.atan2(nx,-nz)}
  }
 }
 return null
}
export function navigate(s,plan,p,goal,pace,dt,following=false){
 if(p.traverse){rest(s,plan,p,dt);return}
 const list=p.trail
 let mark=following?list?.[0]:null
 if(mark&&(mark.age+=dt)>4){list.shift();mark=null}
 if(!goal)return rest(s,plan,p,dt)
 if(p.air){
  const a=heading(p,goal)
  steer(s,plan,p,a,Math.min(pace,distance(p,goal)*3),dt,'',true)
  return
 }
 let target=goal
 if(mark){
  if(mark.kind==='jump'&&distance(p,mark)<1.35){
   list.shift()
   steer(s,plan,p,heading(p,goal),Math.min(pace,distance(p,goal)*2),dt,'jump')
   return
  }
  if(mark.kind==='jump'||distance(p,mark)>1.35)target=mark
  else target={x:mark.tx,z:mark.tz}
 }
 const level=actor=>(actor.y||0)<terrain(actor.x,actor.z)+.1
 const holdBack=s.freeLand&&!goal.transit&&following&&!mark&&level(p)&&level(goal)
 const stop=holdBack?3.25:following&&!mark&&Math.abs((goal.y||0)-(p.y||0))<.4?1.42:.09
 if(distance(p,target)<=stop){p.detour=null;return rest(s,plan,p,dt)}
 p.retry=Math.max(0,(p.retry||0)-dt)
 const f=face(s,plan,p,target)
 if(f&&!p.detour?.length){
  const m=ledge(s,plan,p,f.a)
  if(m&&!occupied(s,p,m.tx,m.tz)){
   steer(s,plan,p,f.a,0,dt,'jump')
   if(mark&&p.traverse&&mark.kind===m.kind)list.shift()
   p.blocked=0
   return
  }
  // Offset the approach so a follower can join a player standing on top.
  const {b,nx,nz}=f
  const width=(nx?b[4]:b[3])/2-.29
  const lateral=nx?b[2]:b[1]
  for(const off of [0,width,-width,width*.6,-width*.6]){
   const x=nx?p.x:lateral+off,z=nz?p.z:lateral+off
   const test=ledge(s,plan,{...p,x,z},f.a)
   if(!test||occupied(s,p,test.tx,test.tz)||!open(s,plan,x,z,p.y||0))continue
   target={x,z};break
  }
 }
 const before={x:p.x,z:p.z}
 const d=distance(p,target),a=heading(p,target),probe=Math.min(d,.52)
 const blocked=!open(s,plan,p.x+probe*Math.sin(a),p.z-probe*Math.cos(a),p.y||0)
 if((blocked||p.blocked>.32)&&!p.retry&&!p.detour?.length){
  p.detour=around(s,plan,p,target)
  p.retry=.48;p.blocked=0
 }
 if(p.detour?.length){
  while(p.detour.length&&distance(p,p.detour[0])<.21)p.detour.shift()
  if(p.detour.length)target=p.detour[0]
 }
 const reach=target===goal?stop:.04
 const speed=Math.min(pace,Math.max(.25,(distance(p,target)-reach+.08)*9))
 steer(s,plan,p,heading(p,target),speed,dt)
 p.blocked=distance(before,p)<.001?(p.blocked||0)+dt:0
 if(p.blocked>.3)p.detour=null
}
export function follow(s,plan,p,owner,dt,index,count,unit=null){
 const leader=unit?.leader||s.players[owner]
 if(!leader||leader.car>=0||leader.ride>=0||leader.fall)return rest(s,plan,p,dt)
 // Give walkers room to turn and keep the chase camera clear. Regroup
 // tightly at transit gates and retain the compact legacy course queues.
 const spread=s.freeLand&&!leader.transit
 const mode=unit?.formation||leader.formation
 if(s.lab&&!leader.transit&&['line','column','wedge','ring','diamond','grid','square','arc','loose'].includes(mode)&&!leader.traverse&&!p.trail?.length){
  const n=index+1,theta=index*2*Math.PI/count
  let side=0,back=spread?3.4:1.8
  if(mode==='line')side=(index-(count-1)/2)*1.65
  if(mode==='column')back=spread?3.4+1.85*index:1.55*n
  if(mode==='wedge'){back=Math.ceil(n/2)*1.45;side=back*(index%2?1:-1);if(spread)back+=1.95}
  if(mode==='grid'||mode==='square'){const columns=Math.ceil(Math.sqrt(count));side=(index%columns-(columns-1)/2)*2;back+=Math.floor(index/columns)*2}
  if(mode==='diamond'){const a=theta+Math.PI/2;side=3*Math.cos(a);back+=3+3*Math.sin(a)}
  if(mode==='arc'||mode==='loose'){const a=(index-(count-1)/2)*Math.PI/Math.max(count,2);side=Math.sin(a)*(mode==='arc'?4:7);back+=Math.cos(a)*3}
  if(mode==='ring'){const radius=spread?4:2.8;side=radius*Math.sin(theta);back=radius*Math.cos(theta)}
  if(unit?.lane){side=unit.lane;if(unit.rally)back=-6}
  else if(unit){side*=.86;back*=.72}
  const anchor=unit?.rally||leader
  const x=anchor.x+side*Math.cos(anchor.a)-back*Math.sin(anchor.a)
  const z=anchor.z+side*Math.sin(anchor.a)+back*Math.cos(anchor.a)
  if(open(s,plan,x,z,0))return navigate(s,plan,p,{x,z},unit&&distance(p,{x,z})>3?8.25:6,dt)
 }
 let dest=leader.traverse?{x:leader.traverse.tx,z:leader.traverse.tz,y:leader.traverse.ty}:leader
 // Hold later rows at the approach while the leader occupies a narrow top.
 const next=p.trail?.[0]
 if(index>=2&&next?.kind==='climb'&&!p.air&&!p.traverse&&
    Math.hypot(dest.x-next.tx,dest.z-next.tz)<1.35){
  const lateral=index===4?0:index%2?.78:-.78,back=index===4?2.45:1.35
  const wait={x:next.x+Math.cos(next.a)*lateral-Math.sin(next.a)*back,
              z:next.z+Math.sin(next.a)*lateral+Math.cos(next.a)*back}
  if(open(s,plan,wait.x,wait.z,0))return navigate(s,plan,p,wait,5.6,dt)
 }
 // Two columns behind the leader. On narrow obstacles, queue outside
 // the approach when the remaining surface is too small for the group.
 if(!leader.traverse&&!leader.air&&!p.trail?.length&&!p.air&&!p.traverse&&
    (leader.y||0)<terrain(leader.x,leader.z)+.1&&(p.y||0)<terrain(p.x,p.z)+.1){
  const row=Math.floor(index/2)
  const side=(index%2?1:-1)*(spread?1.7+.55*row:.78+.32*row)
  const back=spread?3.25+1.95*row:1.12+1.24*row
  const x=leader.x+side*Math.cos(leader.a)-back*Math.sin(leader.a)
  const z=leader.z+side*Math.sin(leader.a)+back*Math.cos(leader.a)
  if(open(s,plan,x,z,0)&&distance(p,leader)<(spread?back+5:6)&&
     (spread||count>1||distance(p,leader)<.8||distance(p,{x,z})<1.25)){
   return navigate(s,plan,p,{x,z},distance(p,{x,z})>2?8.25:5.6,dt)
  }
 }
 navigate(s,plan,p,dest,distance(p,dest)>3?8.25:5.6,dt,true)
}
