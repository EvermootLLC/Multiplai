import {uplands} from './uplands.js?v=high1'
import {district} from './districts.js?v=quay4'
import {paintHills,roadDistance} from './hill-roads.js?v=lanes1'
import {elevation} from './terrain.js?v=high1'
import * as T from './three.module.min.js'
import {width,depth,parcels} from './land.js?v=plots1'

// Tiny Town landscape v1. Local visual variation must never affect the simulation RNG.
function sequence(seed){
 let state=seed>>>0
 return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
}

// Tileable luminance detail. World-space UVs keep the surface seamless across plots.
function grain(random,paving=false){
 const size=256,bytes=new Uint8Array(size*size*4)
 const tiles=Array.from({length:16},()=>.92+random()*.08)
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++){
  let c=232+random()*19
  if(paving){
   c*=tiles[(x>>6)+4*(y>>6)]
   if(x%64<2||y%64<2)c*=.77
   else if(x%64===2||y%64===2)c=255
  }else{
   c+=6*Math.sin(x*Math.PI/32)*Math.cos(y*Math.PI/64)
   if(random()<.015)c-=32
  }
  c=Math.min(255,c)
  bytes[i++]=c;bytes[i++]=c;bytes[i++]=c
  bytes[i++]=255
 }
 const texture=new T.DataTexture(bytes,size,size)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}

