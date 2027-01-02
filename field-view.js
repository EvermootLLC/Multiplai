import {swing,materials} from './gather.js?v=freight1'
import {nodes} from './forest.js?v=grove1'
import * as T from './three.module.min.js'
import {palette,weaponFor} from './field-language.js?v=keys1'
import {terrain} from './terrain.js?v=high1'
import {sockets,shielded,riflePoses} from './brawl-rig.js?v=ops5'

const ink=0x182b39,iron=0x708493,edge=0xe6f8ef,gold=0xffbb41,leather=0x964a29
const bronze=0xb47735,linen=0xecc285,olive=0x646439,canvas=0x929357,alloy=0xc7e0dc,glow=0x4cf8fd
const defaults={knight:iron,medic:edge,soldier:0x568053,ranger:0x248166,worker:0xe69436,casual:0x55cabb,legionary:0xc42f31,hunter:0xe59229,marine:0x526eb6,vietnam:0x627644}
export const dye=o=>palette[o.kit?.color]??defaults[o.kit?.style]
export const armed=o=>!o.harvest?.elapsed&&o.kit?.weapon&&o.kit.weapon!=='fists'&&!o.grip&&!o.fall&&!o.air&&!o.traverse&&!o.atWork
export function battleView(scene,cam){
 // Bound the cost of equipment, missiles and status bars to one draw call.
 const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2048)
 batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(batch)
 const matrix=new T.Matrix4(),root=new T.Matrix4(),joint=new T.Matrix4(),pose=new T.Object3D(),color=new T.Color()
 let count,spectating,camp
 function tool(o,bot){
  const grip=swing(o,bot)
  if(!grip)return
  const {rx,x,y,z}=grip
  joint.copy(root).multiply(matrix.makeRotationX(rx).setPosition(x,y,z))
  const add=(color,y,z,w,h,d,a=0)=>part(color,0,y,z,w,h,d,a,0,joint)
  add(leather,.32,0,.081,1.03,.083)
  add(gold,.66,0,.116,.115,.116)
  add((o.campDuty?camp?.crew?.ironTools:camp?.ironTools)?glow:bronze,-.18,0,.11,.09,.12)
  add(iron,.8,0,.145,.21,.26)
  if(o.harvest.kind==='wood'){
   add(iron,.8,-.155,.13,.285,.18)
   add(edge,.8,-.258,.085,.355,.066)
  }else for(const k of [-1,1]){
   add(iron,.752,k*.21,.12,.12,.27,k*.34)
   add(edge,.657,k*.361,.071,.081,.166,k*.82)
  }
  const info=materials[o.harvest.kind],cut=camp.cuts[o.harvest.id]
  const fraction=(cut?.left??info.units)/info.units
  if(!spectating){
   joint.makeRotationFromQuaternion(cam.quaternion).setPosition(o.x,(o.y??terrain(o.x,o.z))+2.42,o.z)
   add(ink,0,0,1.35,.145,.05)
   part(info.color,.62*(fraction-1),0,.035,1.24*fraction,.078,.04,0,0,joint)
  }
 }
 function chips(s){
  if(!camp?.cuts)return
  for(const id in camp.cuts){
   const cut=camp.cuts[id],age=(s.streetTick-cut.at)/60
   if(age<0||age>.52)continue
   const q=nodes[id],wood=q.resource==='wood'
   const y=terrain(q.x,q.z)+(wood?.76:q.h*.58)
   root.makeRotationY(-cut.a).setPosition(q.x,y,q.z)
   for(let i=0;i<(cut.until?16:7);i++){
    const t=i*2.4,size=(.085+i%3*.025)*(1-age/.55)
    const color=wood?i%2?0xe8a768:0x8e4927:q.resource==='iron'?i%2?gold:0xec6930:i%2?0x7d8893:edge
    part(color,Math.sin(t)*2.5*age,(2.3+i%4*.52-7*age)*age,(wood?.13:q.h*.58)+Math.cos(t)*2.35*age,size,size*.8,size*(wood?2:1),t+age*10,age*14)
   }
  }
 }
 const frame=new T.Matrix4()
 let personScale=false
 function part(c,x,y,z,w,h,d,rx=0,rz=0,base=root){
  if(count>=batch.instanceMatrix.count)return
  pose.position.set(x,y,z);pose.rotation.set(rx,0,rz);pose.scale.set(w,h,d);pose.updateMatrix()
  matrix.multiplyMatrices(base,pose.matrix)
  if(personScale)matrix.premultiply(frame)
  batch.setMatrixAt(count,matrix);batch.setColorAt(count++,color.set(c))
 }
 function clothes(o,bot,head){
  const style=o.kit?.style,tint=dye(o)
  if(!style)return
  const y=bot?1.9:1.84,w=bot?1:.65,d=bot?.81:.63
  const hat=(c,dy,h,size=1)=>part(c,0,y+dy,0,w*size,h,d*size,0,0,head)
  if(style==='legionary'){
   // Crown and transverse brow continue above the guides' built-in visors.
   hat(bronze,-.018,.225,1.11);hat(gold,-.085,.065,1.16);hat(iron,.1,.092,.86)
   part(bronze,0,y+.19,0,.14,.16,d*.64,0,0,head)
   part(tint,0,y+.31,.02,.17,.19,d*1.08,0,0,head)
   part(tint,0,y+.236,d*.51,.17,.19,.2,.36,0,head)
   for(const side of [-1,1]){
    part(bronze,side*w*.45,y-.224,-d*.28,.091,.26,.28,0,0,head)
    part(iron,side*.43,bot?.99:1.21,0,.28,.22,.48,0,side*-.24)
    part(gold,side*.43,bot?1.066:1.29,0,.295,.047,.497,0,side*-.24)
   }
   for(let n=0;n<3;n++)part(n===0?bronze:iron,0,(bot?.62:.8)+n*.125,bot?-.342:-.25,.592,.103,.079)
   part(tint,0,.806,bot?.393:.32,.67,.87,.104,-.196)
   part(gold,0,.41,bot?.48:.408,.68,.063,.113,-.196)
  }else if(style==='hunter'){
   // A broad trail hat, blaze ribbon and a blanket roll above a game bag.
   hat(leather,-.035,.062,1.48);hat(0x784022,.047,.196,1.09)
   hat(tint,.021,.08,1.11);hat(leather,.181,.115,.81)
   part(linen,w*.48,y+.19,0,.073,.357,.09,0,-.55,head)
   part(leather,0,bot?.81:1.03,bot?-.354:-.253,.125,.75,.056,0,-.79)
   part(gold,.135,bot?.937:1.16,bot?-.39:-.286,.127,.1,.04,0,-.79)
   const z=bot?.452:.35
   part(0x643b25,0,.848,z,.602,.522,.214)
   part(leather,0,.94,z+.1,.62,.232,.1)
   part(linen,0,1.174,z,.769,.194,.206)
   for(const side of [-1,1])part(0x613b27,.224*side,1.174,z,.079,.214,.222)
   part(gold,0,.865,z+.169,.094,.118,.032)
  }else if(style==='marine'){
   // Sealed flight helmet and twin light strips on the power pack.
   hat(ink,-.013,.25,1.18);hat(tint,.115,.202,1.06);hat(alloy,.242,.068,.71)
   const z=bot?.442:.302
   if(!bot){
    part(ink,0,1.61,-.267,.562,.31,.108,0,0,head)
    part(tint,0,1.574,.28,.617,.315,.158,0,0,head)
   }
   part(glow,0,y-.188,-z-.038,bot?.74:.51,.067,.061,0,0,head)
   part(alloy,0,y-(bot?.584:.345),-z,.371,.124,.105,0,0,head)
   part(ink,0,.902,z,.664,.649,.224)
   for(const s of [-1,1]){
    part(alloy,s*w*.54,y-.165,0,.142,.36,.446,0,0,head)
    part(tint,s*.465,bot?.998:1.206,0,.358,.272,.529)
    part(alloy,s*.465,bot?.92:1.128,0,.366,.068,.543)
    part(glow,s*.136,.924,z+.128,.063,.402,.05)
   }
   part(tint,0,bot?.794:.992,-z+.053,.636,.395,.134)
   part(glow,0,bot?.795:1,-z-.02,.143,.143,.046,0,Math.PI/4)
  }else if(style==='vietnam'){
   hat(olive,-.054,.087,1.2);hat(tint,.067,.214,1.1)
   hat(canvas,.207,.101,.891);hat(0x394737,.038,.077,1.129)
   part(linen,w*.39,y+.103,-d*.555,.087,.161,.044,0,-.21,head)
   const z=bot?.42:.313
   for(const s of [-1,1]){
    part(olive,s*.164,bot?.837:1.016,-z+.047,.093,.504,.095,0,s*-.226)
    part(canvas,s*.218,bot?.665:.827,-z,.192,.221,.123)
    part(olive,s*.218,bot?.722:.884,-z-.055,.2,.085,.044)
   }
   part(olive,0,.873,z,.579,.563,.234)
   part(canvas,0,1.046,z+.11,.595,.187,.119)
   part(ink,-.225,1.363,z+.068,.025,.604,.026,0,.09)
   part(0x344333,0,.789,z+.12,.441,.199,.045)
  }else if(style==='knight'){
   hat(iron,-.05,.26,1.1);hat(gold,-.17,.06,1.12)
   part(tint,0,y+.16,0,.12,.26,d*.82,0,0,head)
   for(const a of [-1,1])part(iron,a*.45,bot?1:1.2,0,.3,.25,.46)
   part(tint,0,.79,.38,.7,.84,.08,-.16);part(gold,0,.43,.45,.71,.06,.095,-.16);part(gold,0,.9,.427,.16,.16,.045,0,.785)
  }else if(style==='ranger'){
   hat(tint,-.04,.22,1.06);hat(tint,.116,.17,.78);hat(tint,.235,.13,.46)
   part(leather,0,.96,-.29,.13,.77,.055,0,-.71)
   part(tint,0,.87,.36,.69,.94,.095,-.22);part(leather,0,.87,.426,.11,1.01,.048,-.22,.54)
   part(gold,.19,1.21,-.33,.105,.11,.04)
   part(leather,.16,.929,.484,.208,.764,.16,0,-.285)
   for(const x of [.167,.253,.343]){
    part(linen,x,1.352,.485,.034,.268,.034,0,-.285)
    part(edge,x+.033,1.443,.485,.065,.134,.068,0,-.285)
   }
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
 function shield(o,base){
  // A separate left-hand socket lets the shield stay up through the swing.
  const up=o.shieldWall||o.fight?.move==='block'||o.hit?.blocked
  const w=up?1.008:.783,h=up?1.132:.955
  const face=(c,x,z,width,height,depth,rz=0)=>part(c,x,0,z,width,height,depth,0,rz,base)
  face(leather,0,-.085,.108,.304,.18)
  face(bronze,0,-.18,w,h,.11)
  face(dye(o)??0x297f99,0,-.241,w-.08,h-.087,.043)
  face(gold,0,-.266,.066,h-.11,.026)
  face(gold,0,-.266,w-.09,.066,.026)
  face(ink,0,-.299,.255,.255,.065,Math.PI/4)
  face(alloy,0,-.354,.193,.193,.112,Math.PI/4)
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
   const len=({pistol:.41,revolver:.56,smg:.63,shotgun:1.09,rifle:1.12,sniper:1.42,crossbow:.92,'pulse rifle':1.03,'service rifle':1.22})[n]
   add(ink,0,.08,-len*.27,.16,.17,len*.75)
   add(iron,0,.098,-len*.66,.113,.114,len*.44)
   add(gold,0,.1,-len*.87,.125,.125,.066)
   add(leather,0,-.07,0,.124,.26,.14,-.24)
   if(len>.7)add(leather,0,.058,.225,.13,.158,.3)
   if(n==='rifle'||n==='smg')add(ink,0,-.09,-.22,.12,.24,.16,.26)
   if(n==='sniper')add(iron,0,.23,-.21,.115,.126,.43)
   if(n==='pulse rifle'){
    const rifle=riflePoses.get(o)
    if(rifle){
     const cell=rifle.cell
     add(ink,-.16*cell*rifle.hand,-.09-.22*cell,-.18+.21*cell,.153,.245,.165)
     add(glow,-.16*cell*rifle.hand,-.172-.22*cell,-.18+.21*cell,.166,.057,.172)
     add(ink,0,.24,-.204,.125,.09,.23)
     add(glow,0,.25,-.092,.075,.045,.025)
     add(glow,0,.14,.237,.145,.054,.068)
     add(alloy,0,.04,.326,.163,.17,.103)
    }
    add(alloy,0,.101,-.438,.203,.209,.526)
    add(glow,0,.1,-.454,.224,.068,.447)
    add(ink,0,.086,-.788,.205,.231,.123)
    add(glow,0,.09,-.889,.144,.141,.083)
   }
   if(n==='revolver'&&riflePoses.has(o)){
    const {hand,load,kick,cell}=riflePoses.get(o)
    const drum=-.159*load*hand
    add(iron,drum,.083,-.139,.198,.186,.179,0,kick)
    add(gold,drum,.084,-.069,.181,.151,.045,0,kick)
    add(iron,0,.184,.028,.066,.093,.099,-.38-kick)
    add(leather,0,-.115,.014,.137,.169,.148,-.29)
    if(load>.28)add(gold,drum,.086,-.017+.098*cell,.053,.055,.137)
   }
   if(n==='service rifle'){
    const pose=riflePoses.get(o),drop=pose?.cell||0
    add(ink,-drop*.13*(pose?.hand||1),-.099-drop*.24,-.172+.1*drop,.107,.219,.155,.137+.2*drop)
    if(pose){
     add(olive,0,.087,.293,.154,.19,.172)
     add(iron,0,.154,-.211+pose.kick*.145,.204,.045,.08)
    }
    add(ink,0,.259,-.09,.093,.058,.321)
    for(const z of [-.203,.024])add(ink,0,.191,z,.085,.105,.056)
    add(olive,0,.079,-.568,.165,.195,.325)
   }
   if(n==='crossbow')for(const a of [-1,1])add(leather,a*.25,.11,-.55,.55,.082,.1)
   if(v>.66&&gun&&!riflePoses.has(o))add(0xffea72,0,.09,-len*.9-.09,.215,.215,.23,.6,.65)
  }else if(['bow','slingshot','hunting bow','recurve'].includes(n)){
   const len=n==='bow'?1:n==='slingshot'?.51:n==='recurve'?.92:1.23
   for(const a of [-1,1]){
    add(n==='recurve'?iron:leather,0,.27*a*len,0,.077,.63*len,.082,a*.49,-.123*a)
    add(edge,0,.25*a*len,.25*len,.024,.5*len,.023)
    if(n==='recurve'||n==='hunting bow'){
     add(n==='recurve'?gold:linen,.039*len,.596*a*len,.104*len,.079,.188*len,.085,-a*.66)
     add(edge,0,.524*a*len,.187*len,.018,.136*len,.021,-a*1.1)
    }
   }
   add(gold,0,.03,-.2,.035,.035,.69)
  }else{
   const length=({dagger:.38,axe:.83,sword:.88,hammer:.82,spear:1.48,javelin:1.32,staff:1.42,gladius:.629,machete:.696})[n]
   const blade=n==='dagger'||n==='sword'||n==='gladius'||n==='machete'
   add(leather,0,0,0,.085,length>1?1.45:.5,.09)
   if(blade){
    add(gold,0,.12,0,n==='gladius'?.248:.4,.075,.11);add(edge,0,length/2+.16,0,.138,length,.062)
    add(iron,0,length/2+.16,-.035,.038,length,.02)
    if(n==='gladius'){
     add(bronze,0,-.189,0,.131,.112,.131)
     add(edge,0,length+.163,0,.095,.095,.062,0,.785)
    }else if(n==='machete')add(edge,0,length-.028,-.069,.103,.331,.095,-.26)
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
  personScale=true
  frame.makeScale(bot?.91:.84,bot?.92:.89,bot?.91:.84).setPosition(x*(bot?.09:.16),y*(bot?.08:.11),z*(bot?.09:.16))
  const carry=shielded(o)
  const gear=(o.fight||o.hit||carry||riflePoses.has(o))&&sockets.get(o)
  if(gear)root.copy(gear.torso)
  else root.makeRotationY(-o.a).setPosition(x,y,z)
  if(o.kit?.style&&!o.atWork&&!o.onDuty&&!o.building)clothes(o,bot,gear?.hat)
  if(armed(o))weapon(o,bot,gear?.weapon)
  if(o.harvest?.elapsed)tool(o,bot)
  if(o.haul){
   const y=bot?1.15:1.02
   if(o.haul==='planks'){
    for(let i=0;i<4;i++)part(i%2?0xeaa456:0xfcc985,0,y-.16+i*.123,-.47,1.12,.104,.32)
    for(const x of [-.32,.32])part(0x6c4737,x,y+.024,-.47,.065,.51,.34)
   }else{
   part(0x7f4d35,0,y,-.42,.58,.56,.34)
   part(o.haul==='food'?0x86be64:o.haul==='iron'?0xe97839:o.haul==='stone'?0xb4c5ce:o.haul==='scrap'?0x91a4ad:0xd38c47,0,y+.07,-.48,.62,.4,.32)
   for(const x of [-.18,.18])part(linen,x,y,-.48,.066,.63,.36)
   part(bronze,0,y+.04,-.67,.13,.14,.05)
   }
  }
  if(carry){
   // Distant agents use the simplified pedestrian rig without hand sockets.
   if(!gear?.shield)joint.copy(root).multiply(matrix.makeTranslation(o.shieldWall?-.19:-.49,o.shieldWall?.964:.806,-.52))
   shield(o,gear?.shield??joint)
  }
  personScale=false
  if(spectating&&side)return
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
 return (s,p,hidden,particles=true,occluded)=>{
  count=0;spectating=!!(s.field?.battle&&hidden)
  camp=s.camp
  if(particles)chips(s)
  if(s.field||p.harvest||s.camp?.crew?.started){
   if(!hidden&&!p.armorUnit)person(p,false,true)
   if(s.operation&&s.players[1]&&!s.players[1].armorUnit)person(s.players[1],false,true)
   for(const [j,o] of s.bots.entries())if(!occluded?.has(o))person(o,true,false,p.teams?.[j])
   for(const o of s.people)if(!o.armorUnit&&!o.onFinch)if(o.harvest||o.haul||o.kit||o.tactic||o.hp!=null)person(o,false,false,p.teams?.find(t=>t.ids.includes(o.id)))
   for(const q of s.field?.shots||[]){
    const a=q.origin,b=q.end,u=q.age/q.time
    root.makeRotationY(-Math.atan2(b.x-a.x,a.z-b.z)).setPosition(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u)
    if(q.from==='player'&&riflePoses.has(p)){
     root.multiply(pose.matrix.makeRotationX(Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z))))
     if(p.kit.weapon!=='pulse rifle'){
      const six=p.kit.weapon==='revolver'
      part(six?0xffb456:0xffeda3,0,0,0,.047,.047,six?.34:.65)
      continue
     }
     part(0x4adeff,0,0,0,.098,.098,.87)
     part(0xeaffff,0,0,-.26,.122,.122,.33)
     continue
    }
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
