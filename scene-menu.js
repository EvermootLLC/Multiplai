import * as T from './three.module.min.js'
import {industries} from './industry.js?v=freight1'
import {icon} from './quay-icons.js?v=hud7'
import {terrain} from './terrain.js?v=high1'

export function sceneMenu({scene,cam,state,stop,send,orders,command,build,market,crew,roles,use}){
 const panel=document.createElement('dialog')
 panel.id='sceneActions'
 panel.setAttribute('aria-label','Scene actions')
 document.body.append(panel)
 const close=()=>panel.close()
 panel.addEventListener('pointerdown',e=>{
  if(e.target!==panel)return
  const b=panel.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
 })
 panel.oncontextmenu=e=>e.preventDefault()
 panel.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();close()}
  if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault()
   const items=[...panel.querySelectorAll('button')]
   items[(items.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
  }
  e.stopPropagation()
 }
 window.addEventListener('resize',close)
 return {panel,open(x,y){
  if(document.querySelector('dialog[open]'))return
  const {s,p}=state()
  if(!s||!p)return
  const cast=new T.Raycaster(),box=new T.Box3(),hit=new T.Vector3()
  cast.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam)
  const ray=cast.ray
  const base=cast.intersectObjects(scene.children.filter(m=>m.userData.terrain),false)[0]
  let target=base?{type:'land',obj:base.point,dist:base.distance}:null
  const test=(type,obj,w,h,d,center=obj)=>{
   const {x,z}=center,ground=center.y??terrain(x,z)
   box.min.set(x-w/2,ground,z-d/2);box.max.set(x+w/2,ground+h,z+d/2)
   if(!ray.intersectBox(box,hit))return
   const dist=hit.distanceTo(ray.origin)
   if(!target||dist<target.dist)target={type,obj,dist}
  }
  if(!p.room){
   for(const b of [...s.bots,...s.people])if(!(b.ride>=0)&&!b.resident?.inside&&!b.job?.driving&&!b.onFinch&&!b.onTransit)test('actor',b,1,1.9,1)
   for(const t of s.sites||[]){
    const e=t.placement?.exterior
    if(e)test('site',t,e.w,t.ready?e.h:2,e.d,e)
   }
   for(const c of s.cars){
    const a=Math.abs(Math.sin(c.a)),b=Math.abs(Math.cos(c.a))
    test('car',c,2*b+4.3*a,1.92,2*a+4.3*b)
   }
   for(const item of s.camp?.items||[])test('camp',item,item.w||2,item.h||1.3,item.d||2)
   const wild=cast.intersectObjects(scene.children.filter(o=>o.userData.wild),false)
    .find(h=>h.distance>3.6&&h.object.userData.resources[h.instanceId]!=null)
   if(wild&&wild.distance<(target?.dist??Infinity))target={type:'resource',obj:wild.point,id:wild.object.userData.resources[wild.instanceId]}
  }
  panel.replaceChildren()
  const heading=document.createElement('strong')
  panel.append(heading)
  const item=(symbol,label,fn)=>{
   const b=document.createElement('button')
   b.type='button';b.innerHTML=icon(symbol);b.append(document.createTextNode(label))
   b.onclick=()=>{close();fn()};panel.append(b)
  }
  const lab=(op,props)=>send({type:'lab',op,...props})
  const onFoot=p.car<0&&p.ride<0&&!p.onFinch&&!p.air&&!p.transit&&!p.fall
  const {type,obj:q}=target||{}
  let point=q
  const walk=(pt,label='Walk here')=>{if(onFoot)item('follow',label,()=>lab('walkTo',{x:pt.x,z:pt.z}))}
  const near=(o,n)=>{const a=Math.atan2(p.z-o.z,p.x-o.x);return {x:o.x+n*Math.cos(a),z:o.z+n*Math.sin(a)}}
  if(p.room){
   heading.textContent='Inside'
   item('pin','Use nearby station',use)
   item('shop','Property registry',()=>market())
  }else if(type==='actor'){
   const i=s.bots.indexOf(q)
   heading.textContent=q.name
   if(i>=0){
    item('people','Talk to '+q.name,()=>orders(i))
    item('follow',q.leader===0?'Wait here':'Follow me',()=>command(q.name+(q.leader===0?', wait here':', follow me')))
   }
   item('stats','Roles & equipment',()=>roles(q.name))
   if(q.building||q.campDuty)item('shop','Crew & deliveries',crew)
   point=near(q,1.65);walk(point,'Walk closer')
  }else if(type==='car'){
   const a=q.access
   const target={index:s.cars.indexOf(q),model:q.model,x:q.x,z:q.z,freighter:q.freighter}
   const current=p.car===target.index||p.ride===target.index
   heading.textContent=(q.freighter?'Haul truck '+q.freighter:q.model)+(a?' · '+a.label:'')
   if(q.freighter)item('stats',q.run?'Delivery · '+q.run:'View deliveries',crew)
   if(onFoot&&a?.drive)item('car','Drive '+q.model,()=>lab('boardCar',target))
   if(onFoot&&a?.seat)item('people',a.active?'Ride along':'Ride as passenger',()=>lab('boardCar',{...target,passenger:true}))
   if(current){
    if(a?.ready&&(p.car>=0||a.drive))item('car',p.car>=0?'Switch to passenger':'Take the wheel',()=>command('Change seats'))
    item('pin',a?.active&&!a.ready?'Exit at next stop':'Exit vehicle',()=>command('Exit vehicle'))
   }
   if(a?.mine)item('people',a.shared?'Make private':'Share vehicle',()=>lab('shareVehicle',{...target,share:!a.shared}))
   point=near(q,3);walk(point,'Walk to vehicle')
  }else if(type==='site'){
   const {door}=q.placement
   heading.textContent=q.id.split('/').at(-1).replace(/[-_]/g,' ')+(q.ready?'':' · Building')
   point={x:door.x+1.65*door.nx,z:door.z+1.65*door.nz}
   if(q.ready&&onFoot&&Math.hypot(p.x-door.x,p.z-door.z)<1.8)item('shop','Enter building',()=>lab('enterSite',{lot:q.lot}))
   else walk(point,'Walk to entrance')
   if(q.ready)item('shop','Property registry',()=>market())
   else item('stats','Crew & deliveries',crew)
  }else if(type==='camp'){
   const spec=industries[q.kind]
   heading.textContent=spec?.name||q.kind
   if(spec&&q.communal){
    item('shop','Production market',()=>market('industry'))
    if(onFoot)item('follow','Visit '+spec.name,()=>lab('visitTrade',{kind:q.kind}))
   }else if(q.communal&&q.kind==='stockpile'&&onFoot)item('follow','Visit stockpile',()=>lab('visitPile'))
   else walk(near(q,2.3),'Walk closer')
   item('stats','Crew & deliveries',crew)
   point=near(q,2.85)
  }else if(type==='resource'){
   heading.textContent='Resource'
   if(onFoot)item('shop','Gather resource',()=>lab('camp',{action:'harvest',id:target.id}))
   point=near(q,1.8);walk(point,'Walk closer')
  }else{
   heading.textContent=q?'Open ground':'Tiny Town'
   if(q)walk(q)
   if(onFoot)item('shop','City builder',build)
   item('stats','Crew & deliveries',crew)
  }
  if(!p.room&&point&&Number.isFinite(point.x)){
   item('pin','Set waypoint',()=>lab('waypoint',{x:point.x,z:point.z}))
   if(p.gps)item('map','Add route stop',()=>lab('addStop',{x:point.x,z:point.z}))
  }
  if(type!=='actor')item('people','Give command',()=>orders())
  stop()
  panel.showModal()
  panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-8,x))+'px'
  panel.style.top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-8,y))+'px'
 }}
}
