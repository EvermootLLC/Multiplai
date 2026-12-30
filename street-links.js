import {width,depth} from './land.js?v=plots1'
import {metrics,segment} from './city.js?v=ward2'

// Find a junction by distance along the stroke, independent of brush sampling.
function junction(points,length){
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,d=Math.hypot(dx,dz)
  if(d&&length<=d)return [x+dx*length/d,z+dz*length/d,dx/d,dz/d]
  length-=d
 }
}
function* directions(road,branch){
 const {points}=road
 const start=junction(points,0),end=junction([...points].reverse(),0)
 if(!start||!end)return
 const ends=[end,start]
 if(!branch)for(const [x,z,u,v] of ends)yield [x,z,-u,-v,52]
 const length=metrics(road)
 const joins=[junction(points,length/2),...ends]
 if(length>=70)joins.push(junction(points,length/4),junction(points,length*.75))
 // Leave a metre beyond the 68 m threshold for three frontage samples.
 // A diagonal can otherwise round a fraction below that cutoff.
 for(const [x,z,u,v] of joins){
  yield [x,z,-v,u,69]
  yield [x,z,v,-u,69]
 }
 if(branch)for(const [x,z,u,v] of ends)yield [x,z,-u,-v,52]
 // An angled departure can clear a blocked avenue or turn away from the rim.
 for(const [x,z,u,v] of ends)for(const sign of [-1,1])
  yield [x,z,-.8*u+.6*v*sign,-.8*v-.6*u*sign,46]
}

// The first nine metres may share pavement at the junction. The centre
// line must still leave the junction without doubling back over a short
// stroke or cutting across a nearby street.
function clear(roads,x0,z0,u,v,q){
 const x=x0+.25*u,z=z0+.25*v,[a,b]=q
 const nose=[x,z],p=[x0+9*u,z0+9*v]
 const side=([u,v])=>(a-x)*(v-z)-(b-z)*(u-x)
 for(const {points,size} of roads){
  const r=(5+size)/2+.25
  const loX=Math.min(x,a)-r,hiX=Math.max(x,a)+r,loZ=Math.min(z,b)-r,hiZ=Math.max(z,b)+r
  for(let i=1;i<points.length;i++){
   const c=points[i-1],d=points[i]
   if(c[0]<loX&&d[0]<loX||c[0]>hiX&&d[0]>hiX||c[1]<loZ&&d[1]<loZ||c[1]>hiZ&&d[1]>hiZ)continue
   if(segment(p,c,d)<r||segment(q,c,d)<r||segment(c,p,q)<r||segment(d,p,q)<r)return false
   if(segment(nose,c,d)<.05||segment(c,nose,p)<.05||segment(d,nose,p)<.05)return false
   const across=(u,v)=>(d[0]-c[0])*(v-c[1])-(d[1]-c[1])*(u-c[0])
   if(side(c)*side(d)<0&&across(x,z)*across(a,b)<0)return false
  }
 }
 return true
}

const limit=(p,d,span)=>d?((span/2-4)*Math.sign(d)-p)/d:Infinity

// Offer both established avenues and recent growth within a fixed search budget.
// The caller checks parcels, construction, traffic stops and occupied ground.
export function* streetLinks(roads,branch=false){
 const streets=roads.filter(o=>o.kind==='road'),seen=new Set()
 const sources=streets.length<=6?streets:[...streets.slice(0,3),...streets.slice(-3)]
 // A single avenue can consist of many separately drawn strokes. Include
 // interior openings while keeping the first and last roads first in line.
 if(streets.length>6){
  const middle=streets.slice(3,-3)
  if(middle.length<=6)sources.push(...middle)
  else for(let i=1;i<=5;i++)sources.push(middle[Math.floor(middle.length*i/6)])
 }
 const options=sources.map(road=>directions(road,branch))
 // Round robin so an old avenue can't use all attempts before a new one.
 let more=true
 while(more){
  more=false
  for(const option of options){
   const next=option.next()
   if(next.done)continue
   more=true
   const [x,z,u,v,target]=next.value
   const length=Math.min(target,limit(x,u,width),limit(z,v,depth))
   if(length<26)continue
   const to=[x+u*length,z+v*length]
   const key=[x,z,...to].map(Math.round).join(',')
   if(seen.has(key)||!clear(streets,x,z,u,v,to))continue
   seen.add(key)
   yield {kind:'road',size:5,points:[[x,z],to]}
   if(seen.size>=24)return
  }
 }
}
