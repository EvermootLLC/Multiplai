import {limitX,limitZ} from './land.js?v=squadflight1'
import {ground} from './chassis.js?v=squadflight1'
import {loadItem,station} from './shift-tasks.js?v=squadflight1'
import {front} from './plots.js?v=squadflight1'
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const base=p=>p.y??ground(p.x,p.z)
const free=p=>p&&!p.fall&&!p.traverse&&!(p.car>=0||p.ride>=0)
export function seedProps(){
 return [[10,-.12,'Parcel'],[11.42,.61,'Fruit'],[4,-4,'Kit'],[-10,1,'Parcel'],[14,-4,'Fruit'],[-19,-10,'Kit'],[20,5,'Parcel'],[0,23,'Fruit']].map(([x,z,name],id)=>{
  const r=name==='Kit'?.17:.22
  return {id,x,z,name,r,y:ground(x,z)+r+(id>=2&&id<=4?.7:0),a:0,vx:0,vy:0,vz:0,spin:0}
 })
}
function surface(plan,o,x,z,y){
 let top=ground(x,z)
 for(const [kind,c,d,w,h,height] of plan.blocks){
  if(Math.abs(x-c)>w/2+o.r||Math.abs(z-d)>h/2+o.r)continue
  if(y-o.r<height-.04)return Infinity
  top=Math.max(top,height)
 }
 return top
}
export function nearby(props,p){
 return props.filter(o=>!o.owner&&dist(p,o)<=1.65&&Math.abs(o.y-base(p)-.9)<1.18).sort((a,b)=>dist(p,a)-dist(p,b))
}
function drop(o){
 delete o.owner;delete o.leader
}
function grip(o,key,i){
 delete o.docked;o.owner=key;o.leader=i;o.height=1.06;o.depth=.38;o.side=.39;o.turn=0;o.spin=0
}
export function supplyKind(task){
 return task?.rolling&&task.stage===1?'pin':loadItem(task)
}
export function supplyFor(s,task){
 return task?.body==null?null:s.props?.find(b=>b.id===task.body)
}
export function dock(o,goal){
 drop(o)
 Object.assign(o,{x:goal.x,z:goal.z-.86,y:.95+o.r,vx:0,vy:0,vz:0,spin:0,a:0,docked:true})
}
export function syncSupplies(s){
 if(!s.props)return
 const live=new Set()
 function sync(task,plot,p,key,i){
  const kind=supplyKind(task)
  if(!kind||!p)return
  let o=supplyFor(s,task)
  if(o?.kind!==kind){
   const id=s.nextSupply=(s.nextSupply??100)+1
   task.body=id
   const r=kind==='pin'?.085:kind.startsWith('crate')?.21:.16
   o={id,kind,plot,worker:key,name:kind.startsWith('crate')?['Apples','Pears','Oranges'][+kind[5]]:kind==='pin'?'Rolling pin':kind,r,
    x:p.x,y:base(p)+1.1,z:p.z,a:0,vx:0,vy:0,vz:0,spin:0}
   s.props.push(o);grip(o,key,i)
  }
  live.add(o.id)
  if(key.startsWith('n')&&!o.owner&&!o.docked)grip(o,key,i)
 }
 for(const [plot,f] of Object.entries(s.work?.economy?.firms||{})){
  const j=f.relief
  if(!j?.task||j.task.indoor)continue
  const i=s.players.findIndex(p=>p?.account===j.id)
  sync(j.task,+plot,s.players[i],'p'+i,i)
 }
 for(const p of s.people)if(p.resident?.task)sync(p.resident.task,p.resident.shop,p,'n'+p.id,null)
 for(let k=s.props.length-1;k>=0;k--)if(s.props[k].kind&&!live.has(s.props[k].id))s.props.splice(k,1)
}
export function manipulate(s,plan,i,op,id,offset){
 const p=s.players[i],key='p'+i
 const mine=s.props.find(b=>b.owner===key)
 const o=mine||s.props.find(b=>b.leader===i&&b.id===id&&b.owner?.startsWith("n"))
 const active=Object.values(s.work?.economy?.firms||{}).find(f=>f.relief?.id===p.account&&f.relief.shiftPay!=null)?.relief.task
 if(!free(p)||s.crate.holder===i||active&&op==='helper')return 'Free your hands first.'
 if(op==='recall'){
  const supply=supplyFor(s,active)
  if(supply&&!supply.owner&&supply.worker===key&&supply.id===id&&!mine){
   Object.assign(supply,{x:p.x,z:p.z,y:base(p)+1,vx:0,vy:0,vz:0})
   grip(supply,key,i)
  }
  return
 }
 if(op==='helper'){
  const carried=s.props.find(b=>b.leader===i&&b.owner?.startsWith('n'))
  if(carried){drop(carried);return 'Follower released the object.'}
  const helper=s.people.filter(q=>q.leader===i&&free(q)&&!q.building&&dist(p,q)<3).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  if(!helper)return 'Bring a pedestrian follower within 3 m.'
  const item=o||nearby(s.props,helper).find(b=>!b.kind)
  if(!item||dist(item,helper)>1.9)return 'Move the item closer to your follower.'
  grip(item,'n'+helper.id,i);return 'Follower carrying '+item.name
 }
 if(op==='grab'){
  if(o)return 'Hands full.'
  const item=nearby(s.props,p).find(b=>b.id===id)
  if(!item||item.kind&&item.worker!==key||active&&item.id!==active.body)return 'Move closer to an available object.'
  for(let k=1;k<6;k++){
   const t=k/6
   if(!isFinite(surface(plan,item,p.x+(item.x-p.x)*t,p.z+(item.z-p.z)*t,base(p)+1.15)))return 'Reach blocked.'
  }
  grip(item,key,i);return item.kind?undefined:'Holding '+item.name
 }
 if(!o||o.id!==id)return 'Nothing held.'
 switch(op){
  case 'drag':
   if(Number.isFinite(offset?.side)&&Number.isFinite(offset?.height)){
    o.side=clamp(offset.side,.67);o.height=Math.max(.3,Math.min(1.62,offset.height))
   }
   break
  case 'up':case 'down':o.height=Math.min(1.62,Math.max(.3,o.height+(op==='up'?.16:-.16)));break
  case 'near':case 'far':o.depth=Math.min(.99,Math.max(.36,o.depth+(op==='far'?.12:-.12)));break
  case 'left':case 'right':o.side=clamp(o.side+(op==='left'?-.12:.12),.6);break
  case 'rotate':o.turn+=Math.PI/6;break
  case 'place':case 'throw':
   if(op==='place'&&active&&o.kind){
    const goal=station(o.plot,active)
    if(dist(p,goal)<.82&&dist(o,goal)<1.7){dock(o,goal);break}
   }
   drop(o)
   if(op==='place'){o.vx=o.vz=o.spin=0;o.vy=Math.min(0,o.vy)}
   else{
    const speed=o.name==='Kit'?8:6
    o.vx=(p.vx||0)+Math.sin(p.a)*speed;o.vz=(p.vz||0)-Math.cos(p.a)*speed;o.vy=3;o.spin=4
   }
   break
 }
}
function integrate(s,plan,o,p,h){
 if(p){
  const a=p.a||0
  const target=[p.x+Math.sin(a)*o.depth+Math.cos(a)*o.side,base(p)+o.height,p.z-Math.cos(a)*o.depth+Math.sin(a)*o.side]
  const rate=o.name==='Kit'?24:20
  for(const [k,n] of ['x','y','z'].entries()){
   const v='v'+n
   o[v]=clamp(o[v]+((target[k]-o[n])*rate*rate-2*rate*o[v])*h,14)
  }
  const gap=o.turn-a-o.a
  o.spin=clamp(Math.atan2(Math.sin(gap),Math.cos(gap))*15,12)
 }else o.vy-=16*h
 for(const n of ['x','z']){
  const old=o[n],v='v'+n
  o[n]+=o[v]*h
  if(!isFinite(surface(plan,o,o.x,o.z,o.y))||Math.abs(o[n])>(n==='x'?limitX(plan)-.4:limitZ(plan)-.4)||
   s.cars.some(c=>o.y<c.y+1.4&&dist(c,o)<1.33&&Math.hypot(c.x-(n==='x'?old:o.x),c.z-(n==='z'?old:o.z))>dist(c,o))){
   o[n]=old;o[v]*=-.2
  }
 }
 let floor=surface(plan,o,o.x,o.z,o.y)
 if(!isFinite(floor))floor=ground(o.x,o.z)
 if(o.kind){
  const [x,z]=front(o.plot)
  if(Math.abs(o.x-x)<2.44&&Math.abs(o.z-z+1.04)<.32+o.r&&o.y>=.91+o.r)floor=Math.max(floor,.95)
 }
 for(const b of s.props){
  if(o===b||b.docked||dist(o,b)>=o.r+b.r)continue
  if(o.y-o.r>=b.y+b.r-.03)floor=Math.max(floor,b.y+b.r)
  else if(Math.abs(o.y-b.y)<o.r+b.r-.03){
   const d=dist(o,b)||.001,impulse=(o.r+b.r-d)*.9
   o.vx+=(o.x-b.x)/d*impulse;o.vz+=(o.z-b.z)/d*impulse
  }
 }
 o.y+=o.vy*h;o.a+=o.spin*h
 if(o.y<=floor+o.r){
  o.y=floor+o.r;o.vy=o.vy<-1?-o.vy*.19:0
  o.vx*=.83;o.vz*=.83;o.spin*=.86
  for(const v of ['vx','vz','spin'])if(Math.abs(o[v])<.01)o[v]=0
 }
}
export function handsStep(s,plan,inputs=[]){
 for(const p of [...s.players,...s.people])if(p)delete p.grip
 syncSupplies(s)
 for(const o of s.props){
  if(o.docked)continue
  let p
  if(o.owner){
   const npc=o.owner[0]==='n'
   p=npc?s.people[+o.owner.slice(1)]:s.players[o.leader]
   if(!free(p)||dist(p,o)>2.1||(npc?o.kind?!p.resident?.task:p.leader!==o.leader:s.crate.holder===o.leader)){
    drop(o);p=null
   }
  }
  if(p&&o.owner[0]==='p'&&inputs[o.leader])p.a=inputs[o.leader].angle
  if(!p&&!o.vx&&!o.vy&&!o.vz&&!o.spin&&Math.abs(o.y-o.r-ground(o.x,o.z))<.001)continue
  for(let n=0;n<2;n++)integrate(s,plan,o,p,1/120)
  if(p)p.grip={x:o.x,y:o.y,z:o.z,a:o.a,width:o.r+.04,side:o.side,depth:o.depth}
 }
}
