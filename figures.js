import * as T from './three.module.min.js'
import {ground} from './chassis.js?v=grip1'
import {bones,anchor,spine} from './people.js?v=grip1'

const shirts=[0x137f82,0xe86345,0x587acf,0xeca62d,0x943f66,0x36966a,0x66549a,0xebdfbf,0x336582]
const faces=[0xbf754c,0x80452f,0xedb787,0xd58d61],ink=0x152d41
const vec=(...args)=>new T.Vector3(...args)
const axis=vec(0,1,0)
function pose(p){
 const f=p.fall,w=f?.blend||0,a=f?.a??p.a
 const hip=vec(p.x,(p.y??ground(p.x,p.z))+.68,p.z),up=axis.clone()
 if(f){
  hip.lerp(vec(...f.points[0]),w)
  up.lerp(vec(...f.points[1]).sub(vec(...f.points[0])).normalize(),w).normalize()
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
export function figures(scene){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),640)
 mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 const matrix=new T.Matrix4(),color=new T.Color(),scale=vec(),q=new T.Quaternion()
 let count=0
 function box(pos,rotation,tint,x,y,z){
  matrix.compose(pos,rotation,scale.set(x,y,z))
  mesh.setMatrixAt(count,matrix);mesh.setColorAt(count++,color.set(tint))
 }
 const tracks=new Map()
 function person(p,id,time,key){
  const {hip,up,right,back,w}=pose(p)
  const f=p.fall,shirt=shirts[id],face=faces[id%4]
  const rotation=new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(right,up,back))
  const at=(x,y,z)=>hip.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(back,z)
  box(at(0,.33,0),rotation,shirt,.65,.71,.42)
  box(at(0,spine,0),rotation,face,.51,.52,.5)
  box(at(0,1.15,.02),rotation,id%3===2?0x412e26:0x573629,.55,.16,.54)
  const item=!f&&(p.held||p.resident?.held)
  if(item){
   const part=(x,y,z,c,w,h,d)=>box(at(x,.36+y,z-.56),rotation,c,w,h,d)
   if(item.startsWith('crate')){
    part(0,0,0,0x92582d,.74,.32,.49)
    for(const y of [-.09,.08])part(0,y,0,0xe5ab61,.77,.09,.51)
    for(const x of [-.22,0,.22])part(x,.19,0,[0xdf3e31,0x97c741,0xff9826][+item[5]],.18,.17,.26)
   }else if(item==='flour') {
    part(0,.1,0,0xffebbc,.48,.52,.35);part(0,.14,0,0x4788a2,.5,.14,.37)
   }else{
    part(0,0,0,0x805434,.71,.06,.49)
    part(0,.1,0,item==='loaf'?0xc87b32:0xffe4aa,.46,.17,.32)
    if(item==='drink'||item==='tray')part(.26,.16,0,0x49b4bf,.16,.28,.18)
    if(item==='tray')part(0,.22,0,0x61b352,.28,.06,.24)
   }
  }
  if(!item&&p.resident?.food&&!p.building&&!p.fall){
   box(at(.48,.04,-.19),rotation,0xeab772,.3,.34,.26)
   box(at(.48,.23,-.19),rotation,0x75ad65,.21,.09,.17)
  }
  if(p.resident?.phase==='working'){
   box(at(0,.26,-.22),rotation,0xb76a36,.51,.53,.07)
   box(at(0,1.24,0),rotation,0x168d89,.64,.18,.61)
   box(at(0,1.18,-.18),rotation,0x12605e,.67,.07,.55)
  }else if(p.building){
   box(at(0,1.26,0),rotation,0xffcd43,.63,.21,.61)
   box(at(0,1.19,-.05),rotation,0xffcd43,.74,.07,.79)
  }else if(!id){
   box(at(0,1.27,0),rotation,0xffb44a,.7,.21,.68)
   box(at(0,1.19,0),rotation,0xffb44a,.94,.08,.96)
   box(at(0,.33,.26),rotation,0x8f4a32,.47,.6,.19)
  }
  for(const side of [-1,1])box(at(side*.105,.97,-.26),rotation,ink,.045,.06,.03)
  // Advance the gait by distance travelled. A blocked character stops stepping.
  let track=tracks.get(key)
  if(!track||time-track.time>250||f){
   track={time,x:p.x,z:p.z,phase:id,speed:0,forward:1,side:0}
   tracks.set(key,track)
  }
  const dt=Math.max(.001,(time-track.time)*.001)
  const dx=p.x-track.x,dz=p.z-track.z,d=Math.hypot(dx,dz)
  const speed=id?Math.min(3,d/dt):Math.hypot(p.vx||0,p.vz||0)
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
   const holding=arm&&!f&&!climb&&(p.grip||item)
   if(holding||arm&&climb&&climb.t<.77){
    const grip=p.grip,side=Math.sign(width)
    const handle=grip?vec(Math.cos(grip.a),0,-Math.sin(grip.a)):right
    if(handle.dot(right)<0)handle.negate()
    const goal=holding?(grip?vec(grip.x,grip.y,grip.z).addScaledVector(handle,side*grip.width):at(side*(item.startsWith('crate')?.38:.3),.36,-.51)):vec(climb.x+climb.nx*(climb.gap+.035),climb.top+.05,climb.z+climb.nz*(climb.gap+.035)).addScaledVector(right,width)
    const delta=goal.sub(from),length=Math.max(.03,Math.min(l+m-.0001,delta.length()))
    if(delta.lengthSq()<1e-8)delta.copy(back).negate()
    const along=(length*length+l*l-m*m)/(2*length)
    const normal=delta.normalize()
    const elbow=vec(0,-1,0).addScaledVector(right,Math.sign(width)*.3).projectOnPlane(normal).normalize()
    const upper=normal.clone().multiplyScalar(along).addScaledVector(elbow,Math.sqrt(Math.max(0,l*l-along*along)))
    reach=[upper.clone().normalize(),normal.multiplyScalar(length).sub(upper).normalize()]
   }
   for(let k=0;k<2;k++){
    const angle=arm&&item?(k?-1.88:-.44):bend+(k?Math.abs(stride)*(arm?-.8:1):0)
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
    if(holding)dir.copy(reach[k])
    const length=k?m:l
    box(from.clone().addScaledVector(dir,length/2),q.setFromUnitVectors(axis,dir),
     arm?(k?face:shirt):ink,diam,length+.018,diam+.04)
    from.addScaledVector(dir,length)
    if(holding&&k)box(from,rotation,face,.185,.18,.18)
   }
  })
 }
 return (s,time,hidden)=>{
  count=0
  for(const p of s.people)if(!(p.ride>=0)&&p.resident?.phase!=="home")person(p,p.id+1,time,10+p.id)
  s.players.forEach((p,i)=>{if(p&&i!==hidden&&p.car<0&&p.ride<0)person(p,0,time,i)})
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}
