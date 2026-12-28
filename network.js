import {roads} from './signals.js?v=transit1'
import {byMap} from './land.js?v=squadflight1'

// Stop indices and service ticks are stable across saves. Local platforms
// face the pavement. The west interchange links all five bus corridors.
export const stops=[],lines=[]
for(const [row,z] of roads.entries()){
 const points=[]
 for(const x of [-110,-66,-44,-22,...(z===6?[10]:[]),22,66,110]){
  const lot=byMap.find(q=>q.x===x&&q.z===z+(z===6?5:6))
  const id=stops.length,code=lot?.code??(x===10?'Plaza':'West '+[1,2,4,5,6][row])
  stops.push({id,code,row,x,z,lot:lot?.lot,gate:{x:x===-44?x+5:x,z:z+(z===6?4.5:3.4)}})
  points.push(id)
 }
 lines.push({name:'Bus '+[1,2,4,5,6][row],points})
}
export const train=lines.length
lines.push({name:'West Line train',points:lines.map(l=>l.points[2])})
export const nearestStop=p=>stops.reduce((a,b)=>Math.hypot(a.gate.x-p.x,a.gate.z-p.z)<Math.hypot(b.gate.x-p.x,b.gate.z-p.z)?a:b)
export function journey(from,to){
 const a=stops[from],b=stops[to],legs=[]
 function add(line,start,end){
  if(start!==end)legs.push({line,start,end,dir:Math.sign(end-start)})
 }
 if(a.row===b.row)add(a.row,from,to)
 else{
  const u=lines[a.row].points[2],v=lines[b.row].points[2]
  add(a.row,from,u);add(train,u,v);add(b.row,v,to)
 }
 return {legs,to,from,phase:'Walk to '+a.code}
}
// Four staggered shuttles per line. Dwell, accelerate and brake at each
// stop. The two directions have physically separate elevated guideways.
export function service(line,unit,tick){
 const rail=line===train,ids=lines[line].points,n=ids.length-1
 const period=rail?255:222,cycle=period*n*2
 const t=(tick+unit*cycle/4+line*41)%cycle
 const k=Math.floor(t/period),dir=k<n?1:-1,i=dir>0?k:2*n-k
 const a=stops[ids[i]],b=stops[ids[i+dir]]
 const age=t%period,u=Math.max(0,(age-72)/(period-72)),v=u*u*(3-2*u)
 const side=dir*1.17*((i===0||i===n)?Math.min(1,age/36-1):1)
 return {line,unit,dir,station:age<72?a.id:null,
  x:a.x+(b.x-a.x)*v-(rail?side:0),z:a.z+(b.z-a.z)*v+(rail?0:side),y:rail?10:5.2}
}
export function services(tick){
 return lines.flatMap((_,line)=>[0,1,2,3].map(unit=>service(line,unit,tick)))
}