// Partition the flat field into nonoverlapping faces. No almost-coplanar roads
// fighting grass or showing through the ankles of a walking character.
export function grounds(scene,seed=1729,freeLand=false){
 if(freeLand)return uplands(scene,grain(sequence(seed)),sequence(seed+173))
 const random=sequence(seed),layers=[]
 function rect(x,z,w,d,color,paved=false){
  layers.push({left:x-w/2,right:x+w/2,top:z-d/2,bottom:z+d/2,color,paved})
 }
 rect(0,0,width,depth,0x8cb477)
 const lane=0x536779,curb=0xc2c5bb
 for(const {x,z,col,row} of parcels){
  rect(x,z+13,40,30,(col+row)%2?0xa7c883:0x9ec581)
  for(const side of [-1,1]){
   rect(x+side*19,z-.85,2,.14,0xffebb7)
   rect(x+side*19.93,z+.12,.14,2,0xffebb7)
  }
  if(!col){
   const main=z===11
   rect(0,z-(main?5:6),width-2,main?8.4:5,curb)
   rect(0,z-(main?5:6),width-2,main?7.9:4.48,lane)
  }
 }
 for(let i=-2;i<=2;i++)for(const [z,d] of [[-78,82],[63,112]]){
  rect(44*i,z,5,d,curb)
  rect(44*i,z,4.48,d,lane)
 }
 // Continuous walking strips connect lot entrances and transit platforms.
 for(const {x,z} of parcels){
  const main=z===11,span=main ? .8 : 3.5
  rect(x,z-span/2,39,span,0xd6c9af,true)
 }
 rect(10,-5,29.4,13.4,0xb48b66)
 rect(10,-5,29,13,0xe9c59a,true)
 for(const s of [-1,1]){
  rect(10+s*14,-5,.21,12.24,0x488980)
  rect(10,-5+s*6,28,.21,0x488980)
  rect(10,-5+s*5.75,27.7,.07,0xffedc2)
 }
 const cuts=(rects,k,v)=>[...new Set(rects.flatMap(o=>[o[k],o[v]]))].sort((a,b)=>a-b)
 const subdivide=cuts=>cuts.flatMap((v,i)=>{
  if(!i)return [v]
  const span=v-cuts[i-1],steps=Math.ceil(span/3)
  return Array.from({length:steps},(_,j)=>v-span*(steps-1-j)/steps)
 })
 const grid=(cuts,from,to)=>[...new Set([...cuts,...Array.from({length:to-from+1},(_,i)=>from+i)])].sort((a,b)=>a-b)
 const zs=grid(subdivide(cuts(layers,'top','bottom')).filter(z=>z<=-37||z>=2||layers.some(l=>l.top===z||l.bottom===z)),-37,2)
 layers.reverse()
 const meadow=new T.Color(0x449d68)
 const position=[],color=[],uv=[],indices=[[],[]],paint=new T.Color()
 // Reuse vertices between adjacent cells without merging paint or UV seams.
 let nextRow=new Map()
 for(let j=1;j<zs.length;j++){
  const row=nextRow
  nextRow=new Map()
  const z=zs[j-1],v=zs[j],mz=(z+v)/2
  const strip=layers.filter(o=>mz>o.top&&mz<o.bottom)
  const edges=cuts(strip,'left','right')
  const xs=mz>-37&&mz<2?grid(edges,-132,132):subdivide(edges)
  for(let i=1;i<xs.length;i++){
   const x=xs[i-1],u=xs[i],mx=(x+u)/2
   const layer=strip.find(o=>mx>o.left&&mx<o.right)
   const k=layer.paved?4:10
   const corner=(a,b,cache)=>{
    const key=a+':'+layer.color+':'+k
    const shared=cache.get(key)
    if(shared!==undefined)return shared
    const index=position.length/3
    cache.set(key,index)
    position.push(a,elevation(a,b)-.003,b);uv.push(a/k,b/k)
    paint.setHex(layer.color)
    if(layer.color===lane)paint.multiplyScalar(.97+.04*Math.cos(a*.56+b*.32))
    if(layer.color===0x8cb477||layer.color===0xa7c883||layer.color===0x9ec581){
     const wave=Math.sin(a*.31+b*.16+Math.sin(b*.47))+Math.cos(b*.36-a*.11)+.52*Math.sin(b*.76+a*.49)
     paint.lerp(meadow,.35+.11*wave).multiplyScalar(.91+.124*wave)
    }
    color.push(paint.r,paint.g,paint.b)
    return index
   }
   const a=corner(x,z,row),b=corner(x,v,nextRow),c=corner(u,v,nextRow),d=corner(u,z,row)
   indices[+layer.paved].push(a,b,c,a,c,d)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices.flat())
 geometry.addGroup(0,indices[0].length,0)
 geometry.addGroup(indices[0].length,indices[1].length,1)
 geometry.computeVertexNormals()
 // Shared normals across duplicated UV and land-use seams.
 const normal=geometry.attributes.normal
 const up=new T.Vector3()
 for(let i=0;i<normal.count;i++){
  const x=position[3*i],z=position[3*i+2]
  if(z< -37||z>2)continue
  up.set(elevation(x-1,z)-elevation(x+1,z),2,elevation(x,z-1)-elevation(x,z+1)).normalize()
  normal.setXYZ(i,up.x,up.y,up.z)
 }
 // Share vertex buffers but bound each section by its own indices, so
 // portrait cameras need only submit the visible part of the ridge.
 const materials=[false,true].map(paving=>new T.MeshLambertMaterial({
  vertexColors:true,map:grain(random,paving)
 }))
 if(typeof document!=='undefined')paintHills(materials[0],T)
 const sections=new Map(),point=new T.Vector3()
 for(let layer=0;layer<2;layer++){
  const list=indices[layer]
  for(let i=0;i<list.length;i+=6){
   const k=list[i]*3,x=position[k],z=position[k+2]
   const key=Math.floor((x+132)/44)+(z< -37?0:z<2?6:12)
   if(!sections.has(key))sections.set(key,{parts:[[],[]],bounds:new T.Box3()})
   const {parts,bounds}=sections.get(key)
   for(let j=i;j<i+6;j++){
    parts[layer].push(list[j])
    bounds.expandByPoint(point.fromArray(position,list[j]*3))
   }
  }
 }
 for(const {parts,bounds} of sections.values()){
  const g=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(geometry.attributes))g.setAttribute(name,attribute)
  g.setIndex(parts[0].concat(parts[1]))
  g.addGroup(0,parts[0].length,0)
  if(parts[1].length)g.addGroup(parts[0].length,parts[1].length,1)
  g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  const ground=new T.Mesh(g,materials)
  ground.userData.terrain=true;ground.receiveShadow=true
  scene.add(ground)
 }
 compass(scene)
 const patches=[]
 verges(scene,sequence(seed+42),patches)
 const breeze=groves(scene,sequence(seed+87),patches)
 const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)')
 scene.userData.landscape=(cam,now)=>{
  breeze.value=calm.matches?0:now*.001
  for(const m of patches)m.visible=m.geometry.boundingSphere.center.distanceToSquared(cam.position)<54*54
 }
}

