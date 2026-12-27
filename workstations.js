import * as T from './three.module.min.js'
import {front} from './plots.js?v=squadflight1'
import {offset,station,instruction} from './shift-tasks.js?v=squadflight1'

export function workstations(scene,box,batch,send){
 const models=new Map()
 const panel=document.createElement('aside')
 panel.id='shiftHUD';panel.ariaLive='polite'
 panel.style.cssText='position:fixed;top:12%;left:50%;transform:translateX(-50%);z-index:16;width:min(92vw,395px);text-align:center;background:#102939f2;color:#fff;padding:10px;border-radius:14px;font:14px system-ui;box-shadow:0 5px 20px #0004'
 panel.innerHTML='<b></b><div></div><section></section><small role="status"></small>'
 panel.hidden=true;document.body.append(panel)
 const style=document.createElement('style')
 style.textContent='body.onShift :is(#quayTip,#project,#secondProject){display:none!important} #shiftHUD small{display:block;color:#8cead8}'
 document.head.append(style)
 const ring=new T.Mesh(new T.RingGeometry(.41,.52,32),new T.MeshBasicMaterial({color:0x68ffe1,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;scene.add(ring)
 const pin=new T.Mesh(new T.ConeGeometry(.18,.36,6),new T.MeshBasicMaterial({color:0xffda54}))
 pin.rotation.z=Math.PI;scene.add(pin)
 const oak=0xb67b49,dark=0x283f4b,cream=0xffedd1,fruit=[0xde443a,0xa6c845,0xff9823]
 function build(plot,f,key,baking){
  const g=new T.Group(),[x,z]=front(plot)
  scene.add(g);g.position.set(x,0,z-1.04)
  const add=(i,c,y,w,h,d,u=0,v=0)=>box(g,c,offset(i)+u,y,v,w,h,d)
  for(let i=0;i<4;i++){
   add(i,dark,.43,1.05,.86,.48)
   add(i,oak,.89,1.13,.11,.59)
   add(i,0x507481,.49,.88,.5,.05,0,.25)
   add(i,cream,.61,.28,.04,.05,0,.29)
  }
  const produce=(i,n)=>{
   add(i,oak,1.07,.89,.24,.48)
   for(let a=-1;a<=1;a++)add(i,fruit[n],1.21,.23,.21,.29,a*.26)
  }
  if(f.type===0){
   for(let a=-1;a<=1;a++){
    add(0,cream,1.17,.27,.46,.33,a*.32)
    add(0,0x43949b,1.15,.28,.14,.34,a*.32)
    add(3,0xd9903e,1.05,.23,.19,.44,a*.29)
   }
   add(1,cream,1,.45,.13,.32)

   add(2,0x596370,1.39,1.09,.9,.55)
   add(2,dark,1.34,.91,.55,.06,0,.29)
   add(2,baking?0xff8135:0x151d26,1.3,.72,.28,.05,0,.33)
   if(baking)add(2,0xffda89,1.26,.46,.12,.05,0,.36)
   add(2,cream,1.63,.78,.06,.08,0,.34)
  }else if(f.type===1){
   produce(0,0)
   for(let i=1;i<=3;i++){
    for(const u of [-.5,.5])add(i,oak,1.34,.07,.95,.48,u)
    add(i,oak,1.78,1.05,.08,.49)
    for(let k=0;k<i;k++)add(i,cream,1.68,.09,.12,.05,(k-(i-1)/2)*.17,.25)
    if(f.shelves?.[i-1])produce(i,+f.shelves[i-1][5])
   }
  }else{
   add(0,dark,1,.91,.1,.47);add(0,cream,1.1,.47,.1,.35)
   add(1,0x3a909b,1.33,.86,.79,.44)
   add(1,dark,1.21,.66,.48,.07,0,.23)
   add(1,cream,1.06,.18,.24,.16,0,.28)
   add(2,cream,.99,.78,.08,.43)
   add(3,0x368279,1.25,.59,.61,.3,0,-.13)
   add(3,0xdca77c,1.8,.48,.5,.42,0,-.11)
   add(3,0x53372a,2.05,.52,.17,.46,0,-.11)
   for(const u of [-.11,.11])add(3,dark,1.84,.05,.06,.03,u,.11)
   if(f.served){add(3,cream,1,.57,.05,.36,0,.23);add(3,0xe29345,1.1,.34,.15,.23,0,.23)}
  }
  batch(g);models.set(plot,{g,key})
 }
 const reward=document.createElement('aside')
 reward.id='orderReward';reward.hidden=true
 reward.innerHTML='<b>★ ORDER DELIVERED</b><strong></strong><span></span><button>Continue</button>'
 reward.lastChild.onclick=()=>{reward.hidden=true}
 const quit=document.createElement('button')
 quit.className='leaveJob';quit.textContent='Quit job to try another'
 reward.append(quit)
 let paidPlot
 document.body.append(reward)
 const progress=document.createElement('progress')
 progress.max=4;panel.firstChild.after(progress)
 const offer=document.createElement('button')
 offer.id='shiftOffer';offer.hidden=true;document.body.append(offer)
 let current,walking=false,signature='',last,verb='',activeOrder,deadline
 let gesture=0
 function animate(p,time){
  if(!current||p.fall||p.traverse)return
  p.onDuty=true
  if(!current.near||p.walking)return
  const reach=Math.sin(Math.PI*Math.min(1,Math.max(0,(time-gesture)/480)))
  p.a=0
  p.jobLean=.22*reach
  if(!p.grip&&reach>.001)p.grip={x:p.x,y:1.15-.14*reach,z:p.z-.35-.31*reach,width:.2,a:0}
 }
 function request(){
  if(offer.hidden)return false
  offer.click();return true
 }
 function use(choice){
  if(!reward.hidden){reward.hidden=true;return true}
  if(!current)return false
  if(current.recover){send({type:'grip',op:'recall',id:current.recover.id});return true}
  if(!current.near){walking=true;deadline=performance.now()+5000;signature='';return true}
  const {t,step,task}=current
  if(!task.wait&&step.options.length){
   gesture=performance.now()
   send({type:'property',plot:t.plot,op:'task',rev:t.rev,value:choice??step.answer})
  }
  return true
 }
 function update(s,p,input,paused,angle,view){
  const firms=s.work?.economy?.firms||{}
  current=null
  let available=false
  if(activeOrder){
   const j=firms[activeOrder.plot]?.relief
   if(!j?.task||j.id!==s.property.me){
    if(j?.id===s.property.me&&j.completed>activeOrder.before&&j.lastPay){
     reward.children[1].textContent='+'+j.lastPay+' credits'
     reward.children[2].textContent=activeOrder.title+' · Wallet '+s.property.wallet.cash+' cr'
     paidPlot=activeOrder.plot;reward.hidden=false
    }
    activeOrder=null
   }
  }
  if(!reward.hidden){
   const title=s.property?.titles.find(t=>t.plot===paidPlot),j=firms[paidPlot]?.relief
   if(!title||!j||j.id!==s.property.me||j.task)reward.hidden=true
   else quit.onclick=()=>{
    if(!confirm('End this contract and keep your wages?'))return
    reward.hidden=true;send({type:'property',op:'leave',plot:paidPlot,rev:title.rev,value:0})
   }
  }
  for(const [plot,{g}] of models)if(!firms[plot]){
   scene.remove(g);g.children.forEach(m=>m.dispose());models.delete(plot)
  }
  for(const t of s.property?.titles||[]){
   const f=firms[t.plot];if(!f||t.estate)continue
   const inOven=t=>t?.type===0&&t.stage===3&&!t.removed
   const baking=inOven(f.relief?.task)||s.people.some(q=>q.resident?.shop===t.plot&&inOven(q.resident.task))
   const key=[f.type,f.shelves,!!f.served,baking].join()
   const prev=models.get(t.plot)
   if(prev?.key!==key){
    if(prev){scene.remove(prev.g);prev.g.children.forEach(m=>m.dispose())}
    build(t.plot,f,key,baking)
   }
   const j=f.relief,task=j?.task
   if(!task||task.stage>=4){
    if(!paused&&!p.room&&!f.closed&&p.car<0&&p.ride<0&&!p.grip&&reward.hidden){
     const [x,z]=front(t.plot),mine=j?.id===s.property.me&&j.salary
     const operator=t.lease?.tenant||t.owner
     const open=!j&&(!f.manualHire||operator===s.property.me||!operator.startsWith('p'))&&!Object.values(firms).some(o=>o.relief?.id===s.property.me)
     if((mine||open)&&Math.hypot(p.x-x,p.z-z)<2.75){
      const wage=mine||f.wage||12
      available=true
      const label=['Bake bread','Stock shelves','Serve café'][f.type]+' · '+wage+' cr  /  Take shift'
      if(offer.textContent!==label)offer.textContent=label
      offer.onclick=()=>send({type:'property',plot:t.plot,op:mine?'clockIn':'takeShift',value:wage,rev:t.rev})
     }
    }
    continue
   }

   if(j.id!==s.property.me||paused)continue
   const goal=station(t.plot,task),dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz)
   const step=instruction(task),near=d<.75
   if(!task.type&&task.stage===3&&!task.removed)Object.assign(step,{prompt:'Remove loaf',options:['Take loaf'],answer:0})
   const body=s.props?.find(o=>o.id===task.body)
   if(body&&!body.docked){
    const label=body.owner?'Place '+body.name:'Recover '+body.name
    Object.assign(step,{prompt:label,options:body.owner?[label]:[],answer:3})
   }else if(body&&task.type===0&&task.stage===1&&!task.rolling){
    Object.assign(step,{prompt:'Dough bench',options:['Grab rolling pin'],answer:3})
   }
   current={t,task,step,near,recover:body&&!body.owner&&!body.docked?body:null}
   reward.hidden=true
   activeOrder={plot:t.plot,before:j.completed||0,title:step.title}
   if(last!==task.n+'-'+t.plot){view.center(0);last=task.n+'-'+t.plot}
   ring.position.set(goal.x,(p.y||0)+.045,goal.z);pin.position.set(goal.x,2.48+.1*Math.sin(performance.now()/220),goal.z-.91)
   if(input.f||input.r||performance.now()>deadline)walking=false
   if(walking&&d<.47){walking=false;use()}
   if(walking){
    const k=Math.min(.53/d,.91)
    input.f=(dx*Math.sin(angle)-dz*Math.cos(angle))*k
    input.r=(dx*Math.cos(angle)+dz*Math.sin(angle))*k
    input.boost=false
   }
   const sig=[t.plot,t.rev,near,Math.ceil(task.wait),walking,task.stage,body?.id,body?.owner,body?.docked].join()
   verb=current.recover?'Recover':walking?'Walking…':task.wait?'Baking':step.options[step.answer]||step.options[0]||'Use'
   if(sig!==signature){
    signature=sig
    progress.value=task.stage+1
    panel.querySelector('b').textContent=step.title+' · '+j.shiftPay+' cr'
    panel.querySelector('div').textContent=(task.stage+1)+'/4 · '+goal.name+' · '+(walking?'Walking… move to cancel':task.wait?'Baking · '+Math.ceil(task.wait)+'s':step.prompt)
    const row=panel.querySelector('section')
    const item=body?.owner?body.name:null
    panel.querySelector('small').textContent=item?'Carrying '+(item.startsWith('crate')?['apples','pears','oranges'][+item[5]]+' crate':item):''
    row.replaceChildren()
    function button(text,choice){
     const b=document.createElement('button');b.textContent=text
     b.style.cssText='position:static;margin:4px;padding:8px;font-size:13px;background:#83eed7;color:#102939;min-height:38px'
     b.onclick=()=>use(step.answer===3?3:choice);row.append(b)
    }
    if(current.recover)button(step.prompt)
    else if(!walking&&!task.wait){
     const primary=step.answer===3?0:step.answer
     button(step.options[primary]+(matchMedia('(pointer:coarse)').matches?'':' [E]'),primary)
     if(near)step.options.forEach((name,i)=>{if(i!==primary)button(name,i)})
    }
   }
  }
  offer.hidden=!available||!!current
  if(!current){signature='';last=null;walking=false}
  if(panel.hidden===!!current)document.body.classList.toggle('onShift',!!current)
  panel.hidden=!current;ring.visible=pin.visible=!!current
 }
 return {update,use,request,animate,active:()=>!!current,verb:()=>verb,feedback:text=>{panel.querySelector('small').textContent=text}}
}
