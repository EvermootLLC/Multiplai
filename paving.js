import {colorOf} from './transit-lines.js?v=orders1'
import * as T from './three.module.min.js'
import {width,depth} from './land.js?v=plots1'
import {streets} from './gps-route.js?v=ward2'
import {surfaces,hits} from './city.js?v=ward2'

export function trace(ctx,{points,kind}){
 ctx.beginPath()
 for(const [x,z] of points)ctx.lineTo(x,z)
 if(kind==='area')ctx.closePath()
}

// A single repeat in town coordinates keeps the stone courses aligned across
// polygons, joins and curves. Six pixels per metre matches the terrain atlas.
const tiles=new WeakMap()
function material(ctx,walking){
 const fallback=walking?'#eac893':'#495d69'
 if(!ctx.createPattern||typeof DOMMatrix==='undefined')return fallback
 if(!tiles.has(ctx))tiles.set(ctx,{})
 const pair=tiles.get(ctx)
 if(pair[fallback])return pair[fallback]
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=48
 const tile=canvas.getContext('2d')
 tile.fillStyle=fallback;tile.fillRect(0,0,48,48)
 if(walking){
  const sandstone=['#e6c18b','#f0ce9b','#edc995','#eac493','#f2d39f']
  for(let row=0;row<8;row++)for(let col=0;col<4;col++){
   const x=col*12+(row%2)*6,y=row*6
   tile.fillStyle=sandstone[(row*3+col*2+row*col)%5]
   for(const u of [x,x-48])tile.fillRect(u,y,12,6)
   tile.fillStyle='#8553384d';tile.fillRect(x,y,1,6)
  }
  for(let y=0;y<48;y+=6)tile.fillRect(0,y,48,1)
 }else{
  for(let i=0;i<160;i++){
   tile.fillStyle=i%2?'#bfcbc615':'#182f4428'
   tile.fillRect((i*29)%48,(i*7+Math.floor(i/48)*13)%48,1,1)
  }
 }
 const paint=ctx.createPattern(canvas,'repeat')
 if(!paint?.setTransform)return fallback
 paint.setTransform(new DOMMatrix().scale(1/6))
 return pair[fallback]=paint
}

// Index road segments only while baking the atlas. Repeated paint follows
// the first centre line. Crossing, branching and looping streets leave the
// entire junction unmarked, including when it falls between sampled vertices.
function markings(ctx,roads,walks){
 const grid=new Map(),runs=[]
 const cell=(x,z)=>Math.floor(x/8)+64*Math.floor(z/8)
 for(const road of [...roads,...walks.filter(o=>o.kind==='path')]){
  let length=0
  const segments=[]
  for(let i=1;i<road.points.length;i++){
   const [x,z]=road.points[i-1],[a,b]=road.points[i]
   const d=Math.hypot(a-x,b-z)
   if(!d)continue
   const seg={x,z,ux:(a-x)/d,uz:(b-z)/d,d,start:length,road,order:runs.length}
   segments.push(seg)
   length+=d
   const r=road.size/2+1.1
   for(let u=Math.floor((Math.min(x,a)-r)/8);u<=Math.floor((Math.max(x,a)+r)/8);u++)
    for(let v=Math.floor((Math.min(z,b)-r)/8);v<=Math.floor((Math.max(z,b)+r)/8);v++){
     // Only visit cells close to the segment, including the half diagonal.
     if(Math.abs((8*u+4-x)*seg.uz-(8*v+4-z)*seg.ux)>r+5.66)continue
     const key=u+64*v
     if(!grid.has(key))grid.set(key,[])
     grid.get(key).push(seg)
    }
  }
  if(road.kind==='road')runs.push({segments,length})
 }
 ctx.beginPath()
 for(const {segments,length} of runs){
  let i=0
  for(let s=1.7;s+.82<length;s+=3.4){
   while(s>segments[i].start+segments[i].d)i++
   const a=segments[i],x=a.x+a.ux*(s-a.start),z=a.z+a.uz*(s-a.start)
   const conflict=grid.get(cell(x,z)).some(b=>{
    if(b===a)return false
    const along=Math.max(0,Math.min(b.d,(x-b.x)*b.ux+(z-b.z)*b.uz))
    const distance=Math.hypot(x-b.x-b.ux*along,z-b.z-b.uz*along)
    if(distance>b.road.size/2+1.1)return false
    if(b.road.kind==='path')return true
    if(a.road===b.road&&Math.abs(b.start+along-s)<b.road.size+1.1)return false
    if(Math.abs(a.ux*b.uz-a.uz*b.ux)<.025&&Math.abs((x-b.x)*b.uz-(z-b.z)*b.ux)<.16){
     return (b.order<a.order||b.order===a.order&&b.start<a.start)&&distance<1.75
    }
    return true
   })
   if(!conflict){
    ctx.moveTo(x-.82*a.ux,z-.82*a.uz)
    ctx.lineTo(x+.82*a.ux,z+.82*a.uz)
   }
  }
 }
 ctx.lineWidth=.2;ctx.strokeStyle='#ffcf62';ctx.stroke()
}

