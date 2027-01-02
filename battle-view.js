import * as T from './three.module.min.js'
export function frontline(m,scene,ring){
 const space=m.id==='marine',west=m.id==='western'
 const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,12)
 const ink=0x212636,iron=0x677284,wood=0x905339,brass=0xeeb356
 function part(root,color,x,y,z,w,h,d,round=false){
  const g=new T.Mesh(round?cylinder:box,new T.MeshLambertMaterial({color}))
  g.position.set(x,y,z);g.scale.set(w,h,d);root.add(g)
  return g
 }
 const posts=m.battle.flags.map(f=>{
  const area=ring(f.x,f.z,8,0xffffff,.24,.092)
  part(scene,iron,f.x+2,3,f.z,.1,6,.1)
  const flag=part(scene,0xffffff,f.x+3.1,5.3,f.z,2.2,1.18,.11)
  const stripe=part(scene,ink,f.x+2.22,5.3,f.z,.14,1.18,.13)
  return ()=>{const c=f.hot?0xffaf26:f.owner===1?0x30bbff:f.owner===-1?0xff493f:0xfaf2d3
   flag.material.color.setHex(c);area.material.color.setHex(c)
   stripe.position.y=flag.position.y=3.1+Math.abs(f.meter)*.022}
 })
 const rigs=[false,true].map(red=>{
  const root=new T.Group(),turret=new T.Group(),paint=red?0xce4734:0x3182ae
  scene.add(root);root.add(turret);turret.position.y=1.47
  part(root,ink,0,.61,0,1.85,.37,3.16)
  part(root,west?wood:paint,0,.94,0,2,.59,3.3)
  part(root,paint,0,1.23,.2,1.83,.16,2.51)
  for(const n of [-1,1]){
   if(west)for(let i=0;i<2;i++)part(root,wood,n*.94,1.34+i*.22,.3,.1,.18,2.6)
   if(space){
    part(root,iron,n*1.02,.74,0,.56,.63,3.58)
    part(root,red?0xff8c59:0x6dfbff,n*1.32,.74,0,.05,.15,3.27)
   }else for(const z of [-1.04,1.04]){
    part(root,west?wood:ink,n,.55,z,1.1,.36,1.1,true).rotation.z=Math.PI/2
    part(root,west?brass:iron,n*1.2,.55,z,west?.84:.55,.07,west?.84:.55,true).rotation.z=Math.PI/2
   }
   part(root,0xffe48a,n*.73,.96,-1.66,.32,.18,.08)
   part(root,0xfe4f33,n*.68,.91,1.67,.4,.18,.08)
  }
  part(turret,west?brass:paint,0,.05,0,1.24,.58,1.16,true)
  part(turret,ink,0,.39,.15,.66,.19,.46)
  part(turret,iron,0,.13,-1.18,.21,.21,1.83)
  if(west)for(let i=0;i<5;i++)part(turret,ink,.14*Math.cos(i*1.257),.13+.14*Math.sin(i*1.257),-1.22,.08,.08,1.85)
  const flash=part(turret,0xffcc53,0,.14,-2.29,.38,.36,.58)
  return ()=>{
   const a=m.s.players.find(o=>o.armorUnit&&!red)||m.s.people.find(o=>o.armorUnit&&o.enemy===red)
   root.visible=!!a&&!a.onFinch&&!a.down
   if(!root.visible)return
   root.position.set(a.x,a.y||0,a.z)
   root.rotation.y=-(a.heading??a.a)
   turret.rotation.y=-a.a-root.rotation.y
   flash.visible=a.swing>.19
  }
 })
 return ()=>{for(const update of posts)update();for(const update of rigs)update()}
}
