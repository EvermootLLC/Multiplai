import {drawPaving} from './paving.js?v=plots1'
import {stops,services,train} from './network.js?v=plots1'
import {traceHills} from './hill-roads.js?v=lanes1'
import {drawRoute} from './gps-view.js?v=wait1'
import {streets} from './gps-route.js?v=plots1'
import {width,depth,parcel,parcels} from './land.js?v=plots1'
import {stallColors} from './quay-stalls.js?v=plots1'
import {deskX} from './sandbox.js?v=plots1'
import {layout} from './evermoot.js?v=plots1'
import {hospital,plazaPad} from './air-shuttle.js?v=plots1'

const ink='#112e40',ivory='#fff9e5',gold='#ffcf52',guides=['#23ecd4','#ff913c']
const tau=2*Math.PI

// Same survey as the outdoor ground mesh. Build these paths just once.
// World -Z is north. Draw landmarks in metres, symbols in screen pixels.
function survey(){
 const lots=new Path2D(),roads=new Path2D(),hills=new Path2D()
 traceHills(hills)
 for(const q of parcels){
  lots.rect(q.x-20,q.z-2,40,30)
 }
 for(const [x,z,w,d] of streets)roads.rect(x-w/2,z-d/2,w,d)
 return {lots,roads,hills}
}

