import * as T from './three.module.min.js'
const cube=new T.BoxGeometry(),rim=new T.TorusGeometry(.5,.055,6,18),colors=new Map()
const dark=0x291c1c,leather=0x623324,oak=0xab6534,gold=0xffcb69
export function livery(root,wagon,red=false,armed=true){
 const team=red?0xc73828:0x2983ca,coat=red?0x67351e:0xb66b39
 function part(parent,color,x,y,z,w,h,d,geo=cube){
  if(!colors.has(color))colors.set(color,new T.MeshLambertMaterial({color}))
  const o=new T.Mesh(geo,colors.get(color))
  o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 const horse=new T.Group(),legs=[],wheels=[],pivot=new T.Group()
 root.add(horse,pivot)
 const pos=wagon?-2.49:0
 horse.position.z=pos
 const body=(...a)=>part(horse,...a)
 body(coat,0,1.18,0,.65,.65,1.67)
 body(coat,0,1.58,-.76,.48,.93,.55).rotation.x=-.45
 body(dark,0,1.78,-.52,.21,.83,.24).rotation.x=-.46
 body(coat,0,1.97,-1.14,.43,.46,.77).rotation.x=-.31
 body(dark,0,1.84,-1.48,.44,.31,.23).rotation.x=-.31
 body(0xffefce,0,2.17,-1.25,.09,.036,.54).rotation.x=-.31
 body(leather,0,1.93,-1.32,.45,.45,.064).rotation.x=-.31
 const tail=body(dark,0,1.02,.95,.19,.91,.2);tail.rotation.x=-.32
 body(team,0,1.36,.08,.72,.31,.88)
 body(leather,0,1.54,.09,.72,.14,.67)
 for(const n of [-1,1]){
  body(coat,n*.146,2.27,-.93,.105,.25,.13).rotation.z=-n*.21
  body(dark,n*.217,2.045,-1.12,.045,.078,.086)
  body(gold,n*.366,1.35,.16,.03,.09,.09)
  for(const z of [-.57,.59]){
   const leg=new T.Group()
   horse.add(leg);leg.position.set(n*.2,1.08,z)
   part(leg,coat,0,-.31,0,.225,.7,.26)
   part(leg,dark,0,-.803,0,.156,.42,.155)
   part(leg,0x18171a,0,-1,-.034,.18,.157,.26)
   legs.push([leg,Math.sign(z)*n])
  }
 }
 if(wagon){
  part(root,leather,0,.72,0,1.76,.21,2.85)
  part(root,oak,0,1.04,-.88,1.62,.34,.46)
  part(root,oak,0,1.04,1.34,1.77,.63,.1)
  for(const n of [-1,1]){
   part(root,leather,n*.49,.89,-1.93,.087,.095,2.41)
   for(let i=0;i<3;i++)part(root,i===1?team:oak,n*.86,.89+i*.19,0,.1,.17,2.77)
   for(const z of [-.88,.88]){
    const wheel=new T.Group()
    wheel.position.set(n*.96,.55,z);root.add(wheel);wheels.push(wheel)
    part(wheel,dark,0,0,0,1,1,1,rim).rotation.y=Math.PI/2
    for(let i=0;i<5;i++)part(wheel,oak,0,0,0,.06,.067,1).rotation.x=Math.PI*i/5
    part(wheel,gold,0,0,0,.21,.17,.17)
   }
  }
  if(armed){
   part(pivot,dark,0,1.21,0,.16,.95,.16)
   part(pivot,gold,0,1.71,0,.43,.36,.47)
   for(let i=0;i<5;i++)part(pivot,dark,.12*Math.cos(i*1.257),1.71+.12*Math.sin(i*1.257),-.77,.069,.069,1.32)
  }
 }
 const flash=part(pivot,gold,0,wagon?1.72:2.04,wagon?-1.59:-1.75,.2,.2,.39)
 flash.visible=false
 return (rot,speed,yaw,fire)=>{
  const stride=Math.min(1,Math.abs(speed)/3),swing=Math.sin(rot*1.32)*stride
  for(const [leg,k] of legs)leg.rotation.x=k*swing*.61
  horse.position.y=Math.abs(swing)*.085
  tail.rotation.z=.22*swing
  for(const wheel of wheels)wheel.rotation.x=-rot*.65
  pivot.rotation.y=yaw;flash.visible=fire
 }
}
