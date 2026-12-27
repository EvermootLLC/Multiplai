import * as T from './three.module.min.js'

// Roof profile, plaster, roof, trim. A bakery can belong to two families.
const styles={
 School:['gable',0xf5d297,0x37627a,0x489b98],
 House:['gable',0xffe6bc,0xaf5438,0x368883],
 Office:['terrace',0xe5dace,0x466375,0xbb6d44],
 Church:['gable',0xffedce,0x486380,0xebb050],
 Castle:['keep',0x9baebb,0x425367,0xaf464c],
 Tavern:['gable',0xffc887,0x733d50,0xcc5639],
 Stockpile:['shed',0xcc945b,0x446468,0xe9b159],
 Workshop:['shed',0xd4986e,0x394659,0xc75835],
 Farm:['gable',0xe39a75,0x983e36,0xffc56d],
 Market:['terrace',0xffda92,0x249987,0xeb6243],
 Military:['keep',0xb0b6b5,0x3a5961,0xaf4141],
 Civic:['terrace',0xffeecf,0x346c7e,0x438bb1],
 Medical:['terrace',0xecf4df,0x27877c,0xdb504b],
 Entertainment:['terrace',0xf1bf95,0x62466d,0xc44e6a],
 Infrastructure:['shed',0xadc5c1,0x486675,0xf39047],
 'Resource Gathering':['gable',0xcda26a,0x3b715c,0xe19940],
 'Food Production':['gable',0xffe1a5,0xad5338,0xe7823c],
 'Resource Processing':['shed',0xc98f63,0x47536a,0xff9d48],
 Artisan:['gable',0xffd2aa,0x406383,0x48aaa9],
 'Detention & Confinement':['keep',0x9fadaf,0x374a57,0x5b7684],
 'Burial & Memorial':['keep',0xb2c6c9,0x4c5c71,0x817094],
 'Sanitation & Waste':['shed',0xcdd9b8,0x53705f,0xd39a52],
 'Construction & Building':['shed',0xe9bb85,0x42637b,0xffac3b],
 'Research & Discovery':['terrace',0xe2dbf2,0x54537c,0x9680ce]
}
const ink=0x283744,wood=0x794e3d,oak=0xc98a52,gold=0xffbe53,ivory=0xfff1cf,mint=0x56ffca
const cube=new T.BoxGeometry(),paint=new T.MeshLambertMaterial()

// Instance colors keep the palette independent of draw call count. Each
// layer has its own transform because interior walls collapse in cutaway.
function layer(){
 const boxes=[]
 function box(c,x,y,z,w,h,d,rx=0,rz=0){boxes.push([c,x,y,z,w,h,d,rx,rz])}
 function bake(){
  const group=new T.Group()
  if(!boxes.length)return group
  const mesh=new T.InstancedMesh(cube,paint,boxes.length),m=new T.Matrix4(),color=new T.Color()
  mesh.castShadow=true
  mesh.receiveShadow=true
  const scale=new T.Vector3(),spin=new T.Euler()
  boxes.forEach(([c,x,y,z,w,h,d,rx,rz],i)=>{
   mesh.setMatrixAt(i,m.makeRotationFromEuler(spin.set(rx,0,rz)).scale(scale.set(w,h,d)).setPosition(x,y,z))
   mesh.setColorAt(i,color.set(c))
  })
  group.add(mesh)
  return group
 }
 return {box,bake}
}

