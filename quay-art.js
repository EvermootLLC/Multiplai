import * as T from './three.module.min.js'
import {floorAt} from './traversal.js?v=high1'

// A small chamfer catches the light without a texture or extra material.
// Share the same flat-shaded stamp across the two robots and the human rigs.
let stamp
export function blockShape(){
 if(stamp)return stamp
 const vertices=[],v=(sx,sy,sz,i)=>new T.Vector3(sx*(i===0?.5:.417),sy*(i===1?.5:.417),sz*(i===2?.5:.417))
 function face(a,b,c,d){
  if(b.clone().sub(a).cross(c.clone().sub(a)).dot(a)<0)[a,c]=[c,a]
  for(const point of d?[a,b,c,c,d,a]:[a,b,c])vertices.push(...point.toArray())
 }
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
  const point=i=>v(x,y,z,i)
  face(point(0),point(1),point(2))
  if(z===1)face(point(0),point(1),v(x,y,-1,1),v(x,y,-1,0))
  if(y===1)face(point(0),point(2),v(x,-1,z,2),v(x,-1,z,0))
  if(x===1)face(point(1),point(2),v(-1,y,z,2),v(-1,y,z,1))
 }
 for(const s of [-1,1]){
  face(v(s,1,1,0),v(s,1,-1,0),v(s,-1,-1,0),v(s,-1,1,0))
  face(v(1,s,1,1),v(1,s,-1,1),v(-1,s,-1,1),v(-1,s,1,1))
  face(v(1,1,s,2),v(1,-1,s,2),v(-1,-1,s,2),v(-1,1,s,2))
 }
 stamp=new T.BufferGeometry()
 stamp.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 stamp.computeVertexNormals()
 return stamp
}

