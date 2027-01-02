// Connect sampled centre lines where strokes cross or a side street ends
// on another lane. The graph is local to a worker and never serialized.
import {car,drive,recover} from './physics.js?v=ops11'
import {driverName} from './character-names.js?v=roster1'
import {specs} from './catalog.js'
import {vehicles,trafficId,through,rush} from './capacity.js?v=density1'
const cache=new WeakMap()
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const key=(x,z)=>Math.round(x)+Math.round(z)*300
const clamp=v=>Math.max(-1,Math.min(1,v))
function connect(a,b){
 if(a===b||a.next.includes(b.i))return
 a.next.push(b.i);b.next.push(a.i)
}
export function network(city){
 const old=cache.get(city.items)
 if(old)return old
 const roads=city.items.filter(o=>o.kind==='road')
 const nodes=[],cells=new Map()
 for(const {points,size,id} of roads){
  let prev
  for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[u,v]=points[j]
   const count=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)))
   for(let n=0;n<=count;n++){
    const px=x+(u-x)*n/count,pz=z+(v-z)*n/count
    let q=cells.get(key(px,pz))
    if(!q){
     q={x:px,z:pz,i:nodes.length,next:[],size,id}
     cells.set(key(px,pz),q);nodes.push(q)
    }
    if(prev)connect(prev,q)
    prev=q
   }
  }
 }
 // A diagonal crossing can fall between two samples.
 for(const q of nodes){
  if(q.next.length>=3)continue
  let best,range=q.next.length===1?4.6:1.06
  const m=q.next.length===1?5:1
  for(let dx=-m;dx<=m;dx++)for(let dz=-m;dz<=m;dz++){
   const b=cells.get(key(q.x+dx,q.z+dz))
   if(!b||q.id===b.id||q.next.includes(b.i))continue
   const d=dist(q,b)
   if(d<range&&d<=b.size/2&&!q.next.some(k=>nodes[k].next.includes(b.i))){best=b;range=d}
  }
  if(best)connect(q,best)
 }
 // Through traffic uses the connected core where there is a choice.
 // Access roads remain available for destination trips and deliveries.
 const degree=nodes.map(n=>n.next.length),leaves=nodes.filter(n=>n.next.length===1)
 for(const q of leaves){
  degree[q.i]=0
  for(const i of q.next)if(degree[i]>1&&--degree[i]===1)leaves.push(nodes[i])
 }
 const groups=[]
 for(const q of nodes)if(q.group==null){
  const id=groups.length,list=[q];q.group=id
  for(const a of list)for(const i of a.next)if(nodes[i].group==null){nodes[i].group=id;list.push(nodes[i])}
  const core=list.filter(n=>degree[n.i]>=2)
  if(core.length>=14){
   for(const p of core)p.next=p.next.filter(i=>degree[i]>=2)
   list.splice(0,list.length,...core)
  }
  const closed=list.every(n=>n.next.length>1)
  // On simple loops, feed traffic in a continuous circuit. Order nodes by
  // travel distance so cars start evenly spaced, including across joins.
  if(closed&&list.every(n=>n.next.length===2)){
   let prev=-1,point=list[0]
   for(let i=0;i<list.length;i++){
    list[i]=point
    const next=point.next.find(j=>j!==prev)
    point.forward=next
    prev=point.i
    point=nodes[next]
   }
  }
  if(closed&&list.some(n=>n.next.length>2)){
   // Trace each directed edge once. Positive signed area in X/Z bounds a
   // block clockwise, so adjacent loops use opposite lanes of shared roads.
   const used=new Set(),cycles=[]
   for(const p of list)for(const j of p.next){
    const walk={track:[p.i,j]},block=[]
    let area=0
    while(true){
     const [a,b]=walk.track,k=a*nodes.length+b
     if(used.has(k))break
     used.add(k);block.push(nodes[a])
     area+=nodes[a].x*nodes[b].z-nodes[b].x*nodes[a].z
     if(!nextLane(nodes,walk))break
     walk.track.shift()
    }
    if(area>90&&block.length>=30&&walk.track[0]===p.i&&walk.track[1]===j)
     cycles.push({list:block,ring:true,slots:Math.max(1,Math.floor(block.length/85))})
   }
   if(cycles.length){groups.push(...cycles);continue}
  }
  groups.push({list,closed,slots:list.length<14?0:closed?Math.max(1,Math.floor(list.length/(list.some(n=>n.next.length>2)?105:45))):1})
 }
 const graph={nodes,groups,cells}
 cache.set(city.items,graph)
 return graph
}
function anchor(graph,o,radius){
 let best,range=radius
 for(const n of graph.nodes){
  if(Math.abs(n.x-o.x)>range||Math.abs(n.z-o.z)>range)continue
  const d=dist(n,o)
  if(d<range){best=n;range=d}
 }
 return best
}
export function linked(city,a,b){
 const graph=network(city),one=anchor(graph,a,17),two=anchor(graph,b,17)
 return !!one&&!!two&&one.group===two.group
}
const models=['Comet','Rivet','Howler','Outpost','Parcel','Anvil']
function nextLane(nodes,n){
 const a=nodes[n.track.at(-2)],b=nodes[n.track.at(-1)]
 const possible=b.next.filter(i=>i!==a.i&&!n.track.slice(-5).includes(i))
 if(!possible.length)return false
 if(possible.length>1){
  // Follow the curb around a block, taking the rightmost exit first.
  const bearing=i=>{
   const p=nodes[i],ux=b.x-a.x,uz=b.z-a.z,vx=p.x-b.x,vz=p.z-b.z
   return Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz)
  }
  possible.sort((i,j)=>{
   return bearing(j)-bearing(i)
  })
 }
 n.track.push(possible[0])
 return true
}
function fill(nodes,n){
 while(n.track.length<18&&nextLane(nodes,n)){}
}
function removeDrivers(s){
 // Rebuilding a road retires the route, never the player's occupied car.
 for(const p of s.players)if(p?.freeSeat&&s.cars[p.ride]?.npc?.street){
  const c=s.cars[p.ride];delete c.npc;c.driver=-1;c.v=0
  p.notice='Road changed · Switch seats to drive.'
 }
 const slots=[],keep=[]
 s.cars.forEach((c,i)=>{if(!c.npc?.street){slots[i]=keep.length;keep.push(c)}})
 if(keep.length===s.cars.length)return
 const remap=(o,k)=>{if(o?.[k]>=0)o[k]=slots[o[k]]??-1}
 for(const o of [...s.players,...s.people,...s.bots]){
  remap(o,'car');remap(o,'ride');remap(o?.job,'car');remap(o?.convoy,'car')
 }
 for(const w of [s.work,s.work?.parallel])remap(w?.issue,'car')
 s.cars=keep
}
export function startDrivers(s,plan,target=through){
 removeDrivers(s)
 s.roadTraffic=0
 if(s.scenario==='western')return 'Use the livery or build a train line.'
 if(!target)return 'Test traffic cleared.'
 const {groups,nodes}=network(s.city)
 let total=0
 for(let i=0;i<rush&&total<target;i++)for(const {list,slots,ring} of groups){
  if(i>=slots||total>=target||s.cars.length>=vehicles)continue
  for(let j=0;j<list.length;j++){
   const idx=(Math.floor(list.length*(i+.5)/slots)+j)%list.length,a=list[idx]
   if(a.next.length!==2||Math.abs(a.x)>127||Math.abs(a.z)>115)continue
   const id=trafficId(total),n={id,name:driverName(total),street:true,ring:!!ring,direction:i%2?-1:1,gear:1,rest:0,track:[a.i,ring?list[(idx+1)%list.length].i:a.forward??a.next[i%2]]}
   fill(nodes,n)
   if(n.track.length<7)continue
   const b=nodes[n.track[5]],angle=Math.atan2(b.x-a.x,a.z-b.z),offset=ring?1.9:Math.min(1.65,a.size*.21)
   const x=a.x+Math.cos(angle)*offset,z=a.z+Math.sin(angle)*offset
   if([...s.cars,...s.people,...s.bots,...s.players,...s.props,s.crate].some(o=>o&&!o.hidden&&dist(o,{x,z})<(o.model?10:5)))continue
   if(plan.blocks.some(([,u,v,w,d])=>Math.abs(u-x)<w/2+2.6&&Math.abs(v-z)<d/2+2.6))continue
   const c=car(models[total%models.length],x,z,angle)
   c.driver=-4-id;c.npc=n;s.cars.push(c);total++
   break
  }
 }
 if(!total)return 'Draw at least 15 m of clear road first.'
 s.roadTraffic=target;s.trafficStarted=true
 return total+(total===1?' driver':' drivers')+' on your roads · Join ends for a loop.'
}
export function streetStep(s,plan,c,h){
 const n=c.npc,{nodes}=network(s.city)
 const stop=()=>drive(c,{f:0,r:0,brake:true},h)
 if(c.settled){if((n.rest+=h)>6&&!s.players.some(p=>p&&dist(p,c)<3)){recover(c);n.rest=0}return}
 if(c.q||c.spin)return
 let path=n.track
 if(!nodes[path[0]])return stop()
 let nearest=0
 for(let i=1;i<Math.min(7,path.length);i++)if(dist(c,nodes[path[i]])<dist(c,nodes[path[nearest]]))nearest=i
 if(nearest){path.splice(0,nearest);fill(nodes,n)}
 const last=nodes[path.at(-1)],a=nodes[path[0]],end=path.length<18
 if(end&&dist(c,last)<2.2){
  stop()
  if(Math.abs(c.v)<.12&&(n.rest+=h)>.9){
   // Back out along the same lane rather than turn through a building.
   n.gear*=-1;n.rest=0
   n.track=[last.i,last.next[0]]
   fill(nodes,n)
  }
  return
 }
 const speed=Math.abs(c.v),b=nodes[path[Math.min(path.length-1,Math.round(4+speed*.17))]]
 const angle=Math.atan2(b.x-a.x,a.z-b.z),offset=Math.min(1.65,b.size*.21)*n.gear
 const lane=n.ring?nodes[path[Math.min(8,path.length-1)]]:b
 const heading=n.ring?Math.atan2(lane.x-b.x,b.z-lane.z):angle
 const dx=b.x+Math.cos(heading)*(n.ring?1.9:offset)-c.x,dz=b.z+Math.sin(heading)*(n.ring?1.9:offset)-c.z
 const diff=Math.atan2(dx,-dz)-c.a-(n.gear<0?Math.PI:0)
 const error=Math.atan2(Math.sin(diff),Math.cos(diff))
 const far=nodes[path[Math.min(path.length-1,11)]]
 const bend=Math.abs(Math.sin(Math.atan2(far.x-b.x,b.z-far.z)-angle))
 const v=Math.min(n.gear<0?3.5:n.ring?6:8.4,bend>.35||Math.abs(error)>.44?3.6:9,end?Math.sqrt(10*Math.max(0,dist(c,last)-1.3)):9)
 const spec=specs[c.model],lock=Math.min(.79,spec.lock*1.43)/(1+.006*speed*speed)
 const turn=n.gear*Math.atan2(2*spec.base*Math.sin(error),Math.max(2,Math.hypot(dx,dz)))/lock
 const junction=!n.ring&&path.slice(0,15).map(i=>nodes[i]).find(q=>q.next.length>2)
 const approach=junction&&dist(c,junction)
 const u=Math.sin(c.a)*n.gear,w=-Math.cos(c.a)*n.gear
 const yieldTo=o=>{
  if(!o||o===c||o.ride>=0||o.car>=0||o.job?.driving||o.onFinch||o.resident?.inside)return false
  const x=o.x-c.x,z=o.z-c.z,d=x*u+z*w
  if(!n.ring&&junction&&o.npc?.street&&approach>5&&approach<9+speed*speed/25){
   const gap=dist(o,junction)
   if(gap<5||o.npc.track.includes(junction.i)&&(gap<approach-.15||Math.abs(gap-approach)<=.15&&o.npc.id<n.id))return true
  }
  return d>0&&d<(o.model?5:3)+speed*speed/15&&Math.abs(x*w-z*u)<(o.model?1.94:1.45)
 }
 const brake=s.cars.some(yieldTo)||s.players.some(yieldTo)||s.people.some(yieldTo)||s.bots.some(yieldTo)||speed>v+.6
 drive(c,{f:n.gear<0?-v/Math.min(6,spec.limit*.35):v/spec.limit,r:clamp(turn),brake},h)
}