function cover(add,{x,z,w,d},profile,color,accent){
 add(ink,x,2.54,z,w+.24,.17,d+.24)
 if(profile==='gable'){
  // Box courses form solid gable ends and a narrow ridge.
  for(let i=0;i<5;i++)add(color,x,2.71+i*.174,z,w*(1-i*.205)+.12,.178,d+.14)
  add(ink,x,3.547,z,.24,.09,d+.18)
 }else if(profile==='keep'){
  add(color,x,2.81,z,w,.46,d)
  for(const k of [-1,1]){
   for(let i=.46;i<w;i+=1.15)add(color,x-w/2+i,3.27,z+k*(d/2-.2),.6,.49,.44)
   for(let i=.46;i<d;i+=1.15)add(color,x+k*(w/2-.2),3.27,z-d/2+i,.44,.49,.6)
  }
 }else if(profile==='shed'){
  const angle=Math.atan(.7/d)
  add(color,x,3.03,z,w+.18,.11,d/Math.cos(angle)+.14,-angle)
  for(let i=0;i<5;i++)add(color,x,2.64+.07*i,z+i*d*.1,w,.14*(i+1),d*(1-.2*i))
  for(let i=1;i<w;i+=2)add(ink,x-w/2+i,3.11,z,.07,.07,d,-angle)
 }else{
  add(color,x,2.78,z,w,.36,d)
  add(accent,x,3,z,w-.26,.09,d-.26)
  add(color,x,3.13,z,w-.57,.25,d-.57)
  add(ink,x,3.27,z,w*.42,.12,d*.48)
  add(0x82c1c7,x,3.36,z,w*.42-.14,.1,d*.48-.14)
  add(ink,x,3.43,z,.085,.06,d*.48)
 }
}

function fitting(add,{x,z,w,d,type},accent,clinic){
 const layer=(c,y,h,f=1)=>add(c,x,y,z,w*f,h,d*f)
 const item=(c,dx,y,dz,sx,h,sz)=>add(c,x+w*dx,y,z+d*dz,w*sx,h,d*sz)
 if(/oven|forge|hearth|range|kiln|furnace|boiler/.test(type)){
  layer(ink,.75,1.5)
  layer(0xf47a39,.68,.48,1.014)
  layer(gold,.61,.23,1.022)
  layer(wood,1.54,.14)
  layer(ink,1.95,.81,.44)
  layer(wood,2.32,.14,.51)
 }else if(/shelf|rack|wardrobe|case|board|banner|altar/.test(type)){
  layer(wood,1,2)
  if(/board|banner/.test(type)){
   layer(0x23534e,1.19,1.36,1.04)
   for(let i=0;i<3;i++)layer(ivory,1.55-i*.26,.044,1.05)
  }else for(let j=0;j<3;j++){
   layer(oak,.48+j*.57,.12,1.06)
   for(let k=-2;k<=2;k++)item([accent,ivory,0x437470][(k+j+3)%3],w>d?k*.17:0,.76+j*.57,d>=w?k*.17:0,w>d?.14:1.025,.42,d>=w?.14:1.025)
  }
 }else if(/^(bed|cot|couch)$/.test(type)){
  layer(wood,.24,.45);layer(ivory,.55,.18)
  item(clinic?0x6bb7ae:accent,0,.66,-.1,.92,.1,.71)
  item(0xffffff,0,.72,.31,.76,.17,.22)
 }else if(/^(bin|crate|chest|box|sacks|logs|bale|basket|barrel|keg|pallet)$/.test(type)){
  layer(type==='bale'?gold:oak,.46,.92)
  for(const y of [.16,.77])layer(wood,y,.105,1.035)
  for(const dx of [-.31,.31])item(wood,dx,.946,0,.09,.055,1)
  if(type==='chest')item(gold,0,.71,0,.16,.18,1.05)
 }else if(/plot|grass|manger|pine/.test(type)){
  layer(wood,.13,.26)
  for(let i=-1;i<=1;i++){
   item(0x4b9060,i*.31,.38,0,.28,.28,.95)
   item(0xb2cd63,i*.31,.57,0,.15,.16,.8)
  }
 }else if(/basin|pool|well|vat|trough|tub|kettle|font/.test(type)){
  layer(0x70868d,.41,.82)
  layer(ivory,.85,.09,1.04)
  layer(0x47aabb,.898,.028,.85)
 }else if(type==='anvil'){
  layer(wood,.36,.72,.76);layer(ink,.85,.28,.45);layer(ink,1.08,.2)
 }else if(/^(bench|pew|throne|desk|bar|prep|counter)$|table|bench/.test(type)){
  const seat=['bench','pew','throne'].includes(type),h=seat?.46:.86
  for(const i of [-1,1])for(const j of [-1,1])item(wood,i*.38,h/2,j*.38,.13,h,.13)
  layer(wood,h,.14);layer(oak,h+.09,.05)
  if(seat)layer(accent,h+.14,.06,.89)
  else{
   item(ivory,0,h+.14,0,.56,.05,.67)
   if(type==='desk'||type==='writing desk'){
    item(accent,.32,1.05,.28,.23,.14,.24)
    for(const i of [-1,0,1])item(ink,0,1.034,i*.13,.3,.01,.027)
   }
  }
 }else{
  layer(wood,.48,.96,.92);layer(oak,1,.12);layer(accent,1.14,.16,.69)
 }
}

