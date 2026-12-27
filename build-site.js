import {products} from './village-economy.js?v=squadflight1'
import {villageModel} from './village-models.js?v=squadflight1'
import {roadView} from './village-roads.js?v=squadflight1'
import {plots,completed,level,structures,syncBuildings,upperStorey} from './plots.js?v=squadflight1'
import {workerName} from './work-access.js?v=squadflight1'
import {sites,recipes,requirements} from './workshop.js?v=squadflight1'

export function buildSite(plan,group,box,batch){
 const layers=Array.from({length:5},()=>group())
 const [supplies,plot,base,frame,cottage]=layers
 for(const [key,[x,z]] of Object.entries(sites)){
  if(key==='lot')continue
  const color={wood:0xb9794d,scrap:0x536877,stone:0x97a3ac,bench:0x18645f}[key]
  box(supplies,0x574838,x,.055,z-1,2.1,.11,1)
  if(key==='bench'){
   box(supplies,color,x,.37,z-1,1.85,.55,.8)
   box(supplies,0xf6be75,x,.69,z-1,2,.09,.94)
   box(supplies,0x354855,x+.5,.8,z-1,.35,.16,.34)
  }else for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   box(supplies,color,x+(i-1)*.61,.24+.23*j,z-1,.56,.22,.8)
  }
 }

 const extra=upperStorey(plan,'house')
 const timber=0x925534,trim=0xffedc6,paint=0x269c94,roof=0xb14632
 for(const side of [-1,1]){
  box(plot,0xffcf5e,side*2.46,.025,0,.08,.045,4)
  box(plot,0xffcf5e,0,.025,side*1.96,5,.045,.08)
  for(const end of [-1,1])box(plot,timber,side*2.46,.23,end*1.96,.11,.45,.11)
 }
 box(base,0x64646a,0,.14,0,5,.28,4)
 box(base,0xddc9a6,0,.31,0,5,.08,4)
 for(const side of [-1,1]){
  for(const dx of [-2.39,-.54,.54,2.39])box(frame,timber,dx,1.6,side*1.88,.17,2.55,.17)
  box(frame,timber,0,2.85,side*1.88,5,.2,.2)
  box(frame,timber,side*2.39,2.85,0,.2,.2,3.8)
  box(cottage,paint,side*2.35,1.58,0,.16,2.45,3.72)
  box(cottage,roof,side*1.32,3.54+extra,0,3.08,.2,4.58).rotation.z=-side*.47
  for(const face of [-1,1]){
   const dx=side*1.48
   box(cottage,trim,dx,1.67,face*1.98,1.32,1.34,.1)
   box(cottage,0x265068,dx,1.67,face*2.04,1.12,1.14,.07)
   box(cottage,trim,dx,1.67,face*2.09,.065,1.14,.06)
   box(cottage,trim,dx,1.68,face*2.09,1.12,.065,.06)
   box(cottage,trim,dx,.98,face*2.04,1.49,.11,.21)
  }
  box(cottage,paint,0,1.58,side*1.82,4.8,2.45,.18)
  for(let j=0;j<9;j++)box(cottage,trim,0,3+extra+j*.14,side*1.88,4.88-j*.54,.145,.16)
  box(cottage,trim,side*2.65,2.86+extra,0,.18,.21,4.58)
 }
 if(extra){
  box(cottage,paint,0,2.92+extra/2,0,4.86,extra,3.92)
  box(cottage,trim,0,2.92,0,5.12,.16,4.1)
  for(const s of [-1,1])for(const k of [-1,1]){
   box(cottage,trim,k*1.24,4.21,s*1.98,1.32,1.41,.13)
   box(cottage,0x265068,k*1.24,4.21,s*2.04,1.12,1.22,.08)
   box(cottage,trim,k*1.24,4.21,s*2.09,.1,1.2,.08)
   box(cottage,0x265068,s*2.42,4.21,k*.96,.12,1.22,1.09)
  }
 }
 box(cottage,0x833728,0,4.24+extra,0,.23,.16,4.65)
 box(cottage,0xe0ae7d,1.42,4+extra,-1,.55,1.48,.6)
 box(cottage,roof,1.42,4.75+extra,-1,.7,.15,.76)
 box(cottage,trim,0,1.49,1.95,1.18,2.37,.11)
 box(cottage,0xe4893d,0,1.45,2.02,.98,2.25,.09)
 box(cottage,0x203e49,.33,1.4,2.11,.09,.09,.1)
 box(cottage,0x93897e,0,.16,2.16,1.5,.29,.4)
 const workshop=group(),shed=group()
 for(const g of [workshop,shed]){
  const shop=g===workshop,wall=shop?0x356181:0xae5b39,h=(shop?3.35:2.9)+upperStorey(plan,shop?'workshop':'shed')
  box(g,wall,0,h/2+.16,0,4.94,h-.32,3.94)
  if(extra){
   box(g,0x263f4a,0,h-.95,0,5.06,1.02,4.05)
   for(const s of [-1,1])for(let j=-1;j<=1;j++){
    box(g,0x87c8cd,j*1.53,h-.95,s*2.04,1.32,.81,.055)
    box(g,0x87c8cd,s*2.56,h-.95,j*1.25,.06,.81,1.04)
   }
  }
  box(g,0x263f4a,0,h+.12,0,5.33,.24,4.38)
  box(g,shop?0xf4b94e:trim,0,h-.14,2,5,.24,.21)
  for(const side of [-1,1]){
   box(g,trim,2.38*side,h/2,2,.13,h,.12)
   box(g,0x223b47,side*2.48,1.9,0,.09,1.04,2.8)
   for(const dz of [-.9,0,.9])box(g,0x87c8cd,side*2.54,1.9,dz,.05,.83,.78)
  }
 }
 for(let j=0;j<10;j++)box(workshop,0xb2c6ce,-.78,.48+j*.246,2.01,2.8,.218,.09)
 box(workshop,0xe9a33a,1.57,1.44,2.03,1.15,2.24,.11)
 box(workshop,0x214356,1.57,1.89,2.1,.86,.88,.05)
 for(let i=0;i<3;i++)box(workshop,0x597787,i-1,3.7+extra,0,.86,.4,1.75)
 for(const side of [-1,1]){
  box(shed,timber,.74*side,1.42,2.04,1.43,2.22,.11)
  box(shed,trim,.74*side,1.42,2.12,.11,2.51,.09).rotation.z=side*.55
 }
 for(const g of [...layers,workshop,shed]){batch(g);g.visible=false}
 // Keep one reusable set of instances per occupied parcel.
 const models={house:cottage,workshop,shed}
 const built=new Map(),showRoads=roadView(group,box,batch)
 let roadsKey=''
 const card=document.getElementById('project')
 const second=card.cloneNode(true)
 second.id='secondProject'
 for(const el of second.querySelectorAll('[id]'))el.removeAttribute('id')
 card.after(second)
 const frames=[plot,base,frame].map(part=>{
  const copy=part.clone();part.parent.add(copy);return copy
 })
 let layout=''
 return (work,local,answer)=>{
  const phase=level(work),index=work?.plot??0
  const other=work?.parallel
  const list=completed(work)
  const roads=work?.roads||[]
  const paving=roads.map(r=>r.style+r.line.join()).join('|')
  if(paving!==roadsKey){
   roadsKey=paving
   showRoads(roads)
   plan.roads=roads
  }
  plan.previews=[work,other].flatMap(w=>w&&['working','paused'].includes(w.state)?w.paving||[]:[])
  const signature=[index,phase,other?.plot,level(other),...list.map(b=>b.plot+b.kind+(b.style||'')+(work?.economy?.firms[b.plot]?.type??''))].join()
  if(layout!==signature){
   layout=signature
   syncBuildings(plan,work)
   const [x,z]=plots[index]
   for(const g of [plot,base,frame])g.position.set(x,0,z)
   base.visible=phase>=1;frame.visible=phase>=2
   for(const g of built.values())g.visible=false
   let shopIndex=0
   for(const b of list){
    const product=b.kind==='workshop'&&b.style?products[work?.economy?.firms[b.plot]?.type??shopIndex%products.length]:null
    if(product)shopIndex++
    const key=b.plot+b.kind+(b.style||'')+(product?.name||'')
    if(!built.has(key)){
     const g=group(),[x,z]=plots[b.plot]
     g.position.set(x,0,z)
     g.add(base.clone())
     if(b.style){
      g.add(villageModel(group,box,batch,b.style,b.kind,extra,product))
      // Bridge the work apron to the inset Cottage and Toolsmith entrances.
      const steps=group(),axis=b.kind==='house'?-.565:-.706
      for(let i=0;i<4;i++){
       const h=.27-.065*i
       box(steps,b.style==='orbital'?0x6f859c:0xbda689,axis*(1-i/4),h/2,2.14+.32*i,1.35,h,.31)
      }
      if(b.kind==='workshop')for(const side of [-1,1]){
       const x=side*1.45
       box(steps,0x604631,x,.41,2.13,.72,.82,.31)
       box(steps,0xdfa458,x,.86,2.15,.93,.1,.43)
       box(steps,0x344952,x+.19*side,.99,2.16,.28,.16,.23)
      }
      if(product){
       box(steps,0x674633,.51,.41,2.17,.91,.82,.41)
       box(steps,0xeabc85,.51,.87,2.18,1,.1,.46)
       for(let i=0;i<5;i++){
        box(steps,i%2?0xffedbf:product.color,.51+.25*(i-2),2.19,2.19,.25,.16,.81).rotation.x=.18
        box(steps,product.color,.51+.17*(i-2),1.01,2.23,.145,.18,.18)
       }
      }
      batch(steps);g.add(steps)
     }
     else{
      g.add(models[b.kind].clone())
      if(b.kind==='house')g.add(frame.clone())
     }
     for(const part of g.children){part.position.set(0,0,0);part.visible=true}
     built.set(key,g)
    }
    built.get(key).visible=true
   }
  }
  supplies.visible=[work,other].some(j=>j?.state==='working')
  const outline=j=>structures.includes(j?.goal)&&!level(j)&&['working','paused'].includes(j.state)
  plot.visible=outline(work)
  const [x,z]=plots[other?.plot??0]
  for(const part of frames)part.position.set(x,0,z)
  frames[0].visible=outline(other)
  frames[1].visible=level(other)>=1
  frames[2].visible=level(other)>=2
  card.parentNode.classList.toggle('dual',!!other?.goal)
  render(card,work,local,answer,signature)
  render(second,other,local,answer,signature)
 }
 function render(card,work,local,answer,signature){
  const active=work?.state==='working',index=work?.plot??0
  card.hidden=!work?.goal
  if(card.hidden){card.previousKey='';return}
  const t=work.issue
  const key=[signature,work.style,work.paving?.length,work.lead,work.total,Object.values(work.stock),work.update,t?.token,t?.phase,work.owner,local,work.goal,work.remaining,work.state,work.reason,...work.claims.map(j=>j.n+j.key)].join()
  if(card.previousKey===key)return
  card.previousKey=key
  const done=work.total-work.remaining
  card.querySelector('summary').textContent=workerName(work.lead??work.crew[0])+' · '+work.goal.toUpperCase()+' · '+work.state+' · '+done+'/'+work.total
  const meter=card.querySelector('progress')
  meter.max=work.total;meter.value=done
  const access=card.querySelector('aside')
  access.hidden=!t
  if(t){
   const who=workerName(t.n),site=t.site==='bench'?'workbench':t.site
   const ask=t.phase==='ask'&&local===work.owner
   access.querySelector('section').hidden=!ask
   access.querySelector('span').textContent=who+' · '+(ask?
    'May I move the '+t.model+' blocking the '+site+'?':
    t.phase==='ask'?'Waiting for the project owner':
    t.phase==='manual'?'Please clear the '+t.model+' from the '+site+'. Work resumes automatically.':
    (t.phase==='moving'?'Parking ':'Approaching ')+t.model)
   for(const allow of [true,false])access.querySelector(allow?'button:first-child':'button:last-child').onclick=()=>answer(t.token,allow)
   if(ask){card.open=true;card.scrollTop=0}
  }
  const text=work.claims.map(j=>workerName(j.n)+' · '+recipes[j.key].label)
  if(active)text.unshift(workerName(work.lead??work.crew[0])+' leads · '+work.crew.length+' workers')
  if(structures.includes(work.goal)){
   const batch=work.count>1?' · Build '+(work.count-work.queue.length)+'/'+work.count:''
   text.unshift(plots[index][2]+batch)
   if(work.queue?.length)text.push('Next · '+work.queue.join(' → '))
  }
  if(work.style)text.unshift(work.layoutName+' · '+work.style+' · Roads '+((work.roadCount||0)-(work.paving?.length||0))+'/'+(work.roadCount||0))
  if(work.reason)text.unshift(work.reason)
  if(work.update)text.push(work.update)
  if(work.last)text.push('Finished · '+work.last)
  const stock=Object.entries(work.stock).filter(([k,n])=>n&&!['road','foundation','frame'].includes(k)).map(([id,n])=>n+' '+id)
  text.push('Shared stock · '+(stock.join(', ')||'Empty'))
  const next=requirements(work.stock,work.goal,work.quantity,work.paving?.length).filter(id=>!work.claims.some(j=>j.key===id))
  if(active&&next.length)text.push('Needed · '+[...new Set(next)].slice(0,4).join(', '))
  card.querySelector('div').textContent=text.join('\n')
  if(!active&&work.state!=='paused')card.open=false
  else if(!done||work.reason)card.open=true
 }
}