// All animated parts belong to one directly pickable mesh per guide.
import {armed,dye} from './field-view.js?v=orders1'
export function guides(group,shadow,nameplate,plan){
 const navy=0x153548,steel=0x47606a,glass=0x092335,foam=0xfff6d9,gold=0xffbf42
 const material=new T.MeshLambertMaterial()
 return [false,true].map(bolt=>{
  const shell=bolt?0xff8625:0x19bcb3,trim=bolt?0xd75120:0x127682,light=bolt?0xffed89:0x88fff2
  const g=group(),shade=shadow(g,.61,.4)
  const mesh=new T.InstancedMesh(blockShape(),material,96)
  mesh.castShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.5)
  mesh.name=bolt?'Bolt':'Pip'
  g.add(mesh)
  nameplate(g,mesh.name,2.33)
  const parts=[],body=new T.Object3D(),head=new T.Object3D(),eyes=new T.Object3D()
  body.add(head);head.add(eyes)
  function part(parent,color,x,y,z,w,h,d,roll=0){
   const m=new T.Matrix4().makeRotationZ(roll)
   m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
   mesh.setColorAt(parts.length,new T.Color(color))
   parts.push({parent,m,color})
  }
  const limbs=[]
  for(const side of [-1,1]){
   const foot=new T.Object3D(),arm=new T.Object3D()
   foot.position.set(side*.206,.44,0)
   arm.position.set(side*.464,.99,0)
   body.add(arm)
   limbs.push({foot,arm,side})
   part(foot,steel,0,-.17,0,.17,.36,.24)
   part(foot,navy,0,-.335,-.04,.285,.21,.43)
   part(foot,trim,0,-.4,-.04,.29,.078,.44)
   part(foot,foam,0,-.31,-.245,.17,.046,.031)
   part(arm,navy,0,-.22,0,.165,.5,.21)
   part(arm,shell,0,-.05,0,.226,.25,.34)
   part(arm,foam,0,-.265,0,.2,.16,.28)
   part(arm,steel,0,-.42,-.015,.2,.16,.24)
   part(arm,trim,side*.114,-.05,0,.035,.176,.218)
   part(arm,gold,side*.139,-.05,0,.022,.083,.093,.785)
   for(const v of [-1,1])part(arm,navy,0,-.505,v*.084,.158,.111,.075)
   part(head,navy,side*.576,0,0,.058,.204,.214)
   part(head,light,side*.609,0,0,.018,.11,.119)
   part(head,trim,side*.433,.214,-.322,.071,.091,.125)
   part(foot,trim,0,-.231,-.118,.245,.069,.16)
   part(head,trim,side*.49,0,0,.138,.32,.34)
   part(head,shell,side*.55,0,0,.074,.23,.25)
   part(eyes,light,side*.171,0,0,bolt?.152:.118,bolt?.11:.183,.032)
   if(!bolt)part(head,0xff937d,side*.293,-.076,-.407,.093,.038,.027)
  }
  part(body,navy,0,.44,0,.55,.2,.4)
  part(body,trim,0,.72,0,.69,.57,.5)
  part(body,shell,0,.804,0,.73,.51,.53)
  part(body,foam,0,.815,-.256,.46,.31,.067)
  part(body,navy,0,.82,-.295,.248,.205,.035)
  if(bolt){
   part(body,gold,.026,.86,-.32,.065,.116,.03,-.61)
   part(body,gold,-.024,.78,-.32,.065,.113,.03,-.61)
   part(body,gold,0,.82,-.32,.12,.047,.03)
  }else part(body,shell,0,.82,-.323,.115,.115,.035,.7854)
  part(body,navy,0,.748,.299,.46,.42,.15)
  for(let i=0;i<3;i++)part(body,light,0,.635+i*.099,.377,.28,.038,.027)
  const scarf=bolt?0x2689ad:0xff643c
  part(body,scarf,0,1.07,0,.791,.136,.634)
  part(body,scarf,.232,.945,-.321,.158,.299,.063,-.33)
  part(body,gold,.194,.865,-.36,.16,.038,.02,-.33)
  part(body,steel,0,1.086,0,.354,.184,.33)
  head.position.set(0,1.447,0)
  part(head,foam,0,0,0,.976,.644,.735)
  part(head,navy,0,0,-.353,.88,.53,.084)
  part(head,glass,0,0,-.393,.795,.433,.024)
  eyes.position.set(0,.047,-.409)
  part(head,light,0,-.12,-.412,.115,.038,.026)
  if(bolt){
   part(head,trim,0,.281,0,1.047,.112,.81)
   part(head,shell,0,.349,-.038,1.075,.094,.89)
   part(head,gold,0,.405,0,.87,.163,.67)
   part(head,foam,0,.429,0,.127,.149,.677)
  }else{
   part(head,trim,0,.288,0,1.012,.127,.79)
   part(head,shell,0,.338,-.1,.842,.104,.841)
   part(head,shell,0,.309,0,.584,.094,.42)
   part(head,steel,0,.399,0,.062,.171,.068)
   part(head,0x50cf85,-.087,.485,0,.226,.083,.137,-.44)
   part(head,0xade658,.082,.501,0,.214,.094,.146,.61)
   for(const side of [-1,1])part(head,light,side*.067,-.1,-.413,.036,.05,.023)
  }
  const matrix=new T.Matrix4()
  mesh.count=parts.length
  g.userData.animate=(b,now,working)=>{
   const lift=b.traverse?Math.sin(Math.PI*b.traverse.t):b.air?.72:0
   const time=now+(bolt?1037:0),stride=b.walking&&!b.fall?Math.sin(now*.014)*.55:0
   const idle=b.fall||b.air||b.walking||working?0:Math.sin(time*.0028)
   shade.visible=!b.fall
   shade.position.y=.04+floorAt(plan,b.x,b.z,b.y||0)-(b.y||0)
   body.position.y=idle*.016+Math.abs(stride)*.04
   head.rotation.set(working?-.15:0,0,idle*(bolt?.025:.061))
   eyes.scale.y=b.fall||time%3640<112?.13:1
   for(const {foot,arm,side} of limbs){
    arm.rotation.x=side===1&&armed(b)?1.54:working?1.05+side*.64*Math.sin(now*.011):lift*(b.traverse?.kind==='climb'?2.55:1.28)+side*stride
    foot.rotation.x=-side*stride-.82*lift
    foot.updateMatrixWorld()
   }
   body.updateMatrixWorld()
   for(let i=0;i<parts.length;i++){
    const {parent,m}=parts[i]
    if(parts[i].color===shell&&g.userData.dye!==dye(b)){
     mesh.setColorAt(i,new T.Color(dye(b)??shell));mesh.instanceColor.needsUpdate=true
    }
    mesh.setMatrixAt(i,matrix.multiplyMatrices(parent.matrixWorld,m))
   }
   g.userData.dye=dye(b)
  mesh.instanceMatrix.needsUpdate=true
  }
  return g
 })
}
