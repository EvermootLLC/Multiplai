import * as T from './three.module.min.js'
import {spacing,cols,rows,landscape,naturalHeight} from './highlands.js?v=high1'
import {landscapeField} from './terrain.js?v=high1'

// Render the same two triangles per survey cell the worker samples. Split
// indices into 12 cullable tiles, retaining smooth normals across the joins.
export function uplands(scene,texture,rng){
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
 const tint=new T.Color(),up=new T.Vector3(),light=new T.Vector3(-.52,.75,.39).normalize()
 const plants=planting(scene,rng,field),occlusion=new Float32Array(n)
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

// Lightweight decorative stands. All parts share the same clearance test,
// so a newly drawn lane removes its whole tree, including its ground shade.
function planting(scene,rng,field){
 const plants=[],crown=new T.IcosahedronGeometry(1),cone=new T.ConeGeometry(1,1,7)
 const trunk=new T.CylinderGeometry(.65,1,1,6,1,true)
 const flowers=[0xffca39,0xfff7c4,0xf79165,0xc3a4ff]
 const palettes=[[0x206749,0x3a9950,0x94c63f],[0x347442,0x8ab54a,0xcad957],
  [0xaf522d,0xee8831,0xffc34b],[0x9c3f32,0xd65a3b,0xff9652]]
 function plant(x,z,h,kind){
  if(Math.abs(x)>128||Math.abs(z)>116||Math.hypot(x,z+23)<10)return
  if(Math.abs(x)<33&&z>=-13&&z<=21)return
  if(h>2&&plants.some(p=>p.h>2&&(x-p.x)**2+(z-p.z)**2<12))return
  const parts=[]
  const add=(g,color,u,y,v,w,b,d)=>parts.push({g,color,u,y,v,w,b,d,angle:rng()*Math.PI})
  const pine=kind==='pine'
  if(pine||kind==='tree'){
   add(trunk,0x855038,0,h*.29,0,h*.039,h*.71,h*.039)
   if(pine){
    for(let i=0;i<3;i++){
     const w=h*(.29-.052*i)
     add(cone,[0x1b5a49,0x26785a,0x50a76a][i],0,h*(.4+i*.19),0,w,h*.54,w)
    }
   }else{
    const colors=palettes[Math.floor((x>32||z>38?4:2)*rng())]
    const r=h*(.29+rng()*.09)
    add(crown,colors[0],0,h*.54,0,r,.28*h,r)
    for(let i=0;i<3;i++){
     const t=x+2.094*i
     add(crown,colors[1],Math.sin(t)*.45*r,h*(.63+.09*rng()),Math.cos(t)*.45*r,.77*r,.22*h,.78*r)
    }
    add(crown,colors[2],.06*h,.83*h,0,.77*r,.21*h,.72*r)
   }
  }else if(kind==='stone'){
   add(crown,0x817e70,0,h*.14,0,h,h*.67,h*.75)
   add(crown,0xada68e,h*.8,h*.08,-.36*h,h*.53,h*.38,h*.47)
  }else{
   add(crown,rng()<.55?0x79ae3c:0x4b944b,0,h*.33,0,h,h*.69,h*.89)
   if(rng()<.68){
    const col=flowers[Math.floor(rng()*flowers.length)]
    for(let i=0;i<3;i++)add(crown,col,(rng()-.5)*h,h*(.85+.16*rng()),(rng()-.5)*h,.105,.106,.106)
   }
  }
  plants.push({x,z,h,r:Math.max(.85,h*(h>2?.51:1.45)),parts})
 }
 // Clear sight lines between groups. The centre stays open for construction.
 for(const [x,z,h] of [[-9,-19,5.4],[-12,-23,7],[24,-20,6],[31,-26,5.4],[28,-31,7]]){
  plant(x,z,h,x<0?'tree':'pine')
 }
 for(let i=0;i<62;i++){
  const x=rng()*238-119,z=rng()*216-108
  const summit=naturalHeight(x,z)>5.3
  const n=2+Math.floor(rng()*4)
  for(let j=0;j<n;j++){
   const u=x+rng()*14-7,v=z+rng()*12-6
   if(Math.abs(u-10)<10&&v<0&&v>-62)continue
   plant(u,v,3.6+rng()*4.8,rng()<(summit?.87:.24)?'pine':'tree')
  }
  if(summit)plant(x,z,1+rng()*.9,'stone')
  for(let j=0;j<4;j++)plant(x+16*rng()-8,z+16*rng()-8,.45+rng()*.61,'shrub')
 }
 for(let i=0;i<100;i++){
  const x=rng()*244-122,z=rng()*218-109
  for(let j=0;j<3;j++)plant(x+rng()*4-2,z+rng()*3-1.5,.25+rng()*.39,'shrub')
 }
 for(let i=0;i<48;i++){
  const x=rng()*42-11,z=-14-rng()*12
  if(x<6||x>15||z< -22)plant(x,z,.32+rng()*.46,'shrub')
 }
 // Frame the low saddle with two outcrops visible from the starting meadow.
 for(const [x,z,h,kind] of [
  [-3,-50,6.6,'pine'],[1,-54,8.4,'pine'],[4,-50,4.9,'pine'],[1,-47,2.5,'stone'],
  [17,-39,5.9,'tree'],[22,-43,8.3,'pine'],[19,-47,5.6,'pine'],[16,-37,1.7,'stone'],
  [21,-38,1.2,'stone'],[18,-35,.6,'shrub'],[14,-38,.55,'shrub'],[6,-51,.75,'shrub']
 ])plant(x,z,h,kind)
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
  const count=plants.reduce((n,p)=>n+p.parts.filter(a=>a.g===g).length,0)
  const mesh=new T.InstancedMesh(g,material,count)
  mesh.receiveShadow=true;mesh.userData.wild=true;scene.add(mesh);meshes.set(g,mesh)
 }
 const obj=new T.Object3D(),c=new T.Color()
 return (city,boxes,shade)=>{
  for(const m of meshes.values())m.count=0
  for(const {x,z,h,r,parts} of plants){
   if(boxes.some(b=>Math.abs(x-b.x)<b.w/2+r+2.3&&Math.abs(z-b.z)<b.d/2+r+2.3))continue
   if(city?.clear(x,z,r))continue
   const y=field.at(x,z)
   for(const part of parts){
    const mesh=meshes.get(part.g),i=mesh.count++
    obj.position.set(x+part.u,y+part.y,z+part.v)
    obj.rotation.y=part.angle
    obj.scale.set(part.w,part.b,part.d);obj.updateMatrix()
    mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,c.setHex(part.color))
   }
   if(h<.8)continue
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
