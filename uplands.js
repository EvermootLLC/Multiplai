import {plants,nodes,displaced} from './forest.js?v=grove1'
import * as T from './three.module.min.js'
import {spacing,cols,rows,landscape} from './highlands.js?v=high1'
import {landscapeField} from './terrain.js?v=high1'

// Render the same two triangles per survey cell the worker samples. Split
// indices into 12 cullable tiles, retaining smooth normals across the joins.
export function uplands(scene,texture){
 const field=landscapeField()||landscape()
 const n=cols*rows,grid=new T.BufferGeometry()
 const vec=(name,k)=>{const a=new T.BufferAttribute(new Float32Array(n*k),k);grid.setAttribute(name,a);return a}
 const pos=vec('position',3),uv=vec('uv',2),rgb=vec('color',3),normal=vec('normal',3)
 const tiles=Array.from({length:12},()=>[])
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=j*cols+i,x=i*spacing-132,z=j*spacing-120
  pos.setXYZ(k,x,0,z);uv.setXY(k,x/10,z/10)
  if(i===cols-1||j===rows-1)continue
  const tile=Math.floor(i/33)+4*Math.floor(j/40)
  tiles[tile].push(k,k+cols,k+cols+1,k,k+cols+1,k+1)
 }
 const material=new T.MeshLambertMaterial({map:texture,vertexColors:true})
 for(const [k,indices] of tiles.entries()){
  const geom=new T.BufferGeometry()
  for(const [name,a] of Object.entries(grid.attributes))geom.setAttribute(name,a)
  geom.setIndex(indices);geom.addGroup(0,indices.length,0)
  const x=-132+k%4*66,z=-120+Math.floor(k/4)*80
  geom.boundingBox=new T.Box3(new T.Vector3(x,-1,z),new T.Vector3(x+66,16,z+80))
  geom.boundingSphere=geom.boundingBox.getBoundingSphere(new T.Sphere())
  const mesh=new T.Mesh(geom,[material])
  mesh.userData.terrain=true;mesh.receiveShadow=true;scene.add(mesh)
 }
 const clamp=t=>Math.min(1,Math.max(0,t))
 const grass=new T.Color(0x98bf69),mint=new T.Color(0x56aa75),shade=new T.Color(0x408564)
 const oat=new T.Color(0xd7bd69),rock=new T.Color(0x9e957c),sand=new T.Color(0xe4cd91)
 const theme=scene.userData.scenario
 const palette={western:[0xe9a05d,0xd28947,0xbc683c,0xffc77c,0xb75535,0xffda93],
  vietnam:[0x729642,0x418450,0x235a43,0xa39b47,0x777f61,0xc8ad75],
  marine:[0x536687,0x384666,0x2a3554,0x7978ab,0x8a7baf,0xb49adb]}[theme]
 if(palette)[grass,mint,shade,oat,rock,sand].forEach((c,i)=>c.setHex(palette[i]))
 const tint=new T.Color(),up=new T.Vector3(),light=new T.Vector3(-.52,.75,.39).normalize()
 const plants=planting(scene,field),occlusion=new Float32Array(n)
 let version=-1
 function refresh(city,footprints=[]){
  const grade=version!==field.revision
  version=field.revision
  occlusion.fill(0)
  plants(city,footprints,occlusion)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const k=j*cols+i,x=pos.getX(k),z=pos.getZ(k),y=field.heights[k]
   if(grade){
    pos.setY(k,y-.003)
    up.set(field.at(x-2,z)-field.at(x+2,z),4,field.at(x,z-2)-field.at(x,z+2)).normalize()
    normal.setXYZ(k,up.x,up.y,up.z)
   }else up.fromBufferAttribute(normal,k)
   // Bands follow drainage and exposure, with smaller breaks in the turf.
   const patch=Math.sin(x*.105+z*.13+Math.sin(z*.22))+.64*Math.cos(z*.31-x*.19)+.42*Math.sin(z*.63+x*.29)
   const sunny=up.dot(light)
   const dry=clamp(.07+patch*.18+y*.061+.16*Math.sin(z*.075)+.21*Math.sin(x*.06))
   const coast=clamp((5-Math.min(132-Math.abs(x),120-Math.abs(z))+1.4*patch)/5)
   tint.copy(mint).lerp(grass,clamp(.58+patch*.2+.055*y))
    .lerp(shade,clamp((.68-sunny)*2.2+.15*Math.cos(x*.12)+.12*patch))
    .lerp(oat,dry*dry*.86)
    .lerp(rock,clamp((.958-up.y)*25+y*.054-.35+.24*patch))
    .lerp(sand,coast)
    .multiplyScalar((.63+.46*sunny+.05*patch)*(1-occlusion[k]))
   rgb.setXYZ(k,tint.r,tint.g,tint.b)
  }
  if(grade)pos.needsUpdate=normal.needsUpdate=true
  rgb.needsUpdate=true
 }
 refresh()
 scene.userData.gradeLandscape=refresh
}

