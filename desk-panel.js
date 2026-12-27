import {width,depth} from './land.js?v=land1'
import {address} from './plots.js?v=land1'
import {products} from './village-economy.js?v=land1'
import {evermootView} from './evermoot-view.js?v=land1'
import * as T from './three.module.min.js'
import {jump} from './harbor-course.js?v=land1'
import {ramp} from './chassis.js?v=land1'
import {desks,deskX,fleet,obstacles} from './sandbox.js?v=land1'
export function deskPanel(plan,scene,box,batch,send,stop,registry,lesson){
 const colors=['#ffbf66','#8eefe0','#c1acff','#ff9288','#bcea86','#86ceff']
 const pads=new T.Group();scene.add(pads)
 for(const [i,name] of desks.entries()){
  const x=deskX(i),z=-9,c=parseInt(colors[i].slice(1),16)
  box(pads,0x213b47,x,.012,z,3.8,.024,2.3)
  box(pads,c,x,.03,z+1,3.8,.025,.12)
  for(const side of [-1,1])box(pads,0x1b3444,x+side*1.52,.87,z-.9,.12,1.74,.14)
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=154
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#112d3e';ctx.fillRect(0,0,640,154)
  ctx.fillStyle=colors[i];ctx.fillRect(0,0,12,154)
  ctx.font='bold 40px system-ui';ctx.fillText('0'+(i+1),38,93)
  ctx.fillStyle='white';ctx.font='bold 60px system-ui';ctx.fillText(name,119,98,490)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(3.55,.86),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  sign.position.set(x,1.77,z-.88);scene.add(sign)
 }
 batch(pads)
 const launch=document.createElement('button')
 launch.id='stations';launch.textContent='Stations'
 document.querySelector('nav').prepend(launch)
 const dialog=document.createElement('dialog')
 dialog.id='lab'
 dialog.innerHTML='<header><b>Little Quay / Stations</b><button aria-label="Close">×</button></header><div class="tabs"></div><article></article><output role="status"></output><footer><a href="play.html?mode=classic">Original course</a><button>Reset sandbox</button></footer>'
 document.body.append(dialog)
 const style=document.createElement('style')
 style.textContent=`
 #lab{width:min(510px,87vw);max-height:82dvh;background:#102938;color:#f3fcff;padding:16px;overscroll-behavior:contain}
 #lab header,#lab footer{display:flex;align-items:center;justify-content:space-between;gap:8px}
 #lab b{font-size:20px}#lab article p{color:#b7d3de;font-weight:400;line-height:1.5}
 #lab button,#lab a,#lab select{padding:10px;margin:2px;font-size:13px;border-radius:9px;background:#204353;color:white;border:1px solid #ffffff26}
 #lab .tabs{margin:12px 0;border-bottom:1px solid #ffffff20;padding-bottom:10px}
 #lab button:hover,#lab button:focus-visible{outline:2px solid #8cecd1}
 #lab output{display:block;color:#8cecd1;padding:12px 0;min-height:20px}
 #lab canvas{display:block;width:min(100%,340px);margin:8px auto;cursor:crosshair;touch-action:none}
 #lab footer button{color:#ffb596}
 @media(max-width:560px){nav:has(#stations){gap:3px;right:6px}nav:has(#stations) :is(button,a){font-size:12px;padding:10px 7px}}
 `
 document.head.append(style)
 const buildings=evermootView(plan,scene,box,batch,send,dialog,registry)
 const tab=dialog.querySelector('.tabs'),area=dialog.querySelector('article')
 let active=0,world,player,close=-1,canvas,select,painted=0
 const status=t=>dialog.querySelector('output').textContent=t
 function button(parent,label,fn){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;parent.append(b);return b
 }
 function draw(){
  if(!canvas||!world)return
  const ctx=canvas.getContext('2d')
  ctx.setTransform(704/width,0,0,640/depth,352,320)
  ctx.fillStyle='#173b47';ctx.fillRect(-width/2,-depth/2,width,depth)
  ctx.fillStyle='#305263'
  for(let k=-120;k<=120;k+=20){ctx.fillRect(k,-120,.4,240);ctx.fillRect(-132,k,264,.4)}
  ctx.fillStyle='#526b6d';for(const [,x,z,w,d] of plan.blocks)ctx.fillRect(x-w/2,z-d/2,w,d)
  for(const q of [...world.people,...world.bots,...world.cars,player]){
   const chosen=q.id===+select.value&&world.people.includes(q)
   ctx.fillStyle=q===player?'white':chosen?'#ffb85d':q.model?'#8399bb':'#61e7c9'
   ctx.beginPath();ctx.arc(q.x,q.z,chosen?3.6:2.4,0,Math.PI*2);ctx.fill()
  }
 }
 let inventory,key
 function tools(){
  if(!inventory||!world)return
  const w=world.work,props=world.props.filter(o=>!o.kind)
  const lots=[...(w?.buildings||[]),...(w?.estates||[])].map(b=>{
   const firm=w.economy?.firms[b.plot]
   const name=b.estate||(firm?products[firm.type].name:b.kind)
   const site=world.sites?.find(t=>t.lot+6===b.plot)
   const rev=world.property?.titles.find(t=>t.plot===b.plot)?.rev??0
   return {name,plot:b.plot,value:site?.id||b.kind,rev}
  })
  const signature=JSON.stringify([lots,props.map(o=>[o.id,o.name,!!o.owner])])
  if(signature===key)return
  key=signature;inventory.replaceChildren()
  if(active===1){
   for(const b of lots.filter(o=>o.plot<6&&w.economy?.firms[o.plot])){
    button(inventory,'Visit '+b.name+' · '+address(b.plot),()=>{
     dialog.close();send({type:'lab',op:'visitShop',value:b.plot})
    })
   }
   return
  }
  if(!lots.length&&!props.length)inventory.textContent='Nothing to remove. Cancel unfinished builds in Evermoot.'
  for(const b of lots){
   const label=b.name+' · '+address(b.plot)
   button(inventory,'Demolish '+label,()=>{
    if(confirm('Demolish '+label+'? This deletes the property, stock and business funds, ends leases and jobs here, and relocates residents. No refund. Roads and earned wages stay.'))send({type:'lab',op:'demolish',...b})
   })
  }
  for(const o of props){
   button(inventory,'Destroy '+o.name+' #'+(o.id+1),()=>{
    if(confirm('Destroy this loose '+o.name+'?'))send({type:'lab',op:'scrap',value:o.id})
   }).disabled=!!o.owner
  }
 }
 function page(index){
  inventory=null;key=null
  active=index;area.replaceChildren();canvas=select=null;status('')
  Array.from(tab.children).forEach((b,i)=>{b.style.background=i===index?colors[i]:'';b.style.color=i===index?'#102938':''})
  const info=text=>{const p=document.createElement('p');p.textContent=text;area.append(p)}
  const act=(label,op,value)=>button(area,label,()=>send({type:'lab',op,value}))
  const order=text=>button(area,text,()=>{dialog.close();send({type:'order',text})})
  const records=label=>button(area,label,()=>{dialog.close();registry.show()})
  if(index===6){
   info('Sandbox demolition · Select a finished building or loose prop. Put down held items first. This cannot be undone.')
   inventory=document.createElement('section');inventory.className='scrap';area.append(inventory);tools()
  }else if(index===0){
   info('Create a vehicle on clear ground near you. Walk up and press E to drive.')
   for(const model of fleet)act(model,'car',model)
   act('Start traffic','traffic')
   info('Give a guide a driving assignment.')
   order('Bolt, get me a car')
  }else if(index===1||index===2){
   info(index===1?'Apply at an existing workshop or create one below. Start shifts at its entrance.':'Create a town listing with road access. The first shop also adds housing. Buy or lease through the registry.')
   for(const [i,name] of ['Bakery','Grocery','Café'].entries())act('+ '+name,'shop',i)
   if(index===1){
    info('Visit a shop to take a shift at the posted wage. Use Apply for jobs to negotiate instead.')
    inventory=document.createElement('section');area.append(inventory);tools()
   }
   info('Add workers when you need applicants, tenants and customers.')
   act('+ 2 workers','workers')
   records(index===1?'Apply for jobs':'Buy or lease')
   button(area,'Economy',()=>{dialog.close();lesson.show(true)})
  }else if(index===3){
   info('Spawn up to eight walkers. Choose a formation to follow you, or hold positions and place individuals.')
   for(const n of [1,2,4,8])act('+ '+n,'spawn',n)
   info('Movement tests')
   for(const name of ['Line','Column','Wedge','Ring','Hold','Roam'])act(name,'formation',name.toLowerCase())
   info('Choose a walker and tap the grid to place them. White is you. Orange is the selected walker.')
   select=document.createElement('select');select.setAttribute('aria-label','Walker');area.append(select)
   canvas=document.createElement('canvas');canvas.width=704;canvas.height=640;area.append(canvas)
   canvas.onclick=e=>{
    if(!select.value)return status('Spawn a walker first.')
    const r=canvas.getBoundingClientRect()
    send({type:'lab',op:'move',value:+select.value,x:width*((e.clientX-r.left)/r.width-.5),z:depth*((e.clientY-r.top)/r.height-.5)})
   }
   refresh()
  }else if(index===5){buildings.page(area,button,info)}else{
   info('Try a bot command. Construction crews appear as needed.')
   for(const text of ['Build a house','Build a workshop','Build a shed','Build a village','Build an orbital village','Project status'])order(text)
   info('Interaction tests')
   act('Climb steps + ramp','training');act('Loose props','props');act('Delivery crate','crate')
  }
 }
 function refresh(){
  tools()
  if(active===5)buildings.refresh()
  if(!select||!world)return
  const list=world.people.filter(q=>!q.resident&&!q.building&&!(q.ride>=0))
  const key=list.map(q=>q.id).join()
  if(select.dataset.key!==key){
   select.dataset.key=key;select.replaceChildren(...list.map(q=>new Option('Walker '+(q.id+1),q.id)))
  }
  draw()
 }
 function show(index=close<0?active:close){
  stop();document.exitPointerLock?.();page(index);dialog.showModal();dialog.scrollTop=0
 }
 desks.forEach((name,i)=>button(tab,name,()=>page(i)))
 const remove=button(tab,'Demolish',()=>page(6))
 remove.dataset.demolition='';colors.push('#ffb695')
 launch.onclick=()=>show()
 dialog.querySelector('header button').onclick=()=>dialog.close()
 dialog.querySelector('footer button').onclick=()=>{
  if(confirm('Clear only this sandbox, including its projects, properties and wages? Your original course save is separate.'))send({type:'lab',op:'resetLab'})
 }
 return {tap:buildings.tap,render:buildings.render,use:buildings.use,spot:buildings.spot,dialog,status,show,near:()=>close>=0,update(s,p){
  world=s;player=p;buildings.update(s,p)
  if(s.training&&!plan.training){
   plan.training=true;ramp.height=.9
   plan.blocks.push(...obstacles)
   const kit=new T.Group();scene.add(kit)
   for(const [,x,z,w,d,h] of obstacles)box(kit,0xc67949,x,h/2,z,w,h,d)
   jump(scene,(...args)=>box(kit,...args));batch(kit)
  }
  close=p.car<0&&p.ride<0?desks.findIndex((_,i)=>Math.hypot(p.x-deskX(i),p.z+9)<2.15):-1
  if(dialog.open&&performance.now()-painted>120){refresh();painted=performance.now()}
 }}
}
