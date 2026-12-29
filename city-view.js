import {lineTools} from './line-tools.js?v=orders1'
import {plotTools,rectangle,plotAt,customAt} from './plot-tools.js?v=hearth1'
import * as T from './three.module.min.js'
import {width,depth} from './land.js?v=plots1'
import {distance,hits,metrics,segment,widths} from './city.js?v=orders1'
import {terrain} from './terrain.js?v=high1'
import {drawContours} from './relief-map.js?v=high1'
import {paving,trace} from './paving.js?v=orders1'

const glyphs={
 road:'M8 3 3 21M16 3l5 18M12 4v2m0 4v3m0 4v4',
 path:'M4 19h5c9 0-3-13 7-13h4M4 17a2 2 0 1 0 0 4 2 2 0 1 0 0-4M20 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
 area:'M4 4h16v16H4zM4 11l7-7M4 18 18 4M10 20l10-10M17 20l3-3',
 plot:'M4 4h5m5 0h6v5m0 5v6h-6m-5 0H4v-6M4 9V4M9 15l6-6',
 build:'M3 11l9-8 9 8M5 10v11h14V10M12 11v7m-3.5-3.5h7',
 lots:'M3 11l9-8 9 8M5 10v11h14V10M10 21v-7h4v7',
 pan:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 erase:'M4 16l10-12 7 6-9 11H9zM8 11l7 6m-3 4h9',
 undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',
 redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 home:'M2 12h5m10 0h5M12 2v5m0 10v5M12 4a8 8 0 1 0 .01 0',
 grid:'M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18',
 fit:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 check:'M4 12l5 5L20 6',
 transit:'M6 21 9 17m6 0 3 4M5 6q0-3 7-3t7 3v8q0 3-3 3H8q-3 0-3-3ZM5 11h14M12 3v8m-4 3h.3m7.4 0h.3',
 bus:'M5 19v2m14-2v2M3 9v3m18-3v3M5 6q0-3 3-3h8q3 0 3 3v12H5ZM5 7h14M5 13h14M8 15.5h.5m7 0h.5',
 ride:'M2 8h20v8h-5l-5 5v-5H2ZM6 12h12m-3-3 3 3-3 3',
 mode:'M4 17 20 7M2 15h4v4H2ZM18 5h4v4h-4Z',
 free:'M3 16C5 0 9 7 11 13S19 18 21 6',
 traffic:'M3 16v-5l2-1 2-6h10l2 6 2 1v5z M5 10h14 M5 16v3h2v-3 M17 16v3h2v-3 M7 13h1m8 0h1',
 city:'M3 21h18M5 21V6h8v15m0-10h6v10M8 10h2m-2 4h2m-2 4h2m6-3h.1m-.1 3h.1'
}
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[k]+'"/></svg>'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const titles={road:'Road',path:'Path',area:'Area',plot:'Plot',build:'Build',lots:'Visit',pan:'Pan',erase:'Erase'}
const label={road:'Draw a road for cars',path:'Draw a footpath',area:'Mark a walking area',plot:'Drag a rectangle to reserve land',build:'Tap or drag to position · R to rotate',lots:'Visit a building or select your plot to build',pan:'Drag to explore',erase:'Tap a drawing or empty plot to remove it'}
function simplify(points){
 let max=.32,at=-1
 for(let i=1;i<points.length-1;i++){
  const d=segment(points[i],points[0],points.at(-1))
  if(d>max){max=d;at=i}
 }
 return at<0?[points[0],points.at(-1)]:[...simplify(points.slice(0,at+1)).slice(0,-1),...simplify(points.slice(at))]
}
export function cityView({scene,stop,send,state,desks,reply}){
 const paint=paving(scene),camera=new T.OrthographicCamera(-50,50,50,-50,.1,220)
 camera.rotation.x=-Math.PI/2
 const panel=document.createElement('dialog')
 panel.id='cityBuilder';panel.ariaLabel='City builder';panel.className='planning'
 const button=(id,name,inline=false)=>'<button data-id="'+id+'" title="'+name+'" aria-label="'+name+'">'+svg(id)+(inline?'<span>'+name+'</span>':'')+'</button>'
 panel.innerHTML='<canvas aria-label="Overhead town drawing surface"></canvas>'+
 '<div class="cityTop"><strong>'+svg('city')+'City builder</strong><div role="group" aria-label="History">'+button('undo','Undo drawing')+button('redo','Redo drawing')+'</div>'+button('check','Done',true)+'</div>'+
 '<div class="cityRail" role="group" aria-label="Transit and map view">'+button('transit','Transit',true)+button('plus','Zoom in')+button('minus','Zoom out')+button('home','Find player')+button('fit','Show town')+button('grid','Snap to grid')+'</div>'+
 '<div class="cityBottom"><div class="cityInfo"><output role="status"></output><button data-id="traffic" title="Run test drivers on the roads you draw">'+svg('traffic')+'<span>Test traffic</span></button></div><div class="cityOptions" role="group" aria-label="Drawing options"><button data-id="mode">'+svg('mode')+'<span>Straight</span></button>'+button('free','Freehand',true)+'<div></div></div>'+
 '<div class="cityTools" role="group" aria-label="Construction tools">'+Object.entries(titles).map(([k,v])=>button(k,v,true)).join('')+'</div></div>'
 document.body.append(panel)
 const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d')
 const field=id=>panel.querySelector('[data-id="'+id+'"]')
 const status=panel.querySelector('output'),options=panel.querySelector('.cityOptions'),sizes=options.lastChild
 let x=10,z=21,scale=9,w=0,h=0,tool='road',snap=true,free=false
 let stroke,previous,hover,pinch,drag,space=false,initialized=false,timer,busy=false
 let city={items:[],rev:0},pending=0
 const tools=plotTools(panel,state,submit,(message,error)=>{
  clearTimeout(timer);status.textContent=message;status.classList.toggle('error',!!error)
 })
 const lines=lineTools(panel,state,submit,say,id=>{close();send({type:'lab',op:'transit',value:id})},()=>field('road').click(),svg)
 const pointers=new Map(),size={road:7,path:2,area:0}
 const point=(a,b)=>[x+(a-w/2)/scale,z+(b-h/2)/scale]
 const screen=([u,v])=>[w/2+(u-x)*scale,h/2+(v-z)*scale]
 function hint(){
  status.textContent=tool==='transit'?lines.hint():widths[tool]?tool==='area'?(free?'Outline a walking area':'Drag a box for walkers'):'Drag to '+label[tool].toLowerCase():label[tool]
  status.classList.remove('error')
 }
 function say(message,error=false){
  clearTimeout(timer);status.textContent=message;status.classList.toggle('error',error)
  timer=setTimeout(hint,error?3600:1750)
 }
 function redrawOptions(){
  field('traffic').hidden=tool!=='road'
  options.hidden=!widths[tool]
  for(const id of Object.keys(titles))field(id).setAttribute('aria-pressed',id===tool)
  field('grid').setAttribute('aria-pressed',snap)
  field('mode').querySelector('span').textContent=tool==='area'?'Box':'Straight'
  field('mode').title=tool==='area'?'Draw a rectangular walking area':'Draw a straight segment'
  field('mode').setAttribute('aria-pressed',!free)
  field('free').setAttribute('aria-pressed',free)
  sizes.replaceChildren()
  if(tool==='area')sizes.textContent='Walkers prefer this area'
  else for(const n of widths[tool]||[]){
   const b=document.createElement('button')
   b.textContent=n+' m';b.title=n+' metres wide';b.setAttribute('aria-pressed',n===size[tool])
   b.onclick=()=>{size[tool]=n;redrawOptions()}
   sizes.append(b)
  }
  canvas.style.cursor=tool==='pan'?'grab':tool==='lots'?'pointer':'crosshair'
  clearTimeout(timer);hint();tools.show(tool)
  panel.querySelector('.cityTools').hidden=tool==='transit'
  field('transit').setAttribute('aria-pressed',tool==='transit')
  lines.show(tool==='transit')
 }
 function cancel(){
  pointers.clear();stroke=drag=pinch=previous=hover=null;space=false
 }
 function bound(){
  const fit=Math.max(.5,Math.min((w-20)/width,(h-210)/depth))
  scale=clamp(scale,fit,36)
  x=clamp(x,-width/2,width/2);z=clamp(z,-depth/2,depth/2)
 }
 function zoom(factor,a=w/2,b=h/2){
  const [u,v]=point(a,b)
  scale*=factor;bound()
  x=u-(a-w/2)/scale;z=v-(b-h/2)/scale;bound()
 }
 function home(){
  const {p}=state()
  x=p.x;z=p.z;scale=Math.max(4,Math.min(12,w/86,h/67));bound()
 }
 function resize(){
  const d=Math.min(2,devicePixelRatio)
  w=canvas.clientWidth;h=canvas.clientHeight
  canvas.width=w*d;canvas.height=h*d
  ctx.setTransform(d,0,0,d,0,0);bound()
 }
 function open(){
  const {p}=state()
  if(!p||p.room||p.car>=0||p.ride>=0||p.onFinch||p.transit)return reply('Open City builder on foot outdoors.')
  stop();document.exitPointerLock?.()
  document.body.classList.add('cityMode')
  panel.showModal();resize();canvas.tabIndex=-1;canvas.focus()
  if(!initialized){
   home();z+=Math.min(23,h/scale*.31);bound();initialized=true
  }
  redrawOptions()
 }
 function close(){
  cancel();tools.reset();stop();document.body.classList.remove('cityMode');panel.close()
 }
 panel.oncancel=e=>{e.preventDefault();if(stroke){cancel();hint()}else close()}
 window.addEventListener('blur',cancel)
 window.addEventListener('resize',()=>{if(panel.open){cancel();resize()}})
 function submit(data){
  if(busy)return say('Waiting for the previous change.')
  busy=true
  send({type:'lab',op:'city',rev:city.rev,...data})
 }
 field('undo').disabled=field('redo').disabled=true
 for(const id of ['undo','redo'])field(id).onclick=()=>submit({tool:id})
 field('traffic').onclick=()=>{
  if(!busy)send({type:'lab',op:'traffic',value:state().s.roadTraffic?0:6})
 }
 field('check').onclick=close
 field('home').onclick=home
 field('fit').onclick=()=>{scale=Math.min((w-20)/width,(h-210)/depth);x=0;bound();z=42/scale;bound()}
 field('plus').onclick=()=>zoom(1.4)
 field('minus').onclick=()=>zoom(1/1.4)
 field('mode').onclick=()=>{free=false;redrawOptions()}
 field('free').onclick=()=>{free=true;redrawOptions()}
 field('grid').onclick=()=>{snap=!snap;redrawOptions();say(snap?'Snap to 1 m grid · 2 m contours':'Free placement')}
 field('transit').onclick=()=>{cancel();tool=tool==='transit'?'road':'transit';redrawOptions()}
 for(const id in titles){
  field(id).title=label[id]
  field(id).onclick=()=>{cancel();tool=id;redrawOptions()}
 }
 panel.addEventListener('keydown',e=>{
  if(e.key==='Escape'||e.key==='Tab'||e.key==='Enter')return
  if(e.ctrlKey||e.metaKey){
   if(e.code==='KeyZ'){e.preventDefault();field(e.shiftKey?'redo':'undo').click()}
   return
  }
  if(e.target.tagName==='SELECT')return
  const key=e.code
  if(key==='KeyR'&&tool==='build'&&!e.repeat)tools.rotate()
  if(key==='Space'){e.preventDefault();space=true}
  if(key==='ArrowLeft'||key==='KeyA')x-=50/scale
  if(key==='ArrowRight'||key==='KeyD')x+=50/scale
  if(key==='ArrowUp'||key==='KeyW')z-=50/scale
  if(key==='ArrowDown'||key==='KeyS')z+=50/scale
  if(key==='Equal'||key==='Minus')zoom(key==='Equal'?1.2:1/1.2)
  bound()
 })
 panel.onkeyup=e=>{if(e.code==='Space')space=false}
 function snapped(pos){
  const r=size[tool]/2||0
  const v=pos.map((n,i)=>{const lim=(i?depth:width)/2-1-r;return clamp(snap?Math.round(n):Math.round(n*10)/10,-lim,lim)})
  if(snap&&tool!=='area')for(const o of city.items)if(o.kind===tool){
   for(const q of [o.points[0],o.points.at(-1)])if(distance(v,q)<Math.min(3,16/scale)&&Math.abs(q[0])+r<=131&&Math.abs(q[1])+r<=119)return q
  }
  return v
 }
 function shape(){
  const a=stroke[0],b=stroke.at(-1)
  return {kind:tool,size:size[tool],points:free?simplify(stroke):tool==='area'?[a,[a[0],b[1]],b,[b[0],a[1]]]:[a,b]}
 }

 function selected(pos){
  for(let i=city.items.length-1;i>=0;i--)if(hits(city.items[i],pos,4/scale))return city.items[i]
 }
 function pair(){
  const [a,b]=pointers.values()
  return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,distance(a,b))]
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onwheel=e=>{e.preventDefault();if(!pointers.size)zoom(Math.exp(-clamp(e.deltaY,-240,240)*.002),e.clientX,e.clientY)}
 canvas.onpointerdown=e=>{
  e.preventDefault()
  if(pointers.size>=2||busy)return
  canvas.setPointerCapture(e.pointerId)
  const v=[e.clientX,e.clientY]
  pointers.set(e.pointerId,v);clearTimeout(timer);hint()
  if(pointers.size===2){pinch=pair();stroke=drag=null;return}
  previous=v;hover=point(...v)
  if(Math.abs(hover[0])>width/2||Math.abs(hover[1])>depth/2){drag=true;return}
  if(space||e.button!==0||tool==='pan')drag=true
  else if(tool==='build')tools.move(snapped(hover))
  else if(tool==='plot'||widths[tool]&&!busy)stroke=[snapped(hover)]
 }
 function extend(pos){
  const v=snapped(pos)
  if(!free||tool==='plot')stroke[1]=v
  else if(distance(v,stroke.at(-1))>=.45&&stroke.length<550)stroke.push(v)
 }
 canvas.onpointermove=e=>{
  const v=[e.clientX,e.clientY]
  hover=point(...v)
  if(!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,v)
  if(pointers.size===2){
   const a=pair()
   x-=(a[0]-pinch[0])/scale;z-=(a[1]-pinch[1])/scale
   zoom(a[2]/pinch[2],...a);pinch=a
  }else if(drag){
   x-=(v[0]-previous[0])/scale;z-=(v[1]-previous[1])/scale;previous=v;bound()
  }else if(stroke)extend(hover)
  else if(tool==='build')tools.move(snapped(hover))
 }
 canvas.onpointercancel=cancel
 canvas.onlostpointercapture=e=>{if(pointers.has(e.pointerId))cancel()}
 canvas.onpointerleave=()=>{hover=null}
 canvas.onpointerup=e=>{
  if(!pointers.delete(e.pointerId))return
  if(pointers.size){drag=true;previous=[...pointers.values()][0];return}
  const v=[e.clientX,e.clientY],pos=point(...v)
  if(tool==='transit'&&!drag&&!pinch){
   lines.touch(snapped(point(...previous)),snapped(pos),scale)
   cancel();return
  }
  if(tool==='build'&&!drag&&!pinch)tools.move(snapped(pos))
  if(stroke&&tool==='plot'){
   submit({tool:'plot',...rectangle(stroke[0],snapped(pos))})
  }else if(stroke){
   extend(pos)
   const o=shape()
   if(o.points.length>96)say('Too many bends. Draw in shorter sections.',true)
   else if(metrics(o)<(tool==='area'?4:1))say('Drag farther to draw.',true)
   else submit({tool:'draw',shape:o})
  }else if(!drag&&!pinch&&distance(v,previous)<14){
   if(tool==='erase'){
    const item=selected(pos)
    if(item)submit({tool:'erase',id:item.id})
    else if(plotAt(state().s,pos))submit({tool:'removePlot',id:plotAt(state().s,pos).id})
    else say('Only drawings and empty plots can be erased.')
   }
   if(tool==='lots'){
    const custom=customAt(state().s,pos)
    if(!custom&&plotAt(state().s,pos)){
     tool='build';redrawOptions();const q=plotAt(state().s,pos)
     tools.move([q.x,q.z]);cancel();return
    }
    const lot=custom
    if(!lot)say('Choose a building or draw a plot first.')
    else{
     const site=state().s.sites?.find(t=>t.lot===lot.lot)
     if(site&&!site.ready)say('Construction is underway here.')
     else{
      close()
      if(site)send({type:'lab',op:'visitSite',lot:lot.lot})

     }
    }
   }
  }
  cancel()
 }
 function labelAt(text,a,b,color='#222729ee'){
  ctx.font='700 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
  const r=ctx.measureText(text).width/2+9
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(a-r,b-11,2*r,22,8);ctx.fill()
  ctx.fillStyle='white';ctx.fillText(text,a,b)
 }
 function draw(){
  const {p,s}=state()
  camera.left=-w/scale/2;camera.right=-camera.left
  camera.top=h/scale/2;camera.bottom=-camera.top
  camera.position.set(x,130,z);camera.updateProjectionMatrix()
  ctx.clearRect(0,0,w,h);ctx.save()
  ctx.translate(w/2-x*scale,h/2-z*scale);ctx.scale(scale,scale)
  ctx.strokeStyle='#f3ffdbac';ctx.lineWidth=2/scale
  ctx.strokeRect(-131,-119,262,238)
  if(snap)drawContours(ctx,scale)
  if(snap&&scale>=3){
   const spacing=scale>17?1:scale>5?5:10
   ctx.lineWidth=1/scale;ctx.strokeStyle='#fffdec37';ctx.beginPath()
   for(let i=-130;i<=130;i+=spacing){ctx.moveTo(i,-119);ctx.lineTo(i,119)}
   for(let j=-110;j<=110;j+=spacing){ctx.moveTo(-131,j);ctx.lineTo(131,j)}
   ctx.stroke()
  }
  const box=stroke&&tool==='plot'?rectangle(stroke[0],stroke.at(-1)):null
  const o=stroke&&!box?shape():tool==='erase'&&hover?selected(hover):null
  if(o){
   ctx.lineJoin=ctx.lineCap='round';trace(ctx,o)
   ctx.strokeStyle=ctx.fillStyle=stroke?'#77ffdaaa':'#ff6348aa'
   if(o.kind==='area')ctx.fill('evenodd')
   else{ctx.lineWidth=o.size;ctx.stroke()}
   ctx.setLineDash([6/scale,4/scale]);ctx.strokeStyle='#fffadc';ctx.lineWidth=2/scale;ctx.stroke()
  }
  ctx.restore()
  tools.paint(ctx,screen,labelAt,scale,tool,box)
  lines.paint(ctx,screen,labelAt,scale,tool==='transit')
  const [u,v]=screen([p.x,p.z])
  ctx.beginPath();ctx.arc(u,v,6,0,Math.PI*2);ctx.fillStyle='#258fef';ctx.fill()
  ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke()
  if(stroke&&!box){
   const [a,b]=screen(stroke.at(-1))
   const delta=terrain(...o.points.at(-1))-terrain(...o.points[0])
   const rise=tool==='area'||Math.abs(delta)<.1?'':' · '+(delta>0?'+':'')+delta.toFixed(1)+' m'
   labelAt(metrics(o).toFixed(1)+(tool==='area'?' m²':' m')+rise,clamp(a,76,w-76),clamp(b-38,72,h-55))
  }else if(hover&&widths[tool]){
   ctx.beginPath();ctx.arc(...screen(snapped(hover)),Math.max(4,size[tool]*scale/2),0,Math.PI*2)
   ctx.strokeStyle='#ffffffcc';ctx.stroke()
  }
  const n=scale<4?20:scale<10?10:scale<20?5:2
  const barY=w<681&&h>540?125:72
  ctx.fillStyle='#222729ee';ctx.fillRect(15,barY,n*scale,3)
  labelAt(n+' m',15+n*scale/2,barY+17)
  if(hover&&!stroke&&widths[tool])labelAt('↑ '+terrain(...snapped(hover)).toFixed(1)+' m',56,barY+43)
  return camera
 }
 let footprints=[],stamp=''
 return {open,panel,draw,say,paint:city=>paint(city,stamp,footprints),update(s){
  const traffic=field('traffic').querySelector('span'),title=s.roadTraffic?'Stop traffic':'Test traffic'
  if(traffic.textContent!==title){
   traffic.textContent=title;traffic.parentNode.title=s.roadTraffic?'Remove test drivers':'Run test drivers on the roads you draw'
  }
  if(s.city?.nextLot){
   const key=s.sites.map(t=>t.lot).join()+'|'+(s.camp?.layoutRev||0)
   if(key!==stamp){stamp=key;footprints=s.sites.filter(t=>t.placement).map(t=>t.placement.exterior).concat(s.camp?.items||[])}
  }
  if(s.city)city=s.city
  if(panel.open)lines.update()
  if(pending&&city.rev>=pending){pending=0;busy=false}
 },ack(result){
  field('undo').disabled=!result.undo;field('redo').disabled=!result.redo
  pending=result.rev;busy=city.rev<pending
  if(result.message&&!result.error)tools.reset()
  lines.ack(result.error)
  say(result.error||result.message||'Applied to town',!!result.error)
 }}
}