// Road paint stays batched. Grass is culled in 32 m sections. The lane markings follow the same interrupted avenues as the ground.
function verges(scene,rng,patches){
 const paint={pos:[],colors:[],idx:[]},tiles=new Map(),tint=new T.Color()
 let dest=paint
 function quad(c,a,b,d,e){
  const {pos,colors,idx}=dest
  const n=pos.length/3
  pos.push(...a,...b,...d,...e)
  tint.setHex(c)
  for(let i=0;i<4;i++)colors.push(tint.r,tint.g,tint.b)
  idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 function patch(x,z,scale){
  if(roadDistance(x,z)<4.2)return
  const key=Math.floor((x+16)/32)+16*Math.floor((z+16)/32)
  if(!tiles.has(key))tiles.set(key,{pos:[],colors:[],idx:[]})
  dest=tiles.get(key)
  for(let j=0;j<8;j++){
   const u=x+(rng()-.5)*scale,v=z+(rng()-.5)*.38
   const h=.08+rng()*.19,a=rng()*6.28,dx=Math.cos(a)*.063,dz=Math.sin(a)*.063
   quad([0x407e46,0x75ac38,0xb2ce4b,0x619d52][j%4],[u-dx,0,v-dz],[u+dx,0,v+dz],
    [u+dz+dx*.25,h,v-dx+dz*.25],[u+dz-dx*.25,h,v-dx-dz*.25])
   if(j===1||j===4){
    quad(0x478044,[u-.016,0,v],[u+.016,0,v],[u+.016,h,v],[u-.016,h,v])
    const k=h+.04
    for(const s of [-1,1])quad(j===1?0xffbf24:0xfff9cf,[u-.055,h-.03,v],[u+.055,h-.03,v],[u+.076,k,v+s*.066],[u-.076,k,v+s*.066])
   }
  }
  dest=paint
 }
 function street(x,z,len,vertical){
  const main=!vertical&&z===6
  const p=(a,b)=>vertical?[x+b,.002,z+a]:[x+a,.002,z+b]
  const stripe=(a,b,w,d,c)=>quad(c,p(a,b),p(a,b+d),p(a+w,b+d),p(a+w,b))
  let start=0
  const edges=end=>{if(end>start)for(const s of [-1,1])stripe(start,(main?3.73:2.03)*s-.035,end-start,.07,0xe9e4cd)}
  for(let i=0;i<len;i++){
   const [u,,v]=p(i,0)
   if(main&&(roadDistance(u+.5,v)<3.7||Math.abs(u+.5-44*Math.round((u+.5)/44))<3&&Math.abs(u)<100)){edges(i);start=i+1;continue}
   if(vertical&&v<10&&v>=7|| (vertical?parcels.some(o=>Math.abs(v-o.z+6)<3):((v>6||v<-37)&&Math.abs(u-44*Math.round(u/44))<3&&Math.abs(u)<100))){edges(i);start=i+1;continue}
   if(i%4===0&&!(main&&u>8&&u<12))stripe(i,0,1,.105,0xffcf6a)
   for(const s of [-1,1]){
    stripe(i,(main?4.07:2.37)*s-.124,.962,.248,i%3?0xd9d6c5:0xb8b7ab)
    if(main)continue
    const [a,,b]=p(i,2.85*s)
    if(rng()<.17&&!(b>1&&b<3&&a>-5&&a<25)&&
       !parcels.some(o=>b<o.z&&b>=o.z-3.5&&Math.abs(o.x-a)<20))patch(a,b,.48)
   }
  }
  edges(len)
 }
 // Color-key the paved approach and soften the seams between lots.
 // Avoid the transit gates, doors, road surface and vehicle parking.
 for(const {x,z,row} of parcels){
  const {accent}=district([1,2,4,5,6].indexOf(row))
  const strip=(u,v,w,d,c)=>quad(c,[u,.008,v],[u,.008,v+d],[u+w,.008,v+d],[u+w,.008,v])
  for(const s of [-1,1]){
   const u=x+s*12.5
   // Inset the cream paving stones instead of drawing two coplanar quads.
   let left=u-6.3
   for(let i=-2;i<=2;i++){
    const edge=u+2*i-.12
    strip(left,z-.59,edge-left,.24,accent)
    strip(edge,z-.59,.24,.24,0xffedcb)
    left=edge+.24
   }
   strip(left,z-.59,u+6.3-left,.24,accent)
   if(row!==4)for(let i=0;i<3;i++)strip(x+s*17-.6,z-1.18-i*.71,1.2,.48,accent)
  }
 }
 for(const o of parcels)if(!o.col)street(-131,o.z===11?6:o.z-6,262,false)
 for(let i=-2;i<=2;i++){street(i*44,-119,82,true);street(i*44,7,112,true)}
 for(let i=-4;i<25;i++){
  if(i<9||i>11)patch(i,-12.2,1)
 }
 for(let i=-1;i<=1;i++){
  const x=9.51+i
  quad(0xeccfa6,[x,.003,1.65],[x,.003,2.71],[x+.97,.003,2.71],[x+.97,.003,1.65])
  quad(0xfff4ce,[x+.18,.004,2.75],[x+.18,.004,9.56],[x+.76,.004,9.56],[x+.76,.004,2.75])
 }
 const leaves=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 for(const tile of [paint,...tiles.values()]){
  const {pos,colors,idx}=tile
  const geo=new T.BufferGeometry()
  for(let i=0;i<pos.length;i+=3)pos[i+1]+=elevation(pos[i],pos[i+2])
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,leaves)
  mesh.userData.inlay=true;mesh.receiveShadow=true;scene.add(mesh)
  if(tile!==paint){mesh.userData.plants=true;geo.computeBoundingSphere();patches.push(mesh)}
 }
}

