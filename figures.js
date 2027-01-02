import {swing as toolSwing} from './gather.js?v=ops11'
import {dye,armed} from './field-view.js?v=ops11'
import {fightRig,twoBone} from './brawl-rig.js?v=ops11'
import * as T from './three.module.min.js'
import {ground} from './chassis.js?v=ops10'
import {bones,anchor,spine} from './people.js?v=ops11'
import {blockShape} from './quay-art.js?v=ops11'

const shirts=[0x137f82,0xe86345,0x587acf,0xeca62d,0x943f66,0x36966a,0x66549a,0xebdfbf,0x336582]
const faces=[0xbf754c,0x80452f,0xedb787,0xd58d61],ink=0x152d41
const haircuts=[0x59332a,0x302228,0x974627,0x33242a,0xd9b98a,0x252337,0x8d6042,0x382929,0x564039]
const linings=[0xffc353,0xffda91,0xf7ece3,0x38657a,0xfba29a,0xf6b64c,0xe5daac,0x379686,0x76d6c8]
const vec=(...args)=>new T.Vector3(...args)
const axis=vec(0,1,0)
function pose(p){
 const f=p.fall,w=f?.blend||0,a=f?.a??p.a
 const hip=vec(p.x,(p.y??ground(p.x,p.z))+.68,p.z),up=axis.clone()
 if(f){
  hip.lerp(vec(...f.points[0]),w)
  up.lerp(vec(...f.points[1]).sub(vec(...f.points[0])).normalize(),w).normalize()
 }
 if(p.jobLean&&!f){
  const a=p.a,l=p.jobLean
  up.set(Math.sin(a)*Math.sin(l),Math.cos(l),-Math.cos(a)*Math.sin(l))
 }
 if(p.traverse){
  const lean=Math.sin(Math.PI*p.traverse.t)*(p.traverse.kind==='vault'?.66:.27)
  up.set(Math.sin(a)*Math.sin(lean),Math.cos(lean),-Math.cos(a)*Math.sin(lean))
 }
 const right=vec(Math.cos(a),0,Math.sin(a))
 const back=right.clone().cross(up).normalize()
 right.crossVectors(up,back)
 return {hip,up,right,back,w}
}
export function robotFall(g,b){
 const {hip,up,right,back}=pose(b)
 g.position.copy(hip).addScaledVector(up,-.68)
 g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,back))
}
// Draw all walkers and players in a single batch, including articulated falls.
export function figures(scene,camera=null){
 const frustum=new T.Frustum(),bounds=new T.Sphere(new T.Vector3(),2.25)
 const farRotation=new T.Quaternion(),center=vec()
 const mesh=new T.InstancedMesh(blockShape(),new T.MeshLambertMaterial(),camera?3072:1024)
 mesh.castShadow=true
 mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const matrix=new T.Matrix4(),color=new T.Color(),scale=vec(),q=new T.Quaternion()
 let count=0,crowded=false
 function box(pos,rotation,tint,x,y,z){
  matrix.compose(pos,rotation,scale.set(x,y,z))
  mesh.setMatrixAt(count,matrix.premultiply(frame));mesh.setColorAt(count++,color.set(tint))
 }
 const tracks=new Map()
 const frame=new T.Matrix4(),contact=new T.Matrix4()
 function person(p,id,time,key){
  // Scale each rig around its own feet, including the distant silhouette.
  // Grip and ledge goals come from the unscaled world.
  const y0=p.y??ground(p.x,p.z)
  frame.makeScale(.84,.89,.84).setPosition(p.x*.16,y0*.11,p.z*.16)
  if(camera&&id){
   bounds.center.set(p.x,(p.y??ground(p.x,p.z))+.9,p.z)
   const d2=camera.position.distanceToSquared(bounds.center)
   if(d2>200*200||d2>4*4&&!frustum.intersectsSphere(bounds))return
   // Distant pedestrians retain stride and clothing colours without solving
   // the fingers, face and limb joints that are smaller than one pixel.
   if((d2>50*50||crowded&&d2>18*18&&!p.fight&&!p.hit)&&!p.fall&&!p.traverse&&!p.grip){
    const y=bounds.center.y-.9,a=p.a,cos=Math.cos(a),sin=Math.sin(a)
    const swing=p.walking?.19*Math.sin(time*.009+id):0
    farRotation.setFromAxisAngle(axis,-a)
    box(center.set(p.x,y+1,p.z),farRotation,(dye(p)??shirts[id%shirts.length]),.77,.72,.43)
    box(center.set(p.x,y+1.6,p.z),farRotation,faces[id%4],.53,.52,.52)
    box(center.set(p.x,y+1.84,p.z),farRotation,haircuts[id%haircuts.length],.56,.16,.55)
    if(d2<55*55){
     const trim=linings[id%linings.length]
     box(center.set(p.x,y+1.32,p.z),farRotation,trim,.8,.085,.46)
     for(const side of [-1,1]){
      const x=p.x+side*(.47*cos-swing*sin),z=p.z+side*(.47*sin+swing*cos)
      box(center.set(x,y+1.05,z),farRotation,(dye(p)??shirts[id%shirts.length]),.19,.53,.22)
      box(center.set(x,y+.72,z),farRotation,faces[id%4],.18,.19,.2)
      box(center.set(p.x+side*.11*cos+.26*sin,y+1.62,p.z+side*.11*sin-.26*cos),farRotation,ink,.06,.075,.03)
     }
    }
    for(const side of [-1,1])box(center.set(p.x+side*(.16*cos+swing*sin),y+.35,p.z+side*(.16*sin-swing*cos)),farRotation,ink,.25,.71,.32)
    return
   }
  }
  if(p.resident?.phase==='working'&&!p.walking&&!p.fall&&!p.grip&&!p.atWork){
   const lean=.12+.08*Math.sin(time*.009+id)
   p={...p,atWork:true,jobLean:lean}
  }
  const {hip,up,right,back,w}=pose(p)
  const combat=fightRig(p,false,time),tool=toolSwing(p)
  if(combat){
   combat.world.extractBasis(right,up,back)
   hip.set(0,.68,0).applyMatrix4(combat.world)
  }
  const f=p.fall,shirt=(dye(p)??shirts[id%shirts.length]),face=faces[id%4]
  const rotation=new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(right,up,back))
  const at=(x,y,z)=>hip.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(back,z)
  const hair=haircuts[id%haircuts.length],trim=linings[id%linings.length]
  const uniform=p.onDuty||p.resident?.phase==='working'
  const head=combat&&combat.world.clone().multiply(combat.head)
  const look=head&&new T.Quaternion().setFromRotationMatrix(head)
  const part=(tint,x,y,z,w,h,d)=>head&&y>.76
   ?box(vec(x,y+.68,z).applyMatrix4(head),look,tint,w,h,d)
   :box(at(x,y,z),rotation,tint,w,h,d)
  part(shirt,0,.345,0,.63,.66,.416)
  part(ink,0,.033,0,.594,.122,.417)
  part(trim,0,.314,-.211,.039,.48,.019)
  part(trim,0,.644,0,.607,.13,.476)
  part(face,0,spine,0,.52,.5,.508)
  part(hair,0,1.135,.017,.562,.172,.558)
  part(hair,0,.986,.221,.534,.264,.106)
  const blink=combat?.flinch>.4||(time+id*709)%4770<116
  for(const side of [-1,1]){
   part(face,side*.262,.902,.013,.065,.111,.101)
   part(ink,side*.109,.961,-.258,.052,blink?.018:.079,.03)
   part(hair,side*.116,1.037,-.259,.096,.024,.023)
  }
  for(const k of [-1,1]){
   part(0xd98565,k*.164,.886,-.257,.08,.029,.022)
   part(hair,k*.246,1.042,.026,.067,.154,.326)
   part(0x573b30,k*.283,.055,0,.085,.127,.445)
  }
  part(0xeeb753,0,.044,-.218,.133,.087,.029)
  part(0x884d40,0,.824,-.257,.105,.022,.019)
  if(!p.grip&&p.resident?.food&&!p.building&&!p.fall){
   box(at(.48,.04,-.19),rotation,0xeab772,.3,.34,.26)
   box(at(.48,.23,-.19),rotation,0x75ad65,.21,.09,.17)
  }
  if(uniform){
   part(0xac6038,0,.26,-.226,.51,.53,.07)
   part(0xe39352,0,.174,-.265,.298,.165,.033)
   part(0x693c29,0,.233,0,.642,.064,.444)
   for(const side of [-1,1])part(0x69412c,side*.184,.56,0,.08,.249,.464)
   part(0x148d8a,0,1.238,0,.635,.174,.605)
   part(0x155466,0,1.175,-.145,.66,.077,.55)
   part(0xfde3a7,0,1.252,-.298,.192,.103,.03)
  }else if(p.building){
   part(0xffcd43,0,1.26,0,.63,.21,.61)
   part(0xf4a126,0,1.19,-.05,.74,.07,.79)
   part(0xffe99e,0,1.33,0,.12,.13,.622)
   for(const side of [-1,1])part(0xffce55,side*.203,.37,0,.093,.565,.433)
  }else if(p.kit?.style){
   part(trim,0,.04,0,.62,.084,.44)
  }else if(!id){
   // A sun hat and a rolled bedroll give the player a clear rear silhouette.
   part(0xffbc48,0,1.275,0,.668,.208,.645)
   part(0x91422b,0,1.248,0,.709,.081,.688)
   part(0xffce65,0,1.18,-.025,.927,.075,.902)
   part(0xf1ad37,0,1.368,0,.539,.065,.511)
   part(0xde4223,0,.661,0,.732,.129,.557)
   part(0xe94926,-.297,.531,.279,.125,.334,.087)
   part(0xffb738,-.297,.423,.326,.126,.048,.023)
   part(0xd84626,.32,1.319,.285,.131,.16,.088)
   part(0x379a82,.37,1.42,.277,.068,.182,.057)
   part(0x28788a,.293,.262,.304,.129,.28,.167)
   part(0xeeb855,.293,.419,.304,.088,.055,.126)
   part(0x70412d,0,.331,.282,.489,.552,.223)
   part(0xcd7643,0,.29,.37,.404,.25,.104)
   part(0x9a4d31,0,.417,.404,.454,.141,.069)
   part(0xffcc71,0,.345,.442,.078,.102,.037)
   part(0xaee2c7,0,.611,.339,.62,.165,.17)
   for(const side of [-1,1]){
    part(0x693825,side*.184,.608,.344,.058,.181,.185)
    part(0x743b2c,side*.217,.411,0,.072,.471,.46)
   }
  }else{
   if(id%3===0){
    part(hair,0,1.26,.123,.37,.223,.366)
    part(trim,0,1.213,.131,.396,.062,.38)
   }else if(id%3===1){
    part(hair,-.085,1.22,-.016,.412,.135,.529)
    part(hair,-.172,1.082,-.205,.185,.153,.138)
   }else{
    part(trim,0,1.219,0,.622,.175,.604)
    part(shirt,0,1.15,0,.64,.095,.612)
   }
   part(trim,-.145,.438,-.216,.156,.115,.031)
  }
  // Advance the gait by distance travelled. A blocked character stops stepping.
  let track=tracks.get(key)
  if(!track||time-track.time>250||f){
   track={time,x:p.x,z:p.z,phase:id,speed:0,forward:1,side:0}
   tracks.set(key,track)
  }
  const dt=Math.max(.001,(time-track.time)*.001)
  const dx=p.x-track.x,dz=p.z-track.z,d=Math.hypot(dx,dz)
  const speed=id||p.walking&&!p.vx&&!p.vz?Math.min(3,d/dt):Math.hypot(p.vx||0,p.vz||0)
  const blend=1-Math.exp(-dt*18)
  track.speed+=((p.walking?speed:0)-track.speed)*blend
  if(d>.0001&&d<1.5&&!f){
   track.phase+=d*Math.PI*2/(1.6+Math.min(1,track.speed/8)*1.65)
   track.forward=(dx*Math.sin(p.a)-dz*Math.cos(p.a))/d
   track.side=(dx*Math.cos(p.a)+dz*Math.sin(p.a))/d
  }
  track.time=time;track.x=p.x;track.z=p.z
  const amplitude=Math.min(.77,track.speed*.16,.28+track.speed*.06)
  const stride=Math.sin(track.phase)*amplitude
  bones.forEach(([width,h,l,m],i)=>{
   const arm=i%2===1,diam=arm?.175:.24
   const from=at(width,h,0),swing=stride*Math.sign(width)*(arm?-1:1)
   const bend=arm&&p.atWork?1+.55*Math.sin(time*.011+width*4):swing*(arm?1:track.forward)
   const climb=p.traverse
   let reach
   const holding=arm&&!f&&!climb&&p.grip
   if(tool&&arm&&width>0){
    const goal=at(tool.x,tool.y-.68,tool.z)
    reach=twoBone(from,goal,l,m,vec(0,-1,0).addScaledVector(right,.46))
   }else if(holding||arm&&climb&&climb.t<.77){
    const grip=p.grip,side=Math.sign(width)
    const handle=grip?vec(Math.cos(grip.a),0,-Math.sin(grip.a)):right
    if(handle.dot(right)<0)handle.negate()
    const goal=holding?vec(grip.x,grip.y,grip.z).addScaledVector(handle,side*grip.width):vec(climb.x+climb.nx*(climb.gap+.035),climb.top+.05,climb.z+climb.nz*(climb.gap+.035)).addScaledVector(right,width)
    goal.applyMatrix4(contact.copy(frame).invert())
    reach=twoBone(from,goal,l,m,vec(0,-1,0).addScaledVector(right,Math.sign(width)*.3))
   }else if(arm&&p.haul&&!f){
    const lift=p.atWork?.1*Math.sin(time*.013):0
    reach=twoBone(from,at(Math.sign(width)*.32,.28+lift,-.48),l,m,vec(0,-1,0).addScaledVector(right,Math.sign(width)*.42))
   }
   for(let k=0;k<2;k++){
    const angle=bend+(k?Math.abs(stride)*(arm?-.8:1):0)
    const dir=back.clone().multiplyScalar(Math.sin(angle)).addScaledVector(axis,-Math.cos(angle))
    if(!arm)dir.addScaledVector(right,-swing*track.side).normalize()
    if(p.air||climb){
     const lift=climb?Math.sin(Math.PI*climb.t):.72
     const flex=arm?(k?-.96:-.42):k?1.14:-1.12
     const swing=flex*lift+(arm?-.4:.32)*Math.sign(width)
     dir.copy(back).multiplyScalar(Math.sin(swing)).addScaledVector(up,-Math.cos(swing)).normalize()
     if(reach&&climb)dir.lerp(reach[k],Math.min(1,climb.t*6,(.77-climb.t)*6)).normalize()
    }
    if(f){
     const j=2+i*2+k,start=k?f.points[j-1]:anchor(f.points,f.a,i)
     dir.lerp(vec(...f.points[j]).sub(vec(...start)).normalize(),w).normalize()
    }
    if(combat)dir.copy(k?combat.joints[i].lower:combat.joints[i].upper).transformDirection(combat.root)
    else if(holding||reach&&(tool||p.haul))dir.copy(reach[k])
    else if(arm&&width>0&&armed(p))dir.copy(back).multiplyScalar(k?-1:-.73).addScaledVector(up,k?.28:-.68).addScaledVector(right,.21).normalize()
    const length=k?m:l
    box(from.clone().addScaledVector(dir,length/2),q.setFromUnitVectors(axis,dir),
     arm?(k?face:shirt):ink,diam,length+.018,diam+.04)
    from.addScaledVector(dir,length)
    if(arm&&k){
     if(combat){
      box(from,rotation,face,.212,.218,.232)
      box(from.clone().addScaledVector(dir,-.105),q,trim,.208,.069,.222)
     }else box(from,rotation,face,.174,.144,.18)
    }
    if(arm&&!k)box(from,rotation,trim,.187,.063,.223)
    if(!arm&&k){
     const shoe=combat?q.setFromEuler(new T.Euler(combat.joints[i].boot,-p.a,0,'YXZ')):rotation
     const sole=combat?axis.clone().applyQuaternion(shoe):up
     const boot=combat?vec(0,.082,-.041).applyQuaternion(shoe).add(from):from.clone().addScaledVector(dir,-.082).addScaledVector(back,-.041)
     box(boot,shoe,0x593c32,.258,.16,.36)
     box(boot.addScaledVector(sole,-.056),shoe,ink,.266,.054,.366)
    }
   }
  })
 }
 return (s,time,hidden)=>{
  count=0
  if(camera){
   let near=0
   for(const p of s.people)if(!p.armorUnit&&!p.onTransit&&!p.onFinch&&!p.resident?.inside&&!(p.ride>=0)&&p.resident?.phase!=='home'&&
    (p.x-camera.position.x)**2+(p.z-camera.position.z)**2<24*24)near++
   crowded=near>12
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  }
  for(const p of s.people)if(!p.armorUnit&&!p.onTransit&&!p.onFinch&&!p.resident?.inside&&!(p.ride>=0)&&p.resident?.phase!=="home")person(p,p.id+1,time,10+p.id)
  s.players.forEach((p,i)=>{if(p&&!p.armorUnit&&!p.transit?.aboard&&!p.onFinch&&i!==hidden&&p.car<0&&p.ride<0)person(p,0,time,i)})
  mesh.count=count
  if(count)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true
  }
 }
}
