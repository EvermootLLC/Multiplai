import * as T from './three.module.min.js'
import {ground} from './chassis.js?v=high1'
import {assemble,trafficDriver} from './modular.js?v=harbor2'

// The stock models use +Z as forward. The walking camera uses -Z.
const finish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
function silhouette([v,n,encoded]){
 const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(raw.buffer,0,3*v),3))
 const colors=new T.BufferAttribute(raw.slice(v*12,v*15),3,true)
 const tint=new T.Color()
 for(let i=0;i<v;i++){
  tint.fromBufferAttribute(colors,i).convertSRGBToLinear()
  colors.setXYZ(i,tint.r,tint.g,tint.b)
 }
 geometry.setAttribute('color',colors)
 geometry.setIndex(new T.BufferAttribute(new Uint16Array(raw.slice(v*15).buffer,0,n),1))
 const mesh=new T.Mesh(geometry,finish)
 mesh.rotation.y=Math.PI
 return mesh
}
// Attach seated silhouettes to the rolling chassis, including the van's rear rows.
const cube=new T.BoxGeometry(),paints=new Map()
function passenger(shell,seat,kind){
 const g=new T.Group()
 if(shell.userData.shuttle&&seat>=2){
  g.position.set(.54*((seat-2)%3-1),0,-.52-.58*Math.floor((seat-2)/3))
  g.scale.set(.88,1,.86)
 }else g.position.set(seat%2?-.422:.422,0,.065-.73*Math.floor(seat/2))
 shell.add(g)
 function part(color,y,z,xSize,ySize,zSize){
  if(!paints.has(color))paints.set(color,new T.MeshLambertMaterial({color}))
  const mesh=new T.Mesh(cube,paints.get(color))
  mesh.scale.set(xSize,ySize,zSize);mesh.position.set(0,y,z);g.add(mesh)
 }
 part([0x19bcb3,0xff9e2d,0x587acf][kind],.9,0,.36,.43,.23)
 if(kind===2)part(0xbf754c,1.23,.035,.24,.26,.22)
 else{
  part(0xfff7df,1.21,.035,.37,.24,.26)
  part(0x152d41,1.21,.17,.32,.17,.024)
  part(0x70ffff,1.21,.187,.21,.05,.012)
 }
 if(seat>1&&shell.userData.van){
  part(0x475360,.77,-.035,.58,.12,.51)
  part(0x475360,1.02,-.21,.58,.45,.12)
 }
 return g
}
export async function models(cars,group,shadow,factory=false){
 const data=await (await fetch('./parked.json')).json()
 // Decode each model once. All low-detail cars share immutable geometry.
 const templates=new Map()
 const make=({model})=>{
  if(!templates.has(model))templates.set(model,silhouette(data[model]))
  const g=group(),low=templates.get(model).clone()
  const body=new T.Group()
  body.rotation.y=Math.PI
  const pivot=new T.Group(),base=new T.Group()
  g.add(pivot);pivot.add(base);base.add(low,body)
  const shade=shadow(g,1.42,2.46)
  let rig,driver
  const riders=new Map()
  g.userData.draw=(c,d,time,dt,s,i)=>{
   g.rotation.y=0
   const height=c.pivot??.86
   pivot.position.y=height;base.position.y=-height
   if(c.q)pivot.quaternion.fromArray(c.q)
   else pivot.rotation.set(c.pitch,-c.a,c.roll,'YXZ')
   shade.rotation.set(-Math.PI/2,-c.a,0,'YXZ')
   if(ground(c.x,c.z)>.01){
    const u=Math.sin(c.a),v=-Math.cos(c.a)
    const pitch=Math.atan((ground(c.x+u,c.z+v)-ground(c.x-u,c.z-v))*.5)
    const bank=Math.atan((ground(c.x-v,c.z+u)-ground(c.x+v,c.z-u))*.5)
    shade.rotation.set(pitch,-c.a,bank,'YXZ');shade.rotateX(-Math.PI/2)
   }
   shade.position.y=ground(c.x,c.z)+.045-g.position.y
   shade.material.opacity=.22/(1+Math.max(0,-shade.position.y))
   const show=d<(body.visible?15:11)
   low.visible=!show;body.visible=show
   if(!show)return
   rig??=assemble(body,model)
   for(const g of riders.values())g.visible=false
   rig.shell.userData.van=model==='Parcel'
   rig.shell.userData.shuttle=c.shuttle
   if(c.driver===-2||c.driver===-3){
    const n=-2-c.driver
    if(!riders.has(n))riders.set(n,passenger(rig.shell,0,n))
    riders.get(n).visible=true
   }
   if(c.driver>=0){
    if(!riders.has('driver'))riders.set('driver',passenger(rig.shell,0,2))
    riders.get('driver').visible=true
   }
   if(s.players.some(p=>p?.ride===i)){
    if(!riders.has('player'))riders.set('player',passenger(rig.shell,1,2))
    riders.get('player').visible=true
   }
   for(const o of [...s.bots,...s.people])if(o.ride===i){
    const kind=o===s.bots[0]?0:o===s.bots[1]?1:2,key=o.seat*3+kind
    if(!riders.has(key))riders.set(key,passenger(rig.shell,o.seat,kind))
    riders.get(key).visible=true
   }
   if(driver)driver.visible=false
   if(c.traffic!=null){
    driver??=trafficDriver(rig.shell,c.traffic%3)
    driver.visible=c.driver===-4-c.traffic
   }
   rig.steering.forEach(({swivel,radius},i)=>{swivel.position.y=radius+(c.wheels?.[i]||0)})
   rig.animate({indicator:c.indicator,speed:c.v,steer:c.steer,slip:c.slip,handbrake:c.drift,brake:c.brake},time/1000,dt)
  }
  return g
 }
 return factory?make:cars.map(make)
}
