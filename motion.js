import * as T from './three.module.min.js'

// Render only moving geometry. Static pixels use inverse depth reprojection
// in the resolve pass. Previous instance transforms keep independent walkers,
// wheels and articulated limbs from inheriting the camera's motion.
export function motion(){
 const layer=new T.Scene(),cache=new WeakMap()
 const map=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const clear=new T.Color()
 let serial=0
 function create(source,rig){
  const geom=source.geometry
  const shader=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{prior:{value:new T.Matrix4()}},
   vertexShader:`
    varying vec4 oldClip;
    uniform mat4 prior;
    #ifdef USE_INSTANCING
    attribute mat4 earlier;
    #endif
    void main(){
     vec4 p=vec4(position,1.);
     #ifdef USE_INSTANCING
     oldClip=prior*earlier*p;
     p=instanceMatrix*p;
     #else
     oldClip=prior*p;
     #endif
     gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,
   fragmentShader:`
    varying vec4 oldClip;
    void main(){
     gl_FragColor=vec4(oldClip.xy/max(.001,oldClip.w)*.5+.5,oldClip.w,1./gl_FragCoord.w);
    }`
  })
  let mesh
  if(rig){
   const g=new T.BufferGeometry()
   g.setAttribute('position',geom.attributes.position)
   if(geom.index)g.setIndex(geom.index)
   g.setAttribute('earlier',new T.InstancedBufferAttribute(source.instanceMatrix.array.slice(),16).setUsage(T.DynamicDrawUsage))
   mesh=new T.InstancedMesh(g,shader,source.instanceMatrix.count)
   mesh.frustumCulled=false
   mesh.instanceMatrix=source.instanceMatrix
  }else mesh=new T.Mesh(geom,shader)
  mesh.matrixAutoUpdate=false
  // Share the draw geometry. Allocate a velocity proxy only for a
  // mesh that has actually moved, or a rig with dynamic instance data.
  const release=()=>{
   if(rig)mesh.geometry.dispose()
   shader.dispose()
   geom.removeEventListener('dispose',release)
  }
  geom.addEventListener('dispose',release)
  return mesh
 }
 return (renderer,scene,camera,old,w,h,valid)=>{
  serial++
  if(!scene){if(map.width>1)map.setSize(1,1);return}
  layer.clear()
  const updates=[]
  scene.traverseVisible(o=>{
   if(!o.isMesh||Array.isArray(o.material)||!o.material.isMeshStandardMaterial||o.material.transparent)return
   const rig=o.isInstancedMesh
   if(rig&&o.instanceMatrix.usage!==T.DynamicDrawUsage)return
   let state=cache.get(o)
   if(!state){
    state={world:new T.Matrix4(),stamp:-1}
    cache.set(o,state)
   }
   const {world,stamp}=state
   const moved=valid&&stamp===serial-1&&(rig||!world.equals(o.matrixWorld))
   if(rig||moved)state.mesh??=create(o,rig)
   const mesh=state.mesh
   if(moved){
    mesh.material.uniforms.prior.value.multiplyMatrices(old,world)
    mesh.matrix.copy(o.matrixWorld)
    if(rig)mesh.count=o.count
    layer.add(mesh)
   }
   state.stamp=serial
   world.copy(o.matrixWorld)
   if(rig)updates.push([mesh.geometry.attributes.earlier,o.instanceMatrix])
  })
  if(map.width!==w||map.height!==h)map.setSize(w,h)
  renderer.setRenderTarget(map)
  const alpha=renderer.getClearAlpha()
  renderer.getClearColor(clear)
  renderer.setClearColor(0,0)
  renderer.render(layer,camera)
  renderer.setClearColor(clear,alpha)
  for(const [past,now] of updates){past.array.set(now.array);past.needsUpdate=true}
  layer.clear()
  return map.texture
 }
}
