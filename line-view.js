import {terrain,landscapeField} from './terrain.js?v=high1'
import {timetable,vehicle,locate} from './transit-lines.js?v=orders1'

// One static batch for guideways and stations and one for vehicles.
// The worker handles boarding. Mesh positions use the same tick as riders.
export function lineView(scene,batch,box,cutaway,getCity){
 const ink=0x163347,cream=0xfff2d2,gold=0xffbb36,steel=0x768d94
 const paint=l=>l.rail?0x7841b0:0x018992
 let track,cars,table,last=-1,revision=-1
 function local(mesh,p){
  const c=Math.cos(p.angle),s=Math.sin(p.angle)
  return (color,u,y,v,w,h,d)=>box(mesh,color,p.x+u*c-v*s,p.y+y+u*(p.slope||0),p.z+u*s+v*c,w,h,d,p.angle,p.slope)
 }
 function build(){
  for(const m of [track,cars])if(m){scene.remove(m);m.dispose();m.material.dispose()}
  const lines=Object.values(table.lines)
  track=cars=null
  if(!lines.length)return
  const count=lines.reduce((n,l)=>n+l.track.length*6+l.ids.length*17+Math.ceil(l.track.at(-1).length/3),0)
  track=batch(count)
  cars=batch(lines.reduce((n,l)=>n+l.units*(l.rail?2:1)*26,0),true,false)
  for(const l of lines){
   const tint=paint(l)
   for(let i=1;i<l.track.length;i++){
    const a=l.track[i-1],b=l.track[i],d=b.length-a.length
    const slope=((b.rise||0)-(a.rise||0))/d
    const part=local(track,{...a,y:l.y+(a.rise||0),slope,angle:Math.atan2(a.uz,a.ux)})
    part(steel,d/2,-.29,0,d+.5,.52,5)
    for(const side of [-1,1]){
     part(tint,d/2,-.03,side*2.45,d+.35,.35,.16)
     if(l.rail)part(ink,d/2,0,side*1.18,d+.3,.12,1.4)
    }
    if(!l.rail)for(let u=1.5;u<d;u+=5)part(cream,u,-.01,0,2.6,.05,.13)
   }
   for(const id of l.ids){
    const q=table.stops[id],y=q.y-terrain(q.gate.x,q.gate.z)
    const b=local(track,{...q,angle:Math.atan2(q.uz,q.ux)})
    b(ink,0,-.4,3.91,8,.67,3.4)
    b(gold,0,.01,2.67,8,.09,.22)
    b(steel,0,-y/2,3.57,2.5,y,1.3)
    b(tint,0,-y/2,4.23,2.54,y,.16)
    b(ink,0,1.19,4.9,5.9,2.4,.13)
    b(cream,0,2.67,4,7.5,.21,3.1)
    b(tint,0,2.84,4,7.6,.18,3.16)
    b(gold,0,1.98,4.8,5.95,.24,.15)
    b(ink,0,-y+.08,5.3,4,.16,2.75)
    b(0x88e7ed,0,-y+1.23,4.36,1.65,2.25,.18)
    b(gold,0,-y+2.72,4.36,2.56,.36,.3)
    for(const s of [-1,1]){
     b(steel,s*2.94,1.32,4.86,.18,2.64,.22)
     b(tint,s*2.94,-.65,2.67,.4,.45,5.7)
    }
   }
  }
  track.frustumCulled=true
 }
 return (tick,p,states,cam,focus,follow)=>{
  const city=getCity()
  if(!city)return
  cutaway.value=p.transit?.aboard?Math.hypot(cam.position.x-p.x,cam.position.y-p.y,cam.position.z-p.z)-.5:
   follow&&focus&&focus.y-terrain(p.x,p.z)<4.3?cam.position.distanceTo(focus)+1:0
  const next=timetable(city)
  const land=landscapeField()
  if(next!==table||land?.revision!==revision){revision=land?.revision;table=next;build();last=-1}
  if(!cars||tick===last)return
  last=tick;cars.count=0
  for(const l of Object.values(table.lines))for(let u=0;u<l.units;u++){
   const v=vehicle(l,u,tick,p.serviceOffsets)
   if(Math.hypot(v.x-p.x,v.z-p.z)>140)continue
   for(const offset of l.rail?[-3.27,3.27]:[0]){
    const b=local(cars,offset?locate(l,v.length+v.dir*offset,v.dir):v)
    b(paint(l),0,.76,0,6.36,1.16,1.94)
    b(ink,0,1.66,0,6.33,.86,1.91)
    b(cream,0,2.14,0,6.4,.18,1.99)
    b(gold,0,1.15,0,6.39,.16,1.96)
    b(0x7ac2e0,3.18,1.6,0,.035,.72,1.67)
    for(const side of [-1,1]){
     for(const d of [-2,-.7,.7,2])b(0x88c5e7,d,1.66,side*.965,1.12,.65,.03)
     for(const d of [-2,2])b(ink,d,.29,side*.91,.68,.57,.18)
     b(cream,3.19,.72,side*.68,.04,.24,.37)
     b(0xdf3845,-3.19,.67,side*.68,.04,.21,.37)
    }
   }
  }
  if(cars.count)for(const attr of [cars.instanceMatrix,cars.instanceColor]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,cars.count*attr.itemSize);attr.needsUpdate=true
  }
 }
}
