import {distance,underBuilding,entranceBox} from './city.js?v=ops11'
import {locate} from './subdivision.js?v=ops11'

// Measure the stroke once. Sample in metres so a densely drawn bend doesn't
// crowd out a long straight. Canonical direction keeps reversed streets stable.
function measure(points){
 // Closed loops share their endpoints. Compare inward until the two
 // directions differ, even if the drawing retraces its approach.
 for(let i=0;i<points.length/2;i++){
  const [x,z]=points[i],[u,v]=points.at(-1-i)
  if(x===u&&z===v)continue
  if((Math.abs(u-x)>=Math.abs(v-z)?u-x:v-z)<0)points=points.slice().reverse()
  break
 }
 const segments=[]
 let length=0
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],d=distance(a,b)
  if(!d)continue
  segments.push({x:a[0],z:a[1],dx:(b[0]-a[0])/d,dz:(b[1]-a[1])/d,start:length,d})
  length+=d
 }
 return {segments,length}
}
const along=(s,t)=>[s.x+s.dx*t,s.z+s.dz*t]
function at(segments,m){
 const s=segments.find(s=>s.start+s.d>=m)||segments.at(-1)
 return along(s,Math.min(s.d,Math.max(0,m-s.start)))
}

// Find the closest point in front of the actual (sometimes off-centre) door.
// Only consider the local stretch so a hairpin can't steal the footpath.
function connect(segments,m,{x,z,nx,nz}){
 let best=22,end
 for(const s of segments){
  if(s.start>m+16)break
  if(s.start+s.d<m-16)continue
  const dot=(x-s.x)*s.dx+(z-s.z)*s.dz
  const [u,v]=along(s,Math.max(0,Math.min(dot,s.d)))
  const d=Math.hypot(u-x,v-z)
  if(d<best&&(u-x)*nx+(v-z)*nz>=2.7){
   best=d
   end=[u,v]
  }
 }
 return end
}

function candidate(road,segments,m,origin,nx,nz,layout){
 // Project both shell and entrance landing onto the street normal. The
 // builder tests a road against boxes expanded by half its width on each axis.
 const support=b=>(Math.abs(nx)*b.w+Math.abs(nz)*b.d)/2-nx*b.x-nz*b.z
 const curb=road.size/2*(Math.abs(nx)+Math.abs(nz))
 const city={items:[road]}
 let best=Infinity,result
 for(const turn of [nz>0?0:2,nx>0?3:1]){
  const {door,exterior}=locate(layout,0,0,turn)
  const facing=-nx*door.nx-nz*door.nz
  if(facing<.5)continue
  const margin=curb+Math.max(support(exterior),support(entranceBox(door)))+1.8
  // Step back on the inside of a bend if its edges intrude on the lot.
  for(const extra of [0,3,6]){
   const x=origin[0]+nx*(margin+extra),z=origin[1]+nz*(margin+extra)
   const p=locate(layout,x,z,turn)
   if(underBuilding(city,p.exterior)||underBuilding(city,entranceBox(p.door)))continue
   const end=connect(segments,m,p.door)
   if(!end)continue
   const score=distance([p.door.x,p.door.z],end)-2*facing
   if(score<best){best=score;result={x,z,turn,end}}
   break
  }
 }
 return result
}

const tolerance=1e-8
function* samples(length){
 const mid=length/2
 // Summing diagonal segments can leave a street a few ulps short of
 // the exact 8 m end clearance at otherwise valid frontage stations.
 for(let delta=0;delta<=mid-8+tolerance;delta+=26){
  yield mid+delta
  if(delta)yield mid-delta
 }
}

export function* frontage(road,layout,house){
 const {segments,length}=measure(road.points)
 for(let m of samples(length)){
  let a=at(segments,m-8),b=at(segments,m+8)
  // A short doubled-back street has only one sample, at the U-turn.
  // Try the middle of its first leg when the two tangents cancel.
  if(length>=32-tolerance&&length<68-tolerance&&distance(a,b)<1){
   m=length/4
   a=at(segments,m-8);b=at(segments,m+8)
  }
  const d=distance(a,b)
  if(d<1)continue
  const origin=at(segments,m),nx=(a[1]-b[1])/d,nz=(b[0]-a[0])/d
  for(const side of !house&&Math.abs(nz)>=Math.abs(nx)?[-1,1]:[1,-1]){
   const lot=candidate(road,segments,m,origin,nx*side,nz*side,layout)
   if(lot)yield lot
  }
 }
}
