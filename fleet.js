import * as T from './three.module.min.js'
import {ground} from './chassis.js?v=parkour1'
import {assemble,trafficDriver} from './modular.js'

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
export async function models(cars,group,shadow){
 const data=await (await fetch('./parked.json')).json()
 return cars.map(({model})=>{
  const g=group(),low=silhouette(data[model])
  const body=new T.Group()
  body.rotation.y=Math.PI
  const pivot=new T.Group(),base=new T.Group()
  g.add(pivot);pivot.add(base);base.add(low,body)
  const shade=shadow(g,1.42,2.46)
  let rig,driver
  g.userData.draw=(c,d,time,dt)=>{
   g.rotation.y=0
   const height=c.pivot??.86
   pivot.position.y=height;base.position.y=-height
   if(c.q)pivot.quaternion.fromArray(c.q)
   else pivot.rotation.set(c.pitch,-c.a,c.roll,'YXZ')
   shade.rotation.set(-Math.PI/2,-c.a,0,'YXZ')
   shade.position.y=ground(c.x,c.z)+.045-g.position.y
   shade.material.opacity=.22/(1+Math.max(0,-shade.position.y))
   const show=d<(body.visible?15:11)
   low.visible=!show;body.visible=show
   if(!show)return
   rig??=assemble(body,model)
   if(c.traffic!=null){
    driver??=trafficDriver(rig.shell,c.traffic)
    driver.visible=c.driver===-4-c.traffic
   }
   rig.steering.forEach(({swivel,radius},i)=>{swivel.position.y=radius+(c.wheels?.[i]||0)})
   rig.animate({speed:c.v,steer:c.steer,slip:c.slip,handbrake:c.drift,brake:c.brake},time/1000,dt)
  }
  return g
 })
}
