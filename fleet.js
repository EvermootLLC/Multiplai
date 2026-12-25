import * as T from './three.module.min.js'
import {assemble} from './modular.js'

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
  g.add(low,body);shadow(g,1.42,2.46)
  let rig
  g.userData.draw=(c,d,time,dt)=>{
   const show=d<(body.visible?15:11)
   low.visible=!show;body.visible=show
   if(!show)return
   rig??=assemble(body,model)
   rig.shell.rotation.z=-c.roll
   rig.shell.rotation.x=-c.pitch
   rig.animate({speed:c.v,steer:c.steer,slip:c.slip,handbrake:c.drift,brake:c.brake},time/1000,dt)
  }
  return g
 })
}
