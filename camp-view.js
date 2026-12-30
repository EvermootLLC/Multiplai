import * as T from './three.module.min.js'
import {terrain,landscapeField} from './terrain.js?v=high1'

const oak=0x995229,honey=0xcd8043,sawn=0xf2b869,bark=0x62361f
const steel=0x526071,ink=0x2a3543,brass=0xfabb4c,linen=0xffedca,teal=0x238a84
const sides=[-1,1]
export function campView(scene){
 const cube=new T.BoxGeometry()
 function batch(material,limit){
  const mesh=new T.InstancedMesh(cube,material,limit)
  mesh.count=0;mesh.frustumCulled=false
  scene.add(mesh)
  return mesh
 }
 const models=batch(new T.MeshLambertMaterial(),4608),coals=batch(new T.MeshBasicMaterial(),900)
 models.receiveShadow=true
 coals.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const root=new T.Matrix4(),matrix=new T.Matrix4(),pose=new T.Object3D(),color=new T.Color()
 const fires=[]
 let mesh
 function add(c,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  if(mesh.count>=mesh.instanceMatrix.count)return
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz);pose.updateMatrix()
  mesh.setMatrixAt(mesh.count,matrix.multiplyMatrices(root,pose.matrix))
  mesh.setColorAt(mesh.count++,color.set(c))
 }
 function mount(o){
  // Ground the whole item in its local slope plane, including rotated
  // sections. Tall posts and short feet extend into the grass at the seam.
  const {x,z}=o,a=(o.turn||0)*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
  const sample=(u,v)=>terrain(x+u*c-v*s,z+u*s+v*c)
  const u=(sample(.5,0)-sample(-.5,0)),v=(sample(0,.5)-sample(0,-.5))
  // Preserve the horizontal collision footprint and vertical posts even
  // on hillsides. The local X/Z axes climb with the ground.
  root.set(c,0,-s,x,u,1,v,terrain(x,z),s,0,c,z,0,0,0,1)
 }
 function fire(o){
  add(0x453127,0,.045,0,.9,.19,.9)
  for(let i=0;i<10;i++){
   const a=i*.2*Math.PI
   add([0x86796e,0x756656,0xb7ad99][i%3],.528*Math.sin(a),.108,.528*Math.cos(a),.338,.27+(i%3)*.033,.285,0,a)
  }
  for(const s of sides)add(bark,0,.22+s*.065,0,1,.156,.17,.1*s,s*.57)
  if(o.lit)fires.push({id:o.id,matrix:root.clone()})
 }
 function bag(){
  add(0x244049,0,.032,0,1.03,.146,1.99)
  add(linen,0,.13,-.705,.76,.16,.39)
  for(let i=0;i<6;i++)add(i===0?0x66c9ab:teal,0,.122,-.364+i*.231,.927,i===0?.16:.13,.222)
  for(const s of sides)add(0x1c686a,s*.477,.115,.12,.072,.195,1.66)
  add(0xffb044,.384,.21,-.41,.063,.048,.109)
  add(sawn,0,.199,.854,.86,.19,.196)
  for(const s of sides)add(bark,s*.276,.201,.854,.063,.217,.204)
 }
 function chest(o){
  add(bark,0,.348,0,1.5,.77,.85)
  for(let i=0;i<3;i++)add(i===1?oak:honey,0,.178+i*.181,0,1.51,.161,.854)
  add(honey,0,.762,0,1.5,.123,.85)
  add(0xd58a45,0,.884,0,1.5,.124,.649)
  for(const s of sides){
   add(ink,s*.507,.445,0,.121,.809,.872)
   add(steel,s*.507,.88,0,.122,.186,.672)
   add(ink,0,.679,s*.432,.233,.236,.049)
   add(brass,0,.69,s*.462,.147,.163,.034)
   add(bark,0,.683,s*.485,.056,.068,.017)
   if(Object.values(o.store).some(Boolean))add(0x8affcd,0,.329,s*.441,.25,.067,.028)
  }
 }
 function stock(o){
  const a=o.store
  for(const s of sides)for(const n of sides)add(bark,s*1.103,.4,n*.651,.139,1.06,.147)
  for(let i=0;i<5;i++)add(i%2?oak:honey,0,.118,-.535+i*.268,2.38,.139,.248)
  for(const s of sides)for(const y of [.284,.571])add(oak,s*1.124,y,0,.107,.21,1.38)
  for(const s of sides)add(sawn,0,.267,s*.685,2.28,.201,.082)
  // Separate lanes for lumber, building supplies and provisions. The
  // silhouette reflects actual contents rather than a full stack on day one.
  for(let i=0;i<Math.min(6,a.wood);i++){
   const x=-.799+i%2*.272,y=.325+Math.floor(i/2)*.264
   add(oak,x,y,0,.251,.247,1.247)
   for(const s of sides)add(sawn,x,y,.625*s,.19,.189,.018)
  }
  for(let i=0;i<Math.min(4,a.stone+a.scrap+(a.iron||0));i++)add(i<(a.iron||0)?0xe47b41:i<(a.iron||0)+a.stone?0xaaa69a:steel,0,.362+Math.floor(i/2)*.306,-.29+i%2*.579,.657,.293,.556)
  for(let i=0;i<Math.min(3,a.cloth+a.food+a.meal);i++){
   add(i<a.cloth?linen:teal,.687,.297+i*.231,0,.592,.223,1.12)
   add(bark,.687,.297+i*.231,0,.084,.237,1.142)
  }
 }
 // Each production bay fits its shared 3.4 x 2.5 m footprint. Keep the
 // distinctive roof lines, tools and material stacks in the camp batch.
 function deck(){
  add(bark,0,.04,0,3.29,.31,2.37)
  for(let i=0;i<7;i++)add(i%2?honey:oak,0,.22,-1.01+i*.335,3.3,.1,.315)
 }
 function canopy(tint,trim){
  for(const x of sides)for(const z of sides){
   add(bark,1.36*x,1.22,.93*z,.18,2.31,.18)
   add(steel,1.36*x,.4,.93*z,.22,.27,.22)
  }
  for(const s of sides){
   add(oak,0,2.28,.97*s,3.12,.2,.17)
   add(tint,0,2.655,.6*s,3.39,.145,1.41,0,0,.49*s)
   add(trim,0,2.3,1.2*s,3.39,.16,.09)
   add(trim,1.61*s,2.65,0,.1,.14,2.36)
  }
  add(trim,0,3,0,3.4,.13,.15)
 }
 function lumber(){
  deck()
  // Forest-green canvas lean-to, sawn log ends and a chopping block.
  for(const s of sides){
   add(bark,1.45*s,1.23,-.96,.16,2.52,.16)
   add(bark,1.45*s,1,.42,.14,1.85,.14)
  }
  for(let i=0;i<8;i++)add(i%2?0x227762:0x309374,-1.47+i*.42,2.28,-.25,.419,.13,2.03,0,0,.38)
  add(0xf1b24e,0,1.91,.7,3.37,.16,.12)
  add(bark,0,2.65,-1.16,3.4,.14,.15)
  for(let row=0;row<3;row++)for(let i=0;i<4-row;i++){
   const x=-1.15+i*.44+row*.22,y=.51+row*.43
   add(i%2?oak:bark,x,y,-.28,.414,.42,1.55)
   add(sawn,x,y,.51,.35,.35,.025)
   add(honey,x,y,.534,.17,.17,.022)
  }
  add(oak,.94,.57,.59,.81,.69,.79)
  add(sawn,.94,.935,.59,.8,.06,.79)
  add(ink,.91,1.095,.59,.42,.33,.16,-.32)
  add(honey,1.22,1.38,.59,.096,.94,.105,-.57)
 }
 function mine(){
  add(0x4e5260,0,.28,-.24,3.35,.8,1.96)
  add(steel,0,1.14,-.43,2.98,1.38,1.56)
  add(0x767987,0,1.99,-.6,2.53,.46,1.28)
  add(0x181d2b,0,.97,.56,1.84,1.94,.18)
  for(const s of sides){
   add(oak,s*1.04,1.05,.68,.235,2.25,.24)
   add(honey,s*.68,2.39,-.16,.15,1.69,.16,-s*.21)
   add(ink,s*1.04,1.7,.68,.26,.2,.26)
   add(steel,s*.425,.1,.85,.125,.16,.78)
   add(0xffb343,s*1.05,1.52,.86,.13,.2,.14)
   add(0xd76d38,s*1.43,.83,.38,.26,.3,.27,.5*s)
  }
  add(honey,0,2.03,.68,2.62,.29,.27)
  add(ink,0,3.12,-.16,1.95,.2,.4)
  add(ink,0,1.63,.81,.061,1.74,.065)
  for(let i=0;i<8;i++)add(brass,.416*Math.sin(i*.785),2.626+.416*Math.cos(i*.785),.09,.35,.086,.15,-i*.785)
  add(steel,0,2.625,.091,.14,.892,.13)
  add(steel,0,2.625,.091,.89,.14,.14)
  add(steel,0,.46,.97,1.17,.49,.53)
  add(ink,0,.72,.97,1.26,.09,.56)
  for(let i=0;i<4;i++)add(i%2?0xe5803e:0xaaadb6,-.39+i*.26,.807,.98,.24,.23,.22,.42*i)
 }
 function mill(o,stock){
  deck();canopy(0x317681,0x194354)
  for(const s of sides)add(bark,.93*s,.59,.35,.22,.73,.75)
  add(steel,0,.95,.37,2.72,.19,.92)
  for(let i=0;i<6;i++)add(0xb4cbd0,-.29,1.084,.69,.965,.835,.094,i*.524)
  for(let i=0;i<12;i++)add(linen,-.29+.504*Math.sin(i*.524),1.084+.504*Math.cos(i*.524),.69,.105,.133,.083,-i*.524-.24)
  add(brass,-.29,1.084,.757,.197,.197,.09)
  for(let i=0;i<6;i++)add(i%2?sawn:honey,.936,1.096+i*.13,.42,1.04,.112,.47)
  const boards=Math.min(6,Math.ceil((stock?.planks||0)/2))
  for(let i=0;i<boards;i++)add(i%2?sawn:honey,-.2,.342+i*.13,-.675,2.22,.11,.42)
  if(boards)for(const x of [-.9,.38])add(ink,x,.277+boards*.065,-.675,.08,boards*.13,.44)
 }
 function smith(){
  deck();canopy(0xa6422c,0x5a2927)
  add(0x69433d,-.65,1.04,-.34,1.24,1.59,1.43)
  add(ink,-.65,1.09,.395,.94,.92,.09)
  for(let i=0;i<7;i++)add(i%2?0xb2573e:0x803e35,-.65,1.77+i*.271,-.34,.76,.26,.72)
  add(ink,-.65,3.58,-.34,.96,.18,.97)
  add(0xff7428,-.65,.98,.454,.74,.59,.06)
  add(0xffd664,-.65,.868,.5,.52,.31,.042)
  add(steel,-.65,.65,.77,1.28,.13,.82)
  for(const x of [-.88,-.57,-.29])add(ink,x,.83,.535,.052,.448,.06)
  add(oak,.77,.555,.56,.79,.61,.74)
  add(steel,.77,.9,.56,.79,.14,.66)
  add(ink,.77,1.093,.56,.45,.34,.44)
  add(steel,.72,1.304,.56,1.085,.165,.56)
  add(steel,.108,1.32,.56,.203,.12,.337)
  add(honey,1.17,1.62,.75,.084,.78,.09,.5)
  add(ink,1.01,1.92,.75,.39,.186,.2,.5)
 }
 function fence(){
  for(const s of sides){
   add(oak,s*1.372,.408,0,.19,1.066,.24)
   add(sawn,s*1.372,.945,0,.212,.073,.265)
   add(honey,0,.519+s*.218,.091,3,.169,.138)
   for(const x of sides)add(steel,1.371*x,.519+s*.218,.158,.054,.054,.034)
  }
  add(oak,0,.564,-.066,2.712,.104,.12,.169)
 }
 function palisade(){
  for(let i=0;i<10;i++){
   const x=-1.35+.3*i,h=2.086+(i%3)*.054
   add([oak,honey,0xae612c][i%3],x,(h-.2)/2,0,.297,h+.2,.411)
   add(sawn,x,h-.019,0,.206,.206,.399,Math.PI/4)
   add(sawn,x,h+.13,0,.195,.195,.278,Math.PI/4)
  }
  for(const s of sides)for(const y of [.59,1.631])add(bark,0,y,s*.248,3,.163,.095)
 }
 function barricade(){
  add(ink,0,.589,0,2.948,1.373,.56)
  for(let j=0;j<4;j++){
   const n=j%2?4:5,w=2.92/n
   for(let i=0;i<n;i++)add([0xae9158,0xbeaa72,0xccae6e][(i+j)%3],(i-(n-1)/2)*w,.175+j*.345,0,w-.013,.337,.745)
  }
  add(steel,0,1.385,0,2.99,.104,.81)
  for(const s of sides){
   add(steel,s*1.201,.669,0,.183,1.536,.831)
   for(const z of sides)add(brass,s*1.2,1.164,z*.416,.168,.171,.036)
  }
 }
 function cache(kind){
  if(kind==='timber'){
   for(const [x,y] of [[-.145,.109],[.145,.109],[0,.382]]){
    add(oak,x,y,0,.269,.285,.945)
    add(sawn,x,y,.474,.203,.202,.026)
   }
   for(const s of sides)add(brass,0,.242,s*.261,.579,.582,.06)
  }else if(kind==='salvage'){
   add(steel,0,.155,0,.798,.391,.546)
   add(ink,0,.368,0,.859,.097,.607)
   for(const s of sides)add(brass,s*.278,.199,0,.073,.467,.629)
   add(0x78e0cd,0,.188,.28,.197,.093,.021)
  }else{
   add(teal,0,.184,0,.618,.431,.533)
   add(brass,0,.392,0,.657,.13,.566)
   for(const s of sides){
    add(0x7ec052,s*.126,.535,0,.193,.27,.244,-s*.447)
    add(0xe64b35,s*.174,.47,.141,.197,.19,.19)
   }
  }
 }
 function flame(f,t){
  root.copy(f.matrix)
  const pulse=Math.sin(t*8+f.id)
  add(0xfe5123,0,.331,0,.618,.187,.513)
  for(let i=0;i<3;i++){
   const height=.482+Math.sin(13*t+i*2)*.103
   add(i===1?0xffdd4a:0xff9025,(i-1)*.17,.38+height*.291,0,.211,height,i===1?.363:.27,.18*pulse+(i-1)*.14)
   const phase=(t+f.id*.315+i/3)%1
   add(0xffcb44,.295*Math.sin(i+4*t),.627+phase*.52,.16*Math.cos(i+2*t),.037,.107*(1-phase),.037,.3*pulse)
  }
 }
 function update(batch){
  if(!batch.count)return
  for(const attr of [batch.instanceMatrix,batch.instanceColor]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,batch.count*attr.itemSize);attr.needsUpdate=true
  }
 }
 const parts={fire,bag,chest,stockpile:stock,fence,palisade,barricade,lumber,mine,mill,smith}
 let key=''
 return (s,p)=>{
  const c=s?.camp
  if(!c||!p||p.room){key='';models.count=coals.count=0;return}
  const cellX=Math.round(p.x/12)*12,cellZ=Math.round(p.z/12)*12
  const next=[c.rev,cellX,cellZ,landscapeField()?.revision].join('/')
  if(next!==key){
   key=next;mesh=models;mesh.count=0;fires.length=0
   for(const o of c.items)if(Math.hypot(o.x-cellX,o.z-cellZ)<105){
    mount(o);parts[o.kind](o,c.crew?.stock)
   }
   for(const o of c.caches)if(o.ready&&Math.hypot(o.x-cellX,o.z-cellZ)<43){
    mount(o);cache(o.kind)
   }
   update(mesh)
  }
  mesh=coals;mesh.count=0
  for(const f of fires)flame(f,(s.streetTick||0)/60)
  update(mesh)
 }
}