export function drawPaving(ctx,city,detail=false){
 if(!city?.items.length&&!city?.lines?.length)return
 ctx.save()
 ctx.lineCap=ctx.lineJoin='round'
 const stroke=(w,c)=>{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}
 const walks=city.items.filter(o=>o.kind==='area'||o.kind==='path')
 const roads=city.items.filter(o=>o.kind==='road')
 // Underpaint all shoulders first. A single finish for each surface then
 // covers the interior seams. Roads take priority where walkers cross.
 if(detail){
  for(const [extra,c] of [[.72,'#c6c8b8'],[.38,'#f9f5d7']])
   for(const o of roads){trace(ctx,o);stroke(o.size+extra,c)}
  // A trail reaching a street interrupts the kerb all the way to asphalt.
  for(const o of walks){trace(ctx,o);stroke(o.size+.34,'#966849')}
 }
 const stone=detail&&walks.length?material(ctx,true):'#f6cd90'
 for(const o of walks){
  trace(ctx,o)
  if(o.kind==='area'){ctx.fillStyle=stone;ctx.fill('evenodd')}
  if(detail||o.kind==='path')stroke(o.size+(detail?.12:0),stone)
 }
 const asphalt=detail&&roads.length?material(ctx,false):'#536679'
 for(const o of roads){
  trace(ctx,o);stroke(o.size+(detail?.12:0),asphalt)
 }
 if(detail&&roads.length){
  markings(ctx,roads,walks)
  if(!city.blank){
  // Keep a stock street open across new shoulders and center stripes.
  ctx.setLineDash([]);ctx.beginPath()
  for(const [x,z,w,d] of streets)ctx.rect(x-w/2+.24,z-d/2+.24,w-.48,d-.48)
  ctx.clip()
  for(const o of roads){trace(ctx,o);stroke(o.size,asphalt)}
  }
 }
 if(!detail)for(const l of city.lines||[]){
  trace(ctx,l);stroke(2.2,'#f9f6d9');stroke(1.45,colorOf(l.kind))
  for(const i of l.halts){
   ctx.beginPath();ctx.arc(...l.points[i],1.75,0,Math.PI*2)
   ctx.fillStyle='#fff';ctx.fill();stroke(.86,colorOf(l.kind))
  }
 }
 ctx.restore()
}

