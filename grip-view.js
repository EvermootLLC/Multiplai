import * as T from './three.module.min.js'
import {nearby} from './grip.js?v=orders1'

export function gripView(scene,box,batch,send,canvas,cam){
 const models=new Map()
 const panel=document.createElement('section')
 panel.id='hands';panel.hidden=true
 document.body.append(panel)
 const style=document.createElement('style')
 style.textContent=`
 #hands{position:fixed;bottom:76px;left:50%;transform:translateX(-50%);width:max-content;max-width:94vw;z-index:13;text-align:center}
 #hands button{margin:2px;padding:9px 12px;background:#122937f5;color:#f4f9fc;font-size:13px}
 #hands button:first-child{background:#83eed7;color:#102838}
 #hands .adjust{display:flex;justify-content:center;flex-wrap:wrap}
 #hands .adjust button{background:#214459;color:white;padding:9px}
 @media(pointer:coarse),(max-width:700px){#hands{bottom:29%;max-width:90vw}#hands button{min-height:39px;padding:7px 10px}}
 `
 document.head.append(style)
 function model(o){
  const g=new T.Group(),r=o.r
  g.userData.kind=o.kind
  scene.add(g)
  const add=(c,x,y,z,w,h,d)=>box(g,c,x*r,y*r,z*r,w*r,h*r,d*r)
  if(o.kind==='pin'){
   add(0xb7753e,0,0,0,8,.86,.86)
   add(0xe7b478,0,0,0,5.2,1.85,1.85)
  }else if(o.kind==='flour'){
   add(0xffedc4,0,0,0,2.2,2,1.6)
   add(0x268996,0,.15,0,2.24,.66,1.64)
   add(0xffedc4,0,1.15,0,1.65,.34,1)
  }else if(o.kind&&!o.kind.startsWith('crate')){
   add(0x674532,0,-.85,0,3.8,.28,2.6)
   add(o.kind==='loaf'?0xb5682e:0xffe3ad,-.25,-.2,0,2.25,1.12,1.55)
   if(['meal','drink','tray'].includes(o.kind))add(0xcf5732,-.25,.34,0,1.91,.3,1.41)
   if(['drink','tray'].includes(o.kind))add(0x38afbd,1.18,-.04,0,.83,1.47,.83)
   if(o.kind==='tray')add(0x6ca844,-.25,.61,0,1.4,.33,1)
  }else if(o.name==='Parcel'){
   add(0xca874a,0,0,0,2,2,2)
   add(0xffdc95,0,0,0,.38,2.02,2.02)
   add(0xfff3dc,.53,.2,1.01,.61,.55,.02)
   for(let i=0;i<3;i++)add(0x314451,.53,.33-i*.13,1.03,.42,.05,.02)
  }else if(o.name==='Fruit'||o.kind?.startsWith('crate')){
   add(0x85502e,0,-.35,0,2,1.3,2)
   for(const y of [-.74,.12])add(0xdfa450,0,y,0,2.06,.31,2.06)
   for(const x of [-.46,.46])for(const z of [-.46,.46])add(o.kind?[0xd94428,0x91b542,0xff9d25][+o.kind[5]]:x*z>0?0x91b542:0xd94428,x,.56,z,.73,.72,.73)
  }else{
   add(0x167a80,0,-.2,0,2,1.6,1.65)
   add(0x193447,0,.25,0,2.04,.14,1.69)
   add(0xf7ce69,0,.2,.88,.42,.5,.09)
   add(0x1d4450,0,.82,0,1,.33,.3)
  }
  batch(g);models.set(o.id,g);return g
 }
 const shortcuts={KeyG:'grab',KeyR:'rotate',KeyT:'throw',KeyH:'helper',BracketLeft:'down',BracketRight:'up',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'far',ArrowDown:'near'}
 let drag,heldView,near=[]
 const ray=new T.Raycaster()
 function pointer(e){
  if(e.type==='pointerdown'){
   if(panel.hidden||e.button!==0||document.pointerLockElement)return
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
   const o=(heldView?[heldView]:near).find(b=>ray.intersectObject(models.get(b.id),true).length)
   if(!o)return
   if(!heldView)send({type:'grip',op:'grab',id:o.id})
   drag={id:o.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,side:o.side??.39,height:o.height??1.06}
   canvas.setPointerCapture(e.pointerId)
  }else if(!drag||drag.pointer!==e.pointerId)return
  else if(e.type==='pointermove'){
   const k=6/innerHeight
   send({type:'grip',op:'drag',id:drag.id,side:drag.side+(e.clientX-drag.x)*k,height:drag.height+(drag.y-e.clientY)*k})
  }else drag=null
  e.stopImmediatePropagation();e.preventDefault()
 }
 for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,pointer,true)
 let actions={},signature=''
 function update(s,p,id,paused,working){
  const props=s.props||[]
  for(const [key,g] of models)if(!props.some(o=>o.id===key&&o.kind===g.userData.kind)){
   scene.remove(g);g.children.forEach(m=>m.dispose());models.delete(key)
  }
  for(const o of props){
   const g=models.get(o.id)||model(o)
   g.position.set(o.x,o.y,o.z);g.rotation.y=o.a
  }
  const held=props.find(o=>o.owner==='p'+id)
  const supply=props.find(o=>o.worker==='p'+id)
  const choices=held?[]:nearby(props,p).filter(o=>working?o===supply:!o.kind)
  const recall=working&&supply&&!held&&!choices.length
  heldView=held;near=choices
  const helper=!working&&props.find(o=>o.leader===id&&o.owner?.startsWith('n'))
  const following=!working&&s.people.some(q=>q.leader===id)
  const visible=!paused&&(!s.airTaxi||['idle','return'].includes(s.airTaxi.stage))&&p.car<0&&p.ride<0&&!p.fall&&!p.traverse&&s.crate.holder!==id&&(recall||held||choices.length||helper)
  panel.hidden=!visible
  const sig=[working,recall,supply?.id,held?.id,choices.map(o=>o.id),following,helper?.id].join('|')
  if(sig===signature)return
  signature=sig;actions={};panel.replaceChildren()
  function button(op,title,o=held,parent=panel){
   const b=document.createElement('button')
   b.dataset.grip=op;b.textContent=title
   b.onclick=()=>send({type:'grip',op,id:o?.id})
   actions[op]??=b.onclick
   parent.append(b)
  }
  if(held&&working){
   const toggle=document.createElement('button')
   toggle.textContent='Hand controls +'
   toggle.onclick=()=>{
    const open=panel.classList.toggle('expanded')
    toggle.textContent=open?'Hand controls −':'Hand controls +'
   }
   panel.classList.remove('expanded')
   panel.append(toggle)
  }
  if(held){
   button('place','Place · G');button('rotate','Rotate · R');button('throw','Throw · T')
   const row=document.createElement('div');row.className='adjust';panel.append(row)
   for(const [op,name] of Object.entries({down:'Lower',up:'Lift',near:'In',far:'Out',left:'←',right:'→'}))button(op,name,held,row)
  }else for(const [i,o] of choices.entries())button('grab','Grab '+o.name+(i?'':' · G'),o)
  if(recall)button('recall','Recover '+supply.name,supply)
  if(!held&&helper){
   for(const [op,name] of [['rotate','Turn'],['up','Lift'],['down','Lower'],['left','←'],['right','→']])button(op,name,helper)
  }
  if(helper||following&&(held||choices.length))button('helper',helper?'Follower · Drop':'Follower · Grab')
 }
 return {update,key(code){
  if(panel.hidden)return false
  const op=code==='KeyG'&&actions.place?'place':shortcuts[code]
  if(!actions[op])return false
  actions[op]();return true
 }}
}
