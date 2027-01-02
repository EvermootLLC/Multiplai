import * as T from './three.module.min.js'
export function express(t,scene){
 const root=new T.Group(),wood=0xac5634,iron=0x262333,green=0x205452,brass=0xffba42
 scene.add(root)
 const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16),rows=[]
 function part(color,x,y,z,w,h,d,shape=box,rx=0,rz=0){
  const m=new T.Object3D()
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,0,rz);m.updateMatrix()
  rows.push({shape,matrix:m.matrix,color})
 }
 const pi=Math.PI
 for(const z of [-3,3.35,9.52]){
  part(iron,0,.74,z,3.18,.37,6.1)
  part(wood,0,1,z,3.32,.25,6.06)
  for(const side of [-1,1]){
   part(brass,1.65*side,1,z,.05,.08,6)
   for(const end of [-1,1]){
    const axle=z+end*2
    part(iron,1.25*side,.57,axle,1.06,.34,1.06,round,0,pi/2)
    part(wood,1.45*side,.57,axle,.77,.07,.77,round,0,pi/2)
    part(brass,1.5*side,.57,axle,.26,.08,.26,round,0,pi/2)
    if(z>0){
     part(green,side*1.57,1.41,axle,.15,.61,1.75)
     part(brass,side*1.57,1.75,axle,.16,.09,1.78)
    }
   }
  }
 }
 part(green,0,2.1,-3.92,2.27,4.94,2.27,round,pi/2)
 for(const z of [-6.38,-5.1,-3.7,-2.25])part(brass,0,2.1,z,2.34,.14,2.34,round,pi/2)
 part(iron,0,2.1,-6.5,2.12,.24,2.12,round,pi/2)
 part(0xffefac,0,2.43,-6.65,.63,.22,.63,round,pi/2)
 part(iron,0,3.72,-5.51,.69,1.8,.69,round)
 part(brass,0,4.59,-5.51,1.07,.21,1.07,round)
 part(green,0,1.86,-.93,3,1.56,1.38)
 part(iron,0,3.52,-1,3.34,.27,1.94)
 for(const n of [-1,1]){
  part(wood,n*1.42,2.96,-.63,.15,.95,.17)
  part(brass,n*.71,2.43,-.15,.14,.85,.16)
 }
 part(brass,0,2.13,-.15,1.59,.11,.13)
 for(const z of [5.45,9.05])part(brass,0,1.14,z,3.22,.036,.13)
 for(const n of [-1,1])part(brass,1.49*n,1.14,7.25,.13,.036,3.61)
 for(const shape of [box,round]){
  const items=rows.filter(r=>r.shape===shape)
  const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),items.length)
  items.forEach((r,i)=>{mesh.setMatrixAt(i,r.matrix);mesh.setColorAt(i,new T.Color(r.color))})
  root.add(mesh)
 }
 const chest=new T.Group();root.add(chest)
 for(const [color,x,w,h] of [[0x783820,0,1.21,.68],[brass,-.41,.12,.73],[brass,.41,.12,.73],[brass,0,.18,.37]]){
  const piece=new T.Mesh(box,new T.MeshLambertMaterial({color}))
  piece.scale.set(w,h,.74+(x===0&&color===brass?.09:0));piece.position.set(x,1.47,0);chest.add(piece)
 }
 chest.position.set(0,0,7.25)
 const glow=new T.Mesh(box,new T.MeshBasicMaterial({color:brass,opacity:.32,transparent:true,depthWrite:false}))
 glow.position.set(0,1.135,7.25);glow.scale.set(3,.01,3.56);root.add(glow)
 const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial({color:0xd6bda8}),6)
 root.add(smoke);smoke.frustumCulled=false
 const puff=new T.Object3D()
 return ()=>{
  root.position.set(21,0,t.z)
  chest.visible=glow.visible=!t.reload
  glow.material.color.setHex(t.hot?0xff5723:t.progress>0?0x3fefff:brass)
  for(let i=0;i<6;i++){
   const u=(performance.now()*.00046+i/6)%1
   puff.position.set(Math.sin(i)*u*.4,4.8+u*4,-5.5-u*t.v*.48)
   puff.scale.setScalar((.39+.7*u)*Math.min(1,5*(1-u)));puff.updateMatrix()
   smoke.setMatrixAt(i,puff.matrix)
  }
  smoke.instanceMatrix.needsUpdate=true
 }
}
