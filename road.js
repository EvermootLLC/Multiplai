// A clearance grid steers the driver around parked cars, trees and buildings.
// Rebuild only when the previous path expires. The player may keep walking.
export function route(s,plan,c,p,radius=2.7){
 const start=[Math.round(c.x),Math.round(c.z)]
 const people=[...s.players,...s.bots,...s.people].filter(o=>o&&o!==p&&!(o.ride>=0||o.car>=0||o.job?.driving))
 const queue=[start],seen=new Map([[start.join(),null]])
 for(let i=0;i<queue.length;i++){
  const a=queue[i],[x,z]=a
  if(Math.hypot(x-p.x,z-p.z)<radius){
   const path=[]
   for(let t=a;t;t=seen.get(t.join()))path.push(t)
   return path.reverse()
  }
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
   const u=x+dx,v=z+dz,key=u+','+v
   if(Math.abs(u)>41||Math.abs(v)>37||seen.has(key))continue
   if(plan.blocks.some(([,bx,bz,w,d])=>Math.abs(u-bx)<w/2+2&&Math.abs(v-bz)<d/2+2))continue
   if(s.cars.some(other=>other!==c&&Math.hypot(u-other.x,v-other.z)<3.65))continue
   if(people.some(o=>Math.hypot(u-o.x,v-o.z)<2.25))continue
   seen.set(key,a);queue.push([u,v])
  }
 }
 return []
}
