import {bakehouseView} from './bakehouse-view.js?v=bake1'
import {inReach} from './bakehouse.js?v=bake1'
import {figures} from './figures.js?v=bake1'
import * as T from './three.module.min.js'
import {library,layout,nearest,syncSites} from './evermoot.js?v=bake1'

export function evermootView(plan,scene,box,batch,send,dialog,registry){
 const room=new T.Scene(),sun=new T.DirectionalLight(0xffead0,1.65)
 sun.position.set(-8,12,4)
 room.add(sun,new T.HemisphereLight(0xfff7ed,0xc0d4ea,2.1))
 room.background=new T.Color(0x263841)
 const bakery=bakehouseView(room,box,batch)
 const touch=matchMedia('(pointer:coarse)').matches
 const draw=figures(room),panel=document.createElement('aside')
 panel.id='interior';panel.hidden=true
 panel.style.cssText='position:fixed;top:72px;left:50%;transform:translateX(-50%);width:max-content;max-width:94vw;background:#102938ed;padding:8px;color:white;border-radius:12px;font:13px system-ui;text-align:center;z-index:3'
 panel.innerHTML='<strong></strong><div></div><button>Registry</button><button>Buy</button><button>Exit building</button><button>Start shift</button><button>Walk</button>'
 document.body.append(panel)
 const [manage,buy,exit,start,walk]=panel.querySelectorAll('button')
 for(const btn of [manage,buy,exit,start,walk])btn.style.cssText='position:static;margin:3px;padding:8px;font-size:13px'
 manage.onclick=()=>registry.show()
 exit.onclick=()=>send({type:'lab',op:'exitSite'})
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
 let active,inside
 function render(p,time,hidden){
  draw(bakery.draw(p,inside.staff.filter(q=>q.employee!=null),time),time,-1)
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
  batch(base);batch(roof);batch(walls);scene.add(base,roof,walls)
  return {base,roof,walls,t}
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
  for(const [bot,name] of ['Pip','Bolt'].entries())button(area,'Build with '+name,()=>send({type:'lab',op:'blueprint',bot,value:choice.id}))
  info('Two south plots · supplies included. Visit the door and press E or tap Enter. Buy or lease the property in the registry.')
  button(area,'Property & jobs',()=>{dialog.close();registry.show()})
  records=document.createElement('section');area.append(records);last='';refresh()
 }
 function refresh(){
  if(!records?.isConnected||!dialog.open)return
  const key=sites.map(t=>[t.id,t.ready,t.blocked,Math.floor(t.ticks/60)]).join()
  if(last!==key){
   last=key;records.replaceChildren()
   for(const t of sites){
    const row=document.createElement('div'),title=document.createElement('strong')
    title.textContent=layout(t).b.name+' · '+(t.lot?'West':'East')
    row.append(title,document.createElement('div'))
    function action(label,op){
     const btn=document.createElement('button');btn.textContent=label
     btn.onclick=()=>{
      if(op==='removeSite'&&!confirm('Clear '+layout(t).b.name+' and its work records?'))return
      if(op==='visitSite')dialog.close()
      send({type:'lab',op,lot:t.lot})
     }
     row.append(btn)
    }
    if(t.ready)action('Visit entrance','visitSite')
    action(t.ready?'Clear site':'Cancel build','removeSite')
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
   for(const pair of groups)for(const g of [pair.base,pair.roof,pair.walls]){
    g.removeFromParent();g.children.forEach(m=>m.dispose())
   }
   groups=sites.map(t=>model(t,stage(t)))
  }

  inside=sites.find(t=>t.ready&&p.room?.plot===t.lot+6)
  for(const {base,walls,t} of groups){
   const target=inside?.lot===t.lot?room:scene
   if(base.parent!==target)target.add(base,walls)
   walls.scale.y=target===room?.2:1
  }
  map.hidden=panel.hidden=!inside
  map.style.top=innerWidth<650?'180px':'74px'
  marker.visible=beacon.visible=false
  spot=null;active=null;hint.hidden=true
  document.getElementById('quayTip').style.visibility=inside?'hidden':''
  if(!inside){
   delete plan.interior
   if(p.car<0&&p.ride<0&&!p.fall&&!p.air)for(const t of sites)if(t.ready){
    const {door,b}=layout(t)
    if(Math.hypot(p.x-door.x,p.z-door.z)>1.8)continue
    spot={verb:'Enter',lot:t.lot}
    hint.hidden=false;hint.textContent=b.name+(touch?' · Tap Enter':' · Enter [E]')
   }
   return
  }
  const l=layout(inside),plot=p.room.plot
  plan.interior=l.interior
  const title=s.property.titles.find(t=>t.plot===plot),firm=s.work.economy.firms[plot]
  panel.firstChild.textContent=l.b.name+' · '+s.property.wallet.cash+' cr'
  const info=panel.children[1]
  bakery.update(firm)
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
  if(j?.id===p.account&&j.salary&&!shift&&!firm.closed){
   start.hidden=false
   start.onclick=()=>send({type:'property',op:'clockIn',plot,rev:title.rev,value:0})
  }
  if(counter&&!shift&&!firm.closed&&buy.hidden){
   info.textContent+=' · Buy at counter'
   walk.hidden=false;walk.textContent=p.room.route?.length?'Walking…':'To counter'
   walk.disabled=!!p.room.route?.length
   walk.onclick=()=>send({type:'property',plot,op:'toCounter',rev:title.rev,value:0})
  }
  if(shift?.batch&&goal){
   buy.hidden=true
   const k=shift.stage,near=inReach(p.room,goal),walking=!!p.room.route?.length
   const packet={type:'property',plot,rev:title.rev,value:k}
   marker.visible=true;beacon.visible=!near
   marker.position.set(goal.x,.106,goal.z);beacon.position.set(goal.x,2.27,goal.z)
   const wait=shift.wait>0
   info.textContent=(k+1)+'/'+firm.recipe.length+' · '+(wait?(k===5?'Baking':'Cooling')+' · '+Math.ceil(shift.wait)+'s':goal.action)
   walk.hidden=wait
   walk.disabled=walking
   walk.textContent=walking?'Walking…':near?goal.verb+(touch?'':' [E]'):'Walk to '+goal.key
   active={...packet,op:near?'task':'walkPost'}
   walk.onclick=()=>{if(active&&!wait&&!walking)send(active)}
   if(!walking&&!wait)spot={verb:near?goal.verb:'Walk'}
   return
  }
  if(j?.task&&j.id===p.account){
   const k=j.task.stage,g=firm.posts[k]
   if(!g)return
   marker.visible=beacon.visible=true
   marker.position.set(g.x,.106,g.z);beacon.position.set(g.x,2.27,g.z)
   const dx=g.x-p.room.x,dz=g.z-p.room.z
   const near=Math.hypot(dx,dz)<.82
   if(near&&!j.task.remaining){
    spot={verb:'Work'}
    active={type:'property',op:'task',plot,rev:title.rev,value:k}
   }
   info.textContent=(k+1)+'/3 · '+g.action+' · '+(j.task.remaining?Math.ceil(j.task.remaining)+'s':near?(touch?'Tap Work':'Work [E]'):Math.round(Math.abs(dx))+'m '+(dx>0?'E':'W')+' / '+Math.round(Math.abs(dz))+'m '+(dz>0?'S':'N'))
   return
  }
  spot=nearest(s,p)
  if(spot){
   const {u,t}=spot
   hint.hidden=false
   hint.textContent=p.visit?u.action+' · '+Math.ceil((240-p.visit.ticks)/60)+'s':u.action+(touch?' · Tap Use':'  [E]')+(u.worker==null?'':' · '+layout(t).team[u.worker].action)
  }
 }
 return {page,render,update,refresh,spot:()=>spot,use(){
  if(!spot)return false
  send(active||{type:'lab',op:spot.verb==='Enter'?'enterSite':'utility',lot:spot.lot})
  return true
 }}
}
