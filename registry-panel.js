import {industries} from './industry.js?v=freight1'
import {priceBook} from './industry-market.js?v=freight1'
import {citizen} from './character-names.js?v=roster1'
import {products} from './village-economy.js?v=trade1'
import {front,address} from './plots.js?v=ward2'
import {label,term,startingCash} from './property-registry.js?v=freight1'

// Only listing or management revisions rebuild the form. Stock, payroll and
// the employee list can change while a player types or confirms a purchase.
function productionCard(card,t,boss,visit){
 const def=industries[t.industry],money=n=>n+' cr'
 const node=(parent,tag,text='',cls='')=>{
  const b=document.createElement(tag)
  b.textContent=text
  if(cls)b.className=cls
  parent.append(b);return b
 }
 const shop=node(card,'section','','business')
 const line=node(shop,'p'),staff=node(shop,'p')
 const pay=node(shop,'p'),supply=node(shop,'p')
 const control=(parent,op,title,amount,worker)=>{
  const b=card.action(op,title,amount,worker)
  parent.append(b);return b
 }
 const field=(parent,label,min,max,value)=>{
  const wrapper=node(parent,'label',label+' ')
  const input=node(wrapper,'input')
  Object.assign(input,{type:'number',min,max,value})
  input.ariaLabel=label
  return ()=>input.valueAsNumber
 }
 const visitSite=node(shop,'button','Visit '+def.name)
 visitSite.onclick=()=>visit(t.industry)
 const keys=def.raw||[def.product]
 const rows=keys.map((k,i)=>{
  const desc=node(shop,'p')
  const row=node(shop,'div','','controls')
  const buy=control(row,'material','Buy 1 '+k,()=>card.live.prices[k],i)
  let sell,pack
  if(boss){
   sell=control(row,'export','Sell lot',()=>card.live.inventory[k],i)
   pack=control(row,'packSale','Sell from pack',priceBook[k],i)
   const pricing=node(shop,'div','','controls')
   control(pricing,'price','Set price',field(pricing,k+' price',1,12,card.live.prices[k]),i)
  }
  return (f,materials)=>{
   const n=f.inventory[k]
   desc.textContent=n+' '+k+' · '+money(f.prices[k])+' each'+(boss?' · Town pays up to '+money(priceBook[k]+1):'')
   buy.disabled=f.closed||!n
   if(sell){
    sell.textContent='Sell '+n+' '+k+' · '+money(priceBook[k]*n)
    sell.disabled=f.closed||!n
    const held=materials?.[k]||0
    pack.disabled=f.closed||!held
    pack.textContent='Sell 1 '+k+' from pack · '+money(priceBook[k])+' ('+held+' held)'
   }
  }
 })
 const team=node(shop,'div','','team')
 if(boss){
  const f=card.live
  const wages=node(shop,'div','','controls')
  control(wages,'wage','Set pay',field(wages,'Pay per load',1,8,f.wage))
  const reserve=node(shop,'div','','controls')
  control(reserve,'fund','Fund till',field(reserve,'Add credits',1,100,6))
  const tools=node(shop,'div','','controls')
  control(tools,'hireMode',f.manualHire?'Use auto hiring':'Use manual hiring',0)
  control(tools,f.closed?'open':'close',f.closed?'Reopen':'Close business',0)
  node(shop,'p','Pay is reserved before work and released on delivery. Profit above the 12 cr operating reserve pays out automatically. The town buys to meet demand. Sell the remaining lot to outside buyers.')
 }
 let roster
 return (f,crew,materials)=>{
  card.live=f
  const emp=crew.find(o=>o.id===f.employee)
  line.textContent=(f.closed?'Closed':'Open')+' · '+f.sold+' sold · '+money(f.revenue)+' revenue · '+money(f.till)+' in till'
  staff.textContent=def.role+' · '+(emp?citizen(emp.id):'Vacant')+' · '+money(f.wage)+'/load · '+(f.manualHire?'Manual hiring':'Auto hiring')
  pay.textContent=money(f.payroll)+' paid · '+money(f.locked)+' reserved · '+money(f.spent)+' inputs'+(f.till-f.locked<f.wage&&!f.locked?' · Fund payroll':'')
  const order=f.inbound||f.request
  supply.textContent=def.feed?(f.inputs||0)+' '+def.feed+' on site · '+(f.bought||0)+' received'+(order?' · '+(f.inbound?order.by+' carrying ':'Ordering ')+order.qty+' from '+(industries[order.from]?.name||'stockpile')+' at '+money(order.price)+' each':''):
   (f.wholesale||0)+' '+(t.industry==='lumber'?'wood delivered to sawmill':'iron delivered to blacksmith')
  for(const update of rows)update(f,materials)
  if(!boss)return
  const key=f.employee??crew.filter(o=>o.available).map(o=>o.id).join(',')
  if(key===roster)return
  roster=key;team.replaceChildren()
  if(emp)control(team,'release','Release '+citizen(emp.id),emp.id)
  else if(!f.closed){
   for(const o of crew)if(o.available)control(team,'hire','Hire '+citizen(o.id),o.id)
   if(!team.childElementCount)team.textContent='Waiting for available crew members.'
  }
 }
}