function compass(scene){
 const position=[],color=[],paint=new T.Color()
 const circle=(a,r)=>[10+Math.sin(a)*r,.002,-2.25-Math.cos(a)*r]
 function triangle(a,b,c,tint){
  position.push(...a,...b,...c)
  paint.setHex(tint)
  for(let i=0;i<3;i++)color.push(paint.r,paint.g,paint.b)
 }
 const teal=0x448982,light=0xffedca,brass=0xc98750
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32,b=(i+1)*Math.PI/32
  for(const [inner,outer,tint] of [[2.86,2.94,teal],[2.72,2.86,light],[2.67,2.72,teal],[i%4?2.57:2.44,2.63,brass]]){
   triangle(circle(a,outer),circle(b,outer),circle(a,inner),tint)
   triangle(circle(b,inner),circle(b,outer),circle(a,inner),tint)
  }
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,tip=circle(a,i%2?1.58:2.26)
  triangle(tip,circle(a-Math.PI/8,.52),circle(0,0),i%2?brass:teal)
  triangle(tip,circle(a+Math.PI/8,.52),circle(0,0),light)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.computeVertexNormals()
 const rose=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 rose.userData.inlay=true;rose.receiveShadow=true
 scene.add(rose)
}

function atmosphere(scene){
 // A screen-aligned gradient costs one background quad and works with the
 // existing wireframe toggle. Keep fog close to the horizon colour.
 const bytes=new Uint8Array(128*4)
 const horizon=new T.Color(0xd6edea),sky=new T.Color(0x73c5ed),color=new T.Color()
 for(let i=0;i<128;i++){
  color.copy(horizon).lerp(sky,Math.pow(Math.max(0,(i-28)/99),.64)).convertLinearToSRGB()
  bytes.set([color.r*255,color.g*255,color.b*255,255],i*4)
 }
 const image=new T.DataTexture(bytes,1,128)
 image.magFilter=image.minFilter=T.LinearFilter
 image.colorSpace=T.SRGBColorSpace;image.needsUpdate=true
 scene.background=image
 if(scene.fog)scene.fog.color.setHex(0xc1e2e5)
}

