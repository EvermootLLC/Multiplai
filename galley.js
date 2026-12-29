import * as T from './three.module.min.js'
import {stations} from './service.js?v=welcome1'

// A fixed cutaway with a clear central aisle. Static joinery and animated
// props use the same palette but only the moving instance buffers change.
export function galley(){
 const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe3bc,2.35)
 scene.background=new T.Color(0x102b37)
 sun.position.set(-4,10,5)
 scene.add(sun,new T.HemisphereLight(0xfff6dc,0xb3cbd3,1.85))
 const forms=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,18),new T.SphereGeometry(.5,10,7)]
 const material=new T.MeshStandardMaterial({roughness:.79}),node=new T.Object3D(),tint=new T.Color()
 const batch=n=>forms.map(g=>{
  const mesh=new T.InstancedMesh(g,material,n)
  mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);return mesh
 })
 let group=batch(500)
 function put(shape,c,x,y,z,w,h,d,angle=0){
  const m=group[shape],i=m.count++
  node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.y=angle;node.updateMatrix()
  m.setMatrixAt(i,node.matrix);m.setColorAt(i,tint.setHex(c))
 }
 const box=(...args)=>put(0,...args),round=(...args)=>put(1,...args),ball=(...args)=>put(2,...args)
 const ink=0x192f3a,milk=0xfff4da,wood=0x975136,oak=0xe29b55,sea=0x126966,blue=0x287589,gold=0xffb934,red=0xe05436,leaf=0x65b743,iron=0x42515b
 box(ink,0,-.23,.1,9,.48,10.8)
 for(let r=0;r<8;r++)for(let c=0;c<10;c++)box((r+c)%2?0xbfd8c5:0x8ebbb2,(c-4.5)*.86,.01,r*.86-4.48,.846,.06,.848)
 for(let i=0;i<10;i++)box(i%2?0xcd8051:0xd9935d,0,.01,2.14+i*.34,8.6,.06,.33)
 box(ink,0,.048,1.97,8.6,.04,.1)
 for(const x of [-2.37,2.37]){
  box(0xac3f33,x,.06,3.67,3.2,.045,3)
  for(const s of [-1,1])box(gold,x+s*1.42,.09,3.67,.05,.02,2.79)
  round(wood,x,.36,3.45,.47,.78,.47)
  round(ink,x,.73,3.45,1.97,.14,1.97)
  round(0xf1b769,x,.84,3.45,1.95,.15,1.95)
  box(wood,x,.36,4.76,1.32,.54,.8)
  box(sea,x,.84,5.08,1.35,.82,.17)
  round(milk,x-.61,1.04,3.45,.18,.31,.18)
  ball(red,x-.61,1.25,3.45,.26,.2,.26)
 }
 box(sea,0,1,-4.8,8.9,2.15,.25)
 box(oak,0,2.04,-4.8,9,.16,.34)
 for(const x of [-2.7,0,2.7]){
  box(ink,x,1.32,-4.61,2.32,1.25,.12)
  box(0x9ae4f4,x,1.32,-4.53,2.12,1.08,.1)
  box(milk,x,1.32,-4.42,.09,1.1,.12)
  for(let i=-3;i<=3;i++)box(i%2?red:milk,x+i*.34,1.91,-4.32,.34,.27,.56)
 }
 for(const side of [-1,1]){
  box(sea,side*4.36,.58,-.02,.24,1.14,9.72)
  box(oak,side*4.36,1.2,-.02,.31,.12,9.73)
  for(const z of [-3.82,2.47,4.89]){
   const x=side*3.96
   round(wood,x,.34,z,.58,.63,.58)
   for(let i=0;i<6;i++)ball(i%2?leaf:0x228159,x+Math.cos(i)*.17,.8+i*.061,z+Math.sin(i)*.16,.39,.71,.36)
  }
 }
 for(const [i,[,x,z]] of stations.entries()){
  if(i===7||i===8)continue
  box(ink,x,.46,z,1.55,.87,1.46)
  box(i===6?red:sea,x,.55,z,1.53,.77,1.49)
  box(milk,x,.98,z,1.66,.18,1.58)
  box(oak,x,.73,z+.76,.53,.1,.09)
  if(i===6||i===9){
   box(iron,x,1.09,z,1.32,.08,1.18)
   box(i===6?ink:0x51bacf,x,1.14,z,1.13,.04,.99)
   if(i===9){box(iron,x,1.38,z-.58,.12,.58,.13);box(iron,x,1.65,z-.39,.13,.12,.47)}
  }
  if(i<2){
   box(wood,x,1.12,z,1.38,.11,1.25)
   for(let j=-1;j<=1;j++){
    if(i===0){ball(blue,x,1.26,z+j*.36,1,.34,.32);box(0x82d9de,x-.51,1.26,z+j*.36,.22,.21,.3);ball(ink,x+.29,1.4,z+j*.36,.1,.09,.09)}
    else for(const s of [-1,1])ball(j%2?leaf:0x33854c,x+s*.27,1.29,z+j*.35,.56,.52,.49)
   }
  }
  if(i===2){box(oak,x,1.12,z,1.36,.1,1.04);box(iron,x+.31,1.2,z,.8,.07,.24,.33);box(ink,x-.25,1.22,z+.2,.47,.1,.12,.33)}
  if(i===3||i===4){
   box(iron,x,1.12,z,1.39,.11,1.36)
   round(ink,x,1.22,z,1.12,.16,1.12);box(ink,x+.48,1.26,z+.49,.8,.13,.16,-.8)
  }
 }
 group=batch(160)
 function person(x,z,a,c,skin,chef,gait=0){
  const part=(shape,color,u,y,v,w,h,d)=>put(shape,color,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,h,d,a)
  round(0x685546,x,.082,z,.96,.03,.69)
  for(const s of [-1,1]){
   part(0,ink,s*.18,.2,s*gait,.25,.26,.33)
   part(2,skin,s*.41,.72,.21,.23,.3,.25)
  }
  part(0,c,0,.63,0,.65,.72,.48)
  part(0,chef?sea:milk,0,.62,.249,.44,.58,.045)
  part(2,skin,0,1.22,0,.81,.78,.78)
  for(const s of [-1,1])part(2,ink,s*.15,1.24,.355,.085,.119,.087)
  if(chef){
   round(milk,x,1.62,z,.78,.27,.78)
   for(let j=0;j<5;j++)ball(milk,x+.24*Math.cos(j*1.26),1.81,z+.24*Math.sin(j*1.26),.53,.44,.53)
   round(gold,x,1.5,z,.81,.09,.81)
  }else part(2,c===blue?wood:ink,0,1.5,-.08,.91,.45,.78)
 }
 function food(id,x,y,z,burnt=false){
  round(burnt?ink:[0xeb7546,leaf,gold][id],x,y,z,.64,.13,.64)
  for(let i=-1;i<=1;i++)ball(burnt?iron:id===1?red:milk,x+i*.14,y+.09,z+i*.11,.12,.08,.12)
 }
 let lastX=0,lastZ=0
 function draw(k,time,cam){
  const t=time*.001
  for(const m of group)m.count=0
  const moving=Math.hypot(k.x-lastX,k.z-lastZ)>.001||k.targetStation!=null
  lastX=k.x;lastZ=k.z
  person(k.x,k.z,k.a,0xe96139,0xeaa374,true,moving?Math.sin(t*17)*.17:0)
  if(k.hand){
   const x=k.x+Math.sin(k.a)*.58,z=k.z+Math.cos(k.a)*.58
   round(k.hand.state==='dirty'?0x866445:milk,x,.96,z,.85,.1,.85)
   if(k.hand.id!=null)food(k.hand.id,x,1.08,z,k.hand.state==='burnt')
  }
  for(let i=0;i<k.plates;i++)round(milk,3.6,1.16+i*.13,.85,1,.1,1)
  k.tables.forEach((o,i)=>{
   const x=i?2.35:-2.35
   if(o.recipe!=null)person(x,4.65,Math.PI+(Math.sin(t*2+i)*.1),i?blue:red,i?0x9d5942:0xffbe8f,false)
   if(o.dirty){
    round(milk,x,1,3.45,.95,.09,.95);round(wood,x,1.06,3.45,.39,.03,.36)
    if(o.bussing)person(x+Math.sign(x)*1.15,3.68-Math.abs(o.bussing-3)*.47,-Math.sign(x)*1.57,sea,0xeaa374,false)
   }
  })
  k.pans.forEach((p,i)=>{
   if(!p)return
   const x=i?2.35:-2.35
   round(p.left>0?red:leaf,x,1.31,-3.68,1.05,.07,1.05);food(p.id,x,1.37,-3.68,p.burnt)
   for(let j=0;j<3;j++){
    const u=(t*1.14+j/3)%1
    ball(p.burnt?iron:milk,x+Math.sin(t+j)*.17,1.56+.88*u,-3.68,.19*(1-u),.22,.19*(1-u))
   }
  })
  for(const m of group)if(m.count){
   for(const a of [m.instanceMatrix,m.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true}
  }
  const d=Math.max(12.7,11.25/cam.aspect)/(2*Math.tan(cam.fov*Math.PI/360))
  cam.position.set(0,.6+d*.907,d*.421);cam.lookAt(0,.6,0);cam.updateMatrixWorld()
  return scene
 }
 return draw
}