// Sample the drawing in terrain coordinates before lighting. Both painted
// and unpainted ground retain the original geometry, normals and shadows.
export function paving(scene){
 let ctx,atlas,last,campRev
 let lots=[]
 const foliage=[]
 function prepare(){
  const c=document.createElement('canvas')
  c.width=width*6;c.height=depth*6
  ctx=c.getContext('2d');ctx.setTransform(6,0,0,6,width*3,depth*3)
  atlas=new T.CanvasTexture(c)
  atlas.colorSpace=T.SRGBColorSpace;atlas.flipY=false;atlas.anisotropy=2
  const terrain=scene.children.find(m=>m.userData.terrain)
  for(const [i,mat] of terrain.material.entries()){
   const original=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey()
   mat.customProgramCacheKey=()=>key+'-city-'+i
   mat.onBeforeCompile=(shader,renderer)=>{
    original(shader,renderer)
    shader.uniforms.cityMap={value:atlas}
    shader.fragmentShader='uniform sampler2D cityMap;\n'+shader.fragmentShader.replace('#include <alphamap_fragment>',`
     vec4 surfacePaint=texture2D(cityMap,(vMapUv*${i?'4.0':'10.0'}+vec2(132.,120.))/vec2(264.,240.));
     diffuseColor.rgb=mix(diffuseColor.rgb,surfacePaint.rgb*texture2D(map,vMapUv).rgb,surfacePaint.a);
     #include <alphamap_fragment>`)
   }
   mat.needsUpdate=true
  }
  // Stencil out the stock lane paint and lot markings at new junctions.
  for(const m of scene.children){
   if(!m.userData.inlay)continue
   const mat=m.material,prior=mat.onBeforeCompile.bind(mat)
   if(mat.userData.cityMask)continue
   mat.userData.cityMask=true
   mat.onBeforeCompile=(shader,renderer)=>{
    prior(shader,renderer)
    shader.uniforms.cityMask={value:atlas}
    shader.vertexShader='varying vec2 lotUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlotUV=(position.xz+vec2(132.,120.))/vec2(264.,240.);')
    shader.fragmentShader='varying vec2 lotUV; uniform sampler2D cityMask;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(texture2D(cityMask,lotUV).a>.5)discard;')
   }
   mat.needsUpdate=true
  }
  for(const m of scene.children){
   const a=m.geometry?.attributes
   if(!a?.root&&!a?.treeBase&&!m.userData.plants)continue
   foliage.push({pos:a.position,root:a.root||a.treeBase||m.userData.plants,original:a.position.array.slice()})
  }
 }
 return (city,sites=[],camp)=>{
  if(!city)return
  // Camps can occupy the meadow before the first building reserves a lot.
  // Building footprints are immutable for a given lot in the current world.
  const revision=camp?.layoutRev||0
  if(city===last&&campRev===revision&&sites.length===lots.length&&sites.every((t,i)=>t.lot===lots[i]))return
  const boxes=sites.filter(t=>t.placement).map(t=>t.placement.exterior).concat(camp?.items||[])
  const repaint=city!==last&&(!last||city.blank!==last.blank||city.items.length!==last.items.length||
   city.items.some((o,i)=>o.id==null||o.id!==last.items[i].id))
  last=city;campRev=revision;lots=sites.map(t=>t.lot)
  if(scene.userData.gradeLandscape){
   const roads=surfaces(city)
   const clear=(x,z,r)=>{
    if(roads){
     const a=Math.ceil(x-r-.6),b=Math.floor(x+r+.6),c=Math.ceil(z-r-.6),d=Math.floor(z+r+.6)
     for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
      const k=roads.index(i,j)
      if(roads.road[k]||roads.walk[k])return true
     }
    }
    return city.lines?.some(o=>hits(o,[x,z],r+3.6))
   }
   scene.userData.gradeLandscape({clear},boxes)
   // The uplands refresh their own instanced plants and shade. A campsite,
   // building or transit edit alone never changes the painted terrain.
   if(!repaint||!ctx&&!city.items.length)return
  }
  if(!ctx&&!city.items.length&&!boxes.length)return
  if(!ctx)prepare()
  ctx.clearRect(-width/2,-depth/2,width,depth)
  drawPaving(ctx,city,true)
  atlas.needsUpdate=true
  const field=surfaces(city)
  const span=width+1
  const occupied=boxes.length&&new Uint8Array(span*(depth+1))
  for(const {x,z,w,d} of boxes){
   const left=Math.max(0,Math.floor(x+width/2-w/2-1.6)),right=Math.min(width,Math.ceil(x+width/2+w/2+1.6))
   for(let j=Math.floor(z+depth/2-d/2-1.6);j<=z+depth/2+d/2+1.6;j++)if(j>=0&&j<=depth)
    occupied.fill(1,j*span+left,j*span+right+1)
  }
  for(const {pos,root,original} of foliage){
   pos.array.set(original)
   if(field||occupied)for(let i=0;i<pos.count;i++){
    const x=root===true?original[i*3]:root.getX(i),z=root===true?original[i*3+2]:root.getY(i)
    const j=Math.round(x)+width/2+(Math.round(z)+depth/2)*span
    if(occupied[j]||field&&(field.road[j]||field.walk[j]))pos.setY(i,-4)
   }
   pos.needsUpdate=true
  }
 }
}
