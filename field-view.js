import * as T from './three.module.min.js'
import {palette,weaponFor} from './field-language.js?v=sides1'
import {terrain} from './terrain.js?v=high1'
import {sockets} from './brawl-rig.js?v=sides1'

const ink=0x182b39,iron=0x708493,edge=0xe6f8ef,gold=0xffbb41,leather=0x964a29
const defaults={knight:iron,medic:edge,soldier:0x568053,ranger:0x248166,worker:0xe69436,casual:0x55cabb}
export const dye=o=>palette[o.kit?.color]??defaults[o.kit?.style]
export const armed=o=>o.kit?.weapon&&o.kit.weapon!=='fists'&&!o.grip&&!o.fall&&!o.air&&!o.traverse&&!o.atWork
export function battleView(scene,cam){
 // Bound the cost of equipment, missiles and status bars to one draw call.
 const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2048)
 batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(batch)
 const matrix=new T.Matrix4(),root=new T.Matrix4(),joint=new T.Matrix4(),pose=new T.Object3D(),color=new T.Color()
 let count
 function part(c,x,y,z,w,h,d,rx=0,rz=0,base=root){
  if(count>=batch.instanceMatrix.count)return
  pose.position.set(x,y,z);pose.rotation.set(rx,0,rz);pose.scale.set(w,h,d);pose.updateMatrix()
  batch.setMatrixAt(count,matrix.multiplyMatrices(base,pose.matrix));batch.setColorAt(count++,color.set(c))
 }
 function clothes(o,bot,head){
  const style=o.kit?.style,tint=dye(o)
  if(!style)return
  const y=bot?1.9:1.84,w=bot?1:.65,d=bot?.81:.63
  const hat=(c,dy,h,size=1)=>part(c,0,y+dy,0,w*size,h,d*size,0,0,head)
  if(style==='knight'){
   hat(iron,-.05,.26,1.1);hat(gold,-.17,.06,1.12)
   part(tint,0,y+.16,0,.12,.26,d*.82,0,0,head)
   for(const a of [-1,1])part(iron,a*.45,bot?1:1.2,0,.3,.25,.46)
   part(tint,0,.79,.38,.7,.84,.08,-.16);part(gold,0,.43,.45,.71,.06,.095,-.16);part(gold,0,.9,.427,.16,.16,.045,0,.785)
  }else if(style==='ranger'){
   hat(tint,-.04,.22,1.06);hat(tint,.116,.17,.78);hat(tint,.235,.13,.46)
   part(leather,0,.96,-.29,.13,.77,.055,0,-.71)
   part(tint,0,.87,.36,.69,.94,.095,-.22);part(leather,0,.87,.426,.11,1.01,.048,-.22,.54)
   part(gold,.19,1.21,-.33,.105,.11,.04)
  }else if(style==='soldier'){
   hat(ink,-.07,.16,1.14);hat(tint,.06,.19,1.04);hat(tint,.18,.08,.8)
   for(const x of [-.22,0,.22])part(ink,x,.8,-.32,.18,.27,.13)
   part(ink,0,.87,.32,.59,.59,.2);part(tint,0,.92,.44,.47,.34,.055)
  }else if(style==='medic'){
   hat(edge,0,.26,1.05)
   for(const side of [-1,1]){
    part(ink,0,.91,side*.32,.55,.56,.15)
    part(0x77ffcf,0,.91,side*.403,.36,.105,.02)
    part(0x77ffcf,0,.91,side*.403,.105,.35,.02)
   }
   part(tint,0,y-.05,-d*.53,.42,.08,.06,0,0,head)
  }else if(style==='worker'){
   hat(gold,-.08,.07,1.22);hat(gold,.04,.23,1.06);hat(gold,.17,.085,.72)
   for(const x of [-.2,.2])part(gold,x,.88,-.301,.08,.58,.08)
   part(leather,0,.67,-.32,.56,.21,.11)
  }else{
   hat(tint,0,.18,1.05);part(tint,0,y-.07,-d*.63,w,.062,d*.53,0,0,head)
  }
 }
 function weapon(o,bot,socket){
  const w=weaponFor(o),n=w.name,gun=w.category==='Guns',v=Math.max(0,o.swing||0)*4
  if(socket)joint.copy(socket)
  else{
   pose.position.set(bot?.464:.53,bot?.99:1.13,bot?-.5:-.51)
   pose.rotation.set(gun?.38-.5*v:w.speed?-.25*v:-.36-1.21*Math.sin(Math.PI*v),0,gun?0:-.15)
   pose.scale.setScalar(1);pose.updateMatrix();joint.multiplyMatrices(root,pose.matrix)
  }
  const add=(c,x,y,z,width,height,depth,rx=0,rz=0)=>part(c,x,y,z,width,height,depth,rx,rz,joint)
  if(gun||n==='crossbow'){
   const len=({pistol:.41,revolver:.56,smg:.63,shotgun:1.09,rifle:1.12,sniper:1.42,crossbow:.92})[n]
   add(ink,0,.08,-len*.27,.16,.17,len*.75)
   add(iron,0,.098,-len*.66,.113,.114,len*.44)
   add(gold,0,.1,-len*.87,.125,.125,.066)
   add(leather,0,-.07,0,.124,.26,.14,-.24)
   if(len>.7)add(leather,0,.058,.225,.13,.158,.3)
   if(n==='rifle'||n==='smg')add(ink,0,-.09,-.22,.12,.24,.16,.26)
   if(n==='sniper')add(iron,0,.23,-.21,.115,.126,.43)
   if(n==='crossbow')for(const a of [-1,1])add(leather,a*.25,.11,-.55,.55,.082,.1)
   if(v>.66&&gun)add(0xffea72,0,.09,-len*.9-.09,.215,.215,.23,.6,.65)
  }else if(['bow','slingshot'].includes(n)){
   const len=n==='bow'?1:.51
   for(const a of [-1,1]){
    add(leather,0,.27*a*len,0,.077,.63*len,.082,a*.45)
    add(edge,0,.25*a*len,.25*len,.018,.5*len,.023)
   }
   add(gold,0,.03,-.2,.035,.035,.69)
  }else{
   const length=({dagger:.38,axe:.83,sword:.88,hammer:.82,spear:1.48,javelin:1.32,staff:1.42})[n]
   const blade=n==='dagger'||n==='sword'
   add(leather,0,0,0,.085,length>1?1.45:.5,.09)
   if(blade){
    add(gold,0,.12,0,.4,.075,.11);add(edge,0,length/2+.16,0,.138,length,.062)
    add(iron,0,length/2+.16,-.035,.038,length,.02)
   }else{
    add(leather,0,length/2,0,.092,length,.09)
    add(gold,0,length-.13,0,.123,.075,.12)
    if(n==='hammer')add(iron,0,length,0,.27,.28,.47)
    else if(n==='axe'){add(iron,0,length,0,.13,.22,.4);add(edge,0,length,-.19,.15,.31,.08)}
    else if(n!=='staff')add(edge,0,length+.06,0,.158,.32,.1)
   }
  }
 }
 function person(o,bot,player=false,side){
  if(!o||o.room||o.fall||o.onFinch||o.transit?.aboard||o.onTransit||o.ride>=0||o.car>=0||o.job?.driving||o.resident?.inside||o.resident?.phase==='home')return
  const x=o.x,y=o.y??terrain(x,o.z),z=o.z
  if((x-cam.position.x)**2+(z-cam.position.z)**2>55**2)return
  const gear=(o.fight||o.hit)&&sockets.get(o)
  if(gear)root.copy(gear.torso)
  else root.makeRotationY(-o.a).setPosition(x,y,z)
  if(o.kit?.style&&!o.atWork)clothes(o,bot,gear?.hat)
  if(armed(o))weapon(o,bot,gear?.weapon)
  if(side){
   // The small pip stays with the squad even when the outfit changes.
   root.makeRotationFromQuaternion(cam.quaternion).setPosition(x,y+(bot?2.64:2.38),z)
   const dx=o.hp!=null||o.tactic?.op==='attack'?-.8:0
   part(ink,dx,0,0,.255,.255,.06,0,Math.PI/4)
   part(palette[side.color],dx,0,.04,.18,.18,.034,0,Math.PI/4)
  }
  if(o.hp!=null||o.tactic?.op==='attack'||o.aim){
   root.makeRotationFromQuaternion(cam.quaternion).setPosition(x,y+(bot?2.64:2.38),z)
   const v=(o.hp??100)/100
   part(ink,0,0,0,1.22,.144,.05)
   part(o.flash>0?0xffffff:player?0x49ffc2:0xff9355,.57*(v-1),0,.035,1.14*v,.086,.04)
  }
 }
 return (s,p,hidden)=>{
  count=0
  if(s.field){
   if(!hidden)person(p,false,true)
   for(const [j,o] of s.bots.entries())person(o,true,false,p.teams?.[j])
   for(const o of s.people)if(o.kit||o.tactic||o.hp!=null)person(o,false,false,p.teams?.find(t=>t.ids.includes(o.id)))
   for(const q of s.field.shots){
    const a=q.origin,b=q.end,u=q.age/q.time
    root.makeRotationY(-Math.atan2(b.x-a.x,a.z-b.z)).setPosition(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u)
    part(q.gun?gold:edge,0,0,0,.072,.072,q.gun?.52:.74)
    part(0xff843b,0,0,.29,.1,.1,.16)
   }
  }
  batch.count=count;batch.visible=!!count
  if(count)for(const attr of [batch.instanceMatrix,batch.instanceColor]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,attr.itemSize*count);attr.needsUpdate=true
  }
 }
}