const name=t=>t.industry?t.estate+' · Production':t.estate?t.estate+' · '+address(t.plot):(t.kind==='house'?'H':'W')+(t.plot+1)+' · '+address(t.plot)+' '+t.kind
export function registryPanel(send,stop){
 const dialog=document.createElement('dialog')
 dialog.id='registry'
 dialog.innerHTML=`<div class="registryBar"><header><strong>Property Registry</strong><button aria-label="Close registry">×</button></header>
 <div class="registryFind"><input type="search" aria-label="Search buildings and lots" placeholder="Building, job or lot">
 <select aria-label="Show listings"><option value="all">Everything</option><option value="open">Open jobs</option><option value="jobs">All jobs</option><option value="deeds">Properties</option><option value="industry">Production</option><option value="listed">Buy or rent</option><option value="mine">Mine</option></select></div>
 <div id="receipt" role="status"></div></div>
 <div id="balance"></div>
 <p id="emptyRegistry" role="status"></p>
 <section id="employment"><h3>Player shifts <span></span></h3><p>Apply, then accept or negotiate within 60 seconds. Enter the building to start work. Village workshops have outdoor stations.</p></section>
 <section id="deeds"><h3>Properties <span></span></h3>
 <p>Owners collect rent and profits. A tenant receives that income and pays the owner every ${term}s for up to 3 terms. Residents stay in place.</p></section>
 <section id="registryNews"><details id="jobs"><summary>Job market</summary><div></div></details><h3>Recent activity</h3><div id="history"></div></section>`
 const style=document.createElement('style')
 style.textContent=`
 #registry{background:#0c2330;max-height:88dvh;padding:0 15px 15px;width:min(520px,94vw);font-size:14px;box-sizing:border-box;scroll-padding-top:116px;overscroll-behavior:contain}
 #registry [hidden]{display:none}
 #registry .registryBar{position:sticky;top:0;z-index:1;padding:10px 0;background:#0c2330;border-bottom:1px solid #456376}
 #registry .registryFind{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin-top:6px}
 #registry .registryFind input,#registry .registryFind select{width:100%;min-width:0;height:42px;font-size:16px;box-sizing:border-box}
 #registry .registryFind input::placeholder{color:#b6cfda}
 #registry h3{color:#ffcf7d;margin:16px 0 4px;font-size:17px}
 #registry h3 span{color:#b6cfda;font-weight:500;font-size:14px}
 #registry #employment h3{color:#87eacf}
 #registry #deeds article{border-left:3px solid #ffcf7d}
 #registry header,#registry article>div{display:flex;align-items:center;gap:6px;justify-content:space-between;flex-wrap:wrap}
 #registry header{font-size:20px}#registry button{padding:9px 11px;font-size:13px;min-height:39px}
 #registry button.confirm,#registry button:is([data-op=buy],[data-op=rent],[data-op=apply],[data-op=sign],[data-op=clockIn]){background:#87eacf;color:#10323c}
 #registry article{margin-top:10px;background:#173644;padding:12px;border-radius:10px}
 #registry article strong{font-size:15px}#registry p{margin:6px 0;color:#c5dbe4;line-height:1.45}
 #registry input,#registry select{background:#09202b;color:white;border:1px solid #55727f;border-radius:8px;padding:9px;font:14px system-ui;max-width:100%}
 #registry input{width:70px}#registry article>div{justify-content:flex-start;margin-top:6px}
 #balance{margin:9px 0;color:#91efd7;line-height:1.6}#receipt{color:#ffcf7d;font-weight:650}#receipt:not(:empty){padding-top:8px}
 #registry .business{border-top:1px solid #456376;margin-top:10px}
 #registry .controls,#registry .team{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
 #registry .controls input{width:68px}
 #registry .business label{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
 #registry article .check:not(:empty){border:1px solid #ffcf7d;padding:8px;border-radius:9px}
 #registry article button:disabled{opacity:.58}
 #employment label{display:inline-block}#employment input{width:58px}
 #employment button{margin:3px}#employment article{border-left:3px solid #87eacf}
 #jobs{padding:10px 0}#jobs summary{cursor:pointer;font-weight:bold;color:#87eacf}#jobs div{max-height:130px;overflow:auto}#history{line-height:1.8;color:#c4dce6}#registryOpen{margin-bottom:10px;width:100%}`
 document.head.append(style);document.body.append(dialog)
 const el=selector=>dialog.querySelector(selector)
 const map=document.getElementById('quayMap')
 const open=document.createElement('button')
 open.id='registryOpen';open.textContent='Property Registry'
 map.querySelector('canvas').before(open)
 const search=el('input[type=search]'),filter=el('.registryFind select')
 let world,key,pendingPlot
 function browse(){
  const mode=filter.value,terms=search.value.trim().toLowerCase().split(/\s+/)
  let total=0
  for(const id of ['#employment','#deeds']){
   const section=el(id),jobs=id==='#employment'
   const showAll=mode==='all'||mode===(jobs?'jobs':'deeds')
   const availableOnly=mode===(jobs?'open':'listed')
   let count=0
   for(const card of section.querySelectorAll('article')){
    const show=showAll||mode==='industry'&&card.industry||(mode==='mine'&&card.mine)||(availableOnly&&card.available)
    card.hidden=!show||!terms.every(term=>card.searchText.includes(term))
    if(!card.hidden)count++
   }
   total+=count
   section.hidden=!count
   section.querySelector('h3 span').textContent='· '+count
  }
  const empty=el('#emptyRegistry'),hasTitles=!!world?.property?.titles.length
  el('.registryFind').hidden=!hasTitles
  empty.hidden=!!total
  empty.textContent=total?'':mode==='industry'&&!world?.property?.titles.some(t=>t.industry)?'Town growth builds production sites after the crew makes iron tools.':hasTitles?'No matches. Clear your search or choose Everything.':'Add your first property in Build → Buildings.'
  el('#registryNews').hidden=!hasTitles||mode!=='all'||!!search.value.trim()
 }
 search.oninput=filter.onchange=()=>{pendingPlot=null;browse();dialog.scrollTop=0}
 function show(mode){
  stop();document.exitPointerLock?.();map.close();key=null
  search.value='';filter.value=mode==='industry'?'industry':'all';pendingPlot=null
  el('#receipt').textContent=''
  el("#jobs").open=true;dialog.showModal();dialog.scrollTop=0;draw()
 }
 open.onclick=show
 el('header button').onclick=()=>dialog.close()
 const money=n=>n+' cr'
 function draw(){
  const d=world?.property
  if(!d){
   if(key==='empty')return
   key='empty';el('#jobs div').replaceChildren()
   for(const node of dialog.querySelectorAll('article[id]'))node.remove()
   el('#balance').textContent='Starting wallet · '+money(startingCash)
   el('#history').textContent=''
   return browse()
  }
  const {wallet,me,titles}=d
  const people=world.people.filter(p=>p.resident)
  const board=el('#jobs div')
  const player=world.players.find(p=>p?.account===me)
  const signature=[me,d.version,d.now,player?.room?.plot,d.builders,people.map(p=>p.id)].join()
  if(key===signature)return
  key=signature
  const jobs=el('#employment')
  const firms=world.work.economy?.firms||{}
  const active=new Set(titles.map(t=>t.plot))
  for(const node of dialog.querySelectorAll('article[id]')){
   const job=node.id.startsWith('work'),plot=Number(node.id.slice(job?4:5))
   if(!active.has(plot)||job&&!firms[plot])node.remove()
  }
  // Keep the offer visible when a successful application leaves Open jobs.
  if(pendingPlot!=null&&firms[pendingPlot]?.relief?.id===me){
   filter.value='mine';pendingPlot=null;dialog.scrollTop=0
  }
  const canVisit=document.body.classList.contains('quay')&&!player?.room&&!Object.values(firms).some(f=>f?.relief?.id===me&&f.relief.shiftPay!=null)
  function listing(t,firm){
   const product=firm&&(firm.product??products[firm.type])
   return [name(t),t.kind,industries[t.industry]?.role,product?.name,product?.item,...(firm?.posts||[]).map(p=>p.action)].join(' ').toLowerCase()
  }
  const lines=[]
  for(const t of titles){
   const firm=world.work.economy?.firms[t.plot]
   if(!firm||t.industry)continue
   const j=firm.relief,mine=j?.id===me,boss=(t.lease?.tenant||t.owner)===me
   let card=el('#work'+t.plot)
   if(!card){
    card=document.createElement('article');card.id='work'+t.plot;jobs.append(card)
   }
   card.mine=mine;card.available=!j&&!firm.closed;card.searchText=listing(t,firm)
   const state=[t.rev,me,player.room?.plot,canVisit,firm.closed,j?.id,j?.offer,j?.ask,j?.salary,j?.task?.stage,!!j?.task?.wait].join()
   if(card.state!==state){
    card.state=state
    card.innerHTML='<strong></strong><p></p>'
    card.firstChild.textContent=t.estate?name(t):name(t)+' · '+products[firm.type].name
    function action(op,text,amount=0){
     const b=document.createElement('button')
     b.dataset.op=op;b.textContent=text
     b.onclick=()=>{
      const value=typeof amount==='function'?amount():amount
      if(!Number.isInteger(value)||value<0){el('#receipt').textContent='Enter whole credits.';return}
      if(op==='leave'&&j.salary&&!b.confirmed){b.confirmed=true;b.textContent='Confirm quit';return}
      if(op==='apply'&&filter.value==='open')pendingPlot=t.plot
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
     if(j.task){
      const resume=document.createElement('button')
      resume.textContent='Return to stations';resume.onclick=()=>dialog.close();card.append(resume)
     }
     if(!firm.closed){
      if(j.shiftPay==null&&j.offer&&j.offer!==j.salary)action('sign','Accept '+j.offer+' cr',j.offer)
      if(j.salary&&j.shiftPay==null&&(!t.estate||player.room?.plot===t.plot))action('clockIn','Start shift')
      if(j.shiftPay==null)wage('askPay','Request pay',Math.min(20,(j.salary||j.offer||firm.wage||12)+1))
     }
     action('leave',j.salary?'Quit job':'Withdraw')
    }else if(boss&&j&&(!j.salary||j.ask)){
     wage('respond','Offer wage',j.ask||firm.wage||12);action('reject','Decline')
    }
    if(canVisit&&!firm.closed){
     const visit=document.createElement('button')
     visit.textContent='Visit entrance'
     visit.onclick=()=>{
      dialog.close()
      send(t.estate?{type:'lab',op:'visitSite',lot:t.plot-6}:{type:'lab',op:'visitShop',value:t.plot})
     }
     card.append(visit)
    }
   }
   const [x,z]=front(t.plot,world.sites),dx=x-player?.x,dz=z-player?.z
   const distance=Math.hypot(dx,dz)
   const where=t.estate?(player.room?.plot===t.plot?'Inside':canVisit?'Visit the entrance, then enter':'Enter via Build → Buildings'):distance<=2.5?'At entrance':Math.round(distance)+'m · '+(Math.abs(dx)>1?Math.round(Math.abs(dx))+(dx>0?'m east ':'m west '):'')+(Math.abs(dz)>1?Math.round(Math.abs(dz))+(dz>0?'m south':'m north'):'')
   card.querySelector('p').textContent=(firm.closed?'Closed · ':'')+(!j?'Starting pay '+money(firm.wage??12)+'/shift':((mine?'You':label(j.id))+' · '+(j.salary?money(j.salary)+'/shift':'Applied')+(j.ask?' · Requested '+money(j.ask):'')+(j.offer?' · Offer '+money(j.offer):'')+(j.expires?' · '+Math.ceil(j.expires-d.now)+'s':'')+(mine&&j.salary?' · '+where+' · '+(j.completed||0)+((j.completed||0)===1?' shift paid':' shifts paid'):'')))
   const staff=people.filter(p=>p.resident.shop===t.plot)
   const applicants=people.filter(p=>p.resident.application?.plot===t.plot)
   lines.push((t.estate||'W'+(t.plot+1)+' · '+products[firm.type].name)+' · '+(firm.closed?'Closed':(firm.wage??12)+' cr/shift · '+(2-staff.length)+' NPC vacancies · '+(!j&&!firm.closed?'Player shift open · ':'')+applicants.length+' applying'))
   for(const p of staff)if(p.resident.raise)lines.push(citizen(p.id)+' requests '+p.resident.raise+' cr')
  }
  board.replaceChildren(...[...lines,...(world.work.economy?.jobs||[])].map(text=>{
   const line=document.createElement('p');line.textContent=text;return line
  }))
  el('#balance').textContent=label(me)+' · '+money(wallet.cash)+' available · '+money(wallet.rent+wallet.lease)+' rent earned · '+money(wallet.profit)+' profits · '+money(wallet.earned||0)+' wages'+Object.entries(wallet.items||{}).map(([k,n])=>' · '+k+' × '+n).join('')
  const options=[...d.builders.filter(v=>v!==me).map(v=>[Number(v.slice(1)),label(v)]),...people.map(p=>[100000+p.id,citizen(p.id)])]
  const tags=options=>options.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')
  const normalTargets=tags(options)
  const crewTargets=tags([...options,...(d.crew||[]).map(o=>[100000+o.id,citizen(o.id)])])
  for(const t of titles){
   const own=t.owner===me,l=t.lease,targets=t.industry?crewTargets:normalTargets
   let card=el('#title'+t.plot)
   if(!card){
    card=document.createElement('article');card.id='title'+t.plot
    el('#deeds').append(card)
   }
   card.industry=!!t.industry
   card.mine=own||l?.tenant===me;card.available=!own&&!l&&!!(t.price||t.rate);card.searchText=listing(t,firms[t.plot])
   // Do not replace an editor on unrelated sales or wallet updates.
   if(card.revision!==t.rev){
    card.production=null;card.revision=t.rev;card.targets=null;card.staff=null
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
      const detail=t.industry&&['export','packSale','material','price','wage','fund','release','hire','close','open','hireMode'].includes(op)?
       (op==='price'?'Set unit price to '+money(value):op==='wage'?'Pay '+money(value)+' per future load':op==='fund'?'Transfer '+money(value)+' to the till':op==='material'?b.textContent+' for '+money(value):b.textContent)
       :op==='salary'?'Offer '+citizen(worker)+' '+money(value)+' per shift':op==='wage'?'Pay new hires '+money(value)+' per shift':op==='price'?'Set unit price to '+money(value):op==='order'?'Spend 8 credits from till first, then wallet':op==='open'?'Open '+(firm.product??products[value]).name+' using existing supplies at its default price': ['close','hireMode','stockMode','release','hire'].includes(op)?b.textContent:op==='give'?'Give permanently to '+card.querySelector('select').selectedOptions[0].textContent:
       op==='notice'?'End after the paid term':op==='withdraw'?'Withdraw listing':
       ({buy:'Buy for ',list:'List for ',offer:'Offer for ',rent:'Pay '})[op]+money(value)+(['rent','offer'].includes(op)?' per '+term+'s · up to 3 prepaid terms':'')
      if(t.industry)(b.closest('.controls,.team,.actions')||b).after(check)
      check.innerHTML='<span></span><button class="confirm">Confirm</button><button>Cancel</button>'
      check.firstChild.textContent=detail+'?'
      check.lastChild.onclick=()=>check.replaceChildren()
      check.querySelector('.confirm').onclick=()=>{
       send({type:'property',op,value,worker,plot:t.plot,rev:t.rev})
       check.replaceChildren()
      }
     }
     actions.append(b)
     return b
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
   if(t.industry&&firm){
    card.live=firm
    card.production??=productionCard(card,t,(l?.tenant||t.owner)===me,kind=>{dialog.close();send({type:'lab',op:'visitTrade',kind})})
    card.production(firm,d.crew||[],d.materials)
   }else if(firm&&(l?.tenant||t.owner)===me){
    let shop=card.querySelector('.business')
    if(!shop){
     shop=document.createElement('section');shop.className='business'
     shop.innerHTML='<p></p><div class="controls"></div><div class="team"></div>'
     card.append(shop)
     const controls=shop.querySelector('.controls')
     if(t.estate){if(firm.closed)card.action('open','Reopen',firm.type)}
     else for(const [i,p] of products.entries())card.action('open','Open '+p.name,i)
     if(!firm.closed)card.action('close','Close shop',0)
     controls.insertAdjacentHTML('beforeend','<input aria-label="Unit price" type="number" min="3" max="20" value="'+(firm.price??(firm.product??products[firm.type]).price)+'">')
     card.action('price','Set price',()=>controls.querySelector('input').valueAsNumber)
     controls.insertAdjacentHTML('beforeend','<label>New hires <input aria-label="Starting pay" type="number" min="10" max="20" value="'+(firm.wage??12)+'"></label>')
     card.action('wage','Set starting pay',()=>controls.querySelector('[aria-label="Starting pay"]').valueAsNumber)
     card.action('order','Order 4 · 8 cr',0)
     card.action('stockMode',firm.manualStock?'Enable auto stock':'Use manual stock',0)
     card.action('hireMode',firm.manualHire?'Enable auto hiring':'Use manual hiring',0)
     controls.append(...actions.querySelectorAll('button:not([data-op=list],[data-op=offer],[data-op=give],[data-op=notice],[data-op=withdraw])'))
     card.append(card.querySelector('.check'))
    }
    const item=(firm.product??products[firm.type]),staff=people.filter(p=>p.resident.shop===t.plot)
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
      row.textContent=citizen(p.id)+' · '+money(r.salary)+'/shift'+(r.counterPay?' · Counters at '+money(r.counterPay):r.raise?' · Requests '+money(r.raise):'')+' '
      const input=document.createElement('input')
      input.type='number';input.min=1;input.max=20;input.value=r.counterPay??r.raise??r.salary
      input.setAttribute('aria-label','Salary offer for '+citizen(p.id))
      row.append(input)
      card.action('salary','Offer pay',()=>input.valueAsNumber,p.id)
      row.append(actions.lastChild);team.append(row)
      if(p.resident.phase==='home')card.action('release','Release '+citizen(p.id),p.id)

     }
     if(!firm.closed&&staff.length<2)for(const p of people)if(p.resident.application?.plot===t.plot||p.resident.moved&&p.resident.shop==null&&p.resident.phase==='home')card.action('hire',(p.resident.application?.plot===t.plot?'Accept applicant ':'Hire ')+citizen(p.id),p.id)
     team.append(...actions.querySelectorAll('[data-op=release],[data-op=hire]'))
    }
   }
   const status=l?'Tenant · '+(l.tenant===me?'You':label(l.tenant))+' · '+money(l.rate)+' / '+term+'s · '+(l.ending||l.paid===3?'Ends':'Renews')+' in '+Math.ceil(l.due-d.now)+'s':
    [t.price?'Sale · '+money(t.price):'',t.rate?'Lease · '+money(t.rate)+' / '+term+'s':''].filter(Boolean).join(' · ')
   card.querySelector('p').textContent='Owner · '+(own?'You':label(t.owner))+' · '+(t.kind==='house'?money(t.rent)+' rent':money(t.profit)+' profit')+(status?' · '+status:'')
  }
  el('#history').replaceChildren(...d.history.map(h=>{
   const div=document.createElement('div')
   div.textContent=label(h.who)+' · '+h.action+' · '+(titles.find(t=>t.plot===h.plot)?.industry?titles.find(t=>t.plot===h.plot).estate:address(h.plot))+(h.amount?' · '+money(h.amount):'')
   return div
  }))
  browse()
 }
 return {dialog,show,update(w){world=w;if(dialog.open)draw()},message(text){
  if(text.startsWith('Shift started'))dialog.close()
  el('#receipt').textContent=text
 }}
}
