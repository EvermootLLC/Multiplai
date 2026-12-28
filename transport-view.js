import * as T from './three.module.min.js'
import {stops,lines,services,train} from './network.js?v=transit1'
import {crossings,aspect} from './signals.js?v=transit1'

export function transportView(scene){
 const ink=0x183647,rail=0x624da7,teal=0x008b93,ivory=0xfff4d8,gold=0xffb829,steel=0x687e88
 const shape=new T.BoxGeometry(),matrix=new T.Matrix4(),color=new T.Color()
 // Cut away only nearby elevated surfaces between the lens and the
 // player. Keep the distant network, supports and signal lamps intact.
 const cutaway={value:0}
 function batch(limit,lit=true){
  const mesh=new T.InstancedMesh(shape,lit?new T.MeshPhongMaterial({shininess:8,specular:0x10191e}):new T.MeshBasicMaterial(),limit)
  if(lit)mesh.material.onBeforeCompile=shader=>{
   shader.uniforms.cutaway=cutaway
   shader.fragmentShader='uniform float cutaway;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(cutaway>0.0 && vViewPosition.z<cutaway){
     float y=cameraPosition.y-dot(vViewPosition,viewMatrix[1].xyz);
     if(y>4.45){
      float edge=clamp((cutaway-vViewPosition.z)*.65,0.,1.);
      if(edge>fract(dot(floor(gl_FragCoord.xy),vec2(.25,.5625))))discard;
     }
    }`)
  }
  mesh.frustumCulled=false;mesh.count=0
  scene.add(mesh)
  return mesh
 }
 const lights=batch(110,false),cars=batch(640),sections=new Map()
 function box(mesh,tint,x,y,z,w,h,d){
  if(mesh.count>=mesh.instanceMatrix.count)throw new Error("Transit batch overflow")
  matrix.makeScale(w,h,d).setPosition(x,y,z)
  mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,color.setHex(tint))
 }
 // Independent street batches let the camera reject whole neighborhoods.
 const part=(tint,x,y,z,w,h,d)=>{
  const key=d>100?'rail':Math.round(z/20)
  if(!sections.has(key)){
   const mesh=batch(192)
   mesh.frustumCulled=true
   sections.set(key,mesh)
  }
  box(sections.get(key),tint,x,y,z,w,h,d)
 }
 for(const [i,l] of lines.entries()){
  const a=stops[l.points[0]],railway=i===train,y=railway?10:5.2
  if(railway){
   part(steel,a.x,y-.36,-15,4.9,.48,216)
   for(const offset of [-1.8,-.54,.54,1.8])part(ink,a.x+offset,y-.07,-15,.13,.2,216)
   for(let z=-116;z<90;z+=2)part(ink,a.x,y-.12,z,4.3,.11,.24)
  }else{
   part(steel,0,y-.23,a.z,230,.38,4.9)
   for(const side of [-1,1])part(teal,0,y,a.z+side*2.45,230,.31,.12)
   for(let x=-110;x<112;x+=6)part(ivory,x,y,a.z,3,.05,.09)
  }
 }
 for(const q of stops){
  const hub=q.x===-44,{x,z}=q.gate,h=hub?10:5.2
  part(steel,x-.86,h/2,z,.42,h,.65)
  part(hub?rail:teal,x-.86,1.8,z-.38,.55,1.55,.12)
  part(gold,x-.86,2.42,z-.47,.45,.2,.09)
  part(ink,x,4.94,q.z+2.2,5,.42,3.6)
  part(gold,x,5.19,q.z+3.8,5,.11,.18)
  part(hub?rail:teal,x,5.86,q.z+3.69,4.8,.24,.14)
  for(const side of [-1,1])part(steel,x+side*2.3,5.53,q.z+3.69,.12,.77,.12)
  if(hub)part(rail,q.x+3.3,9.75,q.z,5,.38,8)
 }
 for(const {x,z} of crossings)for(const side of [-1,1]){
  const u=x+side*4.1,v=z-side*3.65
  part(ink,u,1.8,v,.14,3.6,.14)
  part(ink,u,3.35,v,.55,1.49,.55)
 }
 const view=new T.Frustum(),bounds=new T.Sphere(new T.Vector3(),9)
 let last=-1
 return (tick,p,states,cam,focus,follow=true)=>{
  cutaway.value=follow&&focus&&focus.y<4.3?cam.position.distanceTo(focus)+1:0
  if(tick===last)return
  last=tick
  view.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  lights.count=0
  for(const {x,z} of crossings){
   bounds.center.set(x,3,z)
   if(!view.intersectsSphere(bounds)||Math.abs(x-p.x)>85||Math.abs(z-p.z)>85)continue
   for(const side of [-1,1]){
    const u=x+side*4.1,v=z-side*3.65
    for(const axis of [true,false]){
     const state=aspect(tick,x,z,axis,states)
     box(lights,[0xff2922,0xffbc13,0x17ff89][state],u+(axis?side*.29:0),3.81-state*.46,v-(axis?0:side*.29),axis?.09:.39,.38,axis?.39:.09)
    }
   }
  }
  cars.count=0
  for(const v of services(tick)){
   bounds.center.set(v.x,v.y+1,v.z)
   if(!view.intersectsSphere(bounds)||Math.abs(v.x-p.x)>115||Math.abs(v.z-p.z)>115)continue
   const railcar=v.line===train
   const body=(c,x,y,z,w,h,d)=>box(cars,c,v.x+(railcar?z:x*v.dir),v.y+y,v.z+(railcar?x*v.dir:z),railcar?d:w,h,railcar?w:d)
   const paint=railcar?rail:teal
   for(const x of railcar?[-3.45,3.45]:[0]){
    body(paint,x,.72,0,6.6,1.12,1.94)
    body(ink,x,1.61,0,6.54,.86,1.91)
    body(ivory,x,2.12,0,6.65,.18,1.97)
    body(gold,x,1.09,0,6.63,.13,1.98)
    if(bounds.center.distanceToSquared(cam.position)>60*60)continue
    for(const side of [-1,1]){
     for(const d of [-2,-.7,.7,2])body(0x77bacc,x+d,1.62,side*.965,1.13,.66,.03)
     for(const d of [-2,2])body(ink,x+d,.29,side*.91,.65,.55,.18)
     body(ivory,x+3.31,.63,side*.69,.04,.22,.35)
     body(0xe53b36,x-3.31,.63,side*.69,.04,.22,.35)
    }
   }
  }
  for(const mesh of [cars,lights]){
   if(mesh.count)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
   }
  }
 }
}
