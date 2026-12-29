import {ground} from './chassis.js?v=high1'
import {surfaceAt} from './feel-trail.js?v=settle1'

// Small flat shapes match the faceted plants and the mint destination pin.
// They share the host canvas and camera. No transparent meshes or extra pass.
const colors={
 grass:['#bade63','#509654','#fff0a4'],ridge:['#edc266','#92856d','#fff1c4'],
 sand:['#f3d899','#cca76c','#ffefb4'],road:['#a5b6b9','#809699','#efeddf'],
 stone:['#d49963','#afd0b8','#fff0c2']
}
const mint='#80f6d0',ink='#123845',honey='#ffcb63'
export function contactPainter(T,cam,ctx,getWorld){
 const pos=new T.Vector3()
 function project(x,y,z){
  pos.set(x,y,z).project(cam)
  if(pos.z< -1||pos.z>1||Math.abs(pos.x)>1.15||Math.abs(pos.y)>1.15)return false
  pos.x=(1+pos.x)*innerWidth*.5;pos.y=(1-pos.y)*innerHeight*.5
  return true
 }
 function outline(tint,w){
  ctx.lineCap=ctx.lineJoin='round'
  ctx.strokeStyle=ink;ctx.lineWidth=w+2;ctx.stroke()
  ctx.strokeStyle=tint;ctx.lineWidth=w;ctx.stroke()
 }
 function check(x,y,size,tint){
  ctx.beginPath()
  ctx.moveTo(x-size,y);ctx.lineTo(x-size*.23,y+.64*size);ctx.lineTo(x+size,y-.82*size)
  outline(tint,3)
 }
 function acknowledge(c,u,reduce){
  const {s,i}=getWorld(),guides=c.name==='follow'
  let visible=false
  for(const id of c.joined){
   const o=guides?s.bots[id]:s.people.find(o=>o.id===id)
   if(!o||o.leader!==i||o.onTransit||o.onFinch||o.ride>=0||o.fall||o.hidden||o.job?.driving)continue
   if(!project(o.x,(o.y||0)+(guides?2.65:2.26),o.z))continue
   const x=pos.x,y=pos.y-(reduce?0:u*12),tint=guides&&id===1?honey:mint
   check(x,y,reduce?8:8+Math.sin(u*Math.PI)*3,tint)
   visible=true
  }
  return visible
 }
 // Break the circle into quarters so the centre and the character stay legible.
 function arc(x,z,r,tint,w){
  ctx.save()
  // The HUD is composited last. Leave a gap where the local player
  // stands between the camera and the back edge of the circle.
  const {s,i}=getWorld(),p=s.players[i]
  if(project(p.x,p.y||0,p.z)){
   const cx=pos.x,feet=pos.y
   if(project(p.x,(p.y||0)+2,p.z)){
    const h=feet-pos.y
    if(h>4){
     ctx.beginPath()
     ctx.rect(0,0,innerWidth,innerHeight)
     ctx.roundRect(cx-h*.24,feet-1.09*h,h*.48,h*1.12,.13*h)
     ctx.clip('evenodd')
    }
   }
  }
  ctx.beginPath()
  for(let k=0;k<4;k++)for(let j=0;j<=8;j++){
   const a=Math.PI*.5*(k+.105+.79*j/8),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r
   if(project(px,ground(px,pz)+.062,pz)){
    if(j)ctx.lineTo(pos.x,pos.y)
    else ctx.moveTo(pos.x,pos.y)
   }
  }
  outline(tint,w)
  ctx.restore()
 }
 function crumbs(c,t,power){
  const step=c.name==='stride',palette=colors[c.material]
  const hard=c.material==='road'||c.material==='stone'
  const count=step?(hard?2:4):8
  const size=Math.min(1.1,innerHeight/680)*(.72+power*.52)
  for(let j=0;j<count;j++){
   const a=j*2.4+c.serial,r=(.1+t*(step?.22:.68))*(hard?.75:1)
   const x=c.x+Math.cos(a)*r-(c.dx||0)*.23*t,z=c.z+Math.sin(a)*r-(c.dz||0)*.23*t
   const lift=(step?.49:1.05)*t*(1-t)*(hard?.5:1)*(1+j%3*.23)
   if(!project(x,ground(x,z)+.04+lift,z))continue
   const px=pos.x,py=pos.y,w=(step?3.4:4.6)*(1-.65*t)*size
   ctx.beginPath()
   ctx.moveTo(px-w,py);ctx.lineTo(px+w*.62,py-w*(hard?.3:1.2));ctx.lineTo(px+w,py+w*.5)
   ctx.fillStyle=palette[j%3];ctx.fill()
  }
 }
 function strike(c,t,u,reduce){
  if(!project(c.x,c.y,c.z))return false
  const h=c.hit,scale=Math.min(1.2,7/Math.max(3,cam.position.distanceTo(c)))
  const r=(h.ko?32:20)*scale*c.strength
  ctx.translate(pos.x,pos.y)
  if(reduce){
   ctx.fillStyle=h.blocked?mint:honey
   for(const side of [-1,1])ctx.fillRect(side*9-2,-3,4,6)
  }else if(h.blocked){
   // A short mint chevron curves around the defending forearm.
   ctx.rotate(h.side*.2)
   ctx.beginPath()
   const v=r*(1+u)
   ctx.moveTo(-v,-v*.45);ctx.lineTo(0,v*.48);ctx.lineTo(v,-v*.45)
   outline(mint,3)
  }else{
   const n=h.ko?10:7
   ctx.rotate(h.id*1.61)
   for(let j=0;j<n;j++){
    ctx.rotate(2*Math.PI/n)
    const len=r*(j%2?.78:1.32),x=r*(.22+1.06*u),w=(1-t)*r*.21
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+len*.27,-w)
    ctx.lineTo(x+len*(1.1-.72*u),0);ctx.lineTo(x+len*.27,w)
    ctx.closePath();ctx.fillStyle=j%2?'#fffbe6':h.ko?'#ff8856':honey;ctx.fill()
   }
  }
  return true
 }
 return function paint(c,{t,u,power,reduce}){
  const {s,i}=getWorld()
  const p=s?.players[i]
  if(!p||p.room||p.car>=0||p.ride>=0||p.onFinch||p.transit||p.fall)return false
  ctx.save()
  try{
   ctx.globalAlpha=Math.min(1,(1-t)*3)
   if(c.hit)return strike(c,t,u,reduce)
   if(c.joined)return acknowledge(c,u,reduce)
   const {x,z,name}=c
   if(!project(x,c.y+.08,z))return false
   if(name==='walkPin'){
    if(p.walkTarget?.x!==x||p.walkTarget?.z!==z)return false
    const scale=Math.max(1,cam.position.distanceTo({x,y:c.y,z})/14)
    arc(x,z,(reduce?.65:.48+u*(.43+power))*scale,mint,2.2)
   }else if(name==='walkArrive'){
    if(p.walkTarget||p.air||p.traverse)return false
    arc(x,z,reduce?.68:1.04-.48*u,honey,2.5)
   }else{
    if(reduce){
     if(name==='stride')return false
     arc(x,z,.59,name==='land'?honey:mint,1.5)
     return true
    }
    if(name!=='stride')arc(x,z,.28+.63*u,name==='land'?honey:mint,1.5)
    crumbs(c,t,power)
   }
   return true
  }finally{ctx.restore()}
 }
}
export function contactData(name,data,world){
 if(!world?.freeLand||data.preview)return
 if(['jump','land'].includes(name))data.material=surfaceAt(world.city,data.x,data.z)
}