// Lightweight harvestable stands. All parts share the same clearance test,
// so a newly drawn lane removes its whole tree, including its ground shade.
function planting(scene,field){
 const crown=new T.IcosahedronGeometry(1),cone=new T.ConeGeometry(1,1,7)
 const trunk=new T.CylinderGeometry(.72,1,1,7)
 const theme=scene.userData.scenario
 const shapes={trunk,crown,cone}
 // Keep the same harvest IDs and hit targets across visual biomes.
 function biome(part,plant){
  if(!theme||plant.resource==='iron'||plant.resource==='stone')return part.color
  const trunk=part.g==='trunk',crown=part.y/plant.h>.67
  if(theme==='western')return trunk?0x905021:plant.resource?(crown?0xdca54c:0x918440):0xc69249
  if(theme==='marine')return trunk?0x313452:plant.resource?(crown?0x60edec:0x4166a2):0xb285eb
  return trunk?0x563523:crown?0x50a54a:0x196245
 }
 const material=new T.MeshLambertMaterial()
 // Lower nearby crowns out of the chase camera's sightline. Keep the
 // overhead view intact and offset the test by local elevation.
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   vec3 base=instanceMatrix[3].xyz;
   float closeBy=(1.-smoothstep(2.,5.5,distance(cameraPosition.xz,base.xz)))*(1.-smoothstep(5.,12.,cameraPosition.y-base.y));
   transformed.y-=closeBy*10./max(.01,length(instanceMatrix[1].xyz));`)
 }
 const meshes=new Map()
 for(const g of [crown,trunk,cone]){
  const count=plants.reduce((n,p)=>n+p.parts.filter(a=>shapes[a.g]===g).length,0)
  const mesh=new T.InstancedMesh(g,material,count+(g===cone?0:nodes.filter(q=>(q.resource==='wood')===(g===trunk)).length))
  mesh.receiveShadow=true;mesh.userData.wild=true;mesh.userData.resources=[];scene.add(mesh);meshes.set(g,mesh)
 }
 const obj=new T.Object3D(),c=new T.Color()
 const falling=[],transform=new T.Matrix4(),pivot=new T.Matrix4(),axis=new T.Vector3()
 // Only update instances of the broken node. The rest of the stand stays
 // batched. Spent nodes cannot receive clicks during the fall animation.
 scene.userData.animateHarvest=(tick,reduced)=>{
  for(let j=falling.length-1;j>=0;j--){
   const {cut,x,y,z,wood,parts}=falling[j]
   const t=reduced?1:Math.min(1,Math.max(0,(tick-cut.at)/(wood?56:28)))
   const scale=Math.max(.0001,1-Math.max(0,(t-.62)/.38)**2)
   const angle=wood?-Math.min(1,t*t*2.2)*1.48:0
   axis.set(Math.cos(cut.a),0,Math.sin(cut.a))
   pivot.makeRotationAxis(axis,angle).scale(obj.scale.setScalar(scale)).setPosition(x,y,z)
   for(const {mesh,i,base} of parts){
    transform.multiplyMatrices(pivot,base)
    if(!wood){
     transform.elements[12]+=Math.cos(i*2.4)*t*.94
     transform.elements[13]+=t*(1.3-1.65*t)
     transform.elements[14]+=Math.sin(i*2.4)*t*.94
    }
    mesh.setMatrixAt(i,transform);mesh.instanceMatrix.needsUpdate=true
   }
   if(t>=1)falling.splice(j,1)
  }
 }
 return (city,boxes,shade)=>{
  falling.length=0
  for(const m of meshes.values())m.count=0
  for(const plant of plants){
   const {x,z,h,r,parts,id}=plant
   if(displaced(plant,boxes,city?.clear))continue
   const y=field.at(x,z),cut=city?.cuts?.[id],wood=plant.resource==='wood'
   const broken=cut?.until?{cut,x,y,z,wood,parts:[]}:null
   if(broken){
    falling.push(broken)
    const mesh=meshes.get(wood?trunk:crown),i=mesh.count++
    mesh.userData.resources[i]=null
    obj.position.set(x,y+(wood?.12:0),z)
    obj.rotation.y=x
    if(wood)obj.scale.set(.045*h,.38,.045*h)
    else obj.scale.set(.55*h,.19,.48*h)
    obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)
    mesh.setColorAt(i,c.setHex(wood?0xbc7540:0x736c67))
   }
   for(const part of parts){
    const mesh=meshes.get(shapes[part.g]),i=mesh.count++
    mesh.userData.resources[i]=broken?null:id
    obj.position.set(x+part.u,y+part.y,z+part.v)
    obj.rotation.y=part.angle
    obj.scale.set(part.w,part.b,part.d);obj.updateMatrix()
    if(theme==='vietnam'&&wood){
     // Fan the harvestable canopies into low palms, keeping the same trunk
     // anchor and per-part matrices for felling and regrowth.
     if(part.g==='trunk')obj.scale.y*=1.25
     else{
      const pine=part.g==='cone'
      const a=part.angle+part.y*3
      obj.position.set(x+Math.sin(a)*h*.145,y+h*.73,z+Math.cos(a)*h*.145)
      obj.rotation.set(pine?1.97:.36,a,0,'YXZ')
      obj.scale.set(.15*h,(pine?.63:.09)*h,(pine?.086:.34)*h)
     }
     obj.updateMatrix();obj.rotation.set(0,0,0)
    }
    if(theme==='marine'&&wood&&part.g!=='trunk'){
     obj.scale.x*=.72;obj.scale.y*=1.42;obj.scale.z*=.72;obj.updateMatrix()
    }
    mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,c.setHex(biome(part,plant)))
    if(broken)broken.parts.push({mesh,i,base:obj.matrix.clone().setPosition(obj.position.x-x,obj.position.y-y,obj.position.z-z)})
   }
   if(broken||h<.8)continue
   const span=Math.max(1.7,h*.55)
   for(let j=Math.max(0,Math.floor((z+120-span)/2));j<=Math.min(rows-1,(z+120+span)/2);j++)
    for(let i=Math.max(0,Math.floor((x+132-span)/2));i<=Math.min(cols-1,(x+132+span)/2);i++){
     const d=((i*2-132-x)**2+(j*2-120-z)**2)/(span*span)
     if(d<1)shade[j*cols+i]=Math.max(shade[j*cols+i],.45*(1-d)**2)
    }
  }
  for(const m of meshes.values()){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
   m.computeBoundingSphere()
  }
 }
}