// Little brass trade seals are readable even when the camera is too close
// to show the whole canopy. Each row is five bits, consecutive tiles merge.
const seals={
 School:[17,27,31,31,10],House:[4,14,31,27,27],Office:[14,17,31,27,31],
 Church:[4,31,4,4,4],Castle:[21,31,31,27,27],Tavern:[28,23,21,23,28],
 Stockpile:[31,17,27,17,31],Workshop:[14,31,4,4,4],Farm:[4,21,14,21,14],
 Market:[4,10,31,21,14],Military:[14,31,31,14,4],Civic:[4,14,31,21,31],
 Medical:[4,4,31,4,4],Entertainment:[4,21,14,21,4],Infrastructure:[10,31,10,31,10],
 'Resource Gathering':[4,14,4,31,4],'Food Production':[0,14,21,31,14],
 'Resource Processing':[8,10,14,31,14],Artisan:[14,21,31,14,4],
 'Detention & Confinement':[14,10,31,27,31],'Burial & Memorial':[14,17,21,17,31],
 'Sanitation & Waste':[4,31,17,21,31],'Construction & Building':[31,4,21,4,31],
 'Research & Discovery':[14,10,10,17,31]
}
function medallion(front,family){
 front(ink,0,1.63,-.111,.69,.69,.06)
 front(family==='Medical'?0x237c68:gold,0,1.63,-.147,.61,.61,.024)
 const stamp=seals[family]
 for(let i=0;i<stamp.length;i++){
  const filled=j=>j<5&&stamp[i]&(16>>j)
  for(let j=0;j<5;){
   if(!filled(j)){j++;continue}
   const start=j
   while(filled(j))j++
   front(family==='Medical'?ivory:ink,(2.5-(j+start)/2)*.1,1.83-i*.1,-.167,(j-start)*.1,.1,.026)
  }
 }
}

function nameplate(roof,door,name){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=480;canvas.height=80
 const ctx=canvas.getContext('2d')
 ctx.scale(480/768,80/128)
 ctx.fillStyle='#162f3b';ctx.fillRect(0,0,768,128)
 ctx.strokeStyle='#ffc66a';ctx.lineWidth=6;ctx.strokeRect(6,6,756,116)
 ctx.font='800 82px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle='#fff5d8';ctx.fillText(name,384,60,712)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(3.96,.66),new T.MeshBasicMaterial({map:texture}))
 sign.rotation.y=Math.PI
 sign.position.set(door.x,2.948,door.z-.255)
 sign.dispose=()=>{texture.dispose();sign.material.dispose();sign.geometry.dispose()}
 roof.add(sign)
}