export function minimap(plan,open){
 const button=document.createElement('button')
 button.id='minimap'
 button.ariaLabel='Open town map from minimap'
 button.title='Open town map · O'
 button.onclick=open
 const canvas=document.createElement('canvas')
 const distance=document.createElement('span')
 button.append(canvas,distance)
 document.body.append(button)
 const ctx=canvas.getContext('2d',{alpha:false})
 const {lots,roads,hills}=survey()
 let size=0,last=-Infinity
 new ResizeObserver(([entry])=>{size=entry.contentRect.width}).observe(canvas)

 function paint(color,line=0,border=ink){
  ctx.fillStyle=color;ctx.fill()
  if(line){ctx.strokeStyle=border;ctx.lineWidth=line;ctx.stroke()}
 }
 function dot(x,z,r,c,line=0){
  ctx.beginPath();ctx.arc(x,z,r,0,tau);paint(c,line)
 }
 function box(x,z,w,d,c,line=0){
  ctx.beginPath();ctx.rect(x-w/2,z-d/2,w,d);paint(c,line)
 }
 function label(t,x,z,c){
  ctx.fillStyle=c;ctx.fillText(t,x,z)
 }
 function draw(s,p,car,angle,marker,now,enabled,paused){
  const hide=!enabled||!!p.room||document.body.classList.contains('onShift')
  if(button.hidden!==hide)button.hidden=hide
  if(hide||paused||!size||now-last<45)return
  last=now
  const pixels=Math.round(size*Math.min(2,devicePixelRatio))
  if(canvas.width!==pixels)canvas.width=canvas.height=pixels
  const r=size/2,scale=r/(p.transit?68:p.onFinch?72:car?45:r<65?21:27),dpi=pixels/size
  ctx.setTransform(dpi,0,0,dpi,pixels/2,pixels/2)
  ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold '+(r<65?10:12)+'px system-ui'
  box(0,0,size,size,'#468dad')
  ctx.save()
  ctx.scale(scale,scale);ctx.translate(-p.x,-p.z)
  box(0,0,width,depth,'#60947c',1.4)
  ctx.fillStyle='#c9dfb5';ctx.fill(lots)
  ctx.fillStyle='#fff0cd';ctx.fill(roads)
  ctx.strokeStyle='#fff0cd';ctx.lineWidth=5;ctx.stroke(hills)
  box(10,-5,29.4,13.4,'#f7cf8b',.4)
  drawPaving(ctx,s.city)
  for(const {line:[x,z,u,v]} of plan.roads||[]){
   ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(u,v)
   ctx.strokeStyle='#936945';ctx.lineWidth=1.8;ctx.stroke()
  }
  stallColors.forEach((color,i)=>box(deskX(i),-9,3.8,2.3,color,.48))
  for(const [kind,x,z,w,d] of plan.blocks){
   if(kind==='house')box(x,z,w,d,'#e28053',.6)
   if(kind==='step'||kind==='bench')box(x,z,w,d,'#c38b5d',.3)
  }
  const sites=s.sites||[]
  for(const site of sites){
   const {exterior:{x,z,w,d},door}=site.placement||layout(site)
   box(x,z,w,d,site.ready?hospital(site)?ivory:'#406782':'#d6a451',.6)
   if(site.ready)box(door.x,door.z,door.nx?1.4:2.6,door.nx?2.6:1.4,ivory,.28)
  }
  ctx.restore()
  const X=x=>(x-p.x)*scale,Z=z=>(z-p.z)*scale
  if(!p.onFinch){
   ctx.save();ctx.rotate(angle)
   const light=ctx.createRadialGradient(0,0,0,0,0,r)
   light.addColorStop(0,'#edffffbb');light.addColorStop(1,'#edffff00')
   ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,-2.12,-1.02);paint(light)
   ctx.restore()
  }
  const plazaZ=Z(-9)-13,plazaDistance=Math.hypot(X(10),plazaZ)
  if(plazaDistance<r-15&&plazaDistance>24)label('Plaza',X(10),plazaZ,ink)
  const custom=sites.filter(t=>t.placement)
  for(const q of [...parcels,...custom.map(t=>({...parcel(t.lot),x:t.placement.x,z:t.placement.z-10}))]){
   if(q.lot<=30&&custom.some(t=>Math.abs(t.placement.x-q.x)<22&&Math.abs(t.placement.z-q.z-13)<18))continue
   const x=X(q.x),z=Z(q.z+10)
   if(x*x+z*z>(r-10)**2||x*x+z*z<17**2)continue
   const t=sites.find(o=>o.lot===q.lot)
   if(t&&hospital(t)){
    box(x,z,12,4,'#d73d40');box(x,z,4,12,'#d73d40')
   }else if(t||!p.transit){
    // Give codes a consistent backing across grass, rooftops and roads.
    if(t){box(x,z,20,14,t.ready?ink:'#955425');label(q.code,x,z,ivory)}
    else label(q.code,x,z,'#244c42')
   }
  }
  if(sites.some(hospital)){
   const x=X(plazaPad.x),z=Z(plazaPad.z)
   dot(x,z,7,ink);label('H',x,z,ivory)
  }
  const h=s.airTaxi
  ctx.save();ctx.scale(scale,scale);ctx.translate(-p.x,-p.z)
  const route=drawRoute(ctx,p.x,p.z,p.gps,h&&!['idle','return'].includes(h.stage)?h:null,scale)
  ctx.restore()
  if(p.transit){
   let x=0,z=0
   for(const leg of p.transit.legs){
    const q=stops[leg.end]
    ctx.beginPath();ctx.moveTo(x,z);x=X(q.x);z=Z(q.z);ctx.lineTo(x,z)
    ctx.lineWidth=3;ctx.strokeStyle=leg.line===train?'#7546bd':'#008b90';ctx.stroke()
   }
  }
  if(s.streetTick!=null){
   for(const q of stops){
    const x=X(q.gate.x),z=Z(q.gate.z)
    if(Math.abs(x)>r||Math.abs(z)>r)continue
    const hub=q.x===-44
    dot(x,z,hub?6:4,hub?'#8658de':'#00757a',1)
    if(hub)label('T',x,z,ivory)
   }
   for(const v of services(s.streetTick))box(X(v.x),Z(v.z),6,5,v.line===train?'#bd93ff':'#24f7ca')
  }
  for(const c of s.cars)if(c!==car){
   ctx.save();ctx.translate(X(c.x),Z(c.z));ctx.rotate(c.a)
   box(0,0,Math.max(4,1.8*scale),Math.max(7,3.8*scale),c.tipped?'#ff604e':ivory,1.5)
   ctx.restore()
  }
  for(const o of s.people){
   if(o.onTransit||o.onFinch||o.ride>=0||o.resident?.inside||o.resident?.phase==='home')continue
   dot(X(o.x),Z(o.z),o.leader===0?3:2,o.leader===0?'#beabff':ivory,1)
  }
  // At boarding distance, keep crew symbols just clear of the player arrow.
  function symbol(o,gap){
   const x=X(o.x),z=Z(o.z),d=Math.hypot(x,z)
   return d&&d<gap?[x*gap/d,z*gap/d]:[x,z]
  }
  s.bots.forEach((b,i)=>{
   if(!b.onTransit&&!b.onFinch&&!b.job?.driving&&!(b.ride>=0))dot(...symbol(b,12),3.6,guides[i],1.6)
  })
  function helicopter(c){
   const [x,z]=symbol(c,17)
   dot(x,z,6.8,guides[c.bot]||ivory,1.5);label('H',x,z,ink)
  }
  for(const t of sites)if(t.finch)helicopter(t.finch)
  if(h){
   if(!p.onFinch)helicopter(h)
   if(h.wing)helicopter(h.wing)
   if(h.standby)helicopter(h.standby)
  }
  const point=route?[route.x,route.z]:marker
  let metres=''
  if(point){
   const x=X(point[0]),z=Z(point[1]),d=Math.hypot(x,z)
   metres=(route?.multi?route.index+'/'+route.count+' · ':'')+(route?.length??Math.round(d/scale))+' m'
   if(d<14)dot(0,0,12,gold,1.5)
   else{
    // Keep distant pins on the rim and clear of the compass and range badges.
    const inset=Math.abs(x/d)<.62?21:9
    const factor=Math.min(1,(r-inset)/d)
    ctx.save();ctx.translate(x*factor,z*factor);ctx.rotate(Math.PI/4)
    box(0,0,10,10,gold,2);ctx.restore()
   }
  }
  if(distance.textContent!==metres)distance.textContent=metres
  ctx.save();ctx.rotate(p.onFinch&&h?Math.PI-h.yaw:car?.a??p.a)
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6.6,6.7);ctx.lineTo(0,4);ctx.lineTo(-6.6,6.7);ctx.closePath()
  ctx.lineWidth=5;ctx.strokeStyle=ink;ctx.stroke()
  paint('#157eee',2,ivory)
  ctx.restore()
 }
 return draw
}