export function shoreline(scene,seed=1729){
 atmosphere(scene)
 const random=sequence(seed)
 const pieces=[[],[],[],[],[]]
 const box=(...args)=>pieces[0].push(args)
 const fir=(...args)=>pieces[1].push(args)
 const rock=(...args)=>pieces[2].push(args)
 const tower=(...args)=>pieces[3].push(args)
 const wave=(...args)=>pieces[4].push(args)
 const foam=0xfff4d8,ink=0x294759,cedar=0x936447,red=0xe45238
 const X=width/2,Z=depth/2
 function tree(x,y,z,h,reserved){
  const pointed=random()<.74
  const tip=pointed?(random()<.45?0x499575:0x378769):null
  if(reserved)return
  box(cedar,x,y+h*.23,z,.16*h,.49*h,.16*h)
  if(pointed){
   const r=h*.31
   fir(0x24675a,x,y+h*.52,z,r,h*.55,r,.33)
   fir(tip,x,y+h*.82,z,r*.75,h*.56,r*.75)
  }else{
   rock(0x659853,x,y+h*.63,z,h*.36,h*.32,h*.36,.54)
   rock(0x91ad52,x+h*.08,y+h*.82,z,h*.29,h*.3,h*.3,.22)
  }
 }
 for(const side of [-1,1]){
  // Match land.js rails. The open channels between the headlands show water.
  for(const axis of [0,1]){
   const radius=axis?Z:X
   // Cap both ends on the land. A thin retaining wall closes the gap
   // between the field (y=-.003) and the waterline (y=-.94).
   box(0x6c736f,axis?side*(X-.16):0,-.59,axis?0:side*(Z-.16),axis?.32:width,1.174,axis?depth-.64:.32)
   for(let i=-radius+2;i<radius;i+=4){
    const x=axis?side*(X-.5):i,z=axis?i:side*(Z-.5)
    box(cedar,x,.3,z,.25,.65,.25)
    box(foam,x,.66,z,.27,.09,.27)
   }
   box(cedar,axis?side*(X-.5):0,.37,axis?0:side*(Z-.5),axis?.11:width,.13,axis?depth:.11)
   for(let i=0;i<92;i++){
    const along=(random()*2-1)*radius,out=3+random()*23
    const x=axis?side*(X+out):along,z=axis?along:side*(Z+out)
    wave(i%5?0x66c4cc:0xc8eee1,x,-.916,z,.7+random()*2.4,1,.15+random()*.22)
   }
  }
  for(let i=0;i<15;i++){
   const x=side*(X+19+random()*7),z=(i-7)*17,h=7+random()*17
   rock(i%2?0x518974:0x6d9b78,x,-3,z,17,h,18,random()*.5)
   for(let j=0;j<3;j++){
    const a=side*(X+7+random()*4),b=z+8*j-8
    box(0x678875,a,.28,b,8,3,8.1)
    // Keep the shipyard and observatory foundations free of trees.
    const reserved=side<0?Math.abs(b-26)<9||Math.abs(b-49)<9:Math.abs(b+45)<12||Math.abs(b+25)<9
    tree(a,1.78,b,4.5+random()*7,reserved)
   }
  }
  for(let i=0;i<12;i++){
   const x=(i-5.5)*22,z=side*(Z+23+random()*5)
   const height=13+random()*24
   rock(i%2?0x598f8b:0x557f87,x,-2,z+side*16,31,height,22,random()*.4)
   if(i===4||i===6||i===9)continue
   box(0x719377,x,.22,z,21,3.8,19)
   box(0x92b26c,x,2.16,z,21,.12,19)
   for(let j=0;j<3;j++){
    const a=x+6*(j-1),c=z-side*5.8,h=3.3+random()*3.3
    tree(a+1.5,2.22,z+2,5+random()*8)
    box([foam,0xffca82,0xc5dad0,0xeb9264][(i+j)%4],a,2.22+h/2,c,4.5,h,5)
    const roof=[0xb54532,0x337478,0x405775][(i+j)%3]
    box(roof,a,2.26+h,c,5,.33,5.5)
    box(roof,a,2.75+h,c,3.3,.66,5.5)
    box(roof,a,3.35+h,c,1.65,.55,5.5)
    box(0x744e41,a+1.1,3.4+h,c+.9,.59,1.56,.73)
    for(const dx of [-1,1])box(ink,a+dx,2.15+h*.58,c-side*2.54,.85,1.47,.13)
   }
  }
  // Small sailboats are outside the field, at the level of quay.js?v=hud7's sea.
  for(const i of [4,6,9]){
   const x=(i-5.5)*22,z=side*(Z+11)
   box(cedar,x,-.59,z,5.2,.92,1.84)
   box(foam,x,-.08,z,5.36,.18,1.95)
   box(ink,x,2.96,z,.12,6,.12)
   for(let j=0;j<5;j++){
    const w=(5-j)*.41
    box(foam,x-w*.5,1+j*.96,z,w,.96,.11)
    box(i===6?red:0xe5ac3e,x+w*.41,1+j*.87,z,w*.8,.87,.09)
   }
  }
 }
 // Beyond the playable shore, shipyard cranes point west and a
 // stepped observatory marks the eastern ridge. North keeps its beacon.
 for(let i=0;i<2;i++){
  const x=-X-6-i*5,z=26+i*23,h=28-i*7
  box(ink,x,1,z,10,5,11)
  for(const k of [-1,1])box(0xc54e2f,x,2+h/2,z+k*1.64,2.1,h,1.41)
  for(let j=0;j<4;j++)box(ink,x,4+j*h*.24,z,2.23,.76,4.72)
  box(0xf8a737,x,h+2,z-5,2.6,1.76,25)
  box(ink,x,h+1,z+5,3.36,4.2,4)
  box(foam,x,h+4,z,3,3,5)
  box(ink,x,h+4,z-1,3.13,1.34,3.2)
  for(const k of [-1,1])box(ink,x+k*.4,h-4,z-14,.16,10,.17)
  box(red,x,h-9,z-14,2,.94,1.4)
 }
 for(const [x,z,h,r] of [[X+8,-45,21,8],[X+9,-25,14,5]]){
  tower(foam,x,h/2,z,r,h,r)
  for(const y of [h-1,h-5])tower(ink,x,y,z,r+.47,1.1,r+.47)
  for(let i=0;i<6;i++){
   const a=r*Math.sqrt(1-(i/6)**2)
   tower(0x217978,x,h+(i+.5)*r/6,z,a,r/6+.03,a)
  }
  box(ink,x,h+r+1.6,z,.38,4,.38)
  box(red,x,h+r+3.49,z,.83,.83,.83)
 }
 const x=17,z=-Z-11
 box(0x526f72,x,.54,z,12,3.5,10)
 for(let n=0;n<5;n++)tower(n%2?red:foam,x,4.04+n*3.5,z,3.75-n*.32,3.5,3.75-n*.32)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  box(ink,x+3.46*Math.sin(a),20.64,z+3.46*Math.cos(a),.15,1.12,.15)
  box(ink,x+3.38*Math.sin(a+.262),21.2,z+3.38*Math.cos(a+.262),1.88,.15,.16,a+.262)
 }
 for(let i=0;i<4;i++)box(ink,x,5+i*3.5,z+3.6-i*.32,.92,1.64,.32)
 tower(ink,x,20,z,3.7,.53,3.7)
 tower(0xffc350,x,21.63,z,1.92,2.8,1.92)
 for(const dx of [-1,1])for(const dz of [-1,1])box(ink,x+dx*1.45,21.63,z+dz*1.45,.22,3,.22)
 fir(red,x,24.08,z,3.18,2.35,3.18)
 box(ink,x,25.56,z,.19,1.76,.19)
 const shapes=[new T.BoxGeometry(),new T.ConeGeometry(1,1,7),new T.IcosahedronGeometry(1),new T.CylinderGeometry(1,1,1,10),new T.PlaneGeometry().rotateX(-Math.PI/2)]
 const material=new T.MeshLambertMaterial()
 const node=new T.Object3D(),color=new T.Color()
 for(const [index,items] of pieces.entries()){
  const mesh=new T.InstancedMesh(shapes[index],material,items.length)
  items.forEach(([tint,x,y,z,w,h,d,yaw=0],i)=>{
   node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.y=yaw;node.updateMatrix()
   mesh.setMatrixAt(i,node.matrix);mesh.setColorAt(i,color.setHex(tint))
  })
  mesh.userData.horizon=true;scene.add(mesh)
 }
}

