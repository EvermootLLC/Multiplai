import {serviceView} from './service-view.js?v=roster1'
import {floorView} from './floor-view.js?v=ops11'
import {number} from './floors.js?v=ops11'
import {plazaPad,nearestHospital} from './air-shuttle.js?v=ops11'
import {blueprintPreview} from './blueprint-preview.js?v=ops11'
import {prefs} from './quay-shell.js?v=ops11'
import {browsePlans,planButton,thumbnail,planInfo} from './building-catalog.js?v=ops11'
import {facade} from './facade.js?v=cozy1'
import {parcel} from './land.js?v=plots1'
import {kitFor,jobKit} from './job-kit.js?v=squadflight1'
import {bakehouseView} from './bakehouse-view.js?v=squadflight1'
import {inReach} from './bakehouse.js?v=squadflight1'
import {figures} from './figures.js?v=ops11'
import {terrain} from './terrain.js?v=high1'
import * as T from './three.module.min.js'
import {library,layout,nearest,syncSites} from './evermoot.js?v=ops11'

export function evermootView(plan,scene,box,batch,send,dialog,registry){
 const room=new T.Scene(),sun=new T.DirectionalLight(0xffead0,1.65)
 sun.position.set(-8,12,4)
 room.add(sun,new T.HemisphereLight(0xfff7ed,0xc0d4ea,2.1))
 room.background=new T.Color(0x263841)
 const bakery=bakehouseView(room,box,batch),kit=jobKit(room,box,batch)
 const service=serviceView(send)
 const levels=floorView(room,scene,box,batch,send)
 let business,here
 const touch=matchMedia('(pointer:coarse)').matches
 const draw=figures(room),panel=document.createElement('aside')
 panel.id='interior';panel.hidden=true
 panel.setAttribute('aria-label','Building actions')
 panel.innerHTML='<strong></strong><div></div><button>Registry</button><button>Buy</button><button>Exit building</button><button>Start shift</button><button>Walk</button>'
 document.body.append(panel)
 const [manage,buy,exit,start,walk]=panel.querySelectorAll('button')
 start.className='jobStart';exit.className='jobExit';manage.className='jobManage'
 walk.className='jobWalk';buy.className='jobBuy'
 manage.onclick=()=>registry.show()
 exit.onclick=()=>{
  if(panel.classList.contains('working')&&!confirm('Leave before finishing? This shift and its pay will be lost.'))return
  send({type:'lab',op:'exitSite'})
 }
 const floors=document.createElement('button'),pad=document.createElement('button')
 floors.id='floors';floors.textContent='Floors';pad.textContent='Helipad'
 panel.insertBefore(floors,exit);panel.insertBefore(pad,exit)
 const roofAccess=to=>send({type:'lab',op:'floor',via:'helipad',to})
 floors.onclick=()=>here?.terrace?roofAccess(0):levels.directory(roomPlayer,sites)
 pad.onclick=()=>here?.roof?roofAccess(3):levels.directory(roomPlayer,sites,true)
 const map=document.createElement('canvas')
 map.width=map.height=260
 map.setAttribute('aria-label','Floor map with current position and work target')
 map.hidden=true;document.body.append(map)
 let mapLevel,mapPoint=''
 function floorPlan(l,p,goal){
  const key=[p.x.toFixed(1),p.z.toFixed(1),p.a.toFixed(1),goal?.x,goal?.z].join()
  if(mapLevel===l&&mapPoint===key)return
  mapLevel=l;mapPoint=key
  const ctx=map.getContext('2d',{willReadFrequently:true}),o=l.bounds,k=232/Math.max(o.w,o.d)
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#15191dec';ctx.fillRect(0,0,260,260)
  ctx.setTransform(k,0,0,k,130-o.x*k,130-o.z*k)
  function fill(items,color){
   ctx.fillStyle=color
   for(const {x,z,w,d} of items)ctx.fillRect(x-w/2,z-d/2,Math.max(w,3/k),Math.max(d,3/k))
  }
  fill(l.rooms,'#50565a');fill(l.props,'#a67b54');fill(l.segments,'#f4f0de')
  function dot(q,color,size){
   ctx.beginPath();ctx.arc(q.x,q.z,size/k,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
  }
  if(goal){
   dot(goal,'#161718',14);dot(goal,'#ffcd70',11);dot(goal,'#161718',4)
  }
  else for(const u of l.uses)dot(u,'#57ffbe',5)
  for(const [o,c,text] of [[l.stairs,'#ffcd6b','S'],[l.elevator,'#8fffe5','E'],[l.pad,'#ffac94','H']]){
   if(!o)continue
   dot(o,c,12);ctx.fillStyle='#102934';ctx.font='900 '+(18/k)+'px system-ui';ctx.textAlign='center'
   ctx.fillText(text,o.x,o.z+6/k)
  }
  dot(p,'#11181b',11);dot(p,'white',8)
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
 ticket.setAttribute('aria-label','Current job')
 objective.setAttribute('aria-live','polite')
 meter.setAttribute('aria-label','Action timer')
 for(let i=0;i<9;i++)steps.append(document.createElement('i'))
 const pin=document.createElement('button')
 pin.id='workPin';pin.hidden=true;pin.onclick=()=>use();pin.setAttribute('aria-keyshortcuts','E')
 const result=document.createElement('section')
 result.id='batchResult';result.hidden=true
 result.innerHTML='<b></b><strong></strong><span></span><button>Continue</button>'
 result.setAttribute('role','region')
 result.setAttribute('aria-label','Shift results')
 result.firstChild.setAttribute('aria-live','polite')
 result.lastChild.onclick=()=>{result.hidden=true}
 const quit=document.createElement('button')
 quit.className='leaveJob';quit.textContent='Quit job to try another'
 result.append(quit)
 document.body.append(ticket,pin,result)
 let audio
 function sound(high=false){
  if(prefs.quiet||!audio||audio.state!=='running')return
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
  if(service.active())return service.use()
  if(!result.hidden){result.hidden=true;return true}
  if(!spot)return false
  if(spot.verb==='Floors'){floors.click();return true}
  if(spot.verb==='Helipad'){pad.click();return true}
  send(active||{type:'lab',op:spot.verb==='Enter'?'enterSite':'utility',lot:spot.lot})
  return true
 }
 function tap(ray){
  if(service.active())return service.tap(ray)
  if(roomPlayer?.flight?.manual||roomPlayer?.airCall)return true
  if(!inside||!result.hidden)return false
  const hit=ray.ray.intersectPlane(floor,aim)
  if(!hit)return false
  if(!goalNow&&here){
   if(plan.scenario!=='western'&&here.pad&&Math.hypot(hit.x-here.pad.x,hit.z-here.pad.z)<3.6){pad.click();return true}
   if(!floors.hidden&&here.props.some(o=>['stairs','elevator'].includes(o.type)&&Math.abs(hit.x-o.x)<o.w/2+.22&&Math.abs(hit.z-o.z)<o.d/2+.46)){floors.click();return true}
  }
  if(goalNow){
   const g=goalNow,o=g.surface
   if(Math.hypot(hit.x-g.x,hit.z-g.z)<1.3||o&&Math.hypot(hit.x-o.x,hit.z-o.z)<1.7)return use()
  }
  send({type:'lab',op:'point',x:hit.x,z:hit.z})
  return true
 }
 function render(p,time,hidden,cam){
  if(p.flight?.loan)return levels.draw(p,[],cam,time)
  if(service.active())return service.draw(cam,time)
  if(goalNow&&!pin.hidden){
   cam.updateMatrixWorld()
   aim.set(goalNow.x,1.65,goalNow.z).project(cam)
   const x=aim.z>1?innerWidth/2:(aim.x+1)*innerWidth/2,y=aim.z>1?innerHeight:(1-aim.y)*innerHeight/2
   const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
   const compact=innerHeight<=540,narrow=touch||innerWidth<=720
   const lower=compact?Math.max(165,innerHeight-112):innerHeight-(touch?167:90)
   const upper=compact?(x<295?170:112):narrow?248:x<350?201:131
   const left=clamp(x,76,innerWidth-76),top=Math.min(lower,Math.max(upper,y))
   pin.style.left=Math.round(left)+'px'
   pin.style.top=Math.round(top)+'px'
   pin.classList.toggle('far',x<0||x>innerWidth||y<0||y>innerHeight||aim.z>1)
  }
  const crew=inside.staff.filter(q=>q.employee!=null&&(q.floor||0)===(p.floor||0))
  draw(kit(bakery.draw(p,crew,time),business,here.b.family,time),time,-1)
  return levels.draw(p,crew,cam,time)
 }
 const hint=document.createElement('button')
 hint.onclick=use
 hint.hidden=true;hint.id='spotHint'
 hint.setAttribute('aria-keyshortcuts','E')
 document.body.append(hint)
 let spot,records,last='',choice=library.find(b=>b.name==='Compact Bakery'),sites=[],groups=[]
 function model(t,stage){
  const pair=facade(layout(t),t,stage,scene)
  if(t.placement){
   const {x,z,turn}=t.placement
   pair.roof.rotation.y=-turn*Math.PI/2
   pair.roof.position.set(x,0,z)
  }
  return pair
 }
 let captionLot,preview
 function paintLots(){
  if(captionLot)captionLot.textContent='Auto placement · '+(30-sites.length)+' of 30 builds left'
 }
 function page(area,button,info){
  const picker=button(area,'',()=>browsePlans(choice,b=>{choice=b;show()}))
  picker.dataset.id='pickPlan'
  const summary=document.createElement('p'),inspect=document.createElement('div')
  inspect.className='inspectPlan';inspect.append(summary);area.append(inspect)
  button(inspect,'3D preview',()=>{preview??=blueprintPreview();preview.show(choice)})
  function show(){
   const {category,w,d}=planInfo(choice)
   planButton(picker,choice)
   summary.textContent=category+' · '+w+' × '+d+' m · Single floor'+(choice.id==='Medical/hospital'?' + helipad':'')+' · '+choice.team.map(a=>a[0]).join(' · ')
  }
  show()
  captionLot=document.createElement('strong');captionLot.className='buildCount'
  area.append(captionLot)
  paintLots()
  const build=(bot,instant=false)=>send({type:'lab',op:'blueprint',bot,instant,value:choice.id})
  button(area,'Place now',()=>build(null,true)).className='instant'
  for(const [bot,name] of ['Pip','Bolt'].entries())button(area,'Build with '+name,()=>build(bot))
  info('Auto placement checks your plots first, then open land. Use City builder for precise placement.')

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
    const b=layout(t).b
    title.className='siteName'
    title.append(thumbnail(b),parcel(t.lot).code+' · '+b.name)
    row.append(title,document.createElement('div'))
    function action(label,op){
     const btn=document.createElement('button');btn.textContent=label
     btn.onclick=()=>{
      if(op==='menu')return dialog.querySelector('[data-demolition]').click()
      if(op==='visitSite')dialog.close()
      send({type:'lab',op,lot:t.lot,value:t.id,bot:t.bot})
     }
     row.append(btn)
    }
    if(t.ready)action('Visit entrance','visitSite')
    if(!t.ready)action('Cancel build','cancelBuild')
    else action('Demolition…','menu')
    records.append(row)
   }
  }
  sites.forEach((t,i)=>{
   const detail=records.children[i].children[1]
   detail.style.cssText='margin:6px 0;font-size:13px;color:#a9d8de'
   detail.textContent=t.ready?t.staff.map((q,k)=>layout(t).team[k].action+' '+(q.done)).join(' · ')+
    Object.entries(t.counts).map(([k,v])=>' / '+k+' '+v).join(''):t.blocked?'Blocked by '+(t.obstruction?.label||'an obstacle')+'. Clear the lot to resume.':t.ticks?'Building '+Math.floor(t.ticks/3.6)+'%':'Guide approaching…'
  })
 }
 let signature=''
 function update(s,p){
  sites=s.sites||[]
  const stage=t=>t.ready?3:Math.floor(t.ticks/120)
  const key=sites.map(t=>t.id+t.lot+stage(t)+!!t.docked+!!t.finch).join('|')
  if(key!==signature){
   signature=key;syncSites(plan,sites)
   const old=new Map(groups.map(g=>[g.t.lot,g]))
   groups=sites.map(t=>{
    const pair=old.get(t.lot)
    if(pair&&pair.t.id===t.id&&pair.t.compact===t.compact&&stage(pair.t)===stage(t)){old.delete(t.lot);return pair}
    return model(t,stage(t))
   })
   for(const pair of old.values())for(const g of [pair.base,pair.roof,pair.walls]){
    g.removeFromParent();g.children.forEach(m=>m.dispose())
   }

  }

  inside=sites.find(t=>t.ready&&p.room?.plot===t.lot+6)
  roomPlayer=p.room
  const contract=s.work?.economy?.firms?.[roomPlayer?.plot]?.relief
  const k=inside&&contract&&contract.id===p.account&&contract.task?.service
  service.update(k,roomPlayer?.plot,inside&&layout(inside).b.name,contract?.shiftPay)
  here=levels.update(inside&&layout(inside),sites,roomPlayer)
  const flying=p.room?.flight?.tick>0
  document.body.classList.toggle('inTransit',flying&&!p.room.flight.manual||!!p.room?.trip?.tick)
  for(const {base,walls,roof,t} of groups){
   const target=inside?.lot===t.lot?room:scene
   if(base.parent!==target)target.add(base,walls)
   const bounds=(t.placement||layout(t)).exterior,d=Math.hypot(p.x-bounds.x,p.z-bounds.z)
   if(t.placement)roof.position.y=terrain(bounds.x,bounds.z)
   roof.visible=flying||target!==room&&(d<210||document.body.classList.contains('cityMode'))
   // Interiors are separate instances. Keep their fittings out of the outdoor pass.
   base.visible=walls.visible=target===room&&!here.n
   walls.scale.y=.32
  }
  goalNow=null;pin.hidden=ticket.hidden=true
  panel.classList.remove('working')
  if(!inside){previous=null;result.hidden=true}
  map.hidden=panel.hidden=!inside
  map.id='roomMap'
  marker.visible=beacon.visible=false
  spot=null;active=null;hint.hidden=true
  document.getElementById('quayTip').style.visibility=inside?'hidden':''
  if(!inside){
   delete plan.interior
   if(p.car<0&&p.ride<0&&!p.fall&&!p.air&&sites.some(t=>t.finch&&Math.hypot(p.x-t.finch.x,p.z-t.finch.z)<4.8)){
    active={type:'lab',op:'pilot'};spot={verb:'Pilot'}
    hint.hidden=false;hint.textContent='Pilot Finch'+(touch?'':' [E]')
    return
   }
   if(plan.scenario!=='western'&&p.car<0&&p.ride<0&&!p.fall&&!p.air&&Math.hypot(p.x-plazaPad.x,p.z-plazaPad.z)<=4.3){
    const to=nearestHospital(sites,layout)
    if(to){
     active={type:'lab',op:'fly',to:to.lot};spot={verb:'Fly'}
     hint.hidden=false;hint.textContent='Fly to Hospital · '+parcel(to.lot).code+(touch?'':' [E]')
    }
   }
   if(p.car<0&&p.ride<0&&!p.fall&&!p.air)for(const t of sites)if(t.ready){
    const {b}=layout(t),{door}=t.placement||layout(t)
    if(Math.hypot(p.x-door.x,p.z-door.z)>1.8)continue
    spot={verb:'Enter',lot:t.lot}
    hint.hidden=false;hint.textContent=parcel(t.lot).code+' · '+b.name+(touch?' · Tap Enter':' · Enter [E]')
   }
   return
  }
  if(k){
   map.hidden=panel.hidden=floors.hidden=pad.hidden=result.hidden=true
   previous=contract.completed||0;return
  }
  const l=layout(inside),plot=p.room.plot
  plan.interior=here.interior
  const title=s.property.titles.find(t=>t.plot===plot),firm=s.work.economy.firms[plot]
  panel.firstChild.textContent=l.b.name+' · '+s.property.wallet.cash+' cr'
  const info=panel.children[1]
  const q=p.room,travel=q.trip||q.flight
  const working=firm?.relief?.id===p.account&&firm.relief.task?.indoor
  business=q.floor?null:firm;bakery.update(business);trail(q)
  const multi=l.names.length>1
  floors.textContent=here.terrace?'Admissions':'Floors'
  floors.hidden=!(multi||here.terrace)||!!working||!!travel
  pad.hidden=plan.scenario==='western'||!(here.pad||here.roof)||!!working||!!travel
  pad.textContent=here.terrace?'Flights':'Helipad'
  exit.hidden=!!q.floor||!!travel
  manage.hidden=!!travel
  if(multi)panel.firstChild.textContent=l.b.name+' · '+number(here.n)+' '+l.names[here.n]+(q.floor?'':' · '+s.property.wallet.cash+' cr')
  if(travel||q.floor){
   result.hidden=buy.hidden=start.hidden=walk.hidden=true
   previous=null
   floorPlan(here,q,null)
   map.hidden=!!travel
   if(travel){
    if(travel.manual){
     panel.hidden=!!travel.tick
     info.textContent='Walking to the helicopter'
     return
    }
    const {tick,duration,to,via}=travel
    const phase=q.flight?(!tick?'Walking to the helicopter':tick<176?'Taking off':tick>duration-176?'Landing':'In flight'):
     (!tick?'Walking to the '+via:via==='stairs'?(to>here.n?'Climbing stairs':'Descending stairs'):'Riding elevator')
    const dest=q.flight?(to===-1?'Central plaza':'Hospital '+parcel(to).code):number(to)+' '+l.names[to]
    const riders=travel.crew?.length||0
    info.textContent=phase+' → '+dest+(tick?' · '+Math.round(100*tick/duration)+'%':'')+(riders?' · Squad +'+riders:'')
    return
   }
   if(here.terrace){
    panel.firstChild.textContent='Hospital helipad'
    info.textContent='Flights for takeoff · Admissions to return inside'
    if(Math.hypot(q.x-here.pad.x,q.z-here.pad.z)<3.6)spot={verb:'Helipad'}
    return
   }
   const u=here.uses[0]
   info.textContent=q.route?.length?'Walking · move to cancel':p.visit?'Working…':here.pad&&plan.scenario!=='western'?'West terrace · Pilot the Finch or take a shuttle':'Mint tiles are interactive · Exit on L1'
   spot=nearest(s,p)
   walk.hidden=false;walk.disabled=!!p.visit
   if(spot){
    walk.textContent=p.visit?Math.ceil((240-p.visit.ticks)/60)+'s':spot.u.action
    walk.onclick=()=>use()
   }else{
    walk.textContent='Find · '+u.action.toLowerCase()
    walk.onclick=()=>send({type:'lab',op:'findUse'})
   }
   if(here.pad&&Math.hypot(q.x-here.pad.x,q.z-here.pad.z)<3.6)spot={verb:'Helipad'}
   else if([here.stairs,here.elevator].some(a=>Math.hypot(q.x-a.x,q.z-a.z)<.94))spot={verb:'Floors'}
   if(spot&&!p.visit&&!q.route?.length&&!touch){
    hint.hidden=false;hint.textContent=(spot.verb||spot.u.action)+(touch?'':' [E]')
   }
   return
  }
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
   result.children[2].textContent=(firm.recipe?'Batch ':'Shift ')+j.completed+(p.career?.lastXP?' · +'+p.career.lastXP+' XP':'')+' · Wallet '+s.property.wallet.cash+' cr'
   if(p.profession?.last)result.children[2].textContent+=' · '+p.profession.last
   if(j.lastService){
    const d=j.lastService
    result.children[0].textContent='SERVICE '+d.day+' COMPLETE · '+('★'.repeat(j.lastStars))
    result.children[1].textContent='+'+(j.lastPay+d.tips)+' credits'
    result.children[2].textContent=j.lastPay+' wages + '+d.tips+' tips · '+d.served+' meals · '+d.sales+' cr sales · Best streak '+d.best+(p.profession?.last?' · '+p.profession.last:'')
   }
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
  if(l.b.family==='Tavern'&&!shift&&firm&&!firm.closed&&!start.hidden){
   const pay=j?.salary??firm.wage??12
   label(start,'Run service · '+pay+' cr + tips')
   start.onclick=()=>send({type:'property',op:'dine',plot,rev:title.rev,value:pay})
   info.textContent='Restaurant · Day '+((firm.dining?.days||0)+1)+' · '+(firm.dining?.covers||0)+' guests served'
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
   const tips=['Select Scoop flour to start.','Add water at the worktable.','Turn the mixture into dough.','Carry the dough to the oven.','Put both loaves in the oven.','Lift within 2.5s for a golden crust.','Set the hot bread on the rack.','Pick up the cooled loaves.','Deliver the order at the counter.']
   const verb=shift.batch?verbs[k]:goal.action.split(' ')[0],moving=busy&&p.room.route?.length
   label(caption,(shift.batch?'BAKERY':l.b.family.toUpperCase())+'  /  '+j.shiftPay+' CR');label(count,(k+1)+' / '+total)
   label(objective,waiting?(k===5?'Baking…':'Cooling…'):goal.action)
   const tip=shift.batch?tips[k]:'Use your '+kitFor(l.b.family)[0]+'. '+(k===2?'Last post for payday!':'Next · '+firm.posts[k+1].action)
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
   pin.classList.toggle('near',near)
   pin.classList.remove('bonus')
   if(!busy&&!waiting)spot={verb}
   if(!shift.batch&&busy&&!moving&&shift.pending!=null){
    const ready=shift.motion<=.85
    label(explain,ready?'Select ★ Finish now for a perfect action!':'Watch for ★ Finish to earn a bonus.')
    if(ready){
     active={...active,op:'finishPost'}
     spot={verb:'★ Finish'}
     pin.hidden=false;pin.classList.add('bonus');label(pin,'★ Finish')
     walk.disabled=false;label(walk,touch?'★ Finish':'★ Finish [E]')
    }
   }
   return
  }
  spot=nearest(s,p)
  if(!spot&&multi&&[here.stairs,here.elevator].some(a=>Math.hypot(q.x-a.x,q.z-a.z)<.94)){
   spot={verb:'Floors'};hint.hidden=touch;hint.textContent='Floors [E]'
  }
  if(!spot&&!start.hidden){
   const dining=l.b.family==='Tavern'
   spot={verb:dining?'Run service':'Shift'}
   active={type:'property',plot,rev:title.rev,op:dining?'dine':j?'clockIn':'takeShift',value:dining?j?.salary??firm.wage??12:j?0:firm.wage??12}
  }
  if(spot?.u&&result.hidden){
   const {u,t}=spot
   hint.hidden=false
   hint.textContent=p.visit?u.action+' · '+Math.ceil((240-p.visit.ticks)/60)+'s':u.action+(touch?' · Tap Use':'  [E]')+(u.worker==null?'':' · '+layout(t).team[u.worker].action)
  }
 }
 function watch(site){
  const focus=(site.placement||layout(site)).exterior
  for(const {roof,t} of groups){
   const b=(t.placement||layout(t)).exterior
   if(Math.hypot(b.x-focus.x,b.z-focus.z)<210)roof.visible=true
  }
  return focus
 }
 return {page,render,update,refresh,watch,preview:cam=>preview?.render(cam),spot:()=>spot,use,tap}
}
