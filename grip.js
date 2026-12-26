import {ground} from './chassis.js?v=grip1'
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
 o.owner=key;o.leader=i;o.height=1.06;o.depth=.38;o.side=.39;o.turn=0;o.spin=0
}
export function manipulate(s,plan,i,op,id,offset){
 const p=s.players[i],key='p'+i
 const mine=s.props.find(b=>b.owner===key)
 const o=mine||s.props.find(b=>b.leader===i&&b.id===id&&b.owner?.startsWith("n"))
 if(!free(p)||s.crate.holder===i||Object.values(s.work?.economy?.firms||{}).some(f=>f.relief?.id===p.account&&f.relief.shiftPay!=null))return 'Free your hands first.'
 if(op==='helper'){
  const carried=s.props.find(b=>b.leader===i&&b.owner?.startsWith('n'))
  if(carried){drop(carried);return 'Follower released the object.'}
  const helper=s.people.filter(q=>q.leader===i&&free(q)&&!q.building&&dist(p,q)<3).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  if(!helper)return 'Bring a pedestrian follower within 3 m.'
  const item=o||nearby(s.props,helper)[0]
  if(!item||dist(item,helper)>1.9)return 'Move the item closer to your follower.'
  grip(item,'n'+helper.id,i);return 'Follower carrying '+item.name
 }
 if(op==='grab'){
  if(o)return 'Hands full.'
  const item=nearby(s.props,p).find(b=>b.id===id)
  if(!item)return 'Move closer to an available object.'
  for(let k=1;k<6;k++){
   const t=k/6
   if(!isFinite(surface(plan,item,p.x+(item.x-p.x)*t,p.z+(item.z-p.z)*t,base(p)+1.15)))return 'Reach blocked.'
  }
  grip(item,key,i);return 'Holding '+item.name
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
  if(!isFinite(surface(plan,o,o.x,o.z,o.y))||Math.abs(o[n])>(n==='x'?42.6:38.6)||
   s.cars.some(c=>o.y<c.y+1.4&&dist(c,o)<1.33&&Math.hypot(c.x-(n==='x'?old:o.x),c.z-(n==='z'?old:o.z))>dist(c,o))){
   o[n]=old;o[v]*=-.2
  }
 }
 let floor=surface(plan,o,o.x,o.z,o.y)
 if(!isFinite(floor))floor=ground(o.x,o.z)
 for(const b of s.props){
  if(o===b||dist(o,b)>=o.r+b.r)continue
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
 for(const o of s.props){
  let p
  if(o.owner){
   const npc=o.owner[0]==='n'
   p=npc?s.people[+o.owner.slice(1)]:s.players[o.leader]
   if(!free(p)||dist(p,o)>2.1||(npc?p.leader!==o.leader:s.crate.holder===o.leader)){
    drop(o);p=null
   }
  }
  if(p&&o.owner[0]==='p'&&inputs[o.leader])p.a=inputs[o.leader].angle
  if(!p&&!o.vx&&!o.vy&&!o.vz&&!o.spin&&Math.abs(o.y-o.r-ground(o.x,o.z))<.001)continue
  for(let n=0;n<2;n++)integrate(s,plan,o,p,1/120)
  if(p)p.grip={x:o.x,y:o.y,z:o.z,a:o.a,width:o.r+.04,side:o.side,depth:o.depth}
 }
}
