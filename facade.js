import {exterior} from './skyline.js?v=cozy1'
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
 function box(c,x,y,z,w,h,d,rx=0,rz=0,ry=0){boxes.push([c,x,y,z,w,h,d,rx,rz,ry])}
 function bake(){
  const group=new T.Group()
  if(!boxes.length)return group
  const mesh=new T.InstancedMesh(cube,paint,boxes.length),m=new T.Matrix4(),color=new T.Color()
  mesh.castShadow=true
  mesh.receiveShadow=true
  const scale=new T.Vector3(),spin=new T.Euler()
  boxes.forEach(([c,x,y,z,w,h,d,rx,rz,ry],i)=>{
   mesh.setMatrixAt(i,m.makeRotationFromEuler(spin.set(rx,ry,rz)).scale(scale.set(w,h,d)).setPosition(x,y,z))
   mesh.setColorAt(i,color.set(c))
  })
  group.add(mesh)
  return group
 }
 return {box,bake}
}

function fitting(add,{x,z,w,d,type},accent,clinic){
 const layer=(c,y,h,f=1)=>add(c,x,y,z,w*f,h,d*f)
 const item=(c,dx,y,dz,sx,h,sz)=>add(c,x+w*dx,y,z+d*dz,w*sx,h,d*sz)
 if(type==='monitor'){
  layer(0x244c60,.14,.28,.76);layer(0x608794,.61,.88,.38)
  item(0x1d394b,0,1.37,.08,.96,.87,.23)
  item(0x13505c,0,1.38,-.044,.83,.68,.04)
  for(let i=0;i<9;i++){
   const h=[0,0,.06,-.07,.21,-.12,.05,0,0][i]
   item(mint,(i-4)*.085,1.38+h/2,-.07,.082,.04+Math.abs(h),.03)
  }
  item(gold,.29,1.07,-.07,.14,.055,.03)
 }else if(type==='imaging'){
  layer(0x537688,.32,.64);layer(0xf0ffff,.68,.13)
  item(0x244558,0,1.36,.19,.85,1.19,.13)
  for(const i of [-1,1]){
   item(0x33708d,.201*i,1.36,.11,.376,1.01,.028)
   item(0xb9f4ff,.201*i,1.39,.076,.027,.73,.036)
   for(let j=0;j<5;j++)item(0xa4e4f0,.201*i,1.18+j*.106,.07,.17+.03*Math.min(j,4-j),.04,.04)
  }
  item(0x284664,0,.78,-.27,.48,.074,.29)
  for(let i=0;i<3;i++)item(0xc2dfed,0,.82,-.36+i*.079,.41,.014,.036)
 }else if(type==='rescue'){
  layer(0x38627a,.39,.78);layer(ivory,.84,.15)
  for(const i of [-1,1]){
   item(0xe14232,i*.235,1.18,0,.37,.56,.67)
   item(ivory,i*.235,1.18,-.345,.16,.11,.03)
   item(ivory,i*.235,1.18,-.346,.046,.36,.03)
   item(ink,i*.235,1.5,0,.13,.1,.14)
  }
 }else if(type==='stairs'){
  // A pair of opposed flights share the half landing at the front wall.
  const start=z+1.96
  for(const s of [-1,1])for(let i=0;i<10;i++){
   const top=.17*(s>0?i+1:20-i),at=start-.49-.253*i
   add(0x456679,x+s*.52,top-.086,at,.995,.18,.265)
   add(0xffc957,x+s*.52,top+.009,at+.10,.99,.03,.047)
   if(i%3===0)add(ink,x+s*.986,top+.32,at,.053,.72,.053)
  }
  add(0x557f8c,x,1.61,z-1.05,2.05,.19,.58)
  for(const s of [-1,1])add(0x17877e,x+s*.986,2.44-s*.85,z+.32,.084,.085,3.05,s*.59)
 }else if(type==='elevator'){
  layer(ink,.045,.09)
  layer(0x70d6c8,.11,.06,.91)
  item(0x254457,0,1.29,-.47,1,2.59,.07)
  for(const i of [-1,1]){
   item(0x315364,i*.46,1.23,0,.085,2.46,1)
   item(0x8fd2d4,i*.46,1.23,.5,.085,2.46,.05)
   item(0x216470,i*.207,1.22,-.413,.396,2.32,.045)
   item(0x87ffdf,i*.207,1.42,-.376,.33,.17,.024)
  }
  item(ink,0,2.53,-.36,1,.34,.33)
  for(const s of [-1,1]){
   item(0x387c89,s*.218,1.26,-.514,.41,2.28,.04)
   item(mint,s*.19,1.4,-.54,.055,.65,.024)
   for(const v of [-1,1])add(ivory,x+w*s*.19+v*.085,1.4+s*.25,z-.55*d,.072,.27,.053,0,v*s*.76)
  }
  item(mint,0,2.58,-.17,.45,.091,.045)
  item(gold,.46,1.15,.54,.071,.31,.044)
 }else if(type==='aircraft'){
  // The animated aircraft is rendered separately.
 }else if(/oven|forge|hearth|range|kiln|furnace|boiler/.test(type)){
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

function nameplate(roof,door,name,large=false,marquee=false){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=large?768:480;canvas.height=large?128:80
 const ctx=canvas.getContext('2d')
 ctx.scale(canvas.width/768,canvas.height/128)
 ctx.fillStyle=marquee?'#8b1831':large?'#00676d':'#162f3b';ctx.fillRect(0,0,768,128)
 ctx.strokeStyle=marquee?'#e3a33d':large?'#48b6ae':'#ffc66a';ctx.lineWidth=6;ctx.strokeRect(6,6,756,116)
 ctx.font='800 82px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle=large?'#ffffff':'#fff5d8';ctx.fillText(name,384,60,712)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(marquee?10.2:large?12.36:4.72,marquee?1.77:large?2.06:.79),new T.MeshBasicMaterial({map:texture}))
 sign.rotation.y=Math.PI
 sign.position.set(door.x,marquee?6:large?13.59:3.06,door.z-(marquee?1.26:large?.83:1.39))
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
 const beam=family==='Medical'?0x346878:profile==='keep'?ink:wood
 if(!l.n)exterior(l,stage,add,[profile,plaster,color,accent],t.placement)
 if(t.ready)rooms.forEach(({x,z,w,d},i)=>{
  if(l.pad&&i===(l.terrace?0:2)){
   const pad=l.pad
   floor(0x536b74,x,.02,z,w,.04,d)
   floor(ink,pad.x,.055,pad.z,8.45,.06,8.45)
   for(let j=0;j<24;j++)floor(ivory,pad.x+3.51*Math.sin(j*Math.PI/12),.095,pad.z+3.51*Math.cos(j*Math.PI/12),.89,.03,.215,0,0,j*Math.PI/12)
   for(const s of [-1,1]){
    floor(ivory,pad.x+s*1.1,.096,pad.z,.55,.03,3.8)
    for(const v of [-1,1])floor(gold,pad.x+s*3.96,.21,pad.z+v*3.96,.26,.39,.26)
   }
   floor(ivory,pad.x,.095,pad.z,2,.03,.5)
   return
  }
  if(family==='Medical'){
   floor(0xd5e6e3,x,.018,z,w,.036,d)
   for(let j=1;j<d;j++)floor(0xaac7ca,x,.038,z-d/2+j,w,.005,.016)
   for(let j=1;j<w;j++)floor(0xaac7ca,x-w/2+j,.038,z,.016,.005,d)
   const stripe=[0x12877c,0x2374ac,0x8055a0,0xdb4d35,0x628338][l.n]
   for(const s of [-1,1]){
    floor(stripe,x+s*(w/2-.32),.043,z,.14,.007,d-.5)
    floor(stripe,x,.044,z+s*(d/2-.32),w-.5,.007,.14)
   }
   return
  }
  // Zone the floor by room contents, even for mirrored or multi-room plans.
  const kitchen=props.some(p=>Math.abs(p.x-x)<w/2&&Math.abs(p.z-z)<d/2&&/^(range|prep|oven|kettle)$/.test(p.type))
  const shop=family==='Market',industrial=profile==='shed'||family==='Workshop'
  const border=(shade,t,y=.044)=>{
   for(const sign of [-1,1]){
    floor(shade,x+sign*(w/2-t),y,z,.09,.005,d-2*t)
    floor(shade,x,y+.001,z+sign*(d/2-t),w-2*t,.005,.09)
   }
  }
  if(kitchen||shop||industrial){
   floor(industrial?0x949590:kitchen?0xf1dfbb:0xf2c999,x,.018,z,w,.036,d)
   const nx=Math.ceil(w/1.18),nz=Math.ceil(d/1.18)
   for(let j=0;j<nz;j++)for(let u=j%2;u<nx;u+=2)
    floor(industrial?0x8b8c86:kitchen?0x86b7ac:0xe4b27c,x-w/2+(u+.5)*w/nx,.038,z-d/2+(j+.5)*d/nz,w/nx,.003,d/nz)
   border(industrial?gold:ink,.24)
   return
  }
  const tavern=family==='Tavern',study=['School','Office','Civic'].includes(family)
  floor(tavern?0x935435:0xce9b6d,x,.018,z,w,.036,d)
  const rows=Math.ceil(d/.66)
  for(let j=0;j<rows;j++){
   const at=z-d/2+(j+.5)*d/rows
   floor(tavern?[0xb86c46,0xbe7746,0xb56c40][j%3]:[0xf1c997,0xf8d5a5,0xeac69a][j%3],x,.037,at,w,.002,d/rows-.026)
   for(let u=(j%3)*1.24+.4;u<w;u+=3.72)floor(tavern?wood:oak,x-w/2+u,.039,at,.022,.002,d/rows)
  }
  const rw=w*(study?.42:.63),rd=d*(study?.82:.55)
  if(rw>1&&rd>1){
   floor(ink,x,.041,z,rw,.005,rd)
   floor(tavern?0xffcf70:ivory,x,.045,z,rw-.14,.004,rd-.14)
   floor(tavern?0xa83730:study?0x36677b:i%2?0x518f89:accent,x,.049,z,rw-.23,.004,rd-.23)
   for(const sign of [-1,1])floor(tavern?gold:plaster,x,.052,z+sign*(rd/2-.31),rw-.4,.003,.045)
  }
 })
 if(t.ready)for(const {x,z,w,d} of segments){
  wall(plaster,x,1.26,z,w,2.52,d)
  if(Math.max(w,d)>3&&family!=='Medical'){
   const wide=w>d
   wall(accent,x,.66,z,w+.035,.8,d+.035)
   wall(beam,x,1.09,z,w+.065,.11,d+.065)
   wall(0x72b6bc,x,1.73,z,wide?2.3:w+.041,.96,wide?d+.041:2.3)
   for(const a of [-1.1,0,1.1])wall(beam,x+(wide?a:0),1.73,z+(wide?0:a),wide?.08:w+.07,1.04,wide?d+.07:.08)
  }
  for(const y of [.18,2.38])wall(beam,x,y,z,w+.07,.2,d+.07)
  for(const k of [-.5,.5])wall(beam,x+k*w,1.26,z+k*d,.18,2.52,.18)
 }
 if(t.ready)for(const p of props){
  const {type,x,z,w,d}=p
  fitting(floor,p,accent,family==='Medical')
  if(family==='Medical')continue
  floor(0x694735,x,.055,z,w*.98,.003,d*.98)
  if(type==='table'&&family==='Tavern'){
   floor(0x236960,x,1.034,z,w*.32,.016,d)
   for(const s of [-1,1]){
    floor(ivory,x+s*w*.31,1.046,z,w*.24,.042,d*.36)
    floor(0xffb84b,x+s*w*.31,1.095,z,w*.16,.063,d*.23)
    floor(0x629446,x+s*w*.26,1.132,z+.02,w*.09,.044,d*.16)
   }
   floor(0xffeaab,x,1.17,z,.12,.26,.12)
   floor(0xff8027,x,1.36,z,.062,.13,.062)
  }else if(type==='bar'||type==='prep'){
   for(let n=-2;n<=2;n++){
    const px=x+(w>d?n*w*.17:0),pz=z+(d>=w?n*d*.17:0)
    floor(n%2?0xab542c:0x297465,px,1.15,pz,.21,.28,.21)
    floor(n%2?gold:ivory,px,1.33,pz,.13,.085,.13)
   }
  }
 }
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
  if(l.stairs){
   for(const [o,c] of [[l.stairs,0xffae35],[l.elevator,0x13a495]]){
    floor(ink,o.x,.056,o.z,1.39,.018,.94)
    floor(c,o.x,.07,o.z,1.29,.016,.84)
    if(o===l.stairs)for(let i=0;i<3;i++)floor(ink,o.x-.3+i*.25,.088,o.z+.16-i*.15,.29,.02,.13)
    else for(const s of [-1,1])for(const v of [-1,1])floor(ivory,o.x+.21*s+.077*v,.088,o.z,.12,.017,.27,0,0,.71*s*v)
   }
  }
  if(!l.n){
  const front=(c,a,h,d,w,b,s,rx=0)=>add(c,door.x+a,h,door.z+d,w,b,s,rx)
  const modern=['hospital','clinic','office','lab'].includes(l.exterior.kind)
  const frame=modern?0x056974:beam
  // Keep a person-sized door against the much larger street elevation.
  front(frame,0,1.43,-.37,3.44,2.86,.51)
  front(ink,0,1.38,-.65,2.78,2.76,.11)
  for(const side of [-1,1]){
   front(modern?0x31708d:oak,side*.66,1.33,-.74,1.26,2.64,.13)
   front(modern?0x73c1d2:wood,side*.66,1.67,-.82,1.05,1.29,.08)
   front(modern?ivory:gold,side*.18,1.17,-.91,.095,.56,.12)
   front(ink,side*1.57,1.95,-.71,.33,.68,.35)
   front(gold,side*1.57,1.95,-.78,.25,.46,.35)
  }
  front(ink,0,3.06,-.79,4.87,.91,1.13)
  if(l.exterior.kind!=='hospital')front(frame,0,3.58,-.75,5.17,.18,1.54)
  if(!modern)medallion((c,x,y,z,...args)=>front(c,x,y,z-.84,...args),family)
  for(const [y,c,w,d] of [[.05,ink,2.5,1.1],[.07,mint,2.39,1],[.09,0x278a79,2.18,.8]])
   front(c,0,y,-1.02,w,.018,d)
 }
 }
 const base=baseLayer.bake(),walls=wallLayer.bake(),roof=roofLayer.bake()
 if(t.ready&&!l.n){
  nameplate(roof,door,b.name)
  if(l.exterior.kind==='hospital')nameplate(roof,{x:l.exterior.x,z:door.z},'HOSPITAL',true)
  if(l.exterior.kind==='theater')nameplate(roof,{x:l.exterior.x,z:door.z},b.name.toUpperCase(),true,true)
 }
 base.visible=walls.visible=false
 scene.add(base,roof,walls)
 return {base,roof,walls,t}
}
