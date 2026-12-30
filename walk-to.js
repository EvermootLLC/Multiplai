import {groundRoute,bends} from './gps-route.js?v=ward2'
import {clear} from './traversal.js?v=high1'
import {terrain} from './terrain.js?v=high1'

// Clients request a point. The worker chooses the route and only produces
// movement controls. Ordinary acceleration, slope and collision rules apply.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const available=p=>p.car<0&&p.ride<0&&!p.room&&!p.onFinch&&!p.transit&&!p.fall&&!p.traverse&&!p.air
function straight(s,plan,a,b){
 const steps=Math.ceil(dist(a,b)*4)
 for(let i=1;i<=steps;i++){
  const t=i/steps,x=a.x+t*(b.x-a.x),z=a.z+t*(b.z-a.z)
  if(!clear(s,plan,x,z,terrain(x,z)))return false
 }
 return true
}
export function waypoints(s,plan,p,end){
 if(straight(s,plan,p,end))return [end]
 const route=bends(groundRoute(s,plan,p,end,{walk:true})).map(([x,z])=>({x,z}))
 while(route.length&&dist(p,route[0])<.22)route.shift()
 if(!route.length||!straight(s,plan,route.at(-1),end))return null
 // Skip grid corners only if the full segment is walkable.
 route.push(end)
 const result=[]
 let at=p
 for(let i=0;i<route.length;){
  let j=Math.min(i+7,route.length-1)
  while(j>=i&&!straight(s,plan,at,route[j]))j--
  if(j<i)return null
  at=route[j];result.push(at);i=j+1
 }
 return result
}
export function requestWalk(s,plan,p,input,{x,z}){
 delete input.walk
 if(!available(p)||!Number.isFinite(x)||!Number.isFinite(z))return
 if(!clear(s,plan,x,z,terrain(x,z)))return 'Choose open ground to walk there.'
 if(dist(p,{x,z})<.12)return
 const end={x,z},path=waypoints(s,plan,p,end)
 if(!path)return 'No clear path. Try a nearby spot.'
 input.walk={end,path,best:Infinity,stalled:0,retries:0}
}
// A destination belongs to this input session, never a player save.
export function walkInput(s,plan,p,input,dt){
 const w=input.walk
 const project=w.end.project
 if(!available(p)||input.f||input.r||input.hold||project!=null&&!s.sites.some(t=>t.lot===project)){
  delete input.walk
  return input
 }
 if(w.wait>0&&(w.wait-=dt)>0)return input
 while(w.path.length>1&&dist(p,w.path[0])<.22){
  w.path.shift();w.best=Infinity;w.stalled=0
 }
 const target=w.path[0],d=dist(p,target)
 if(d<.085){delete input.walk;return input}
 if(d<w.best-.045){w.best=d;w.stalled=0}
 else if((w.stalled+=dt)>.55){
  // A car may pull across a doorway after Visit has started. Let it
  // clear the entrance before spending another route search.
  const limit=project==null?2:6
  const {x,z}=w.end
  const path=++w.retries<=limit&&clear(s,plan,x,z,terrain(x,z))&&waypoints(s,plan,p,w.end)
  if(path){
   w.path=path;w.best=Infinity;w.stalled=0
  }else if(project!=null&&w.retries<limit){
   w.wait=1
   if(w.retries===1)p.notice='Waiting for a clear route to the entrance.'
  }else{
   delete input.walk
   p.notice=project==null?'Path blocked. Choose another spot.':'Entrance blocked. Try Visit again when the route clears.'
  }
  return input
 }
 const f=Math.min(1,d*6/(input.boost?8.25:5.6))
 return {...input,f,angle:Math.atan2(target.x-p.x,p.z-target.z)}
}
