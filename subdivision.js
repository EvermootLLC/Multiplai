import {plots,active} from './plots.js?v=lines1'
import {streets} from './gps-route.js?v=lines1'
import {underBuilding} from './city.js?v=lines1'
import {width,depth} from './land.js?v=plots1'

// Each instance keeps its interior coordinates. Only the shell, its entrance
// and outside destinations are transformed into the town's coordinate system.
export function transform({x,z,turn},point){
 let u=point.x,v=point.z
 for(let i=0;i<turn;i++)[u,v]=[-v,u]
 return {...point,x:x+u,z:z+v}
}
export function locate(l,x,z,turn){
 const p={x,z,turn},e=l.exterior
 p.exterior={...e,x,z,w:turn%2?e.d:e.w,d:turn%2?e.w:e.d}
 p.door={...transform(p,l.door),nx:[0,1,0,-1][turn],nz:[-1,0,1,0][turn]}
 return p
}
export function approach({x,z,nx=0,nz=-1},out=1.45,side=0){
 return {x:x+nx*out-nz*side,z:z+nz*out+nx*side}
}
export const touches=(a,b,r=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+r-1e-6&&Math.abs(a.z-b.z)<(a.d+b.d)/2+r-1e-6
export const contains=(a,[x,z])=>Math.abs(x-a.x)<=a.w/2&&Math.abs(z-a.z)<=a.d/2
const fits=(a,b)=>Math.abs(a.x-b.x)*2+b.w<=a.w+.0001&&Math.abs(a.z-b.z)*2+b.d<=a.d+.0001
const town={x:0,z:0,w:width-3,d:depth-3}
const streetscape=streets.map(([x,z,w,d])=>({x,z,w,d}))
export function checkLand(s,box,layout,door){
 if(![box.x,box.z,box.w,box.d].every(Number.isFinite)||!fits(town,box))return 'Stay inside the town boundary.'
 if(!door&&(box.w<6||box.d<6))return 'Draw a plot at least 6 × 6 m.'
 if(!s.freeLand&&touches(box,{x:0,z:-17.5,w:width,d:39}))return 'Keep the hillside and plaza clear.'
 if(!s.freeLand&&streetscape.some(b=>touches(box,b)))return 'Keep the street clear.'
 if(s.freeLand){
  if(s.training&&[[-6,-8,13,3],[0,15,14,6]].some(([x,z,w,d])=>touches(box,{x,z,w,d},1)))return 'Keep the practice course clear.'
  for(const work of [s.work,s.work?.parallel]){
   const reserved=active(work)?[work.plot,...work.parcels||[]]:[]
   for(const i of [...work?.buildings?.map(o=>o.plot)||[],...reserved]){
    if(!plots[i])continue
    const [x,z]=plots[i]
    if(touches(box,{x,z,w:5,d:4},2))return 'Keep the village building clear.'
   }
  }
 }
 const entry=d=>({...approach(d,1.35),w:d.nx?2.7:3,d:d.nx?3:2.7})
 if(door&&!fits(town,entry(door)))return 'Leave room for the entrance.'
 for(const t of s.sites||[]){
  const a=t.placement||layout(t)
  if(touches(box,a.exterior,door?1.6:0))return 'Leave space around other buildings.'
  if(door&&(touches(entry(door),a.exterior)||touches(box,entry(a.door))))return 'Leave the entrance clear.'
 }
 for(const p of s.city?.plots||[]){
  if(!touches(p,box))continue
  if(!door)return 'Plots cannot overlap.'
  if(!fits(p,box))return 'Fit the whole building inside '+p.id+'.'
 }
 const o=underBuilding(door||!s.city?s.city:{lines:s.city.lines,items:s.city.items.filter(o=>o.kind==='road')},box)
 if(o&&(door||o.kind!=='path'&&o.kind!=='area'))return 'Move clear of the drawn '+(o.kind==='area'?'walking area':o.kind)+'.'
 return ''
}
export function subdivision(s,plan,p,m,layout,station){
 const city=s.city||{items:[],rev:0},plots=city.plots||[]
 const change=data=>{plan.city=s.city={...city,...data,rev:city.rev+1};if(p.gps)p.gps.refresh=0;return ''}
 if(m.tool==='plot'){
  if(plots.length>=80)return 'Erase an unused plot first.'
  const {x,z,w,d}=m
  const box={x,z,w,d,id:m.id}
  return checkLand(s,box,layout)||change({plots:[...plots,box],serial:Math.max(city.serial||0,Number(m.id.slice(1)))})
 }
 if(m.tool==='removePlot'){
  if(!plots.some(o=>o.id===m.id))return 'Select a plot.'
  if(s.sites?.some(t=>t.placement?.plot===m.id))return 'Clear the building first via Build → Demolish.'
  return change({plots:plots.filter(o=>o.id!==m.id)})
 }
 if(m.tool!=='place'||!Number.isInteger(m.turn)||m.turn<0||m.turn>3||![m.x,m.z].every(Number.isFinite))return 'Choose a location and direction.'
 const lot=city.nextLot||31
 const result=station(s,plan,p,{op:'blueprint',value:m.value,instant:m.bot==null,bot:m.bot}, {lot,x:m.x,z:m.z,turn:m.turn})
 if(!s.sites?.some(t=>t.lot===lot))return result||'Unable to build here.'
 return s.freeLand?'':change({nextLot:lot+1})
}