export function facade(l,t,stage,scene){
 const {rooms,segments,props,uses,door,b,gates}=l
 const baseLayer=layer(),wallLayer=layer(),roofLayer=layer()
 const floor=baseLayer.box,wall=wallLayer.box,add=roofLayer.box
 const family=/bakery/i.test(b.name)?'Food Production':b.family
 const [profile,plaster,color,trim]=styles[family]
 // Distinguish related shops while retaining a consistent district palette.
 const accent=family==='Workshop'?(/Tailor|Cloth|Dyer|Weaver|Embroiderer/.test(b.name)?0x5776bd:
  /Carpenter|Cabinet|Cooper|Bowyer|Fletcher/.test(b.name)?0x3e977b:trim):trim
 const beam=profile==='keep'?ink:wood
 rooms.forEach(({x,z,w,d},i)=>{
  floor(i%2?0xf1d3a8:0xddbc8f,x,.018,z,w,.036,d)
  for(let j=1;j<d;j++)floor(0xcdab83,x,.037,z-d/2+j,w,.003,.017)
  floor(ink,x,.041,z,w*.62,.007,d*.54)
  floor(i%2?0x518f89:accent,x,.048,z,w*.62-.12,.008,d*.54-.12)
  if(t.ready)cover(add,{x,z,w,d},profile,color,accent)
 })
 if(stage>=1)for(const {x,z,w,d} of segments){
  wall(plaster,x,1.26,z,w,2.52,d)
  for(const y of [.18,2.38])wall(beam,x,y,z,w+.07,.2,d+.07)
  for(const k of [-.5,.5])wall(beam,x+k*w,1.26,z+k*d,.18,2.52,.18)
  if(!t.ready)continue
  const wide=w>d,length=Math.max(w,d)
  if(length<2.05)continue
  const n=Math.ceil(length/5)
  for(let i=0;i<n;i++){
   const offset=length*((i+.5)/n-.5)
   const pane=(c,a,h,r,y)=>add(c,x+(wide?offset:0),y,z+(wide?0:offset),wide?a:r,h,wide?r:a)
   pane(ink,1.55,1.33,.16,1.42)
   pane(0x8cc5cd,1.36,1.14,.17,1.42)
   pane(ivory,.075,1.18,.18,1.42)
   pane(ivory,1.4,.073,.19,1.55)
   pane(beam,1.76,.12,.32,.74)
   pane(accent,1.75,.16,.32,2.14)
  }
 }
 if(stage>=2)for(const p of props)fitting(floor,p,accent,family==='Medical')
 if(t.ready){
  for(const u of uses){
   floor(ink,u.x,.059,u.z,.57,.012,.57)
   floor(mint,u.x,.07,u.z,.48,.014,.48)
   floor(ink,u.x,.08,u.z,.28,.01,.28)
  }
  for(const g of gates){
   const wide=g.w>g.d
   wall(beam,g.x,1.26,g.z,g.w,2.52,g.d)
   wall(oak,g.x,1.13,g.z,wide?g.w-.13:g.w+.035,2.26,wide?g.d+.035:g.d-.13)
   for(const y of [.58,1.62])wall(wood,g.x,y,g.z,wide?g.w*.66:g.w+.05,.79,wide?g.d+.05:g.d*.66)
   wall(gold,g.x+(wide?.22:0),1.11,g.z+(wide?0:.22),.24,.15,.24)
  }
  const front=(c,a,h,d,w,b,s,rx=0)=>add(c,door.x+a,h,door.z+d,w,b,s,rx)
  medallion(front,family)
  front(ink,0,2.94,-.08,4.05,.76,.32)
  for(let j=-4;j<=4;j++){
   const c=j%2?ivory:accent
   front(c,j*.38,2.49,-.53,.38,.095,1,-.23)
   front(c,j*.38,2.31,-1,.38,.19,.08)
  }
  for(const s of [-1,1]){
   front(ink,s*1.1,1.82,-.145,.29,.47,.22)
   front(gold,s*1.1,1.82,-.176,.19,.33,.235)
  }
  floor(ink,door.x,.045,door.z-.52,1.6,.019,.91)
  floor(mint,door.x,.058,door.z-.52,1.47,.012,.81)
  floor(0x278a79,door.x,.07,door.z-.52,1.27,.013,.61)
 }
 const base=baseLayer.bake(),walls=wallLayer.bake(),roof=roofLayer.bake()
 if(t.ready)nameplate(roof,door,b.name)
 roof.visible=!!t.ready
 scene.add(base,roof,walls)
 return {base,roof,walls,t}
}
