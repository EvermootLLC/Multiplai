// Measured in metres from fleet_export's packed meshes. +Z is aft.
// [half width, nose, rear, bottom, top, lateral offset, turret-relative]
const templates={
 jeep:[[.86,-1.93,1.92,.22,.91],[.77,-.79,1.39,.91,1.62],[.36,-.36,.36,1.53,1.8]],
 buggy:[[.93,-1.55,1.55,.3,.87],[.7,-.58,1.04,.87,1.5],[.36,-.36,.36,1.48,1.8]],
 tank:[[1.21,-2.46,2.35,0,1.03],[1.06,-1.42,1.49,.84,1.7,0,1],[.13,-3.64,-1.35,1,1.32,0,1]],
 hover:[[1.56,-1.8,1.76,0,1.15],[1.04,-2.35,2.35,.52,1.47],[.91,-.58,1.87,1.14,2.14,0,1],[.16,-2.22,-.52,1.17,1.55,0,1]],
 apc:[[1.06,-2.11,2.11,.35,1.39],[.86,-1.31,1.8,1.39,1.9],[.37,-.4,.4,1.85,2.14]],
 heli:[[.56,-3.47,1.7,.16,1.94],[1.67,-.93,.82,.58,1.28],[.42,1.68,4.8,.95,1.84],[.26,4.8,6.54,1.35,2.35], [.1,5.37,7.38,1.17,3.18,-.44],[.21,-.35,.35,1.9,2.68]]
}
export function hull(id,k){
 if(id==='western'){
  const horse=[[.33,-.83,.83,.13,1.56],[.24,-1.6,-.52,1.12,2.35]]
  if(k===0)return {key:'horse',boxes:[...horse,[.22,-.18,.36,1.56,2.49]],track:.2,axle:.57,radius:1.7,half:.37}
  return {key:'wagon',boxes:[[.91,-1.42,1.42,.6,1.4],[1.04,-1.4,1.4,.04,.95],[.22,-1.44,.25,1.51,1.92,0,1],...horse.map(([w,a,b,l,h])=>[w,a-2.49,b-2.49,l,h])],track:.96,axle:.88,radius:4.2,half:1.04}
 }
 const key=(id==='marine'?['buggy','hover','heli','apc']:['jeep','tank','heli','apc'])[k]
 const boxes=templates[key].slice()
 const [track,axle,wheel]=({jeep:[.72,1.32,.31],buggy:[.9,.88,.36],apc:[.86,1.05,.41],tank:[1,1.88,0],hover:[1.2,1.3,0],heli:[0,0,0]})[key]
 for(const sign of [-1,1]){
  if(wheel)for(const z of key==='apc'?[-1.04,.31,1.16]:[-axle,axle])boxes.push([key==='jeep'?.1:.25,z-wheel,z+wheel,0,wheel*2,track*sign])
  if(k===2&&id==='marine')boxes.push([.29,-1.55,1.55,.84,1.36,1.41*sign])
 }
 return {key,boxes,track,axle,radius:[2.45,4,7.6,2.7][k],half:[key==='buggy'?1.13:.86,key==='hover'?1.56:1.21,1.67,1.12][k]}
}
export function block(x,z,w,d,top=100,low=-1){
 return {x,z,w:w/2,d:d/2,top,low,u:1,v:0}
}
// Project each rigid box to its ground footprint, including overturned poses.
export function shapes(c){
 let a=c.a,roll=c.roll||0,pitch=c.pitch||0
 if(c.q){
  const [x,y,z,w]=c.q
  a=Math.atan2(-2*(x*z+y*w),1-2*(x*x+y*y))
  roll=Math.atan2(2*(x*y+z*w),1-2*(x*x+z*z))
  pitch=Math.asin(Math.max(-1,Math.min(1,2*(x*w-y*z))))
 }
 const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch),pivot=c.q?c.pivot:0
 return c.shape.boxes.map(([w,start,end,lo,hi,side=0,turret])=>{
  const t=turret&&!c.q?c.turret??a:a,u=Math.cos(t),v=Math.sin(t)
  const h=(hi-lo)/2,d=(end-start)/2,y=(hi+lo)/2-pivot,z=(start+end)/2
  const x1=side*cr-y*sr,y1=side*sr+y*cr,z1=z*cp+y1*sp
  const level=c.y+pivot+y1*cp-z*sp
  const reach=w*Math.abs(sr)+h*Math.abs(cr),dy=reach*Math.abs(cp)+d*Math.abs(sp)
  return {x:c.x+x1*u-z1*v,z:c.z+x1*v+z1*u,u,v,w:w*Math.abs(cr)+h*Math.abs(sr),d:d*Math.abs(cp)+reach*Math.abs(sp),low:level-dy,top:level+dy}
 })
}
function overlap(a,b){
 if(a.low>=b.top||b.low>=a.top)return
 const x=b.x-a.x,z=b.z-a.z
 let depth=Infinity,nx,nz
 function axis(u,v){
  const dot=x*u+z*v
  const span=a.w*Math.abs(a.u*u+a.v*v)+a.d*Math.abs(a.u*v-a.v*u)+b.w*Math.abs(b.u*u+b.v*v)+b.d*Math.abs(b.u*v-b.v*u)
  const r=span-Math.abs(dot)
  if(r<=0)return false
  if(r<depth){depth=r;const sign=dot<0?-1:1;nx=u*sign;nz=v*sign}
  return true
 }
 if(axis(a.u,a.v)&&axis(-a.v,a.u)&&axis(b.u,b.v)&&axis(-b.v,b.u))return {nx,nz,depth}
}
export function contact(first,second){
 let best
 for(const a of first)for(const b of second){
  const hit=overlap(a,b)
  if(hit&&(!best||hit.depth>best.depth))best=hit
 }
 return best
}
export function pointHit(boxes,x,y,z,r=.03){
 for(const b of boxes){
  const dx=x-b.x,dz=z-b.z
  if(y>b.low-r&&y<b.top+r&&Math.abs(dx*b.u+dz*b.v)<b.w+r&&Math.abs(dx*b.v-dz*b.u)<b.d+r)return true
 }
 return false
}
export function rayHit(boxes,x,y,z,u,v,t,limit){
 let first=Infinity
 for(const b of boxes){
  let start=0,end=limit
  const dx=x-b.x,dz=z-b.z
  for(const [p,k,w] of [[dx*b.u+dz*b.v,u*b.u+t*b.v,b.w],[dz*b.u-dx*b.v,t*b.u-u*b.v,b.d],[y-(b.low+b.top)/2,v,(b.top-b.low)/2]]){
   if(Math.abs(k)<1e-7){if(Math.abs(p)>w){end=-1;break}continue}
   const a=(-w-p)/k,h=(w-p)/k
   start=Math.max(start,Math.min(a,h));end=Math.min(end,Math.max(a,h))
  }
  if(start<=end)first=Math.min(first,start)
 }
 return first
}
// Sweep the rotor disk only at blade height, leaving room below it.
export function airFloor(h,blocks,cars){
 const boxes=shapes(h)
 let top=0,reason=''
 function test(b,label){
  const dx=Math.max(0,Math.abs(h.x-b.x)-b.w),dz=Math.max(0,Math.abs(h.z-b.z)-b.d)
  if(dx*dx+dz*dz>60)return
  const obstacle={...b,low:-100,top:100}
  let level=0
  for(const a of boxes)if(overlap(a,obstacle))level=Math.max(level,b.top-Math.max(0,a.low-h.y))
  if(dx*dx+dz*dz<4.91**2)level=Math.max(level,b.top-2.23)
  if(level>top){top=level;reason=label}
 }
 for(const [,x,z,w,d,height] of blocks)test(block(x,z,w,d,height),'Obstacle')
 for(const c of cars)for(const b of shapes(c))test(b,'Vehicle')
 return {base:0,top,reason}
}
