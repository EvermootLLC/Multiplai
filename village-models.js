// Evermoot width-5, unmirrored EBS 0.1. Preserve the room rectangles and
// exterior door axes, compressing each plan into Little Quay's 5 × 4 m slab.
// These are solid exteriors. The interaction apron stays outside at z = 3.3.
const plans={
 house:{
  size:[8,11],door:3,
  rooms:[[0,5,8,6],[3,0,5,5]] // Hearth, bedroom
 },
 workshop:{
  size:[16,20],door:5.5,delivery:13.5,
  rooms:[[2,14,7,6],[2,8,7,6],[0,0,10,8],[10,0,6,8]], // Shop, precision room, smithy, iron store
  yard:[10,8,6,6]
 }
}
// Wall, fascia, roof, accent, glazing, door.
const palette={
 tudor:[0xffedc3,0x54332b,0xae4730,0xf8b351,0x387389,0x91522e],
 contemporary:[0xf5f1dd,0x283e47,0x527681,0xe9a332,0x6fbec8,0xc87539],
 orbital:[0xe1ebf5,0x263655,0x526080,0x36ffe3,0x175a76,0xef7647],
 roman:[0xffe2ac,0xad5336,0xc35c32,0xfff6d8,0x315062,0x7b392d],
 elven:[0xffeacd,0x275342,0x128477,0xffce62,0x57c9c1,0x934e3c],
 pirate:[0xc67943,0x452f2d,0x2c5864,0xf3c974,0x7dbac9,0x8a432b]
}

export function villageModel(group,box,batch,style,kind){
 const g=group(),shop=kind==='workshop',plan=plans[kind]
 const [wall,trim,roof,gold,glass,wood]=palette[style]||palette.tudor
 const [w,d]=plan.size,x=u=>4.52*(u/w-.5),z=v=>3.5*(v/d-.5)
 const build=(color,...args)=>box(g,color,...args)
 const add=(color,a,y,b,width,h,depth)=>build(color,a,y+h/2,b,width,h,depth)
 const rect=([u,v,du,dv])=>[x(u+du/2),z(v+dv/2),4.52*du/w,3.5*dv/d]
 const top=shop?3.9:4.75
 const flat=style==='orbital'||style==='contemporary'
 const eave=flat?(shop?2.98:3.32):(shop?2.62:2.94)
 const positions=plan.rooms.map(rect)
 for(const [i,[a,b,width,depth]] of positions.entries()){
  const h=eave-(i===3?.45:0)
  add(wall,a,.35,b,width,h-.35,depth)
  add(trim,a,.35,b,width+.035,.19,depth+.035)
  add(trim,a,h-.14,b,width+.08,.14,depth+.07)
  if(flat){
   add(roof,a,h,b,width+.24,.18,depth+.22)
   add(style==='orbital'?gold:wall,a,h+.18,b,width+.2,.07,depth+.18)
  }else{
   // The street and bedroom gables follow their actual EBS spans.
   const rise=Math.min(width*.4,top-h-.26),half=width/2+.13
   const angle=Math.atan2(rise,half)
   for(const side of [-1,1]){
    build(roof,a+side*half/2,h+rise/2,b,Math.hypot(half,rise)+.025,.15,depth+.27).rotation.z=-side*angle
   }
   const courses=Math.ceil(rise/.15)
   for(let j=0;j<courses;j++){
    const span=width*(1-j/courses)
    add(style==='pirate'?wood:wall,a,h+rise*j/courses,b,span,rise/courses+.002,depth)
   }
   add(trim,a,h+rise-.03,b,.14,.15,depth+.32)
   if(style==='elven')add(gold,a,h+rise+.12,b+depth/2,.09,.13,.09)
   if(style==='tudor'||style==='elven')add(trim,a,h,b+depth/2+.024,.095,rise,.07)
  }
  // Side glazing makes each wing legible when approaching from the road.
  for(const side of [-1,1]){
   const edge=a+side*width/2
   if(positions.some(([cx,cz,cw,cd],n)=>n!==i&&Math.abs(edge-cx)<cw/2+.02&&Math.abs(b-cz)<cd/2+.02))continue
   const len=depth*.6
   add(trim,edge,1.08,b,.09,.99,len)
   add(glass,edge+side*.05,1.17,b,.045,.81,len-.13)
   add(trim,edge+side*.085,1.15,b,.045,.88,.055)
  }
 }
 const door=x(plan.door),front=z(d)
 add(trim,door,.35,front+.04,1.04,2.08,.13)
 add(wood,door,.35,front+.115,.85,1.96,.065)
 add(gold,door+.28,1.23,front+.16,.09,.09,.075)
 add(gold,door,1.87,front+.155,.54,.15,.04)
 add(trim,door,.13,1.86,1.11,.22,.26)
 if(!shop){
  for(const a of [-1.69,1.06]){
   const width=a<0?.7:flat?1.79:1.18
   add(trim,a,1.05,1.8,width,1.18,.1)
   add(glass,a,1.14,1.86,width-.13,.99,.05)
   add(trim,a,1.13,1.91,.055,1,.055)
   add(trim,a,1.01,1.87,width+.14,.09,.21)
   if(!flat)add(trim,a,1.65,1.91,width-.09,.07,.05)
  }
 }else{
  // Iron-store delivery door, fuel bundles in the open yard and a hammer
  // on the tool-display sign, clear of both apron worker slots.
  add(trim,x(plan.delivery),.35,-1.79,.79,1.82,.12)
  add(wood,x(plan.delivery),.35,-1.86,.65,1.72,.06)
  const [cx,cz,cw,cd]=rect(plan.yard)
  add(trim,cx,.35,cz,cw,.12,cd)
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)add(wood,cx+(i-1)*.44,.47+j*.28,cz,.38,.26,cd*.8)
  add(roof,cx,.35,1.46,1.52,1.43,.32)
  add(gold,cx,.64,1.65,.125,.78,.06)
  add(gold,cx,1.34,1.65,.76,.22,.06)
  add(trim,cx,.35,-.72,cw+.03,.12,.13)
 }
 const [a,,width]=positions[0]
 for(const side of [-1,1]){
  const edge=a+side*(width/2-.085)
  add(trim,edge,.35,1.815,.14,eave-.35,.125)
  if(style==='roman'){
   add(gold,edge,.35,1.85,.19,eave-.35,.19)
   for(const y of [.35,eave-.23])add(gold,edge,y,1.84,.31,.22,.29)
  }
  if(style==='orbital')add(gold,edge,.72,1.9,.075,eave-1,.06)
  if(style==='tudor'||style==='pirate')build(trim,edge-side*.2,2.33,1.89,.1,.58,.09).rotation.z=-side*.76
  if(style==='elven')build(gold,edge-side*.16,2.29,1.91,.07,.64,.06).rotation.z=-side*.54
 }
 if(style==='contemporary'){
  add(wood,a,2.45,1.83,width+.1,.14,.32)
  for(let i=0;i<3;i++)add(glass,.28+i*.54,eave+.25,-.87,.48,.19,.86)
 }
 if(style==='pirate'){
  for(let j=0;j<7;j++)build(j%2?wall:roof,a+(j-3)*width/7,2.44,1.865,width/7,.12,.24).rotation.x=.28
 }
 // Hearth vent on the west wall or forge stack at the rear.
 const chimney=shop?x(4.5):-1.79,back=shop?z(1.5):.23
 const bottom=flat?eave+.24:eave-.04
 add(trim,chimney,bottom,back,.41,top-bottom-.14,.43)
 add(style==='orbital'?gold:roof,chimney,top-.14,back,.52,.14,.54)
 batch(g)
 return g
}
