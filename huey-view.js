import * as T from './three.module.min.js'
import {mount,aimVector} from './huey.js?v=freight1'

// Batched panels keep the entire moving aircraft under a dozen draw calls.
// Axes match the other airframes, skids at y=0 and nose pointing along +Z.
export function hueyView(scene){
 const cube=new T.BoxGeometry(),paint=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
 const matrix=new T.Object3D(),tone=new T.Color()
 const group=(parent,x=0,y=0,z=0)=>{
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 const root=group(scene),craft=group(root),body=group(craft)
 const olive=0x556541,green=0x738258,sand=0xaeb587,ink=0x203132,rubber=0x131f23,
  gold=0xffc251,brass=0xb68848,glass=0x457683,sky=0x88b7b9,metal=0x82928c
 function parts(parent,rows,mat=paint){
  const m=new T.InstancedMesh(cube,mat,rows.length)
  rows.forEach(([c,x,y,z,w,h,d,rx=0,ry=0,rz=0],i)=>{
   matrix.position.set(x,y,z);matrix.rotation.set(rx,ry,rz);matrix.scale.set(w,h,d)
   matrix.updateMatrix();m.setMatrixAt(i,matrix.matrix);m.setColorAt(i,tone.setHex(c))
  })
  parent.add(m);return m
 }
 const cabin=[
  [olive,0,.56,.05,1.92,.33,3.33],[ink,0,.75,0,1.86,.06,3.12],
  [olive,0,.8,1.54,1.78,.49,.88],[green,0,.87,1.99,1.58,.45,.33,.32],
  [green,0,2.02,.01,1.94,.18,3.31],[olive,0,1.31,-1.41,1.83,1.37,.51],
  [ink,0,1.31,-1.15,1.58,1,.09],[olive,0,1.34,-1.85,1.34,1.02,.52,.15],
  [olive,0,1.36,-2.19,.75,.72,.46],[glass,0,1.51,1.77,1.76,.99,.11,-.48],
  [sky,0,1.77,1.66,1.77,.21,.09,-.48],[ink,0,1.51,1.83,.066,1.05,.05,-.48],
  [ink,0,1.14,1.6,1.67,.28,.25],[sand,0,1.07,2.08,.49,.1,.11],
  [olive,0,2.18,-.45,1.14,.33,1.97],[green,0,2.34,-.48,.85,.12,1.65],
  [rubber,0,2.16,-1.52,.45,.27,.26],[ink,0,2.52,0,.13,.53,.13],
  [metal,0,2.67,0,.3,.09,.27],[ink,0,2.77,0,.25,.12,.25],
  [olive,0,1.59,-3.43,.35,.36,2.89,.11],[green,0,1.46,-2.75,.46,.48,1.34,.12],
  [olive,0,2.02,-4.65,.13,1.45,.42,-.35],[gold,0,2.64,-4.87,.14,.21,.44,-.35],
  [green,0,1.58,-4.05,1.53,.09,.37],[gold,0,1.68,-4.11,.37,.38,.135,.11],
  [gold,0,1.66,-3.84,.37,.38,.11,.11],[ink,0,2.1,-4.69,.49,.13,.13]
 ]
 for(const sign of [-1,1]){
  const x=.93*sign
  cabin.push([ink,x,1.53,1.75,.073,1.12,.095,-.48],
   [olive,x,.89,.98,.115,.48,1.32],[ink,x,1.58,.34,.107,.93,.1],
   [sky,x,1.54,.94,.045,.71,1.01],[ink,x,1.17,.97,.121,.09,1.2],
   [gold,sign*1.001,.92,.85,.022,.074,.47],[olive,x,1.31,-1.13,.095,1.19,.29],
   [green,x,1,-1.36,.07,.32,.34],[ink,x,.74,-.32,.13,.1,1.4],
   [metal,x,.42,-.11,.18,.07,1.45],[rubber,x,.066,0,.12,.13,3.73],
   [rubber,x,.16,2,.12,.13,.42,-.48],[metal,x,.24,-.98,.1,.51,.1,0,0,sign*.36],
   [metal,x,.24,1,.1,.51,.1,0,0,sign*.36],[ink,.46*sign,1.16,.47,.62,.78,.15],
   [ink,.46*sign,.83,.79,.62,.17,.75],[rubber,.45*sign,2.23,-.45,.25,.25,1.23])
  for(let z=0;z<5;z++)cabin.push([green,.56*sign,2.23,-.7+.13*z,.09,.28,.05])
 }
 parts(body,cabin)
 const front=group(body,.45,.87,.8),back=group(body,-.49,.87,-.58)
 const seated=[[green,0,.2,0,.43,.5,.36],[sand,0,.61,0,.31,.31,.31],
  [olive,0,.75,0,.39,.17,.36],[ink,0,.61,.15,.33,.12,.09]]
 parts(body,seated.map(([c,x,y,z,...rest])=>[c,x-.43,y+.87,z+.83,...rest]))
 parts(front,seated);parts(back,seated)
 const main=group(body,0,2.86,0),tail=group(body,-.29,2.1,-4.69)
 parts(main,[[ink,0,0,0,.23,.05,7.54],...[1,-1].map(s=>[gold,0,0,3.71*s,.24,.055,.13])])
 parts(tail,[[ink,0,0,0,.06,1.45,.12],...[1,-1].map(s=>[gold,0,s*.66,0,.07,.14,.122])])
 const gunner=parts(body,[[ink,.68,.82,-.48,.59,.21,.65],[olive,.65,1.23,-.48,.36,.62,.44],
  [sand,.65,1.68,-.48,.31,.32,.32],[green,.65,1.82,-.48,.4,.18,.39],
  [rubber,.82,1.69,-.48,.1,.12,.35],[metal,1.1,.94,-.48,.1,.64,.1],
  [green,.89,1.36,-.24,.42,.13,.15],[green,.89,1.36,-.73,.42,.13,.15]])
 const gun=group(craft,1.1,1.26,-.48)
 parts(gun,[[ink,0,0,.13,.32,.31,.58],[rubber,0,.13,.12,.12,.055,.44],
  [green,.23,-.14,.07,.22,.36,.42],[metal,.22,.061,.07,.25,.06,.44],
  [metal,0,-.01,.39,.29,.26,.11],[ink,0,0,1.21,.216,.22,.09],
  ...Array.from({length:7},(_,j)=>[brass,.16,.103,j*.052-.066,.17,.06,.034])])
 const rotor=group(gun)
 parts(rotor,Array.from({length:6},(_,j)=>[j%2?metal:rubber,.071*Math.sin(j*Math.PI/3),.071*Math.cos(j*Math.PI/3),.91,.053,.053,1.01]))
 const spark=parts(gun,[[gold,0,0,1.51,.13,.13,.34],[0xfff6ca,0,0,1.42,.2,.2,.09]],lit)
 const board=new T.RingGeometry(.78,.95,30),center=new T.RingGeometry(.14,.28,24)
 const line=new T.MeshBasicMaterial({color:0xffd15e}),white=new T.MeshBasicMaterial({color:0xfff9d2})
 const glow=new T.MeshBasicMaterial({color:0x4effbb})
 const targets=Array.from({length:3},()=>{
  const ring=new T.Mesh(board,line)
  ring.add(new T.Mesh(center,white));root.add(ring);return ring
 })
 function draw(h,cam,dt){
  const g=h.huey
  craft.position.set(h.x,h.y,h.z);craft.rotation.y=h.yaw
  body.rotation.x=h.landed||g.gunner?0:(h.vx*Math.sin(h.yaw)+h.vz*Math.cos(h.yaw))*.006
  body.rotation.z=g.gunner?0:h.turn*.075
  main.rotation.y+=dt*16;tail.rotation.x+=dt*39
  gunner.visible=g.gunner||g.crew!=null
  front.visible=h.passengers.length>(g.crew==null?0:1)
  back.visible=h.passengers.length>1&&g.crew==null
  gun.rotation.set(-g.pitch,Math.PI/2+g.yaw,0,'YXZ')
  spark.visible=g.flash>0
  rotor.rotation.z+=dt*(g.flash>0?32:g.heat*10)
  if(g.gunner){
   const a=mount(h),v=aimVector(h)
   cam.position.set(a.x+v.x*.17,a.y+.32+v.y*.17,a.z+v.z*.17)
   cam.lookAt(a.x+v.x*16,a.y+v.y*16,a.z+v.z*16)
  }
  targets.forEach((ring,i)=>{
   const p=g.rings[i]
   ring.visible=!!p&&g.practice&&(g.gunner||g.crew!=null)
   if(!ring.visible)return
   ring.position.set(p.x,p.y,p.z);ring.quaternion.copy(cam.quaternion)
   ring.material=p.flash>0?glow:line
  })
 }
 return {root,draw}
}
