import {byMap,parcel} from './land.js?v=land1'
import {kitFor,jobKit} from './job-kit.js?v=land1'
import {bakehouseView} from './bakehouse-view.js?v=land1'
import {inReach} from './bakehouse.js?v=land1'
import {figures} from './figures.js?v=land1'
import * as T from './three.module.min.js'
import {library,layout,nearest,syncSites} from './evermoot.js?v=land1'

export function evermootView(plan,scene,box,batch,send,dialog,registry){
 const room=new T.Scene(),sun=new T.DirectionalLight(0xffead0,1.65)
 sun.position.set(-8,12,4)
 room.add(sun,new T.HemisphereLight(0xfff7ed,0xc0d4ea,2.1))
 room.background=new T.Color(0x263841)
 const bakery=bakehouseView(room,box,batch),kit=jobKit(room,box,batch)
 let business
 const touch=matchMedia('(pointer:coarse)').matches
 const draw=figures(room),panel=document.createElement('aside')
 panel.id='interior';panel.hidden=true
 panel.style.cssText='position:fixed;top:72px;left:50%;transform:translateX(-50%);width:max-content;max-width:94vw;background:#102938ed;padding:8px;color:white;border-radius:12px;font:13px system-ui;text-align:center;z-index:3'
 panel.innerHTML='<strong></strong><div></div><button>Registry</button><button>Buy</button><button>Exit building</button><button>Start shift</button><button>Walk</button>'
 document.body.append(panel)
 const [manage,buy,exit,start,walk]=panel.querySelectorAll('button')
 for(const btn of [manage,buy,exit,start,walk])btn.style.cssText='position:static;margin:3px;padding:8px;font-size:13px'
 manage.onclick=()=>registry.show()
 exit.onclick=()=>{
  if(panel.classList.contains('working')&&!confirm('Leave before finishing? This shift and its pay will be lost.'))return
  send({type:'lab',op:'exitSite'})
 }
 const map=document.createElement('canvas')
 map.width=map.height=260
 map.style.cssText='position:fixed;left:10px;top:74px;width:min(138px,26vw);border-radius:10px;pointer-events:none'
 map.hidden=true;document.body.append(map)
 function floorPlan(l,p,goal){
  const ctx=map.getContext('2d'),o=l.bounds,k=232/Math.max(o.w,o.d)
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#102938ef';ctx.fillRect(0,0,260,260)
  ctx.setTransform(k,0,0,k,130-o.x*k,130-o.z*k)
  function fill(items,color){
   ctx.fillStyle=color
   for(const {x,z,w,d} of items)ctx.fillRect(x-w/2,z-d/2,Math.max(w,3/k),Math.max(d,3/k))
  }
  fill(l.rooms,'#345365');fill(l.props,'#976849');fill(l.segments,'#d6ecfa')
  function dot(q,color,size){
   ctx.beginPath();ctx.arc(q.x,q.z,size/k,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
  }
  if(goal)dot(goal,'#ffbb37',11)
  else for(const u of l.uses)dot(u,'#57ffbe',5)
  dot(p,'white',8)
  ctx.beginPath();ctx.moveTo(p.x,p.z);ctx.lineTo(p.x+Math.sin(p.a)*20/k,p.z-Math.cos(p.a)*20/k)
  ctx.lineWidth=4/k;ctx.strokeStyle='white';ctx.stroke()
 }
 const marker=box(room,0xffac26,0,.1,0,.66,.06,.66)
 const beacon=box(room,0xffac26,0,2.3,0,.2,.35,.2)
 let active,inside,goalNow,previous,roomPlayer
 const ticket=document.createElement('section')
 ticket.id='ticket';ticket.hidden=true
 ticket.innerHTML='<div><b></b><span></span></div><strong></strong><p></p><div class="steps"></div><progress max="1"></progress>'
 const [caption,count]=ticket.firstChild.children
 const objective=ticket.querySelector('strong'),explain=ticket.querySelector('p'),steps=ticket.querySelector('.steps'),meter=ticket.querySelector('progress')
 for(let i=0;i<9;i++)steps.append(document.createElement('i'))
 const pin=document.createElement('button')
 pin.id='workPin';pin.hidden=true;pin.onclick=()=>use()
 const result=document.createElement('section')
 result.id='batchResult';result.hidden=true
 result.innerHTML='<b></b><strong></strong><span></span><button>Continue</button>'
 result.lastChild.onclick=()=>{result.hidden=true}
 const quit=document.createElement('button')
 quit.className='leaveJob';quit.textContent='Quit job to try another'
 result.append(quit)
 document.body.append(ticket,pin,result)
 let audio
 function sound(high=false){
  if(!audio||audio.state!=='running')return
  const wave=audio.createOscillator(),gain=audio.createGain(),time=audio.currentTime
  wave.frequency.setValueAtTime(high?890:510,time)
  wave.frequency.exponentialRampToValueAtTime(high?1320:280,time+.1)
  gain.gain.setValueAtTime(.035,time);gain.gain.exponentialRampToValueAtTime(.0001,time+.21)
  wave.connect(gain).connect(audio.destination);wave.start();wave.stop(time+.22)
 }
 function enable(){
  if(!audio&&window.AudioContext)audio=new AudioContext()
  if(audio?.state==='suspended')audio.resume().catch(()=>{})
 }
 document.addEventListener('pointerdown',enable,{once:true})
 document.addEventListener('keydown',enable,{once:true})
 const label=(node,t)=>{if(node.textContent!==t)node.textContent=t}
 const aim=new T.Vector3(),floor=new T.Plane(new T.Vector3(0,1,0),0)
 const dots=new T.InstancedMesh(new T.CircleGeometry(.085,8),new T.MeshBasicMaterial({color:0xffdd73}),110)
 dots.frustumCulled=false;dots.count=0;room.add(dots)
 function trail(q){
  const path=q.route||[]
  let a=q,n=0
  const mat=new T.Matrix4().makeRotationX(-Math.PI/2)
  for(const b of path){
   const d=Math.hypot(b.x-a.x,b.z-a.z)
   for(let i=.32;i<d&&n<110;i+=.46)dots.setMatrixAt(n++,mat.setPosition(a.x+(b.x-a.x)*i/d,.12,a.z+(b.z-a.z)*i/d))
   a=b
  }
  dots.count=n;dots.instanceMatrix.needsUpdate=true
 }
 function use(){
  if(!result.hidden){result.hidden=true;return true}
  if(!spot)return false
  send(active||{type:'lab',op:spot.verb==='Enter'?'enterSite':'utility',lot:spot.lot})
  return true
 }
 function tap(ray){
  if(!inside||!result.hidden)return false
  const hit=ray.ray.intersectPlane(floor,aim)
  if(!hit)return false
  if(goalNow){
   const g=goalNow,o=g.surface
   if(Math.hypot(hit.x-g.x,hit.z-g.z)<1.3||o&&Math.hypot(hit.x-o.x,hit.z-o.z)<1.7)return use()
  }
  send({type:'lab',op:'point',x:hit.x,z:hit.z})
  return true
 }
 function render(p,time,hidden,cam){
  if(goalNow&&!pin.hidden){
   cam.updateMatrixWorld()
   aim.set(goalNow.x,1.65,goalNow.z).project(cam)
   const x=aim.z>1?innerWidth/2:(aim.x+1)*innerWidth/2,y=aim.z>1?innerHeight:(1-aim.y)*innerHeight/2
   const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
   pin.style.left=clamp(x,65,innerWidth-65)+'px'
   pin.style.top=clamp(y,innerHeight<=540?145:(touch||innerWidth<=720)?(goalNow.key==="oven"?290:248):x<350?205:125,innerHeight-(touch?166:90))+'px'
   pin.classList.toggle('far',x<0||x>innerWidth||y<0||y>innerHeight||aim.z>1)
  }
  draw(kit(bakery.draw(p,inside.staff.filter(q=>q.employee!=null),time),business,layout(inside).b.family,time),time,-1)
  return room
 }
 const hint=document.createElement('output')
 hint.hidden=true;hint.id='spotHint'
 hint.style.cssText='position:fixed;top:34%;left:50%;transform:translateX(-50%);background:#102938ed;color:#a4ffe1;border-radius:12px;padding:9px 14px;font:600 14px system-ui;pointer-events:none;text-align:center;max-width:70vw'
 document.body.append(hint)
 let spot,records,last='',choice=library.find(b=>b.name==='Compact Bakery'),sites=[],groups=[]
 function model(t,stage){
  const {rooms,segments,props,uses,door}=layout(t)
  const base=new T.Group(),roof=new T.Group(),walls=new T.Group()
  let layerGroup=base
  const wood=0x774932,trim=0x364b50,mint=0x4effc1,cream=0xffebbf
  const put=(c,x,y,z,w,h,d)=>box(layerGroup,c,x,y,z,w,h,d)
  rooms.forEach(({x,z,w,d},i)=>{
   put(i%2?0xe6c59a:0xd8ad82,x,.018,z,w,.036,d)
   if(w>2&&d>2){
    put(trim,x,.04,z,w*.66,.01,d*.57)
    put(i%2?0x39817b:0xb45842,x,.046,z,w*.66-.18,.01,d*.57-.18)
   }
   box(roof,trim,x,3.24,z,w+.28,.22,d+.28)
   box(roof,0x296466,x,3.41,z,w,.17,d)
   box(roof,0x39817b,x,3.58,z,w*.88,.17,d*.88)
  })
  layerGroup=walls
  if(stage>=1)for(const {x,z,w,d} of segments){
   put(cream,x,1.55,z,w,3.1,d)
   for(const y of [.2,2.92])put(wood,x,y,z,w+.09,.2,d+.09)
   for(const k of [-.5,.5])put(wood,x+k*w,1.54,z+k*d,.18,3.08,.18)
   if(Math.max(w,d)>3.1){
    const wide=w>d
    for(const [c,h,l,a] of [[trim,1.43,1.65,.17],[0x79b8bf,1.22,1.45,.18],[cream,1.27,.07,.19]])
     put(c,x,1.68,z,wide?l:a,h,wide?a:l)
   }
  }
  if(stage>=1){
   box(roof,trim,door.x,2.69,door.z,2.45,.23,1.04)
   for(const i of [-1,1])put(0xffc452,door.x+i*.89,1.94,door.z-.18,.18,.42,.2)
   put(mint,door.x,.052,door.z-.48,1.36,.02,.86)
  }
  layerGroup=base
  if(stage>=2)for(const {x,z,w,d,type} of props){
   const layer=(c,y,h,f=1)=>put(c,x,y,z,w*f,h,d*f)
   if(/oven|forge|hearth|range|kiln/.test(type)){
    layer(trim,.75,1.5);layer(0xe76a36,.68,.45,1.02);layer(wood,1.56,.14,1.04)
    put(trim,x,2,z,w*.44,.94,d*.54)
   }else if(/shelf|rack|wardrobe|case|board|banner|altar/.test(type)){
    layer(wood,1,2)
    if(/board|banner/.test(type))layer(0x23534e,1.19,1.36,1.04)
    else for(let j=0;j<3;j++){
     layer(0xba8654,.48+j*.57,.12,1.06)
     for(let k=-2;k<=2;k++)put([0xc56646,cream,0x437470][(k+j+3)%3],x+(w>d?k*w*.17:0),.76+j*.57,z+(d>=w?k*d*.17:0),w>d?w*.14:w*1.025,.42,d>=w?d*.14:d*1.025)
    }
   }else if(type==='bed'){
    layer(wood,.24,.45);layer(cream,.55,.18);layer(0x528b99,.66,.1,.84)
    put(cream,x,.77,z+d*.3,w*.76,.17,d*.25)
   }else{
    const seat=['bench','pew','throne'].includes(type),h=seat?.46:.86
    for(const i of [-1,1])for(const j of [-1,1])put(wood,x+i*w*.38,h/2,z+j*d*.38,.13,h,.13)
    layer(wood,h,.14);layer(0xcc9158,h+.09,.05)
    if(!seat){
     if(/desk|table|prep|counter|bench/.test(type))put(cream,x,h+.14,z,w*.42,.05,d*.54)
     else {layer(0x91623d,h*.47,h*.9,.92);layer(trim,h+.2,.16,.7)}
    }
   }
  }
  if(t.ready)for(const u of uses){
   put(trim,u.x,.059,u.z,.57,.014,.57)
   put(mint,u.x,.07,u.z,.48,.014,.48)
   put(trim,u.x,.08,u.z,.28,.01,.28)
  }
  layerGroup=walls
  if(t.ready)for(const g of layout(t).gates){
   put(wood,g.x,1.55,g.z,g.w,3.1,g.d)
   put(trim,g.x,1.55,g.z,g.w+.04,2.85,g.d+.04)
   put(0xb87846,g.x,1.49,g.z,g.w+.06,2.69,g.d+.06)
   put(0xffce68,g.x+.22,1.21,g.z,.15,.15,.26)
  }
  batch(base);batch(roof);batch(walls);roof.visible=!!t.ready;scene.add(base,roof,walls)
  return {base,roof,walls,t}
 }
 let selected,grid,captionLot
 function paintLots(){
  if(!grid)return
  if(sites.some(t=>t.lot===selected))selected=undefined
  const free=byMap.length-sites.length
  captionLot.textContent=(selected==null?'Auto placement':'Lot '+parcel(selected).code)+'  ·  '+free+' of 30 open'
  for(const el of grid.querySelectorAll('[data-lot]')){
   const lot=Number(el.dataset.lot),site=sites.find(t=>t.lot===lot),code=parcel(lot).code
   el.className=site?site.ready?'built':'building':lot===selected?'chosen':''
   el.textContent=code
   el.title=site?layout(site).b.name:code+' · Open'
   el.setAttribute('aria-label',site?(site.ready?'Visit ':'Building ')+el.title+' on '+code:'Select '+code)
   el.disabled=!!site&&!site.ready
   el.setAttribute('aria-pressed',String(lot===selected))
  }
 }
 function page(area,button,info){
  const family=document.createElement('select'),list=document.createElement('select')
  family.ariaLabel='Building family';list.ariaLabel='Blueprint'
  for(const f of new Set(library.map(b=>b.family)))family.add(new Option(f,f))
  family.value=choice.family
  area.append(family,list)
  const summary=document.createElement('p');area.append(summary)
  function show(){
   choice=library.find(b=>b.id===list.value)
   summary.textContent=choice.team.map(a=>a[0]).join(' · ')+'  /  '+choice.uses.length+' visitor spots'
  }
  function load(){
   list.replaceChildren(...library.filter(b=>b.family===family.value).map(b=>new Option(b.name,b.id,false,b===choice)))
   show()
  }
  family.onchange=load;list.onchange=show;load()
  captionLot=document.createElement('strong')
  grid=document.createElement('div');grid.id='lots'
  area.append(captionLot,grid)
  for(const {lot,code} of byMap){
   if(code==='A4'){
    const center=button(grid,'Central plaza  ·  Return here',()=>{dialog.close();send({type:'lab',op:'travel',x:10,z:1})})
    center.className='plaza'
   }
   const cell=button(grid,code,()=>{
    if(sites.some(t=>t.lot===lot&&t.ready)){dialog.close();send({type:'lab',op:'visitSite',lot});return}
    selected=lot===selected?undefined:lot;paintLots()
   })
   cell.dataset.lot=lot
  }
  paintLots()
  const build=(bot,instant=false)=>send({type:'lab',op:'blueprint',lot:selected,bot,instant,value:choice.id})
  button(area,'Place now',()=>build(null,true)).className='instant'
  for(const [bot,name] of ['Pip','Bolt'].entries())button(area,'Build with '+name,()=>build(bot))
  info('Pick an open lot or place automatically. Tap a mint lot to visit. Gold means under construction.')

  button(area,'Property & jobs',()=>{dialog.close();registry.show()})
  records=document.createElement('section');area.append(records);last='';refresh()
 }
 function refresh(){
  if(!records?.isConnected||!dialog.open)return
  const key=sites.map(t=>[t.id,t.lot,t.ready,t.blocked,Math.floor(t.ticks/60)]).join()
  if(last!==key){
   last=key;paintLots();records.replaceChildren()
   for(const t of sites){
    const row=document.createElement('div'),title=document.createElement('strong')
    title.textContent=parcel(t.lot).code+' · '+layout(t).b.name
    row.append(title,document.createElement('div'))
    function action(label,op){
     const btn=document.createElement('button');btn.textContent=label
     btn.onclick=()=>{
      if(op==='removeSite'&&!confirm('Clear '+layout(t).b.name+' and its work records?'))return
      if(op==='menu')return dialog.querySelector('[data-demolition]').click()
      if(op==='visitSite')dialog.close()
      send({type:'lab',op,lot:t.lot})
     }
     row.append(btn)
    }
    if(t.ready)action('Visit entrance','visitSite')
    if(!t.ready)action('Cancel build','removeSite')
    else action('Demolition…','menu')
    records.append(row)
   }
  }
  sites.forEach((t,i)=>{
   const detail=records.children[i].children[1]
   detail.style.cssText='margin:6px 0;font-size:13px;color:#a9d8de'
   detail.textContent=t.ready?t.staff.map((q,k)=>layout(t).team[k].action+' '+(q.done)).join(' · ')+
    Object.entries(t.counts).map(([k,v])=>' / '+k+' '+v).join(''):t.blocked?'Clear the footprint to finish.':t.ticks?'Building '+Math.floor(t.ticks/3.6)+'%':'Guide approaching…'
  })
 }
 let signature=''
 function update(s,p){
  sites=s.sites||[]
  const stage=t=>t.ready?3:Math.floor(t.ticks/120)
  const key=sites.map(t=>t.id+t.lot+stage(t)).join('|')
  if(key!==signature){
   signature=key;syncSites(plan,sites)
   const old=new Map(groups.map(g=>[g.t.lot,g]))
   groups=sites.map(t=>{
    const pair=old.get(t.lot)
    if(pair&&pair.t.id===t.id&&stage(pair.t)===stage(t)){old.delete(t.lot);return pair}
    return model(t,stage(t))
   })
   for(const pair of old.values())for(const g of [pair.base,pair.roof,pair.walls]){
    g.removeFromParent();g.children.forEach(m=>m.dispose())
   }

  }

  inside=sites.find(t=>t.ready&&p.room?.plot===t.lot+6)
  for(const {base,walls,roof,t} of groups){
   const target=inside?.lot===t.lot?room:scene
   if(base.parent!==target)target.add(base,walls)
   const bounds=layout(t).bounds,d=Math.hypot(p.x-bounds.x,p.z-bounds.z)
   const visible=target===room||d<165
   roof.visible=!!t.ready&&target!==room&&visible
   base.visible=walls.visible=visible
   walls.scale.y=target===room?.2:1
  }
  goalNow=null;pin.hidden=ticket.hidden=true
  panel.classList.remove('working')
  if(!inside){previous=null;result.hidden=true}
  map.hidden=panel.hidden=!inside
  map.id='roomMap';map.style.top=innerWidth<650?'180px':'74px'
  marker.visible=beacon.visible=false
  spot=null;active=null;hint.hidden=true
  document.getElementById('quayTip').style.visibility=inside?'hidden':''
  if(!inside){
   delete plan.interior
   if(p.car<0&&p.ride<0&&!p.fall&&!p.air)for(const t of sites)if(t.ready){
    const {door,b}=layout(t)
    if(Math.hypot(p.x-door.x,p.z-door.z)>1.8)continue
    spot={verb:'Enter',lot:t.lot}
    hint.hidden=false;hint.textContent=parcel(t.lot).code+' · '+b.name+(touch?' · Tap Enter':' · Enter [E]')
   }
   return
  }
  const l=layout(inside),plot=p.room.plot
  plan.interior=l.interior
  const title=s.property.titles.find(t=>t.plot===plot),firm=s.work.economy.firms[plot]
  panel.firstChild.textContent=l.b.name+' · '+s.property.wallet.cash+' cr'
  const info=panel.children[1]
  business=firm;bakery.update(firm);trail(p.room)
  walk.hidden=start.hidden=true
  const counter=firm?.recipe?.at(-1)
  buy.hidden=!firm||firm.closed||!!counter&&!inReach(p.room,counter)
  info.textContent=firm?(firm.closed?'Closed':firm.stock+' in stock · '+firm.payroll+' cr paid'):'Residence'
  if(firm){
   const price=firm.price??firm.product.price
   buy.textContent='Buy '+firm.product.item+' · '+price
   buy.disabled=!firm.stock
   buy.onclick=()=>send({type:'property',op:'purchase',plot,rev:title.rev,value:price})
  }
  const j=firm?.relief
  const shift=j?.id===p.account&&j.task
  const goal=shift?(shift.batch?firm.recipe:firm.posts)[shift.stage]:null
  floorPlan(l,p.room,goal)
  if(!shift&&previous!=null&&j?.completed>previous&&j.lastPay){
   result.hidden=false
   result.children[0].textContent=j.lastBatch?.golden?'★ GOLDEN CRUST':firm.recipe?'ORDER COMPLETE':(j.lastStars?'★'.repeat(j.lastStars)+'  /  3 PERFECT':'ALL THREE POSTS COMPLETE')
   result.children[1].textContent='+'+j.lastPay+' credits'
   result.children[2].textContent=(firm.recipe?'Batch ':'Shift ')+j.completed+' delivered · Wallet '+s.property.wallet.cash+' cr'
   sound(true)
  }
  if(!result.hidden){
   quit.hidden=!j||j.id!==p.account||!!shift
   quit.onclick=()=>{
    if(!confirm('End this contract and keep your wages?'))return
    result.hidden=true
    send({type:'property',op:'leave',plot,rev:title.rev,value:0})
   }
  }
  previous=shift?.indoor?(j.completed||0):null
  if(firm&&!firm.closed&&!j&&!Object.values(s.work.economy.firms).some(o=>o.relief?.id===p.account)&&(!firm.manualHire||!(title.lease?.tenant||title.owner).startsWith('p')||(title.lease?.tenant||title.owner)===p.account)){
   const wage=firm.wage??12
   start.hidden=false;label(start,'Take shift · '+wage+' cr')
   start.onclick=()=>send({type:'property',op:'takeShift',plot,rev:title.rev,value:wage})
  }

  if(j?.id===p.account&&j.salary&&!shift&&!firm.closed){
   start.hidden=false;label(start,'Start shift')
   start.onclick=()=>send({type:'property',op:'clockIn',plot,rev:title.rev,value:0})
  }
  if(firm&&!shift&&!firm.closed&&start.hidden){
   info.textContent+=j?.id===p.account?' · Review offer in Registry':j?' · Shift filled':Object.values(s.work.economy.firms).some(o=>o.relief?.id===p.account)?' · Leave your current job in Registry first':' · Apply in Registry'
  }
  if(counter&&!shift&&!firm.closed&&buy.hidden){
   info.textContent+=' · Buy at counter'
   walk.hidden=false;walk.textContent=p.room.route?.length?'Walking…':'To counter'
   walk.disabled=!!p.room.route?.length
   walk.onclick=()=>send({type:'property',plot,op:'toCounter',rev:title.rev,value:0})
  }
  if(shift?.indoor&&goal){
   result.hidden=true
   panel.classList.add('working')
   ticket.hidden=false;buy.hidden=true;goalNow=goal
   const k=shift.stage,near=inReach(p.room,goal),busy=shift.pending!=null||!!shift.remaining,waiting=shift.wait>0
   const total=shift.batch?9:firm.posts.length
   if(steps.childElementCount!==total){
    steps.replaceChildren(...Array.from({length:total},()=>document.createElement('i')))
    delete ticket.dataset.stage
   }
   const verbs=['Scoop flour','Mix','Knead','Lift dough','Bake','Take out','Cool','Collect','Serve']
   const tips=['Use the gold prompt to scoop flour.','Add water at the worktable.','Turn the mixture into dough.','Carry the dough to the oven.','Put both loaves in the oven.','Lift within 2.5s for a golden crust.','Set the hot bread on the rack.','Pick up the cooled loaves.','Deliver the order at the counter.']
   const verb=shift.batch?verbs[k]:goal.action.split(' ')[0],moving=busy&&p.room.route?.length
   label(caption,(shift.batch?'BAKERY':l.b.family.toUpperCase())+'  /  '+j.shiftPay+' CR');label(count,(k+1)+' / '+total)
   label(objective,waiting?(k===5?'Baking…':'Cooling…'):goal.action)
   const tip=shift.batch?tips[k]:'Tap gold to use your '+kitFor(l.b.family)[0]+'. '+(k===2?'Last post for payday!':'Next · '+firm.posts[k+1].action)
   label(explain,moving?'Walking to '+(goal.key||'post '+(k+1))+'. Move to take over.':busy?'Working…':tip)
   if(ticket.dataset.stage!==String(k)){
    if(k)sound()
    ticket.dataset.stage=k
    Array.from(steps.children).forEach((el,i)=>el.className=i<k?'done':i===k?'current':'')
   }
   const bonus=k===5&&!waiting&&(shift.ovenTime||0)<2.5
   meter.hidden=!waiting&&!bonus
   meter.value=waiting?1-shift.wait/(k===5?4:2):1-(shift.ovenTime||0)/2.5
   if(!shift.batch&&busy&&!moving){meter.hidden=false;meter.value=1-(shift.remaining?shift.remaining/4:shift.motion/1.45)}
   if(bonus)label(objective,'Golden crust! Take out now')
   if(k===5&&!bonus&&!waiting)label(explain,'The bread is ready. Your pay is safe.')
   marker.visible=true;beacon.visible=!near
   marker.position.set(goal.x,.106,goal.z);beacon.position.set(goal.x,2.27,goal.z)
   walk.hidden=false;walk.disabled=busy||waiting
   label(walk,waiting?Math.ceil(shift.wait)+'s':busy?(moving?'Walking…':'Working…'):verb+(touch?'':'  [E]'))
   active={type:'property',op:'workHere',plot,rev:title.rev,value:k}
   walk.onclick=()=>use()
   pin.hidden=busy||waiting
   label(pin,verb)
   if(!busy&&!waiting)spot={verb}
   if(!shift.batch&&busy&&!moving&&shift.pending!=null){
    const ready=shift.motion<=.85
    label(explain,ready?'Tap ★ now for a perfect action!':'Watch for ★ · Optional timing bonus')
    if(ready){
     active={...active,op:'finishPost'}
     spot={verb:'★ Finish'}
     pin.hidden=false;label(pin,'★ Finish')
     walk.disabled=false;label(walk,touch?'★ Finish':'★ Finish [E]')
    }
   }
   return
  }
  spot=nearest(s,p)
  if(!spot&&!start.hidden){spot={verb:'Shift'};active={type:'property',plot,rev:title.rev,op:j?'clockIn':'takeShift',value:j?0:firm.wage??12}}
  if(spot?.u&&result.hidden){
   const {u,t}=spot
   hint.hidden=false
   hint.textContent=p.visit?u.action+' · '+Math.ceil((240-p.visit.ticks)/60)+'s':u.action+(touch?' · Tap Use':'  [E]')+(u.worker==null?'':' · '+layout(t).team[u.worker].action)
  }
 }
 return {page,render,update,refresh,spot:()=>spot,use,tap}
}
