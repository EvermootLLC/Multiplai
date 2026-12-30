import {effects} from './feel-catalog.js?v=grove1'

// Dedicated presentation surfaces. A cue never rewrites a wallet, a control
// or a live message. In the library the two input examples are interactive.
export function feelSurfaces(T,root,view){
 const adapters={}
 function node(tag,cls,c,dy=0){
  const n=document.createElement(tag)
  n.className=cls
  n.style.left=c.uiX+'px'
  n.style.top=c.uiY+dy+'px'
  root.append(n)
  return n
 }
 function element(c,ids){
  if(!ids.some(id=>effects[id-1].mode==='element'||effects[id-1].connections?.includes('element')))return
  const holder=node('div','ef-holder',c,c.preview?25:35)
  const el=document.createElement('div')
  el.className='ef-token'
  // The animated image and its text are independent of the real HUD.
  el.textContent=ids.some(i=>[179,202].includes(i))?'…':ids.some(i=>[173,188,190,191,192,193,194,195].includes(i))?'◆':c.preview?'Tiny Town':'✓'
  if(ids.some(i=>i===196||i===197))el.style.backgroundImage='repeating-linear-gradient(45deg,#215568 0 6px,#102b3a 6px 12px)'
  holder.append(el)
  const width=c.preview?110:el.textContent==='✓'||el.textContent==='◆'?42:152
  holder.style.width=width+'px'
  el.style.width='100%'
  if(ids.some(i=>[185,186,194].includes(i))){
   // Only this sample card handles input. Real gameplay always passes through.
   const demo=ids.includes(194)
   holder.style.height='42px'
   if(demo)el.style.clipPath='polygon(50% 0,100% 50%,50% 100%,0 50%)'
   if(c.preview){
    holder.style.cssText+=';pointer-events:auto;background:#35727b;border-radius:11px'
    el.style.pointerEvents='auto'
    el.textContent=demo?'◆':'Try here'
    holder.onpointerdown=e=>{
     e.stopPropagation()
     holder.style.backgroundColor=e.target===el?'#efad55':'#72eac7'
     el.textContent=e.target===el?'Hit':'Through'
    }
   }
  }
  return {el,dispose:()=>holder.remove()}
 }
 // The map insert has its own orthographic camera. Project world coordinates
 // of the player, companions and nearby vehicles into a small tactical view.
 adapters['orthographic-zoom']=({context:c})=>{
  const map=node('canvas','ef-map',c)
  map.width=map.height=200
  map.style.cssText+=';position:absolute;transform:translate(-50%,-50%);width:108px;height:108px;border:2px solid #7de5dc;border-radius:50%'
  const ctx=map.getContext('2d'),camera=new T.OrthographicCamera(-12,12,12,-12,.1,100)
  camera.position.set(c.x,35,c.z);camera.up.set(0,0,-1);camera.lookAt(c.x,0,c.z)
  camera.updateMatrixWorld()
  const pos=new T.Vector3()
  return {draw({env,reduce}){
   camera.zoom=1+(reduce?0:env*2.5);camera.updateProjectionMatrix()
   ctx.fillStyle='#112e40';ctx.fillRect(0,0,200,200)
   for(let n=-4;n<=4;n++){
    const k=100+camera.zoom*n*25
    ctx.fillStyle='#2f5162';ctx.fillRect(k,0,1.6,200);ctx.fillRect(0,k,200,1.6)
   }
   function mark(o,color,size){
    pos.set(o.x,0,o.z).project(camera)
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(100+pos.x*100,100-pos.y*100,size,0,2*Math.PI);ctx.fill()
   }
   for(const o of c.mapPoints||[])mark(o,o.model?'#ffc165':'#83efd2',6)
   mark(c,'white',9)
  },dispose(){map.remove()}}
 }
 adapters['distance-fog']=()=>{
  const fog=new T.FogExp2(0xa3c9d3,0)
  return {draw({env},undo){
   const scene=view(),before=scene.fog
   fog.density=Math.max(.001,env*.32)
   undo.set(fog,()=>{scene.fog=before})
   scene.fog=fog
  }}
 }
 // Keep sky tint and the full-screen scanline above the film, below text.
 for(const id of [118,120]){
  adapters[effects[id-1].key]=()=>{
   const layer=document.createElement('div')
   layer.style.cssText='position:absolute;inset:0;pointer-events:none;background:'+(id===118?
    'repeating-linear-gradient(transparent 0 3px,#0e3350 3px 4px)':'linear-gradient(#6399ef,#fec580 35%,transparent 65%)')
   root.prepend(layer)
   return {draw({env,reduce,t}){
    layer.style.opacity=env*(id===118?.75:.65)
    if(!reduce&&id===118)layer.style.backgroundPositionY=t*14+'px'
   },dispose(){layer.remove()}}
  }
 }
 for(let id=134;id<=148;id++)adapters[effects[id-1].key]=type
 adapters['floating-text']=type
 function type({clip,context:c}){
  const id=clip.id,el=node('div','ef-tag',c)
  const text=clip.text||c.label||c.text||'Tiny Town'
  const digits=c.label?.match(/\d+/)?.[0]||'0'
  const amount=BigInt(c.single&&id===138?'9007199254740993':digits)
  const words=id===144?'Offer\n'+text.replace(/^Offer · /,''):text
  const style=el.style
  el.textContent=words
  return {draw({t,u,env,power,reduce}){
   const k=reduce?0:env
   style.opacity=Math.min(1,(1-t)*5)
   switch(id){
    case 134:style.opacity=1-u*power;break
    case 135:style.letterSpacing=k*.85+'em';break
    case 136:style.color='hsl('+(44+102*u)+' 96% 74%)';break
    case 137:case 138:{
     const tick=reduce?1000:Math.min(1000,Math.floor(u*1400))
     const n=amount*BigInt(tick)/1000n
     el.textContent='+'+n.toLocaleString('en-US')+(c.single?' XP':' cr');break
    }
    case 139:style.webkitTextStroke=k*4+'px currentColor';break
    case 140:style.fontSize=19+k*22+'px';break
    case 141:style.lineHeight=1.1+2*k;break
    case 142:style.webkitTextStroke='1px hsl('+(38+145*u)+' 90% 61%)';break
    case 143:style.webkitTextStroke=k*6+'px #fb9f69';break
    case 144:style.lineHeight=1.25+k*2.5;break
    case 145:style.filter='blur('+k*5+'px)';break
    case 146:el.textContent=u<power?'En route':words;break
    case 147:el.textContent=reduce?words:words.slice(0,Math.ceil(words.length*Math.min(1,u*1.5)));break
    case 148:style.wordSpacing=k*40+'px';break
    case 187:style.translate='0 '+(reduce?0:-u*power*62)+'px';break
   }
  },dispose(){el.remove()}}
 }
 return {element,adapters}
}
