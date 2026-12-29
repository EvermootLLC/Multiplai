// Only control points and stop indices live in city saves. Compile identical
// timetables in the worker, map and renderer from the same 60 Hz clock.
import {naturalHeight} from './highlands.js?v=high1'
const cache=new WeakMap()
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const colorOf=kind=>kind==='train'?'#8043c7':'#00778b'
export function draftLine(m,id){
 const {kind,points,halts}=m
 if(!['bus','train'].includes(kind)||!Array.isArray(points)||points.length<2||points.length>48||
    !Array.from(points).every(p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=124&&Math.abs(p[1])<=112))
  return 'Use 2–48 points at least 8 m inside the map.'
 if(!Array.isArray(halts)||halts.length<2||halts.length>12||halts[0]!==0||halts.at(-1)!==points.length-1||
    !Array.from(halts).every((v,i)=>Number.isInteger(v)&&(!i||v>halts[i-1])))
  return 'Start and finish at a stop · Up to 12 stops.'
 let total=0
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i],[u,v]=points[i-1],d=Math.hypot(x-u,z-v)
  if(d<2)return 'Leave 2 m between points.'
  if(i>1){
   const [a,b]=points[i-2]
   if(((x-u)*(u-a)+(z-v)*(v-b))/d/Math.hypot(u-a,v-b)<-.78)return 'Avoid tight U-turns. Service returns automatically.'
  }
  total+=d
 }
 if(total>640)return 'Keep each line within 640 m.'
 for(const [i,p] of halts.entries())for(const q of halts.slice(0,i)){
  if(Math.hypot(points[p][0]-points[q][0],points[p][1]-points[q][1])<10)return 'Keep stops 10 m apart. Service runs both ways.'
 }
 return {id,kind,points:points.map(([x,z])=>[x,z]),halts:[...halts],size:5}
}
// Subdivide long guideways independently of the player's stop count.
// Use the original survey, since foundations only lower the ground. This
// keeps vehicles and riders at the same height through later construction.
function viaduct(track){
 const path=[]
 for(let i=1;i<track.length;i++){
  const a=track[i-1],run=track[i].length-a.length,count=Math.ceil(run/5)
  for(let j=0;j<count;j++){
   const d=run*j/count
   path.push({x:a.x+a.ux*d,z:a.z+a.uz*d,ux:a.ux,uz:a.uz,length:a.length+d})
  }
 }
 path.push(track.at(-1))
 for(const p of path)p.rise=naturalHeight(p.x,p.z)
 for(const direction of [1,-1]){
  for(let i=direction===1?1:path.length-2;path[i];i+=direction){
   const a=path[i-direction],b=path[i]
   b.rise=Math.max(b.rise,a.rise-.18*Math.abs(b.length-a.length))
  }
 }
 return path
}
function compile(raw,stops,rolling){
 const rail=raw.kind==='train',id=raw.id,track=[],ids=[],legs=[]
 let length=0
 for(const [i,[x,z]] of raw.points.entries()){
  const last=track.at(-1)
  if(last){
   const d=Math.hypot(x-last.x,z-last.z)
   last.ux=(x-last.x)/d;last.uz=(z-last.z)/d;length+=d
  }
  track.push({x,z,length})
 }
 for(const i of raw.halts){
  const {x,z,length}=track[i],{ux,uz}=track[Math.min(i,track.length-2)]
  const code=id+'·'+(ids.length+1)
  stops[code]={id:code,code,line:id,index:ids.length,x,z,ux,uz,length,gate:{x:x-uz*5.3,z:z+ux*5.3}}
  ids.push(code)
 }
 let cycle=0
 for(const dir of [1,-1])for(let i=dir>0?0:ids.length-1;ids[i+dir];i+=dir){
  const a=stops[ids[i]],b=stops[ids[i+dir]]
  const duration=104+Math.round(Math.abs(a.length-b.length)*60/(rail?21:13))
  legs.push({dir,a,b,start:cycle,duration});cycle+=duration
 }
 const line={id,rail,name:(rail?'Train ':'Bus ')+id,track:rolling?viaduct(track):track,ids,legs,cycle,units:length>140?4:length>42?2:1,y:rail?10.6:5.4}
 for(const id of ids)stops[id].y=locate(line,stops[id].length,1).y
 return line
}
export function timetable(city){
 if(cache.has(city))return cache.get(city)
 const lines=Object.create(null),stops=Object.create(null)
 for(const line of city.lines||[])lines[line.id]=compile(line,stops,city.blank)
 const all=Object.values(stops)
 for(const a of all)a.links=all.filter(b=>b.line!==a.line&&gap(a.gate,b.gate)<=16).map(b=>b.id)
 const table={lines,stops,all}
 cache.set(city,table)
 return table
}
export function locate(line,length,dir){
 const t=line.track
 let i=0
 while(i<t.length-2&&length>t[i+1].length)i++
 const {x,z,ux,uz,length:start}=t[i],d=length-start
 const offset=dir*1.17
 const slope=((t[i+1].rise||0)-(t[i].rise||0))/(t[i+1].length-start)
 return {x:x+ux*d-uz*offset,z:z+uz*d+ux*offset,y:line.y+(t[i].rise||0)+slope*d,slope:slope*dir,angle:Math.atan2(uz*dir,ux*dir)}
}
export function vehicle(line,unit,tick,offsets){
 const adjusted=tick+(offsets?.[line.id+'-'+unit]||0)
 const t=(adjusted+unit*line.cycle/line.units)%line.cycle
 const {a,b,dir,start,duration}=line.legs.find(l=>t<l.start+l.duration)
 const age=t-start,u=Math.max(0,(age-78)/(duration-78))
 // Short acceleration and braking ramps with constant cruise speed.
 const v=(u<.2?2.5*u*u:u>.8?.8-2.5*(1-u)**2:u-.1)/.8
 const length=a.length+(b.length-a.length)*v
 return {...locate(line,length,dir),length,dir,station:age<78?a.id:null}
}
// Multi-source shortest paths. Access and transfers are on foot. Riding
// through an intermediate stop costs less than changing to another line.
export function planRide(city,p,dest,station){
 const {all,lines,stops}=timetable(city)
 const direct=gap(p,dest),cost=new Map(),prev=new Map(),open=new Set()
 if(direct<10)return
 for(const a of all){
  const d=gap(p,a.gate)
  if(d<=Math.min(station?110:45,direct*.64)){cost.set(a,d);open.add(a)}
 }
 let end,best=station?Infinity:direct*.95
 while(open.size){
  let a
  for(const n of open)if(!a||cost.get(n)<cost.get(a))a=n
  open.delete(a)
  const base=cost.get(a),walk=gap(a.gate,dest),line=lines[a.line]
  if((station?a.id===station:walk<=45)&&prev.has(a)&&prev.get(a).line===a.line&&base+walk<best){
   best=base+walk;end=a
  }
  function relax(b,v){
   if(v>=(cost.get(b)??Infinity))return
   cost.set(b,v);prev.set(b,a);open.add(b)
  }
  for(const id of line.ids){
   const b=stops[id]
   relax(b,base+4+Math.abs(a.length-b.length)*(line.rail?.16:.24))
  }
  for(const id of a.links)relax(stops[id],base+8+gap(a.gate,stops[id].gate))
 }
 if(!end)return
 const legs=[]
 for(let b=end;prev.has(b);b=prev.get(b)){
  const a=prev.get(b)
  if(a.line===b.line)legs.unshift({line:b.line,start:a.id,end:b.id,dir:Math.sign(b.index-a.index)})
 }
 if(legs.length)return {legs,from:legs[0].start,to:end.id,phase:'Walk to '+legs[0].start}
}
