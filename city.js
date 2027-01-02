import {draftLine,timetable} from './transit-lines.js?v=orders1'
import {width,depth} from './land.js?v=plots1'

// Coordinates use the same metre grid as the terrain and GPS. Keep brush data
// as compact strokes. Raster fields and undo stacks never enter a save.
export const widths={road:[5,7,9],path:[2,3,4],area:[0]}
const limits=[width/2-1,depth/2-1]
export const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v)
export function segment([x,z],[u,v],[a,b]){
 const dx=a-u,dz=b-v,t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(x-u-t*dx,z-v-t*dz)
}
export function metrics({kind,points}){
 let n=0
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length]
  if(kind==='area')n+=a[0]*b[1]-b[0]*a[1]
  else if(i)n+=distance(points[i-1],a)
 }
 return kind==='area'?Math.abs(n)/2:n
}
function inside([x,z],points){
 let yes=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[i],[u,v]=points[j]
  if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)yes=!yes
 }
 return yes
}
export function hits(shape,p,extra=0){
 const {points,kind,size}=shape
 if(kind==='area'&&inside(p,points))return true
 for(let i=kind==='area'?0:1;i<points.length;i++)
  if(segment(p,points.at(i-1),points[i])<=size/2+extra)return true
 return false
}
function bounds({points,size}){
 const xs=points.map(q=>q[0]),zs=points.map(q=>q[1]),r=size/2
 return [Math.min(...xs)-r,Math.max(...xs)+r,Math.min(...zs)-r,Math.max(...zs)+r]
}
function overlaps(shape,{x,z,w,d}){
 const [l,r,t,b]=bounds(shape),left=x-w/2,right=x+w/2,top=z-d/2,bottom=z+d/2
 if(l>=right||r<=left||t>=bottom||b<=top)return false
 const {points,size,kind}=shape
 if(kind==='area'&&inside([x,z],points))return true
 for(let i=kind==='area'?0:1;i<points.length;i++){
  const a=points.at(i-1),v=points[i]
  let lo=0,hi=1
  for(const [j,min,max] of [[0,left,right],[1,top,bottom]]){
   const delta=v[j]-a[j],p=min-size/2-a[j],q=max+size/2-a[j]
   if(!delta){if(p>0||q<0)hi=-1;continue}
   lo=Math.max(lo,Math.min(p/delta,q/delta));hi=Math.min(hi,Math.max(p/delta,q/delta))
  }
  if(lo<=hi)return true
 }
 return false
}
// Reserve a landing for the player, customers and crew outside each door.
// This geometry is also used by the builder preview and rotated placement.
export function entranceBox({x,z,nx=0,nz=-1}){
 return {x:x+1.35*nx,z:z+1.35*nz,w:nx?2.7:3,d:nx?3:2.7}
}
function crossesShell(o,box){
 if(!overlaps(o,box))return false
 if(o.kind!=='path')return true
 // A rounded path end may meet the wall. Its centre line must stay outside.
 const atWall=([x,z])=>Math.hypot(Math.max(0,Math.abs(x-box.x)-box.w/2),Math.max(0,Math.abs(z-box.z)-box.d/2))<=o.size/2
 if(!atWall(o.points[0])&&!atWall(o.points.at(-1)))return true
 return overlaps({...o,size:0},box)
}
export function underBuilding(city,box,trafficOnly=false){
 return city?.items.find(o=>(!trafficOnly||o.kind==='road')&&crossesShell(o,box))||city?.lines?.find(o=>overlaps(o,box))||
  (city?.lines?.length&&timetable(city).all.some(q=>Math.abs(q.gate.x-box.x)<box.w/2+1.6&&Math.abs(q.gate.z-box.z)<box.d/2+1.6)?{kind:'platform'}:null)
}
function obstruction(s,plan,shape,layout,plots,active){
 if(['bus','train'].includes(shape.kind)){
  for(const q of timetable({lines:[shape]}).all){
   const gate={kind:'platform',size:3.2,points:[[q.gate.x,q.gate.z],[q.gate.x,q.gate.z]]}
   if(s.city.lines?.length&&timetable(s.city).all.some(b=>b.line!==shape.id&&Math.hypot(b.gate.x-q.gate.x,b.gate.z-q.gate.z)<3.3))
    return 'Space the gold boarding markers 4–16 m apart for a transfer.'
   if(obstruction(s,plan,gate,layout,plots,active))return 'Leave clear ground beside each stop for boarding.'
   if(s.city.items.some(o=>o.kind==='road'&&hits(o,gate.points[0],.65)))return 'Move the boarding marker off the road.'
  }
 }else if(shape.kind==='road'&&s.city?.lines?.length&&timetable(s.city).all.some(q=>hits(shape,[q.gate.x,q.gate.z],.65)))return 'Keep boarding markers clear of traffic.'
 if((shape.kind==='road'||shape.kind==='platform')&&s.city?.plots?.some(b=>overlaps(shape,b)))return 'Draw roads around reserved plots.'
 for(const work of [s.work,s.work?.parallel])if(active(work)){
  for(const n of [work.plot,...work.parcels||[]]){
   if(!plots[n])continue
   const [x,z]=plots[n]
   if(overlaps(shape,{x,z,w:5,d:4}))return 'Keep the construction site clear.'
  }
 }
 for(const site of s.sites||[]){
  const {door,exterior}=site.placement||layout(site)
  if(crossesShell(shape,exterior))return 'Keep the building footprint clear.'
  if(s.freeLand&&shape.kind!=='path'&&shape.kind!=='area'&&overlaps(shape,entranceBox(door)))return 'Leave the entrance clear for pedestrians.'
 }
 for(const [kind,x,z,w,d] of plan.blocks){
  if(kind==='rail'||kind==='shuttle'||kind==='estate')continue // Estates were checked above, including pending sites.
  if(overlaps(shape,{x,z,w,d}))return 'Draw around buildings and obstacles.'
 }
 if(!s.freeLand&&overlaps(shape,{x:12.3,z:-9.65,w:26.4,d:2.6}))return 'Draw around the plaza stations.'
 return ''
}
function valid(o){
 if(!o||typeof o.kind!=='string'||!Object.hasOwn(widths,o.kind)||!widths[o.kind].includes(o.size))return false
 const a=o.points
 return Array.isArray(a)&&a.length>=(o.kind==='area'?3:2)&&a.length<=96&&
  Array.from(a).every(p=>Array.isArray(p)&&p.length===2&&limits.every((lim,i)=>Number.isFinite(p[i])&&Math.abs(p[i])+o.size/2<=lim))&&
  metrics(o)>=(o.kind==='area'?4:1)
}
// Public works have their own validation pass. Keep them out of the
// player's undo stack and respect even empty parcels reserved for later.
export function publicWay(s,plan,shape,layout,plots,active,commit=false){
 const city=s.city
 if(!valid(shape)||city.items.length>=160||city.plots?.some(o=>overlaps(shape,o))||
    obstruction(s,plan,shape,layout,plots,active))return false
 if(commit){
  const rev=city.rev+1
  plan.city=s.city={...city,rev,items:[...city.items,{...shape,id:rev,public:true}]}
  if(s.players[0].gps)s.players[0].gps.refresh=0
 }
 return true
}
// Retire only the approach installed for this lot. The street and the
// player's paths can serve other buildings and have their own edit history.
export function retireEntrance(s,plan,site){
 if(!site.founded||!s.freeLand)return
 const d=s.camp?.crew?.town
 if(d){
  d.history=d.history.filter(record=>record.lot!==site.lot)
  s.camp.rev++
 }
 const city=s.city
 const items=city.items.filter(o=>!(o.public&&o.kind==='path'&&o.entranceLot===site.lot))
 if(items.length===city.items.length)return
 plan.city=s.city={...city,items,rev:city.rev+1}
 if(s.players[0]?.gps)s.players[0].gps.refresh=0
}
export function cityEdits(s,plan,layout,plots,active,develop){
 const undo=[],redo=[]
 function edit(p,m){
  const {rev,items}=s.city||{rev:0,items:[]}
  if(p.room||p.car>=0||p.ride>=0||p.transit||p.onFinch)return 'Return to the ground on foot first.'
  if(rev!==m.rev)return 'Town changed. Try again.'
  if(develop&&m.tool==='place'){
   const err=develop(p,m)
   if(!err){
    // A building creates property and employment contracts. Never undo
    // those through a drawing edit or remove the land underneath it.
    const id=s.sites.at(-1).placement.plot
    if(id)for(let i=undo.length-1;i>=0;i--)if(undo[i].plot?.id===id)undo.splice(i,1)
    redo.length=0
   }
   return err
  }
  const back=m.tool==='undo',again=m.tool==='redo'
  // An entrance erased just before demolition no longer belongs to a site.
  // Skip its stale edit without blocking earlier player undo operations.
  if(s.freeLand)for(const edits of [undo,redo]){
   for(let i=edits.length-1;i>=0;i--){
    const lot=edits[i].shape?.entranceLot
    if(lot!=null&&!s.sites.some(t=>t.lot===lot))edits.splice(i,1)
   }
  }
  const stack=back?undo:redo
  let step
  if(back||again){
   step=stack.at(-1)
   if(!step)return 'No more changes.'
  }else if(s.freeLand&&(m.tool==='line'||m.tool==='removeLine')){
   const lines=s.city.lines||[],old=lines.find(l=>l.id===m.id)
   if((m.id||m.tool==='removeLine')&&!old)return 'Choose a current line.'
   const id=old?.id||(m.kind==='train'?'T':'B')+((s.city.lineSerial||0)+1)
   if(s.scenario==='western'&&m.tool==='line'&&m.kind!=='train')return 'Use the railroad in Western.'
   const next=m.tool==='line'?draftLine(m,id):null
   if(typeof next==='string')return next
   if(old&&next&&old.kind!==next.kind)return 'Choose the original service type.'
   step={line:true,old,next}
  }else if(develop&&(m.tool==='plot'||m.tool==='removePlot')){
   const {x,z,w,d}=m,add=m.tool==='plot'
   const plot=add?{x,z,w,d,id:'P'+((s.city?.serial||0)+1)}:s.city?.plots?.find(o=>o.id===m.id)
   if(!plot)return 'Select a plot.'
   step={add,plot}
  }else if(m.tool==='erase'){
   const index=items.findIndex(o=>o.id===m.id)
   if(index<0)return 'Select a player drawing.'
   step={add:false,index,shape:items[index]}
  }else if(m.tool==='draw'&&valid(m.shape)){
   const {kind,size,points}=m.shape
   step={add:true,index:items.length,shape:{id:rev+1,kind,size,points:points.map(([x,z])=>[x,z])}}
  }else return 'Draw a longer line or a larger area inside the boundary.'
  const list=items.slice(),{shape,index}=step
  if(step.line){
   const [remove,add]=back?[step.next,step.old]:[step.old,step.next]
   const lines=(s.city.lines||[]).filter(l=>l!==remove)
   if(add){
    if(lines.length>=10)return 'Up to 10 lines. Remove a line first.'
    const error=obstruction(s,plan,add,layout,plots,active)
    if(error)return error
    lines.push(add)
   }
   // Finish an occupied leg before changing its track. Replan waiting
   // riders on foot if their pending connection has been removed.
   const affected=remove?s.people.filter(o=>o.transit?.legs.some(l=>l.line===remove.id)):[]
   if(affected.some(o=>o.transit.aboard))return 'Passengers aboard. Wait until they step off.'
   for(const o of affected){delete o.transit;delete o.resident.walkTrip}
   if(!s.city.lines?.length&&lines.length)s.privateCars=false
   if(!lines.length)s.privateCars=true
   plan.city=s.city={...s.city,rev:rev+1,lines,lineSerial:Math.max(s.city.lineSerial||0,Number(add?.id.slice(1)||0))}
  }else if(step.plot){
   const error=develop(p,{...step.plot,tool:step.add!==back?'plot':'removePlot'})
   if(error)return error
  }else if(step.add!==back){
   if(items.length>=160)return 'Drawing limit reached. Erase a stroke first.'
   const error=obstruction(s,plan,shape,layout,plots,active)
   if(error)return error
   list.splice(index,0,shape)
  }else{
   // Public works can change list positions between player edits.
   const at=list.findIndex(o=>o.id===shape.id)
   if(at<0)return 'That drawing has already been removed.'
   list.splice(at,1)
  }
  if(back||again)stack.pop()
  else redo.length=0
  const dest=back?redo:undo
  dest.push(step);if(dest.length>60)dest.shift()
  if(!step.plot&&!step.line)plan.city=s.city={...s.city,rev:rev+1,items:list}
  if(p.gps)p.gps.refresh=0
  return ''
 }
 return (p,m)=>{
  const error=edit(p,m)
  return {cityEdit:true,error,message:({line:'Line open · Residents can ride',removeLine:'Line removed',plot:'Plot saved · Choose Build to place a building',removePlot:'Plot removed',place:m.bot==null?'Placed · Use Visit to visit the entrance':'Construction assigned'})[m.tool],undo:!!undo.length,redo:!!redo.length,rev:s.city?.rev||0}
 }
}
const fields=new WeakMap()
export function surfaces(city){
 if(!city?.items.length)return null
 // Plot, lot and transit revisions keep the same strokes. Every actual
 // drawing edit replaces the items list, including undo and demolition.
 if(fields.has(city.items))return fields.get(city.items)
 const span=width+1,n=span*(depth+1)
 const road=new Uint8Array(n),walk=new Uint8Array(n)
 const index=(x,z)=>Math.round(x)+width/2+(Math.round(z)+depth/2)*span
 for(const o of city.items){
  const [l,r,t,b]=bounds(o)
  for(let z=Math.ceil(t);z<=b;z++)for(let x=Math.ceil(l);x<=r;x++){
   const j=index(x,z)
   if(o.kind==='area'){
    if(inside([x,z],o.points))walk[j]=Math.max(1,walk[j])
   }else if(hits(o,[x,z])){
    if(o.kind==='path')walk[j]=2
    else road[j]=Math.max(road[j],hits(o,[x,z],.72-o.size/2)?2:1)
   }
  }
 }
 const data={road,walk,index}
 fields.set(city.items,data)
 return data
}
