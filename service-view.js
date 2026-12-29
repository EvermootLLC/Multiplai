import * as T from './three.module.min.js'
import {galley} from './galley.js?v=welcome1'
import {hint,meal,stations,choices,perks,nearestStation,recipes} from './service.js?v=welcome1'

export function serviceView(send){
 let k,plot,drawRoom,screen='',name,pay
 const root=document.createElement('section'),v=new T.Vector3()
 root.id='supper';root.hidden=true
 root.innerHTML='<header><div><b></b><small></small></div><button>Pause</button></header><section></section><footer><b></b><small></small></footer><article></article>'
 document.body.append(root)
 const [header,pads,foot,menu]=root.children
 const ticket=document.createElement('aside')
 ticket.innerHTML='<small></small><b></b>'
 pads.append(ticket)
 const act=value=>{if(k)send({type:'lab',op:'kitchen',plot,value})}
 window.addEventListener('keydown',e=>{
  if(!k||e.metaKey||e.altKey||e.ctrlKey||/^Key[WASD]$|^Arrow/.test(e.code))return
  e.stopImmediatePropagation()
  if(e.code==='Escape'||k.mode==='open'&&['KeyE','Space'].includes(e.code)){
   e.preventDefault()
   if(!e.repeat){
    if(e.code!=='Escape')act(nearestStation(k))
    else if(k.mode==='open'||k.mode==='paused')act(k.mode==='open'?15:16)
   }
  }
 },true)
 header.lastChild.onclick=()=>act(15)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&k?.mode==='open')act(15)
 })
 const pins=stations.map(([label],i)=>{
  const el=document.createElement('button')
  el.innerHTML='<b></b><small></small>'
  el.ariaLabel=label;el.dataset.station=i;el.onclick=()=>act(i)
  pads.append(el);return el
 })
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 function show(){
  menu.replaceChildren()
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;menu.append(el);return el}
  add('small',name.toUpperCase()+'  /  DAY '+k.day)
  add('h2',k.mode==='lost'?'Three guests left':k.mode==='paused'?'Service paused':'Dinner service')
  add('p','Serve '+k.target+' guests for '+pay+' cr plus tips. Three walkouts end the run. '+(k.helper?k.helper+' clears tables in 6 seconds.':'Clear dirty plates and wash them in the sink.'))
  add('div','Fish → Prep → Pan → Ready → Plates')
  add('div','Greens → Prep → Plates for salad')
  add('div','Soup · Greens → Prep → Pan → Ready → Plates')
  add('p','Tap a station or use WASD and E. Collect from the pan when it says Ready. Take the plate to table A or B to serve.')
  if(k.day===1)add('p','Follow the gold buttons for your first shift.')
  const option=(text,i)=>{const b=add('button',text);b.onclick=()=>act(i)}
  if(k.mode==='paused')option('Resume service',16)
  else if(k.day>1){
   add('small','PICK A PERK OR TAKE THE CHALLENGE')
   for(let i=1;i<=3;i++)option(choices[i]+' · '+perks[i],10+i)
   option('Dinner rush · Two tables at once, short timers, no hints, +2 cr per dish',17)
  }else option(k.mode==='lost'?'Try again':'Open doors',10)
  option('End shift without pay',14)
 }
 function update(task,lot,title,wage){
  if(task&&!k&&document.pointerLockElement)document.exitPointerLock()
  k=task;plot=lot;name=title;pay=wage
  root.hidden=!k;document.body.classList.toggle('serving',!!k)
  if(!k){screen='';return}
  if(k.mode!==screen){
   screen=k.mode
   menu.hidden=screen==='open'
   header.hidden=pads.hidden=foot.hidden=!menu.hidden
   if(!menu.hidden)show()
  }
  if(!menu.hidden)return
  const [next,tip]=hint(k)
  set(header.firstChild.firstChild,(k.rush?'Rush ':'Day ')+k.day+' · '+k.served+'/'+k.target+' served · +'+k.tips+' cr')
  set(header.firstChild.lastChild,'Walkouts '+k.lost+'/3  ·  Streak '+k.combo+'  ·  '+k.plates+' clean')
  set(foot.firstChild,k.messageTime>0&&k.message?k.message:k.rush&&k.left<=0?'Dinner rush · +2 cr per dish':tip)
  set(foot.lastChild,'Holding · '+meal(k.hand)+(k.helper?'   /   '+k.helper+' on dishes':''))
  const near=nearestStation(k)
  const pending=k.tables.filter(t=>t.recipe!=null)
  ticket.hidden=k.rush||!pending.length
  if(!ticket.hidden){
   set(ticket.firstChild,pending.length===1?'ORDER':'ORDERS')
   set(ticket.lastChild,k.tables.map((t,i)=>t.recipe==null?'':(i?'B':'A')+' · '+recipes[t.recipe].name).filter(Boolean).join('   /   '))
  }
  pins.forEach((el,i)=>{
   let label=stations[i][0],detail='',urgent=false,fill=0
   if(k.left>0&&k.work===i)fill=1-k.left/(i===9?1.25:.85)
   if(i===3||i===4){
    const pan=k.pans[i-3]
    if(pan){
     label=pan.burnt?'Burnt':pan.left<=0?'Ready':recipes[pan.id].short
     detail=pan.burnt?'Remove':pan.left>0?Math.ceil(pan.left)+' s':Math.ceil((k.perk===2?18:9)+pan.left)+' s left'
     urgent=pan.left<=0
     fill=pan.burnt?0:pan.left>0?1-pan.left/recipes[pan.id].cook:1+pan.left/(k.perk===2?18:9)
    }
   }
   if(i===7||i===8){
    const o=k.tables[i-7]
    if(o.recipe!=null){label=(i===7?'A':'B')+' · '+recipes[o.recipe].short;detail=Math.ceil(o.left)+' s';urgent=o.left<15;fill=o.left/o.patience}
    if(o.dirty)detail=o.bussing?'Bus '+Math.ceil(o.bussing)+' s':'Clear'
   }
   const percent=Math.round(100*fill)+'%'
   if(el.style.getPropertyValue('--fill')!==percent)el.style.setProperty('--fill',percent)
   set(el.firstChild,label);set(el.lastChild,detail)
   el.classList.toggle('next',!k.rush&&k.left<=0&&i===next);el.classList.toggle('urgent',urgent)
   el.classList.toggle('chosen',k.targetStation===i)
   el.classList.toggle('inReach',i===near)
  })
 }
 function draw(cam,time){
  drawRoom??=galley()
  const sc=drawRoom(k,time,cam)
  if(!pads.hidden)stations.forEach(([,x,z],i)=>{
   v.set(x,1,z).project(cam)
   const u=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
   const left=Math.round(Math.min(innerWidth-38,Math.max(38,u)))
   const tall=innerHeight>innerWidth*1.86
   const offset=tall?(z<-3?-87:z>3?115:z<0?-55:49):(z<-3?-40:z>3?39:z<0?-23:21)
   const top=Math.round(Math.min(innerHeight-23,Math.max(23,y+offset)))
   const pos='translate(-50%,-50%) translate('+left+'px,'+top+'px)'
   if(pins[i].style.transform!==pos)pins[i].style.transform=pos
  })
  return sc
 }
 return {active:()=>!!k,update,draw,use(){if(k.mode==='open')act(nearestStation(k));return true},tap(ray){
  if(k.mode==='open'){
   const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-1),v)
   if(hit){const i=stations.findIndex(([,x,z])=>Math.hypot(x-hit.x,z-hit.z)<1.03);if(i>=0)act(i)}
  }
  return true
 }}
}
