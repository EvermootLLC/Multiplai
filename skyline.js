import {district} from './districts.js?v=quay4'
import {hospitalWing} from './architecture.js?v=town1'
// Dimensions are local to the street wall. Looking at the door, +X is left.
// All solid parts share one instanced batch, including the landmark on the roof.
const ink=0x213945,glass=0x266482,shine=0x64bed1,white=0xfff9e9,stone=0xd7d2bf,
 gold=0xffb943,brick=0xab543c,wood=0x74412c,slate=0x374e67,teal=0x007f82,red=0xe94335
const sides=[-1,1]
const homeEaves={'House/flats':14,'House/terrace':8,'House/villa':6.4}

export function exterior(l,stage,add,palette,placement){
 const {x:cx,w,d,h,kind}=l.exterior
 const {x:dx,z:street}=l.door
 const door=dx-cx
 // A custom plan is cached at the origin. Pick finishes from the actual
 // neighborhood, independently of the model's rotation and construction stage.
 const row=placement?Math.max(0,Math.min(4,Math.floor((placement.z+120)/48))):[-109,-69,11,51,91].indexOf(street)
 const col=placement?Math.floor((placement.x+132)/15)+Math.floor((placement.z+120)/17):Math.round((cx+110)/44)
 const style=district(row,col),variant=style.variation
 const home=kind==='house',local=home||kind==='market',diner=kind==='inn',bakery=kind==='bakery'
 const restaurant={
  'Tavern/fox':[0xffdfae,0x943e2d,0xb3432c],
  'Tavern/fiddle':[0xf6d391,0x385361,0x20776e],
  'Tavern/wheel':[0xe7b381,0x52506b,0x985235],
  'Tavern/hart':[0xffefd4,0x376056,0x8e3952],
  'Entertainment/teaHouse':[0xf5e6c5,0x4c7162,0x538267]
 }[l.b.id]
 const plaster=restaurant?.[0]??(local?style.wall:palette[1])
 const roof=restaurant?.[1]??(local?style.roof:palette[2])
 const trim=restaurant?.[2]??(local?style.accent:palette[3])
 const box=(c,x,y,z,a,b,t,rx=0,rz=0,ry=0)=>add(c,cx+x,y,street+z,a,b,t,rx,rz,ry)
 const block=(c,x,z,a,t,from,to)=>box(c,x,(from+to)/2,z,a,to-from,t)
 const beam=(c,x1,y1,x2,y2,z,size,depth)=>box(c,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),size,depth,0,Math.atan2(y2-y1,x2-x1))
 const ledge=(c,y,a=w,t=d,x=0,z=d/2)=>box(c,x,y,z,a+.34,.28,t+.34)
 const main=(c,top)=>{block(c,0,d/2,w,d,.12,top);ledge(ink,.32);ledge(white,top-.25)}
 const spans=(length,step,fn)=>{
  const n=Math.max(1,Math.floor(length/step))
  for(let i=0;i<n;i++)fn(length*((i+.5)/n-.5),length/n)
 }
 const ring=(c,x,y,z,r,line,height,n=16)=>{
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n
   box(c,x+Math.sin(a)*r,y,z+Math.cos(a)*r,2*r*Math.tan(Math.PI/n)+.04,height,line,0,0,a)
  }
 }
 const taper=(c,x,z,size,from,to,n=8)=>{
  for(let i=0;i<n;i++)block(c,x,z,size*(1-i/n),size*(1-i/n),from+(to-from)*i/n,from+(to-from)*(i+1)/n)
 }
 function stack(x,z,base,top,a=1.55,c=brick){
  block(c,x,z,a,a,base,top-.24)
  box(ink,x,top-.27,z,a+.34,.54,a+.34)
  box(gold,x,top-1.22,z,a+.07,.32,a+.07)
 }
 function flag(x,z,base,top,c){
  block(ink,x,z,.14,.14,base,top)
  box(c,x-1.18,top-.82,z,2.38,1.5,.16)
  box(gold,x-1.17,top-.82,z,.56,.56,.2,0,Math.PI/4)
 }
 function gable(x,z,a,t,base,rise,c,face){
  const run=a/2+.38,angle=Math.atan2(rise,run)
  // Keep infill under the slopes, even for the widest pediments.
  const steps=Math.ceil(rise/.17)
  for(let j=0;j<steps;j++)block(face,x,z,a*(1-(j+.54)/steps),t,base+j*rise/steps,base+(j+1)*rise/steps)
  for(const s of sides){
   const len=Math.hypot(run,rise)+.2
   box(c,x+s*run/2,base+rise/2,z,len,.38,t+.66,0,-s*angle)
   box(white,x+s*run/2,base+rise/2,z-t/2-.38,len,.23,.15,0,-s*angle)
  }
  box(ink,x,base+rise+.13,z,.43,.22,t+.68)
 }
 // Recessed ribbon windows wrap around a wing, with solid corner piers.
 function ribbon(x,z,a,t,y,b=1.84,c=glass,frame=white){
  for(const s of sides){
   const front=z+s*t/2,side=x+s*a/2
   box(c,x,y,front,a-1,b,.1)
   // Projecting shades and alternating panes break up the long elevations.
   box(frame,x,y+b/2+.08,front+s*.27,a-.7,.14,.83)
   box(ink,x,y-b/2,front+s*.14,a-.8,.13,.35)
   box(frame,side+s*.26,y+b/2+.08,z,.79,.14,t-.8)
   spans(a-1,2.5,(u,k)=>{
    if(Math.cos(u*1.6+y)>.08)box(Math.sin(u+y)> .68?0xffcb79:0x4488a1,x+u,y-.13*b,front+s*.058,k-.17,b*.72,.014)
   })
   spans(t-1,2.5,(u,k)=>{
    if(Math.sin(u+y)>.05)box(0x43839c,side+s*.058,y-.13*b,z+u,.014,b*.72,k-.17)
   })
   box(shine,x,y+b*.32,front+.065*s,a-1,.16,.04)
   spans(a-1,2.5,(u,k)=>box(frame,x+u+k/2,y,front+.08*s,.18,b,.14))
   box(c,side,y,z,.1,b,t-1)
   box(shine,side+.065*s,y+b*.32,z,.04,.16,t-1)
   spans(t-1,2.5,(u,k)=>box(frame,side+.08*s,y,z+u+k/2,.14,b,.18))
  }
 }
 function windows(y,b=1.8,c=glass,frame=white,step=3.3){
  for(const s of sides){
   spans(w-.8,step,(x,p)=>{
    if(s<0&&y<4&&Math.abs(x-door)<2.55)return
    const z=s<0?0:d
    box(stone,x,y-b*.5-.16,z+s*.2,Math.min(2.58,p*.86),.21,.53)
    box(wood,x,y+b*.5+.2,z+s*.18,Math.min(2.64,p*.88),.18,.56)
    for(const k of sides)box(trim,x+k*Math.min(1.27,p*.38),y,z+s*.12,.25,b+.12,.19)
    box(frame,x,y,z,Math.min(2.3,p*.72),b+.28,.19)
    const lit=(home||diner)&&Math.cos(x*1.8+variant+y+s)>.28
    box(lit?0xffca77:c,x,y,z+s*.11,Math.min(2,p*.65),b,.09)
    box(frame,x,y,z+s*.17,.1,b,.08)
    box(frame,x,y+.19*b,z+s*.17,Math.min(2,p*.65),.12,.09)
    box(frame,x,y-.56*b,z+s*.11,Math.min(2.5,p*.78),.16,.33)
    if(s<0&&y<3&&(local||diner||bakery)&&Math.abs(x-door)>3.55){
     // Window boxes live below the sill, leaving the walk-up to the door open.
     const shelf=y-b*.5-.29
     box(wood,x,shelf,-.4,2.14,.32,.58)
     box(0x438560,x,shelf+.21,-.48,2,.25,.44)
     const tint=[0xff8061,0xf6ce51,0xfff0db][Math.abs(Math.round(x)+variant)%3]
     for(const n of [-1,0,1])box(tint,x+n*.61,shelf+(n?.37:.47),-.58,.29,.22,.24,0,n*.22)
    }
   })
   spans(d-.8,3.65,(z,p)=>{
    box(frame,w/2*s,y,d/2+z,.17,b+.25,Math.min(p*.7,2.36))
    box(c,(w/2+.09)*s,y,d/2+z,.1,b,Math.min(p*.63,2.06))
    box(frame,(w/2+.15)*s,y,d/2+z,.09,b,.11)
   })
  }
 }
 function cross(x,z,width,y,size,back=red){
  for(const s of sides){
   const face=width/2*s
   for(const [a,b,offset,c] of [[size,size,.09,ink],[size*.92,size*.92,.17,back],
       [size*.69,size*.23,.27,white],[size*.23,size*.69,.28,white]]){
    box(c,x,y,z+face+s*offset,a,b,.18)
    box(c,x+face+s*offset,y,z,.18,b,a)
   }
  }
 }
 function clock(x,z,y,r){
  box(ink,x,y,z,r*1.65,r*1.65,.21,0,Math.PI/4)
  for(let i=0;i<6;i++)box(white,x,y,z-.15,r*1.95,r*.52,.13,0,i*Math.PI/6)
  for(let i=0;i<12;i++)box(ink,x+.84*r*Math.cos(i*Math.PI/6),y+.84*r*Math.sin(i*Math.PI/6),z-.23,.12,.12,.09)
  beam(ink,x,y,x-.48*r,y+.4*r,z-.27,.17,.18)
  beam(ink,x,y,x+.11*r,y+.76*r,z-.27,.15,.17)
  box(gold,x,y,z-.4,.32,.32,.11)
 }
 function awning(x,z,y,a,c,depth=.88,side=-1){
  const n=Math.max(3,Math.ceil(a/1.12)|1),k=a/n
  for(let i=0;i<n;i++){
   const u=x+k*(i-(n-1)/2),fabric=i%2?white:c
   box(fabric,u,y,z+side*depth/2,k,.14,depth+.06,side*.24)
   box(fabric,u,y-.12*depth-.15,z+side*depth,k,.35,.11)
  }
 }
 function storefront(c){
  // Keep the middle free for the actual door, which may be off-centre.
  for(const side of sides){
   const start=door+side*2.76,end=side*(w/2-.38),a=(end-start)*side
   if(a>1.35)awning((start+end)/2,-.07,3.27,a,c,1.05)
  }
 }
 function loaf(x,y,z){
  box(wood,x,y-.75,z,5,.49,.76)
  box(0xcd641d,x,y,z,4.9,1.45,.69)
  box(gold,x,y+.33,z-.05,4.35,1.34,.74)
  box(0xffce63,x,y+.98,z-.05,3.47,.33,.69)
  for(const a of [-1.17,0,1.17])box(white,x+a,y+.62,z-.46,.28,.86,.13,0,-.52)
 }

 block(0x758788,0,d/2,w,d,.01,.23)
 if(stage<3){
  const top=[.4,Math.min(4,h*.39),h*.64][stage]
  block(stage===2?plaster:0xb98b65,0,d/2,w-.35,d-.35,.22,top)
  for(const x of [-w/2,0,w/2])for(const z of [0,d]){
   block(wood,x,z,.3,.3,.22,top+.64)
   box(gold,x,top+.56,z,.4,.19,.4)
  }
  for(let y=.42;y<top+.4;y+=2.9)ledge(wood,y)
  return
 }

 // Side elevations are what players see from the cross streets.
 // Keep projections above head height or tight against the wall.
 if(local||kind==='bakery'||kind==='inn'){
  const shop=!home,sail=bakery?0xc04a30:trim
  const eave=kind==='market'?h-2.52:homeEaves[l.b.id]??h-4
  for(const side of sides){
   const x=w/2*side,edge=(c,y,z,width,height,len,offset=.14,tilt=0)=>box(c,x+side*offset,y,z,width,height,len,0,tilt*side)
   for(const z of [.22,d-.22])edge(white,eave/2,z,.32,eave,.46,.02)
   edge(sail,3.19,d/2,.34,.32,d+.24)
   if(shop){
    const n=Math.ceil(d/1.45)
    for(let i=0;i<n;i++){
     const z=(i+.5)*d/n,c=i%2?white:sail
     edge(c,3.13,z,.8,.12,d/n,.34,-.39)
     edge(c,2.85,z,.09,.28,d/n,.69)
    }
    if(eave>5){
     edge(ink,4.94,d*.5,.43,2.45,3.65)
     edge(gold,4.94,d*.5,.12,2.13,3.32,.41)
     edge(sail,4.94,d*.5,.12,1.88,3.07,.49)
     // A cup, basket or loaf in relief.
     edge(white,4.81,d*.5,.13,.59,1.81,.58)
     for(const k of [-1,0,1])edge(diner?white:bakery?gold:[0xf6633c,0x99cd48,gold][k+1],diner?5.35:5.23,d*.5+k*.52,.16,diner?.35:.48,diner?.12:.46,.59)
    }
   }else{
    spans(d-.8,3.65,(u,p)=>{
     edge(white,1.05,d/2+u,.5,.32,Math.min(2.58,p*.84),.24)
     edge(0x468451,1.31,d/2+u,.39,.26,Math.min(2.43,p*.8),.28)
     for(const k of [-1,1])edge(k===1?gold:0xe9625e,1.49,d/2+u+k*.52,.28,.22,.43,.33)
    })
   }
  }
 }
 // Bespoke homes each provide the complete shell. Never superimpose the
 // generic house, whose windows and roof would cut across these elevations.
 if(l.b.id==='House/flats'){
  main(plaster,14)
  for(const y of [2.1,6.6,11.1]){
   windows(y,2.55,glass,white,4)
   for(const x of [-.32,0,.32]){
    if(y===2.1&&Math.abs(w*x-door)<w*.135+1.72)continue
    box(white,w*x,y-1.38,-.72,w*.27,.25,1.65)
    box(trim,w*x,y-.8,-1.5,w*.27,.94,.12)
    box(wood,w*x,y-.31,-1.5,w*.27,.12,.17)
   }
  }
  block(slate,w*.24,d*.7,w*.26,d*.3,14,15)
  return
 }else if(l.b.id==='House/terrace'){
  main(plaster,8)
  for(const y of [2,5.7])windows(y,2.25,glass,white,3)
  for(const x of [-1,0,1]){
   const rise=x===style.variation-1?3:2.12
   gable(w*x/3,d/2,w/3,d,8,rise,roof,x?plaster:white)
   box(trim,w*x/3,8.79,-.24,1.06,1.06,.24,0,Math.PI/4)
   box(white,w*x/3,8.79,-.39,.53,.53,.12,0,Math.PI/4)
   box(ink,w*x/3,4.55,-.48,w*.26,.21,1.12)
   box(trim,w*x/3,5,-1,w*.26,.24,.12)
   for(let j=-3;j<=3;j++)box(white,w*x/3+j*w*.04,4.8,-1,.1,.51,.11)
   stack(w*x/3+2,d*.64,8,11)
  }
  return
 }else if(l.b.id==='House/villa'){
  main(plaster,6.4);windows(1.85);windows(4.8)
  gable(0,d/2,w+.5,d+.5,6.4,1.6,roof,white)
  box(wood,0,3.2,-.85,w,.24,1.9)
  for(const x of [-.45,-.24,.24,.45])if(Math.abs(w*x-door)>1.9)block(white,w*x,-1.55,.32,.32,0,3.2)
  stack(w*.32,d*.61,6.4,h,1.24)
  return
 }else if(kind==='hospital'){
  const snow=0xf4faf8,sea=0x00777e,navy=0x164261
  main(snow,10.6)
  for(const s of sides){
   for(let j=0;j<3;j++){
    const x=s*(w/2-2.18-j*.42)
    box(sea,x,5.53,-.48,.21,10.54,.96)
    box(shine,x,5.53,-.98,.21,10.54,.06)
   }
   const x=s*w*.291
   box(ink,x,.36,-.84,7.4,.72,1.22)
   box(snow,x,.71,-.84,7.58,.16,1.32)
   for(let i=-3;i<=3;i++){
    box(i%2?0x43866a:0x78b054,x+i,1,-.84,.98,.49+.17*Math.cos(i*1.7),1)
    box(i%2?white:gold,x+i,1.29,-1.06,.26,.21,.28)
   }
   box(sea,s*4.2,10.67,-.56,.43,13.88,1.28)
   box(shine,s*4.2,10.67,-1.21,.22,13.88,.06)
   box(red,s*6,3.94,-.48,3.3,.41,1.06)
  }
  for(const y of [2.15,5.8,9.05])ribbon(0,d/2,w,d,y,1.94,navy,snow)
  for(const y of [3.94,10.64])ledge(sea,y)
  const {w:a,center:z,d:t}=hospitalWing(w,d)
  block(snow,0,z,a,t,10.44,17.35)
  for(const y of [12.46,15.67])ribbon(0,z,a,t,y,1.86,glass,snow)
  ledge(sea,17.34,a,t,0,z)
  ledge(snow,17.64,a,t,0,z)
  for(const s of sides){
   box(sea,s*(w/2-1.28),5.56,-.12,1.18,10.28,.41)
   box(sea,s*(w/2-1.28),5.56,d+.12,1.18,10.28,.41)
   box(sea,s*(a/2-1),14.04,z-t/2-.08,.66,6.31,.38)
   // Full-height accent glazing on the stairwells.
   box(sea,s*(w/2+.12),5.53,d*.7,.42,10.25,2.55)
  }
  const tw=8.6,tz=tw/2+.1
  block(navy,0,9.1,tw-.1,1.41,10.5,17.28)
  block(snow,0,tz,tw,tw,3.3,h-.35)
  block(navy,0,-.115,tw-1.03,.42,4,17.35)
  for(let i=-2;i<=2;i++)box(shine,i*1.4,10.7,-.35,.105,13.19,.14)
  for(let i=0;i<5;i++)box(sea,0,4.02+i*3.21,-.32,tw-.4,.36,.35)
  box(sea,0,h-.22,tz,tw+.5,.44,tw+.5)
  cross(0,tz,tw,20.22,6.52)
  // At street height the rear ward obscures the tower. The lower stairwells
  // repeat the symbol so a pedestrian approaching from any block can see it.
  const badge=(axis,s,z,y,size)=>{
  for(const [a,b,u,c] of [[size+.32,size+.32,.05,snow],[size,size,.11,red],
       [size*.74,size*.23,.18,white],[size*.23,size*.74,.2,white]]){
    if(axis==='x')box(c,s*(w/2+.42+u),y,z,.21,b,a)
    else box(c,0,y,z+u,a,b,.21)
   }
  }
  box(sea,0,5.44,d+.18,5.3,10.45,.5)
  badge('z',1,d+.47,6.46,4.6)
  for(const s of sides)badge('x',s,d*.7,6.46,4.6)
  // Helipad on the west wing. The broken white ring stays visible from a high approach.
  const hx=-w/2+4.8,hz=5.22
  box(ink,hx,10.97,hz,8.5,.42,8.5)
  ring(white,hx,11.21,hz,3.52,.28,.09)
  for(const s of sides){
   box(white,hx+s*1.1,11.22,hz,.55,.14,3.8)
   for(const k of sides)box(gold,hx+s*3.96,11.36,hz+k*3.96,.34,.45,.34)
  }
  box(white,hx,11.22,hz,2,.14,.5)
  // A wide emergency canopy and contrasting portal frame the actual entrance.
  for(const s of sides)block(sea,door+s*3.92,-.24,.78,.77,.23,4.26)
  box(ink,door,3.93,-.81,9.88,.47,1.86)
  box(red,door,3.97,-.89,10,.34,1.88)
  for(const s of sides)box(white,door+s*2.58,3.69,-1.36,2.2,.08,.44)
  // The elevated cross is still visible over the town. A second pair marks
  // the entrance when approaching on foot beneath the main tower.
  for(const s of sides){
   box(red,door+s*3.69,3.04,-.83,1.76,1.76,.24)
   box(white,door+s*3.69,3.04,-.97,1.28,.4,.1)
   box(white,door+s*3.69,3.04,-.97,.4,1.28,.1)
  }
  box(sea,0,13.59,-.52,12.6,2.35,.57)
  return
 }

 if(kind==='clinic'||kind==='healer'){
  const a=Math.min(w*.45,6),top=h-4.9
  main(white,top)
  for(let y=2;y<top;y+=3.4)windows(y,1.72,glass,teal)
  box(teal,0,top*.53,d+.18,5,top-.55,.46)
  box(white,0,top*.61,d+.5,3.24,.95,.23)
  box(white,0,top*.61,d+.52,.95,3.24,.23)
  if(kind==='healer')gable(0,d/2,w,d,top,2.62,teal,plaster)
  else ledge(teal,top)
  block(teal,0,a/2,a,a,top-.42,h-.2)
  box(ink,0,h-.15,a/2,a+.44,.3,a+.44)
  cross(0,a/2,a,h-2.55,4.14,kind==='clinic'?red:teal)
 }else if(['castle','prison','fort'].includes(kind)){
  const castle=kind==='castle',body=castle?9:7
  main(plaster,body)
  windows(2.27,1.63,ink,slate)
  windows(5.26,1.87,ink,slate)
  const a=Math.min(5,w*.26,d*.25)
  for(const s of sides){
   for(const z of [a/2,d-a/2]){
    const x=s*(w-a)/2,top=castle?14:kind==='fort'?h-3:h-1
    block(0x748ca0,x,z,a,a,.24,top)
    ledge(ink,top-.36,a,a,x,z)
    ribbon(x,z,a,a,top-1.9,1.15,ink,plaster)
    if(castle)taper(slate,x,z,a+.4,top,top+4.5)
    else for(const k of sides)for(const j of sides)box(plaster,x+k*(a/2-.37),top+.35,z+j*(a/2-.37),.75,.82,.75)
   }
   spans(w,1.6,x=>box(plaster,x,body+.45,s>0?d-.3:.3,.82,1.05,.65))
   spans(d,1.6,z=>box(plaster,s*(w/2-.3),body+.45,d/2+z,.65,1.05,.82))
  }
  if(castle){
   for(const s of sides){
    box(slate,door+2.45*s,4.37,-.23,.88,8.75,.72)
    box(0xaf293b,door+2.45*s,5.58,-.73,1.23,4.4,.18)
    box(gold,door+2.45*s,5.65,-.86,.67,.67,.14,0,.785)
   }
   block(stone,0,d*.53,w*.43,d*.46,body,h-6)
   ribbon(0,d*.53,w*.43,d*.46,h-8,1.78,ink,slate)
   ledge(ink,h-6,w*.43,d*.46,0,d*.53)
   flag(0,d*.52,h-6,h,red)
  }else if(kind==='fort')flag((w-a)/2,a/2,h-3,h,red)
 }else if(['school','college','civic','memorial','church'].includes(kind)){
  const church=kind==='church',school=kind==='school',memorial=kind==='memorial'
  const a=Math.min(6,w*.34),top=church?8.1:school?7.8:memorial?6:9.4
  const finish=school?brick:church?stone:plaster
  main(finish,top)
  if(church){
   windows(3.86,4.1,0x30699f,white,4)
   gable(0,d/2,w,d,top,3.15,slate,white)
   const roseX=Math.abs(door)<3.4?0:door
   box(slate,roseX,5.88,-.24,3.23,3.23,.58,0,.785)
   box(0x207693,roseX,5.88,-.59,2.76,2.76,.24,0,.785)
   for(let i=0;i<4;i++)box(gold,roseX,5.88,-.74,2.94,.18,.12,0,i*Math.PI/4)
   for(const s of sides)block(white,roseX+s*2.45,-.14,.47,.85,.35,top)
   for(const s of sides)spans(d,4,z=>block(white,s*(w/2-.13),d/2+z,.48,.62,.26,top+.1))
  }else{
   windows(2.13,1.92);windows(5.62,2.24)
   ledge(slate,top)
   if(school)gable(0,d/2,w,d,top,1.88,slate,white)
   else{
    const width=w*.71
    spans(width,3.16,x=>{
     if(Math.abs(x-door)<1.88)return
     block(white,x,-.37,.64,.72,.23,top-.44)
     for(const y of [.57,top-.7])box(stone,x,y,-.39,1.07,.6,.92)
    })
    ledge(white,top-.15,width+.92,1,0,-.42)
    gable(0,.48,width+1.36,2.87,top,2.58,slate,stone)
    if(kind==='college'){
     // Open book set into the pediment, with pages, spine and an upper cornice.
     box(slate,0,top+1.18,-1.14,6.07,2.66,.48)
     for(const s of sides){
      box(gold,s*1.23,top+1.1,-1.49,2.47,1.89,.32,0,s*.16)
      box(white,s*1.23,top+1.22,-1.71,2.28,1.72,.21,0,s*.16)
      for(let i=0;i<3;i++)box(ink,s*1.23,top+.82+i*.39,-1.85,1.71,.1,.1,0,s*.16)
     }
    }else if(!memorial)clock(0,-1.29,top+1.1,.84)
    // Copper drum over the central hall.
    const radius=Math.min(w*.21,5.1)
    block(teal,0,d*.59,radius*1.6,radius*1.6,top,h-2.1)
    for(let i=0;i<7;i++)ring(teal,0,top+(h-top-1.3)*(i+.5)/7,d*.59,radius*Math.sqrt(1-(i/7)**2),.88,(h-top-1.3)/7+.02)
    box(gold,0,h-1.06,d*.59,radius*1.22,.54,radius*1.22)
    block(gold,0,d*.59,.32,.32,h-1,h)
   }
  }
  if(church||school){
   const end=h-(church?6:3.5)
   block(white,0,a/2,a,a,top-.12,end)
   ledge(slate,end,a,a,0,a/2)
   taper(church?slate:teal,0,a/2,a+.5,end,h-(church?2.28:.04))
   if(church){
    block(gold,0,a/2,.44,.46,h-2.5,h)
    box(gold,0,h-.89,a/2,2.13,.4,.44)
    box(white,0,end-1.55,-.29,a,3.68,1.02)
    box(ink,0,end-1.63,-.82,a*.52,2.3,.29)
    for(const k of [-1,0,1])box(gold,k*.58,end-1.6,-1,.22,1.82,.11)
   }else{
    box(white,0,end-1.98,-.27,a-.1,4.48,.87)
    clock(0,-.81,end-1.95,1.38)
   }
  }
 }else if(['office','lab','observatory'].includes(kind)){
  const top=kind==='observatory'?9:h-1.8
  main(plaster,top)
  for(let y=2.15;y<top-.25;y+=3.1)ribbon(0,d/2,w,d,y,2.06,kind==='lab'?0x445c96:glass,ink)
  ledge(ink,top)
  for(const s of sides){
   block(trim,s*(w/2-1.44),-.08,.91,.49,.3,top+.36)
   block(trim,s*(w/2-1.44),d+.08,.91,.49,.3,top+.36)
  }
  if(kind==='observatory'){
   const r=7.5
   for(let i=0;i<10;i++){
    const a=r*Math.sqrt(1-(i/10)**2)
    ring(slate,0,9.57+i*.75,d/2,a,.9,.8)
    box(ink,0,9.58+i*.75,d/2,2.64,.8,2*a+.95)
   }
   box(white,0,16.67,d/2,7,.35,7)
   box(0x85a9bd,0,15,d/2-5,2.1,2,10,.43)
   box(ink,0,16.9,d/2-9.2,2.64,2.24,1,.43)
   box(shine,0,17,d/2-9.75,2,1.8,.04,.43)
  }else{
   block(slate,0,d*.5,w*.55,d*.53,top,h)
   box(trim,0,h-.43,d*.5,w*.56,.22,d*.54)
  }
 }else if(['arena','theater','market'].includes(kind)){
  const market=kind==='market',arena=kind==='arena'
  const top=arena?8.2:market?h-2.52:h-3.2
  main(market?plaster:arena?stone:0x8d3552,top)
  windows(1.97,1.8,glass,white)
  if(top>6)ribbon(0,d/2,w,d,top-1.49,1.65,arena?ink:glass,white)
  ledge(roof,top)
  if(arena){
   for(const s of sides)for(const k of sides){
    const x=s*(w/2-2.08),z=d/2+k*(d/2-1.8)
    block(ink,x,z,.42,.42,top,h-.8)
    box(slate,x,h-1,z,5.48,2,.56)
    for(let j=-2;j<=2;j++)for(const a of [-.42,.42])box(0xffef98,x+j,h-1+a,z,.7,.65,.65)
   }
   for(const s of sides)spans(w,3.75,x=>block(white,x,d/2+s*(d/2+.04),.51,.48,3.64,top+.52))
  }else if(market){
   storefront(trim)
   awning(0,d,3.43,w,trim,.65,1)
   if(top>7){
    for(const s of sides){
     box(wood,0,5.11,s>0?d+.19:-.19,w-.36,.5,.44)
     spans(w,3.1,(x,k)=>box(white,x,5.85,s>0?d+.1:-.1,.22,1.23,.22))
     box(teal,0,6.38,s>0?d+.09:-.09,w-.26,.18,.32)
    }
   }
   const n=Math.max(1,Math.round(w/11)+(style.variation===2&&w>13?1:0))
   for(let i=0;i<n;i++)gable(w*((i+.5)/n-.5),d/2,w/n-.48,d,top+.07,2.16,i%2?trim:roof,white)
  }else{
   const marque=w*.75
   box(ink,0,6,-.48,marque,2.8,1.1)
   box(gold,0,6,-1.07,marque-.3,2.43,.18)
   box(0xa82746,0,6,-1.18,marque-.86,1.84,.09)
   spans(marque-.34,1,x=>{for(const y of [4.96,7.04])box(white,x,y,-1.21,.22,.22,.25)})
   for(const s of sides)block(gold,s*(w/2-.96),-.14,.7,.64,.25,h-.7)
   box(trim,0,top+.4,.8,7.1,2,2.5)
   for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5
    beam(gold,0,top+.85,Math.sin(a)*2.16,top+.85+Math.cos(a)*2.16,-.67,.87,.54)
   }
  }
 }else if(['forge','workshop','factory','warehouse','mine','yard','water','treatment'].includes(kind)){
  const forge=kind==='forge',store=kind==='warehouse'
  const top=store?7.72:6.4
  main(forge?brick:plaster,top)
  ribbon(0,d/2,w,d,top-1.54,1.42,forge?0xf48027:glass,ink)
  windows(1.95,1.7,forge?0xffc745:glass,ink,4)
  const n=store?2:3
  for(let i=0;i<n;i++){
   const x=w*((i+.5)/n-.5)
   gable(x,d/2,w/n-.47,d,top,1.86,roof,forge?wood:stone)
  }
  if(forge||kind==='factory'){
   for(let i=0;i<2;i++)stack(w*.32-i*3.23,d*.56,top,h-i*2.12,2.09,brick)
   if(forge){
    // Oversized steel anvil and a brass maker's mark against the lit clerestory.
    box(ink,0,7.17,-.71,6.45,3.54,.78)
    box(gold,0,7.17,-1.13,6.1,3.21,.14)
    box(ink,0,8,-1.29,4.58,.61,.32)
    box(ink,-.52,7.32,-1.31,2.28,.91,.32)
    box(ink,-.52,6.74,-1.3,1.27,.6,.31)
    box(ink,-.52,6.24,-1.31,3.06,.46,.32)
    beam(ink,.12,7.02,2.28,8.07,-1.32,.37,.31)
   }
  }else if(kind==='mine'||kind==='yard'){
   for(const s of sides)beam(trim,s*3.45,top,s*1.28,h-1.5,d/2,.63,2.75)
   const len=kind==='yard'?w*.84:w*.5
   box(gold,0,h-.88,d/2,len,1.32,1.85)
   box(ink,len*.41,h-2.94,d/2,.18,3.45,.18)
   box(trim,len*.41,h-4.66,d/2,.8,.52,.8)
   block(ink,-len*.36,d/2,2,2,h-2.72,h)
  }else if(kind==='water'&&l.b.id==='Infrastructure/bridge'){
   // The bridge hall has a suspended truss profile above the ridge.
   for(const s of sides){
    const x=s*w*.35
    block(brick,x,d/2,2.15,3,top,h-.4)
    box(white,x,h-.24,d/2,2.76,.48,3.42)
    beam(ink,x,h-1,0,9.6,d/2,.34,.7)
    for(const j of [.25,.5,.75])block(white,x*j,d/2,.22,.36,8.32,9.6+j*(h-10.6))
   }
   box(ink,0,8.6,d/2,w*.75,.61,1.32)
  }else if(kind==='water'&&l.b.id==='Infrastructure/gatehouse'){
   for(const s of sides){
    const x=s*w*.33
    block(stone,x,3,5.3,5.3,top,h-3.2)
    ledge(ink,h-3.35,5.5,5.5,x,3)
    taper(roof,x,3,5.62,h-3.2,h)
    box(ink,x,10,.23,.62,2.1,.35)
   }
  }else if(kind==='water'&&l.b.id==='Infrastructure/docks'){
   for(const s of sides){
    const x=s*w*.22
    block(wood,x,d*.45,.41,.42,top,h)
    for(let i=0;i<7;i++){
     const span=4.5*(1-i/7)
     box(i%2?white:0xfce4b2,x-span*.5,8.9+i*.77,d*.45,span,.78,.2)
    }
    flag(x,d*.45,h-1.8,h,red)
   }
  }else if(kind==='water'){
   block(stone,0,d/2,6,6,top,11)
   for(const s of sides)block(wood,s*2.4,d/2,.46,.76,10.95,13)
   box(wood,0,12.33,d/2,5.48,.36,.38)
   box(ink,0,11.8,d/2,.14,1.18,.16)
   box(shine,0,11.43,d/2,.92,.77,.76)
   gable(0,d/2,6.6,6.2,12.86,1.91,roof,white)
  }else if(kind==='treatment'){
   for(const s of sides){
    const x=s*w*.23
    block(slate,x,d/2,3,3,top,h-4)
    block(shine,x,d/2,5.32,5.32,h-4.14,h-.36)
    box(ink,x,h-.22,d/2,5.67,.44,5.67)
    box(white,x,h-1.44,d/2,5.39,.36,5.39)
   }
  }else if(!store){
   stack(-w*.33,d*.62,top,h,1.26,slate)
   const trade=l.b.name
   if(/Tailor|Weaver|Embroiderer|Clothier|Dyer/.test(trade)){
    // Spools of dyed thread.
    for(let i=-1;i<=1;i++){
     const x=i*2.51,y=7.05-.52*Math.abs(i)
     box([teal,trim,red][i+1],x,y,-.56,1.83,3,.83)
     for(const s of sides)box(gold,x,y+1.46*s,-.56,2.23,.35,.92)
     for(let j=-1;j<=1;j++)box(white,x,y+.47*j,-1.01,1.71,.09,.09,0,.21)
    }
   }else if(/Wheelwright|Cooper|Carpenter|Cabinetmaker/.test(trade)){
    box(wood,0,6.56,-.51,5.2,5.2,.59)
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6
     box(gold,2*Math.cos(a),6.56+2*Math.sin(a),-1,.34,1.13,.32,0,a)
     if(i%2===0)beam(gold,0,6.56,2*Math.cos(a),6.56+2*Math.sin(a),-1.11,.22,.31)
    }
    box(ink,0,6.56,-1.37,.68,.68,.32)
   }else if(/Bowyer|Fletcher/.test(trade)){
    box(wood,0,6.54,-.54,5.8,4.25,.38)
    beam(white,-2.45,6.54,2.34,6.54,-.86,.16,.2)
    for(const s of sides){
     beam(gold,-1.67,6.54+1.87*s,.47,6.54+.78*s,-.88,.27,.26)
     beam(gold,.47,6.54+.78*s,.47,6.54,-.88,.27,.26)
     beam(white,2.34,6.54,1.47,6.54+.62*s,-.86,.18,.2)
    }
   }
  }
 }else{
  const mill=kind==='mill',barn=kind==='barn',bake=kind==='bakery',inn=kind==='inn'
  const top=barn?6.31:mill?6:h-4
  const c=barn?0xb74d39:plaster
  main(c,top)
  windows(1.86,1.7,bake?gold:glass,wood)
  if(top>=6)windows(4.85,1.57,glass,wood,3.9)
  if(top>=9)windows(7.95,1.73,glass,wood)
  for(const s of sides){
   const z=s>0?d+.03:-.03
   for(const k of sides)box(wood,k*(w/2-.3),top/2,z,.39,top,.29)
   if(top>=6)box(wood,0,3.34,z,w,.32,.33)
  }
  const r=barn?4.57:home?[3.34,3.06,3.48][variant]:2.86
  gable(0,d/2,w,d,top,r,roof,c)
  for(const s of sides)beam(wood,0,top+r-.4,s*w*.41,top+.08,-.15,.27,.29)
  if(mill){
   const x=0,y=12
   block(stone,x,3,6,6,top,h-2)
   taper(roof,x,3,7,h-2,h)
   box(ink,x,y,-.59,.68,.68,1.44)
   for(let i=0;i<4;i++){
    const a=.57+i*Math.PI/2,cs=Math.cos(a),sn=Math.sin(a)
    beam(wood,x,y,x+6.93*cs,y+6.93*sn,-.96,.46,.4)
    beam(white,x+1.72*cs,y+1.72*sn,x+6.45*cs,y+6.45*sn,-1.14,1.2,.22)
   }
   box(gold,0,y,-1.33,1.43,1.43,.32,0,.42)
  }else if(barn){
   block(0x8099a2,w*.34,d*.6,4.52,4.52,top,h-1.64)
   taper(white,w*.34,d*.6,5.16,h-1.64,h)
   box(wood,0,7.38,-.32,3.65,3.14,.34)
   for(const s of sides)beam(white,-1.6,7.38+s*1.32,1.6,7.38-s*1.32,-.54,.27,.19)
  }else{
   stack(w*.32,d*.61,top,h,bake?2:1.24)
   if(bake){
    storefront(0xd35a33)
    const x=Math.max(-w/2+3.5,Math.min(w/2-3.5,door))
    box(wood,x,7.72,-.5,6.84,3.19,.75)
    box(0x802f25,x,7.72,-.9,6.41,2.83,.11)
    loaf(x,7.55,-1.32)
   }else if(inn){
    storefront(trim)
    // Dining badge over the real entrance. Two warm dormers and a recessed
    // chimney break up the long roof so the inn reads well from overhead.
    box(wood,door,6.56,-.66,5.48,5.07,.51)
    box(gold,door,6.56,-.95,5.22,4.82,.12)
    box(trim,door,6.56,-1.04,4.91,4.53,.12)
    box(white,door,6.16,-1.16,3.44,.57,.19)
    box(white,door,5.71,-1.16,2.77,.44,.19)
    box(gold,door,5.38,-1.16,2.02,.26,.19)
    for(let i=-1;i<=1;i++)for(const s of sides)
     box(white,door+i*.89,7.36+s*.38,-1.16,.22,.87,.19,0,s*.34)
    stack(-w*.32,d*.7,top,h-.58,1.31)
   }else if(home){
    // A sheltered, pitched entry and a small attic light on the cottage.
    gable(door,.42,4.69,2.46,3.7,1.29,roof,white)
    box(trim,door,4.08,-.89,.62,.62,.16,0,.785)
    for(const s of sides)block(wood,door+s*2.21,-.62,.21,.24,.09,3.7)
    if(top<6){
     box(wood,0,top+1.65,-.23,1.85,1.41,.42)
     box(0xffc769,0,top+1.65,-.46,1.48,1.09,.11)
     box(white,0,top+1.65,-.57,.11,1.11,.13)
    }
   }
   if(!bake&&top>=6){
    for(const s of sides){
     const x=s*w*.26
     box(wood,x,top+.47,.66,2.34,1.71,1.49)
     box(shine,x,top+.48,-.12,1.69,1.12,.19)
     box(white,x,top+.48,-.23,.16,1.23,.11)
     gable(x,.64,2.54,1.49,top+1.32,.87,roof,plaster)
    }
   }
  }
 }
}