// Baked crown lighting and a shared wind uniform keep planting independent of simulation ticks.
function groves(scene,rng,patches){
 const conifer=new T.ConeGeometry(1,1,7).toNonIndexed()
 const breeze={value:0},crown=new T.IcosahedronGeometry(1),stem=new T.CylinderGeometry(.55,1,1,6).toNonIndexed()
 const leaf=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 scene.userData.foliage=leaf.color
 leaf.onBeforeCompile=shader=>{
  shader.uniforms.breeze=breeze
  shader.vertexShader='uniform float breeze; attribute vec3 root; attribute float datum;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float h=max(0.,position.y-datum);
   float wind=sin(breeze*1.6+root.x*.62+root.y*.38)+.38*sin(breeze*2.6+position.z);
   transformed.x+=wind*min(h*.024,.14);
   // Keep the third-person camera clear when a player crosses a grove.
   float clear=smoothstep(3.,8.,distance(cameraPosition.xz,root.xy));
   transformed.y=datum+(position.y-datum)*mix(1.,clear,root.z*(1.-smoothstep(6.,12.,cameraPosition.y)));
  `)
 }
 const c=new T.Color(),shadows=[],trees={p:[],rgb:[],root:[]},beds=new Map()
 let batch=trees
 function clump(x,z,h,tree){
  if(Math.abs(z-6)<5||roadDistance(x,z)<(tree?6:5.6))return
  // Use the crown or blade extent, not just the trunk. Leave the plaza,
  // landing pad, walkways and the largest 36 x 26 m foundations free.
  // Suppress geometry without changing the seeded draws of later groves.
  const r=tree?h*.49:h*1.9+.14
  const blocked=Math.max(Math.abs(x),Math.abs(z+23))<(tree?7.6:5.9)||
   Math.abs(x)+r>width/2||Math.abs(z)+r>depth/2||
   Math.abs(x-10)<14.7+r&&Math.abs(z+5)<6.7+r||
   Math.abs(z-6)<4.2+r||
   (z< -37||z>7)&&Math.abs(x)<100&&Math.abs(x-Math.round(x/44)*44)<2.5+r||
   parcels.some(o=>Math.abs(x-o.x)<18+r&&z>=o.z-r&&z<=o.z+26+r||
    o.row!==4&&z>=o.z-8.5-r&&z<o.z+r)
  const key=Math.floor((x+16)/32)+16*Math.floor((z+16)/32)
  if(!tree&&!beds.has(key))beds.set(key,{p:[],rgb:[],root:[]})
  batch=tree?trees:beds.get(key)
  const {p,rgb,root}=batch
  function shape(g,tint,u,y,v,w,b,d){
   if(blocked)return
   const a=g.attributes.position,n=g.attributes.normal
   c.setHex(tint)
   for(let i=0;i<a.count;i++){
    const shade=.75+.37*n.getY(i)-.22*n.getX(i)+.1*a.getY(i)
    p.push(x+u+w*a.getX(i),y+b*a.getY(i),z+v+d*a.getZ(i))
    rgb.push(c.r*shade,c.g*shade,c.b*shade)
    root.push(x,z,tree?1:0)
   }
  }
  if(tree){
   if(!blocked)shadows.push([x,z,h])
   shape(stem,0x94523b,0,h*.31,0,h*.042,h*.62,h*.04)
   const colors=[[0x17624e,0x4ba657,0x94cc4c],[0x175b51,0x278165,0x65b872],[0xa44532,0xe76e47,0xffb65a],[0x417d3c,0x85b637,0xd1d857]][Math.floor(rng()*4)]
   const wide=h*(.26+rng()*.13)
   if(Math.cos(x*3.7)>.56&&Math.abs(x-10)>8){
    for(let j=0;j<3;j++){
     const size=h*(.335-j*.063)
     shape(conifer,[0x165849,0x257d61,0x52a772][j],0,h*(.47+j*.205),0,size,h*.59,size)
    }
    return
   }
   shape(crown,colors[0],0,h*.62,0,wide,h*.257,wide)
   for(let i=0;i<3;i++){
    const a=i*2.094+x
    shape(crown,colors[1],Math.sin(a)*wide*.52,h*(.65+.1*rng()),Math.cos(a)*wide*.52,wide*.72,h*.21,wide*.74)
   }
   shape(crown,colors[2],-.038*h,h*.853,.05*h,wide*.76,h*.205,wide*.75)
  }else{
   const tint=rng()<.5?0x4c923f:0x26785a
   shape(crown,tint,0,h*.28,0,h*1.25,h*.66,h*.85)
   shape(crown,0x99c942,-h*.54,h*.66,0,h*.69,h*.48,h*.61)
   // Blades fan away from the flowers. Their dark bases blend into the clump.
   for(let i=0;i<17;i++){
    const a=i*2.4+x,dx=Math.cos(a),dz=Math.sin(a),r=h*(1.04+.86*Math.sin(i*8.5)**2)
    if(blocked)continue
    const u=x+dx*r,v=z+dz*r,b=h*(.23+.62*Math.abs(Math.sin(a*6)))
    const w=.048
    p.push(u-w*dz,0,v+w*dx,u+w*dz,0,v-w*dx,u+dx*.14,b,v+dz*.14)
    rgb.push(.057,.21,.043,.094,.32,.067,.46,.71,.095)
    for(let j=0;j<3;j++)root.push(x,z,0)
   }
   const bloom=[0xff9e18,0xff6b55,0xfff3be,0xa884ff][Math.floor(rng()*4)]
   for(let j=0;j<4;j++)shape(crown,bloom,h*(rng()-.5),h*(.89+rng()*.26),h*(rng()-.5),.091,.083,.09)
  }
 }
 function grove(x,z,h){
  if(roadDistance(x,z)<6)return
  clump(x,z,h,true)
  for(let j=0;j<5;j++)clump(x+3*(rng()-.5),z+1.6*(rng()-.5),.32+rng()*.55,false)
 }
 // The plaza looks north toward the beacon. Keep a gap down its sight line.
 for(const [x,z,h] of [[3.7,-15,6.7],[6,-20,5],[16,-16,6.4],[19,-18,8],[24,-13,4.6],[-3,-19,8],[31,-24,7],[37,-26,6]])grove(x,z,h)
 for(let x=-125;x<129;x+=5+rng()*7){
  if(x<0||x>17)grove(x,-29-rng()*8,4+rng()*5.5)
  if(x<-8||x>40)grove(x,-11-rng()*12,3.5+rng()*4)
 }
 for(let i=0;i<45;i++){
  const x=rng()*98-40,z=-16-rng()*19
  for(let j=0;j<5;j++)clump(x+Math.sin(j*2.4)*2.4,z+(rng()-.5)*3,.18+rng()*.36,false)
 }
 for(const {x,z} of parcels){
  const s=rng()<.5?1:-1
  // The last street ends 29 m behind its doors. Keep the southern
  // planting strip inside the sea wall and away from the roof line.
  const south=z>depth/2-30
  grove(x+s*15,z+(south?28.05:28.75),south?1.65+rng()*.25:3.6+rng()*1.8)
  for(const k of [-1,1])for(let j=0;j<4;j++)clump(x+k*18.76,z+8+j*1.55+rng()*.4,.22+rng()*.09,false)
 }
 // Low planted borders stay outside even the widest blueprint.
 for(const {x,z,row} of parcels)for(const side of [-1,1]){
  for(let j=0;j<4;j++)clump(x+side*18.76,z+2.5+j*1.13,.23+rng()*.08,false)
  if(row===1||row===6)grove(x+side*6,z+(row===6?28.05:28.75),row===6?1.65+rng()*.25:4.5+rng()*.9)
 }
 for(let i=0;i<36;i++)clump(-4+rng()*29,-12.8-rng()*1.1,.38+rng()*.49,false)
 for(const data of [trees,...beds.values()]){
  if(!data.p.length)continue
  const geo=new T.BufferGeometry()
  for(const [name,values] of [['position',data.p],['color',data.rgb],['root',data.root]])geo.setAttribute(name,new T.Float32BufferAttribute(values,3))
  const datum=new Float32Array(data.p.length/3),points=geo.attributes.position
  for(let i=0;i<points.count;i++){
   const anchor=elevation(data.root[3*i],data.root[3*i+1])
   datum[i]=anchor
   const height=points.getY(i)
   const base=height<.06?elevation(points.getX(i),points.getZ(i)):anchor
   points.setY(i,height+base)
  }
  geo.setAttribute('datum',new T.BufferAttribute(datum,1))
  geo.computeBoundingSphere()
  const m=new T.Mesh(geo,leaf)
  if(data!==trees)patches.push(m)
  scene.add(m)
 }
 const pixels=new Uint8Array(64*64*4)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const r=Math.hypot(x-31.5,y-31.5)/31.5
  pixels.set([255,255,255,Math.round(255*Math.max(0,1-r*r)**2)],4*(64*y+x))
 }
 const map=new T.DataTexture(pixels,64,64)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 // Conform contact shadows to the same triangles as the hillside.
 const shadow=new T.BufferGeometry(),pos=[],uv=[],index=[],roots=[]
 for(const [x,z,h] of shadows){
  const n=elevation(x,z)>0?8:3
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/n,a=x+h*(1.22*u-.42),b=z+h*(v-.5)*.86,k=pos.length/3
   pos.push(a,elevation(a,b)+.018,b);uv.push(u,v);roots.push(x,z)
   if(i<n&&j<n)index.push(k,k+n+1,k+n+2,k,k+n+2,k+1)
  }
 }
 shadow.setAttribute('treeBase',new T.Float32BufferAttribute(roots,2))
 shadow.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 shadow.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shadow.setIndex(index)
 scene.add(new T.Mesh(shadow,new T.MeshBasicMaterial({map,color:0x153928,transparent:true,opacity:.52,depthWrite:false})))
 return breeze
}
