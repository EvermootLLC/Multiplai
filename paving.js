import {colorOf} from './transit-lines.js?v=lines1'
import * as T from './three.module.min.js'
import {width,depth} from './land.js?v=plots1'
import {streets} from './gps-route.js?v=lines1'
import {surfaces} from './city.js?v=lines1'

export function trace(ctx,{points,kind}){
 ctx.beginPath()
 for(const [x,z] of points)ctx.lineTo(x,z)
 if(kind==='area')ctx.closePath()
}
export function drawPaving(ctx,city,detail=false){
 if(!city?.items.length&&!city?.lines?.length)return
 ctx.save()
 ctx.lineCap=ctx.lineJoin='round'
 const stroke=(w,c)=>{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}
 const items=city.items
 for(const o of items)if(o.kind==='area'){
  trace(ctx,o);ctx.fillStyle=detail?'#8acbbb':'#55baab';ctx.fill('evenodd')
  if(detail){
   ctx.save();ctx.clip('evenodd')
   ctx.beginPath()
   for(let i=-255;i<255;i+=2){ctx.moveTo(i-120,-120);ctx.lineTo(i+120,120)}
   stroke(.09,'#b0decd');ctx.restore()
   trace(ctx,o);stroke(.34,'#346f69');stroke(.15,'#e2ffe5')
  }
 }
 for(const o of items)if(o.kind==='path'){
  trace(ctx,o)
  if(detail)stroke(o.size,'#966849')
  stroke(detail?o.size-.28:o.size,'#f6cd90')
  if(detail){
   ctx.lineCap='butt';ctx.setLineDash([.09,1.25]);stroke(o.size-.32,'#cb9762')
   ctx.setLineDash([]);ctx.lineCap='round'
  }
 }
 // Draw all shoulders before filling the lanes, keeping junctions open.
 const roads=items.filter(o=>o.kind==='road')
 if(detail)for(const o of roads){
  trace(ctx,o);stroke(o.size,'#c6c8b8');stroke(o.size-.4,'#f9f5d7')
 }
 for(const o of roads){
  trace(ctx,o);stroke(detail?o.size-.72:o.size,detail?'#475a6b':'#536679')
 }
 if(detail){
  ctx.setLineDash([1.65,1.75])
  for(const o of roads){trace(ctx,o);stroke(.2,'#ffcf62')}
  if(!city.blank){
  // Keep a stock street open across new shoulders and center stripes.
  ctx.setLineDash([]);ctx.beginPath()
  for(const [x,z,w,d] of streets)ctx.rect(x-w/2+.24,z-d/2+.24,w-.48,d-.48)
  ctx.clip()
  for(const o of roads){trace(ctx,o);stroke(o.size,'#475a6b')}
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
 let ctx,atlas,last,builds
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
 return (city,stamp,boxes=[])=>{
  if(!city||city===last&&stamp===builds)return
  last=city;builds=stamp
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
