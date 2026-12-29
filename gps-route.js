import {surfaces} from './city.js?v=settle1'
import {roadDistance} from './hill-roads.js?v=lanes1'
import {width,depth,parcels} from './land.js?v=plots1'

// The same five avenues and cross streets drawn in scenery.js. Paths may
// leave a road for the plaza, a driveway, a blocked lane or an open field.
export const streets=parcels.filter(q=>!q.col).map(q=>q.z===11?[0,6,width-2,8]:[0,q.z-6,width-2,5])
for(let i=-2;i<=2;i++)for(const [z,d] of [[-78,82],[63,112]])streets.push([44*i,z,5,d])

const span=width+1,count=span*(depth+1),origin=depth/2*span+width/2
const index=(x,z)=>origin+Math.round(x)+Math.round(z)*span
const X=i=>i%span-width/2,Z=i=>Math.floor(i/span)-depth/2
function fill(cost,x,z,w,d,value){
 const left=Math.max(-width/2,Math.ceil(x-w/2)),right=Math.min(width/2,Math.floor(x+w/2))
 for(let j=Math.max(-depth/2,Math.ceil(z-d/2));j<=Math.min(depth/2,z+d/2);j++)
  cost.fill(value,index(left,j),index(right,j)+1)
}
const meadow=new Uint8Array(count).fill(26)
const land=new Uint8Array(count).fill(21)
for(const [x,z,w,d] of streets)fill(land,x,z,w,d,10)
for(const [x,z,w,d] of streets)fill(land,x,z,w===5?1:w,d===5||d===8?1:d,9)
for(let z=-37;z<=5;z++)for(let x=-130;x<=130;x++){
 const d=roadDistance(x,z)
 if(d<=3.2)land[index(x,z)]=Math.min(land[index(x,z)],d<1?9:d<1.65?11:15)
}
const offsets=[1,-1,span,-span,span+1,span-1,1-span,-1-span]

// One synchronous scratch space per worker. Only the resulting list of
// coordinates is attached to a ride. No search frontier enters a save.
const cost=new Uint8Array(count),parent=new Int32Array(count),score=new Int32Array(count)
const priority=new Int32Array(count),position=new Int32Array(count),heap=new Int32Array(count+1)
function insert(node,k){
 while(k>1&&priority[heap[k>>1]]>priority[node]){
  heap[k]=heap[k>>1];position[heap[k]]=k;k>>=1
 }
 heap[k]=node;position[node]=k
}
function remove(n){
 const node=heap[1],end=heap[n--]
 let k=1
 while(k*2<=n){
  let j=k*2
  if(j<n&&priority[heap[j+1]]<priority[heap[j]])j++
  if(priority[end]<=priority[heap[j]])break
  heap[k]=heap[j];position[heap[k]]=k;k=j
 }
 heap[k]=end;position[end]=k;position[node]=-1
 return node
}

// Weighted A* on a one-metre grid. The low-cost road surface is also
// used by the preview. A guide on foot can pass through narrower gaps.
export function groundRoute(s,plan,from,to,{walk=false,traffic=false,pickup=false}={}){
 const pad=walk?.6:2.95
 const base=s.freeLand?meadow:land
 const paving=surfaces(s.city)
 if(paving&&!paving.driving){
  const {road,walk:paths}=paving
  const driving=paving.driving=base.slice(),walking=paving.walking=new Uint8Array(count)
  for(let i=0;i<count;i++){
   walking[i]=paths[i]===2?9:paths[i]?11:s.freeLand?road[i]?13:23:road[i]?19:16
   if(road[i])driving[i]=road[i]===2?9:11
   else if(driving[i]>=21&&paths[i])driving[i]=38
  }
 }
 if(walk&&!paving)cost.fill(10)
 else cost.set(!paving?base:walk?paving.walking:paving.driving)
 if(!walk&&s.training)fill(cost,0,15,16,9,0)
 for(const [,x,z,w,d] of plan.blocks)fill(cost,x,z,w+pad*2,d+pad*2,0)
 // Moving lane traffic is handled by local following and crossing checks.
 // Routing around a moving car like a permanent wall can redirect an entire tour.
 for(const c of s.cars)if(c!==from&&c!==to&&!(c.npc&&!c.q&&!c.spin&&c.driver===-4-c.npc.id))fill(cost,c.x,c.z,walk?3.9:7.6,walk?3.9:7.6,0)
 if(traffic)for(const o of [...s.people,...s.bots,...s.players]){
  if(!o||o===to||o.ride>=0||o.car>=0||o.job?.driving||o.onFinch||o.transit?.aboard||o.resident?.inside)continue
  fill(cost,o.x,o.z,4.6,4.6,0)
 }
 const start=index(from.x,from.z),end=index(to.x,to.z)
 // Leave room to pull away if a stop is just inside the avoidance margin.
 if(!cost[start])for(const offset of offsets){
  const j=start+offset
  if(Math.abs(X(j))<width/2-1&&Math.abs(Z(j))<depth/2-1)cost[j]||=25
 }
 position.fill(0)
 let n=0,best=-1,closest=pickup?3.32:walk?2.08:7
 score[start]=priority[start]=0;insert(start,++n)
 while(n){
  const i=remove(n--),x=X(i),z=Z(i),d=Math.hypot(to.x-x,to.z-z)
  if(d<closest&&(i!==start||d<3.1)){best=i;closest=d}
  if(i===end||d<(pickup?2.8:walk?1.85:!cost[end]?3:1.15))break
  for(const offset of offsets){
   const j=i+offset
   if(!cost[j]||position[j]<0)continue
   const diagonal=Math.abs(offset)!==1&&Math.abs(offset)!==span
   if(diagonal&&i!==start&&(!cost[index(X(j),z)]||!cost[index(x,Z(j))]))continue
   const next=score[i]+(diagonal?14:10)*cost[j]
   if(position[j]&&score[j]<=next)continue
   const dx=Math.abs(X(end)-X(j)),dz=Math.abs(Z(end)-Z(j))
   score[j]=next;parent[j]=i
   priority[j]=next+90*Math.max(dx,dz)+36*Math.min(dx,dz)
   insert(j,position[j]||++n)
  }
 }
 const path=[]
 if(best<0)return path
 for(let i=best;i!==start;i=parent[i])path.push([X(i),Z(i)])
 return path.reverse()
}

// Send bends instead of one point per metre. The current pose is always
// the first point when drawing, even between route updates.
export function bends(path){
 return path.filter(([x,z],i)=>i===path.length-1||!i||
  x-path[i-1][0]!==path[i+1][0]-x||z-path[i-1][1]!==path[i+1][1]-z)
}
