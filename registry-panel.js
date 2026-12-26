import {instruction} from './shift-tasks.js?v=tasks1'
import {products} from './village-economy.js?v=tasks1'
import {front,plots} from './plots.js?v=tasks1'
import {label,term,startingCash} from './property-registry.js?v=tasks1'

const name=t=>(t.kind==='house'?'H':'W')+(t.plot+1)+' · '+plots[t.plot][2]+' '+t.kind
export function registryPanel(send,stop){
 const dialog=document.createElement('dialog')
 dialog.id='registry'
 dialog.innerHTML=`<header><strong>Property Registry</strong><button aria-label="Close registry">×</button></header>
 <div id="balance"></div>
 <p>Owners collect home rent and shop profits. A lease gives that income to the tenant, who pays the owner every ${term}s for up to 3 terms. Residents stay in place.</p><div id="receipt" role="status"></div>
 <details id="jobs"><summary>Job market</summary><div></div></details><section id="employment"></section><div id="deeds"></div><h3>Recent activity</h3><div id="history"></div>`
 const style=document.createElement('style')
 style.textContent=`
 #registry{background:#0c2330;max-height:82vh;padding:15px;width:min(440px,86vw);font-size:13px}
 #registry header,#registry article>div{display:flex;align-items:center;gap:6px;justify-content:space-between;flex-wrap:wrap}
 #registry header{font-size:20px}#registry button{padding:9px 11px;font-size:13px;min-height:39px}
 #registry button.confirm,#registry button[data-op=buy],#registry button[data-op=rent]{background:#87eacf;color:#10323c}
 #registry article{margin-top:10px;background:#173644;padding:12px;border-radius:10px}
 #registry article strong{font-size:15px}#registry p{margin:6px 0;color:#c5dbe4;line-height:1.45}
 #registry input,#registry select{background:#09202b;color:white;border:1px solid #55727f;border-radius:8px;padding:9px;font:14px system-ui;max-width:100%}
 #registry input{width:70px}#registry article>div{justify-content:flex-start;margin-top:6px}
 #balance{margin:9px 0;color:#91efd7;line-height:1.6}#receipt{position:sticky;top:0;background:#0c2330;color:#ffcf7d;font-weight:650}
 #registry .business{border-top:1px solid #456376;margin-top:10px}
 #registry .controls,#registry .team{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
 #registry .controls input{width:68px}
 #employment .ticket{background:#f4ebd2;color:#122d36;padding:12px;border-radius:8px;margin:10px 0}
 #employment .ticket strong{display:block;font-size:16px;margin:6px 0}
 #employment .ticket button{background:#174257;color:white}
 #employment .ticket button:disabled{opacity:.5}
 #employment label{display:inline-block}#employment input{width:58px}
 #employment button{margin:3px}#employment article{border-left:3px solid #87eacf}
 #jobs{padding:10px 0}#jobs summary{cursor:pointer;font-weight:bold;color:#87eacf}#jobs div{max-height:130px;overflow:auto}#history{line-height:1.8;color:#c4dce6}#registryOpen{margin-bottom:10px;width:100%}`
 document.head.append(style);document.body.append(dialog)
 const el=selector=>dialog.querySelector(selector)
 const map=document.getElementById('quayMap')
 const open=document.createElement('button')
 open.id='registryOpen';open.textContent='Property Registry'
 map.querySelector('canvas').before(open)
 let world,key
 function show(){
  stop();document.exitPointerLock?.();map.close();key=null
  el('#receipt').textContent=''
  el("#jobs").open=true;dialog.showModal();dialog.scrollTop=0;draw()
 }
 open.onclick=show
 el('header button').onclick=()=>dialog.close()
 const money=n=>n+' cr'
 function draw(){
  const d=world?.property
  if(!d){
   el('#employment').replaceChildren();el('#jobs div').replaceChildren()
   el('#balance').textContent='Starting wallet · '+money(startingCash)
   el('#deeds').innerHTML='<p id="emptyRegistry">Build a village to register its houses and workshops.</p>'
   el('#history').textContent=''
   return
  }
  el('#emptyRegistry')?.remove()
  const {wallet,me,titles}=d
  const people=world.people.filter(p=>p.resident)
  const board=el('#jobs div')
  const signature=[d.version,d.now,d.builders,people.map(p=>p.id)].join()
  if(key===signature)return
  key=signature
  const jobs=el('#employment')
  if(!jobs.children.length)jobs.innerHTML='<h3>Player shifts</h3><p>One relief position per shop. Offers expire in 60s. Complete a four-step order on foot at the entrance. Leaving interrupts the shift.</p>'
  const player=world.players.find(p=>p?.account===me)
  const lines=[]
  for(const t of titles){
   const firm=world.work.economy?.firms[t.plot]
   if(!firm)continue
   const j=firm.relief,mine=j?.id===me,boss=(t.lease?.tenant||t.owner)===me
   let card=el('#work'+t.plot)
   if(!card){
    card=document.createElement('article');card.id='work'+t.plot;jobs.append(card)
   }
   const state=[t.rev,me,firm.closed,j?.id,j?.offer,j?.ask,j?.salary,j?.task?.stage,!!j?.task?.wait].join()
   if(card.state!==state){
    card.state=state
    card.innerHTML='<strong></strong><p></p>'
    card.firstChild.textContent=name(t)+' · '+products[firm.type].name
    function action(op,text,amount=0){
     const b=document.createElement('button')
     b.dataset.op=op;b.textContent=text
     b.onclick=()=>{
      const value=typeof amount==='function'?amount():amount
      if(!Number.isInteger(value)||value<0){el('#receipt').textContent='Enter whole credits.';return}
      if(op==='leave'&&j.salary&&!b.confirmed){b.confirmed=true;b.textContent='Confirm quit';return}
      send({type:'property',plot:t.plot,op,rev:t.rev,value})
     }
     card.append(b)
    }
    function wage(op,text,rate){
     const input=document.createElement('input')
     input.type='number';input.min=10;input.max=20;input.value=rate
     input.setAttribute('aria-label',text+' per shift')
     card.append(input);action(op,text,()=>input.valueAsNumber)
    }
    if(!j&&!firm.closed)action('apply','Apply')
    if(mine){
     if(j.task&&j.task.stage<4){
      const step=instruction(j.task),box=document.createElement('section')
      box.className='ticket'
      box.innerHTML='<b>ORDER '+j.task.n+' · STEP '+(j.task.stage+1)+' / 4</b><strong></strong><div></div>'
      box.querySelector('strong').textContent=step.title
      box.querySelector('div').textContent=j.task.wait?'Baking…':step.prompt
      card.append(box)
      for(let i=0;i<3;i++){
       const choice=(i+j.task.n+j.task.stage)%3
       action('task',step.options[choice],choice)
       const button=card.lastChild
       button.disabled=j.task.wait>0
       box.append(button)
      }
     }
     if(!firm.closed){
      if(j.shiftPay==null&&j.offer&&j.offer!==j.salary)action('sign','Accept '+j.offer+' cr',j.offer)
      if(j.salary&&j.shiftPay==null)action('clockIn','Start shift')
      if(j.shiftPay==null)wage('askPay','Request pay',Math.min(20,(j.salary||j.offer||firm.wage||12)+1))
     }
     action('leave',j.salary?'Quit job':'Withdraw')
    }else if(boss&&j&&(!j.salary||j.ask)){
     wage('respond','Offer wage',j.ask||firm.wage||12);action('reject','Decline')
    }
   }
   const [x,z]=front(t.plot),dx=x-player?.x,dz=z-player?.z
   const distance=Math.hypot(dx,dz)
   const where=distance<=2.5?'At entrance':Math.round(distance)+'m · '+(Math.abs(dx)>1?Math.round(Math.abs(dx))+(dx>0?'m east ':'m west '):'')+(Math.abs(dz)>1?Math.round(Math.abs(dz))+(dz>0?'m south':'m north'):'')
   card.querySelector('p').textContent=(firm.closed?'Closed · ':'')+(!j?'Starting pay '+money(firm.wage??12):((mine?'You':label(j.id))+' · '+(j.salary?money(j.salary)+'/shift':'Applied')+(j.ask?' · Requested '+money(j.ask):'')+(j.offer?' · Offer '+money(j.offer):'')+(j.expires?' · '+Math.ceil(j.expires-d.now)+'s':'')+(mine&&j.salary?' · '+where+' · '+(j.completed||0)+((j.completed||0)===1?' shift paid':' shifts paid'):'')))
   const staff=people.filter(p=>p.resident.shop===t.plot)
   const applicants=people.filter(p=>p.resident.application?.plot===t.plot)
   lines.push('W'+(t.plot+1)+' · '+products[firm.type].name+' · '+(firm.closed?'Closed':(firm.wage??12)+' cr/shift · '+(2-staff.length)+' vacancies · '+applicants.length+' applying'))
   for(const p of staff)if(p.resident.raise)lines.push('Walker '+(p.id+1)+' requests '+p.resident.raise+' cr')
  }
  board.replaceChildren(...[...lines,...(world.work.economy?.jobs||[])].map(text=>{
   const line=document.createElement('p');line.textContent=text;return line
  }))
  el('#balance').textContent=label(me)+' · '+money(wallet.cash)+' available · '+money(wallet.rent+wallet.lease)+' rent earned · '+money(wallet.profit)+' profits · '+money(wallet.earned||0)+' wages'
  const options=[...d.builders.filter(v=>v!==me).map(v=>[Number(v.slice(1)),label(v)]),...people.map(p=>[100000+p.id,'Walker '+(p.id+1)])]
  const targets=options.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')
  for(const t of titles){
   const own=t.owner===me,l=t.lease
   let card=el('#title'+t.plot)
   if(!card){
    card=document.createElement('article');card.id='title'+t.plot
    el('#deeds').append(card)
   }
   // Do not replace an editor on unrelated sales or wallet updates.
   if(card.revision!==t.rev){
    card.revision=t.rev;card.targets=null;card.staff=null
    card.innerHTML='<strong>'+name(t)+'</strong><p></p><div class="actions"></div><div class="check"></div>'
    const actions=card.querySelector('.actions')
    const button=(op,title,amount,worker)=>{
     const b=document.createElement('button')
     b.dataset.op=op;b.textContent=title
     b.onclick=()=>{
      const value=typeof amount==='function'?amount():amount
      if(!Number.isInteger(value)||value<0||value>1000000||(['list','offer','rent','buy','price','give'].includes(op)&&!value)){
       el('#receipt').textContent='Enter a positive whole-credit amount.';return
      }
      const check=card.querySelector('.check')
      const detail=op==='salary'?'Offer Walker '+(worker+1)+' '+money(value)+' per shift':op==='wage'?'Pay new hires '+money(value)+' per shift':op==='price'?'Set unit price to '+money(value):op==='order'?'Spend 8 credits from till first, then wallet':op==='open'?'Open '+products[value].name+' using existing supplies at its default price': ['close','hireMode','stockMode','release','hire'].includes(op)?b.textContent:op==='give'?'Give permanently to '+card.querySelector('select').selectedOptions[0].textContent:
       op==='notice'?'End after the paid term':op==='withdraw'?'Withdraw listing':
       ({buy:'Buy for ',list:'List for ',offer:'Offer for ',rent:'Pay '})[op]+money(value)+(['rent','offer'].includes(op)?' per '+term+'s · up to 3 prepaid terms':'')
      check.innerHTML='<span></span><button class="confirm">Confirm</button><button>Cancel</button>'
      check.firstChild.textContent=detail+'?'
      check.lastChild.onclick=()=>check.replaceChildren()
      check.querySelector('.confirm').onclick=()=>{
       send({type:'property',op,value,worker,plot:t.plot,rev:t.rev})
       check.replaceChildren()
      }
     }
     actions.append(b)
    }
    card.action=button
    if(l){
     if(!l.ending&&(own||l.tenant===me))button('notice','Stop renewal',0)
    }else if(own){
     if(t.price||t.rate)button('withdraw','Withdraw',0)
     else{
      actions.innerHTML='<input aria-label="Price in credits" type="number" min="1" max="1000000" value="4">'
      const amount=()=>actions.firstChild.valueAsNumber
      button('list','List for sale',amount);button('offer','Offer lease',amount)
     }
    }else{
     if(t.price)button('buy','Buy · '+money(t.price),t.price)
     if(t.rate)button('rent','Rent · '+money(t.rate),t.rate)
    }
   }
   const actions=card.querySelector('.actions')
   if(actions.querySelector('input')&&card.targets!==targets){
    card.targets=targets
    actions.querySelector('select')?.remove()
    actions.querySelector('[data-op=give]')?.remove()
    card.querySelector('.check').replaceChildren()
    if(targets){
     actions.insertAdjacentHTML('beforeend','<select aria-label="Gift recipient">'+targets+'</select>')
     card.action('give','Give title',()=>Number(actions.querySelector('select').value))
    }
   }
   const firm=world.work.economy?.firms[t.plot]
   if(firm&&(l?.tenant||t.owner)===me){
    let shop=card.querySelector('.business')
    if(!shop){
     shop=document.createElement('section');shop.className='business'
     shop.innerHTML='<p></p><div class="controls"></div><div class="team"></div>'
     card.append(shop)
     const controls=shop.querySelector('.controls')
     for(const [i,p] of products.entries())card.action('open','Open '+p.name,i)
     if(!firm.closed)card.action('close','Close shop',0)
     controls.insertAdjacentHTML('beforeend','<input aria-label="Unit price" type="number" min="3" max="20" value="'+(firm.price??products[firm.type].price)+'">')
     card.action('price','Set price',()=>controls.querySelector('input').valueAsNumber)
     controls.insertAdjacentHTML('beforeend','<label>New hires <input aria-label="Starting pay" type="number" min="10" max="20" value="'+(firm.wage??12)+'"></label>')
     card.action('wage','Set starting pay',()=>controls.querySelector('[aria-label="Starting pay"]').valueAsNumber)
     card.action('order','Order 4 · 8 cr',0)
     card.action('stockMode',firm.manualStock?'Enable auto stock':'Use manual stock',0)
     card.action('hireMode',firm.manualHire?'Enable auto hiring':'Use manual hiring',0)
     controls.append(...actions.querySelectorAll('button:not([data-op=list],[data-op=offer],[data-op=give],[data-op=notice],[data-op=withdraw])'))
     card.append(card.querySelector('.check'))
    }
    const item=products[firm.type],staff=people.filter(p=>p.resident.shop===t.plot)
    shop.querySelector('p').textContent=item.name+' · '+(firm.closed?'Closed':item.item+' '+money(firm.price??item.price))+' · '+firm.stock+'/16 stock · '+money(firm.till)+' till · '+staff.length+'/2 staff'
    const needed=staff.reduce((n,p)=>n+Math.max(0,p.resident.salary-12),Math.max(0,(firm.relief?.salary||0)-12))
    const gap=Math.max(0,needed-(firm.balance||0))
    shop.querySelector('p').textContent+=' · Paid '+money(firm.payroll)+' · Payroll reserve '+money(firm.balance||0)+' ('+(firm.locked||0)+' committed). Each shift brings in 12 cr. Sales cover raises before profits.'+(gap?' Short by '+money(gap)+' for a full round. Wait for sales or negotiate lower pay.':'')
    const team=shop.querySelector('.team'),ids=people.map(p=>[p.id,p.resident.moved,p.resident.shop,p.resident.phase==='home',p.resident.salary,p.resident.raise,p.resident.application?.plot,p.resident.counterPay].join()).join('|')
    if(ids!==card.staff){
     card.staff=ids;team.replaceChildren()
     for(const p of staff){
      const row=document.createElement('div'),r=p.resident
      row.style.width='100%'
      row.textContent='Walker '+(p.id+1)+' · '+money(r.salary)+'/shift'+(r.counterPay?' · Counters at '+money(r.counterPay):r.raise?' · Requests '+money(r.raise):'')+' '
      const input=document.createElement('input')
      input.type='number';input.min=1;input.max=20;input.value=r.counterPay??r.raise??r.salary
      input.setAttribute('aria-label','Salary offer for Walker '+(p.id+1))
      row.append(input)
      card.action('salary','Offer pay',()=>input.valueAsNumber,p.id)
      row.append(actions.lastChild);team.append(row)
      if(p.resident.phase==='home')card.action('release','Release Walker '+(p.id+1),p.id)

     }
     if(!firm.closed&&staff.length<2)for(const p of people)if(p.resident.application?.plot===t.plot||p.resident.moved&&p.resident.shop==null&&p.resident.phase==='home')card.action('hire',(p.resident.application?.plot===t.plot?'Accept applicant ':'Hire Walker ')+(p.id+1),p.id)
     team.append(...actions.querySelectorAll('[data-op=release],[data-op=hire]'))
    }
   }
   const status=l?'Tenant · '+(l.tenant===me?'You':label(l.tenant))+' · '+money(l.rate)+' / '+term+'s · '+(l.ending||l.paid===3?'Ends':'Renews')+' in '+Math.ceil(l.due-d.now)+'s':
    [t.price?'Sale · '+money(t.price):'',t.rate?'Lease · '+money(t.rate)+' / '+term+'s':''].filter(Boolean).join(' · ')
   card.querySelector('p').textContent='Owner · '+(own?'You':label(t.owner))+' · '+(t.kind==='house'?money(t.rent)+' rent':money(t.profit)+' profit')+(status?' · '+status:'')
  }
  el('#history').replaceChildren(...d.history.map(h=>{
   const div=document.createElement('div')
   div.textContent=label(h.who)+' · '+h.action+' · '+plots[h.plot][2]+(h.amount?' · '+money(h.amount):'')
   return div
  }))
 }
 return {dialog,show,update(w){world=w;if(dialog.open)draw()},message(text){
  el('#receipt').textContent=text
  const box=el('.ticket')
  if(box){
   let feedback=box.querySelector('small')
   if(!feedback){feedback=document.createElement('small');box.append(feedback)}
   feedback.textContent=text
  }
 }}
}
