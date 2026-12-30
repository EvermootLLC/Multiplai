import {registerWorks,manageWorks,settleWorks,tradeInvestors,crewWallet,workers} from './industry-market.js?v=freight1'
import {citizen,builderName} from './character-names.js?v=roster1'
import {kitchen} from './service.js?v=roster1'
import {completeWork} from './careers.js?v=trade1'
import {paidShift} from './progress.js?v=trade1'
import {batchTask,completeStep,inReach,walkPath} from './bakehouse.js?v=squadflight1'
import {layout} from './evermoot.js?v=freight1'
import {syncSupplies,supplyFor,supplyKind,dock} from './grip.js?v=ward2'
import {hireWorker} from './village-life.js?v=trade1'
import {ticket,perform,station} from './shift-tasks.js?v=ward2'
import {front} from './plots.js?v=ward2'
import {startShift,cancelShift,settleShift,products,sell} from './village-economy.js?v=trade1'

// Browser equivalent of the town registry's revision-checked deeds and
// prepaid rental terms. Plot numbers are stable within a Tiny Town save.
export const term=60, startingCash=60
const town='town'
const npc=id=>'n'+id
const account=()=>({cash:startingCash,rent:0,profit:0,lease:0})
export const label=id=>id===town?'Town':id?.startsWith('n')?citizen(Number(id.slice(1))):builderName(Number(id?.slice(1))-1)
function holder(s,id){
 if(!id.startsWith('n'))return s.registry.accounts[id]
 const o=s.people[Number(id.slice(1))]
 return o?.resident||crewWallet(s,o)
}
function available(o){return (o?.cash||0)-(o?.due||0)}
function credit(o,n,type){
 o.cash=(o.cash||0)+n
 o.propertyNet=(o.propertyNet||0)+n
 if(type)o[type]=(o[type]||0)+n
}
function pay(s,from,to,n,type){
 const a=holder(s,from),b=holder(s,to)
 if(!a||!b||available(a)<n)return false
 credit(a,-n);credit(b,n,type)
 return true
}
function note(reg,t,action,who,amount){
 reg.history.unshift({plot:t.plot,action,who,amount})
 reg.history.length=Math.min(12,reg.history.length)
 reg.version++
}
function change(reg,t,action,who,amount=0){
 t.rev++;t.since=reg.time
 note(reg,t,action,who,amount)
}
const cost=kind=>kind==='house'?16:24
export function register(s){
 const buildings=[...(s.work?.buildings||[]),...(s.work?.estates||[])]
 if(!buildings.some(b=>b.style)&&!s.camp?.items.some(o=>o.plot>=1001))return
 const reg=s.registry??={accounts:{town:{cash:0}},titles:{},time:0,next:5,version:0,history:[]}
 for(const p of s.players)if(p?.account)reg.accounts[p.account]??=account()
 for(const b of buildings){
  if(!b.style||reg.titles[b.plot])continue
  const {plot,kind}=b,owner=b.builder||town
  if(owner!==town)reg.accounts[owner]??=account()
  const e=s.work.economy
  const t=reg.titles[plot]={plot,kind,owner,estate:b.estate,rev:b.rev||1,since:reg.time,
   price:owner===town?cost(kind):0,rate:owner===town?3:0,rent:0,profit:0,
   // Older accumulated receipts stay in their original accounts.
   settled:kind==='house'?e?.houses[plot]?.received||0:e?.firms[plot]?.sold||0}
  note(reg,t,'Registered',owner,0)
 }
 if(s.camp?.crew)registerWorks(s,reg,note)
 return reg
}
function present(s,id,plot){
 if(plot>=6)return s.players.some(p=>p?.account===id&&p.room?.plot===plot&&!p.room.floor&&!p.room.trip&&!p.room.flight)
 const [x,z]=front(plot,s.sites)
 return s.players.some(p=>p?.account===id&&p.car<0&&p.ride<0&&s.crate.holder!==s.players.indexOf(p)&&!p.fall&&!p.air&&!p.traverse&&Math.hypot(p.x-x,p.z-z)<=2.95)
}
function employment(s,t,actor,op,value){
 const reg=s.registry,f=s.work.economy?.firms[t.plot],operator=t.lease?.tenant||t.owner
 if(!f||!actor.startsWith('p'))return 'Choose a workshop.'
 const j=f.relief,auto=!f.manualHire||operator===actor||!operator.startsWith('p')
 const done=msg=>{t.rev++;note(reg,t,msg,actor,0);return msg}
 if(op==='dine'){
  const site=s.sites?.find(o=>o.lot+6===t.plot&&o.ready)
  if(!s.lab||!site?.id.startsWith('Tavern/')||!present(s,actor,t.plot)||j?.task||j&&j.id!==actor)return 'Enter an open restaurant between shifts.'
  const response=employment(s,t,actor,j?'clockIn':'takeShift',value)
  const worker=f.relief
  if(!worker?.task||worker.id!==actor||worker.shiftPay==null)return response
  const staff=s.people.find(q=>q.resident?.moved&&q.resident.shop===t.plot&&q.leader==null&&!q.building)
  worker.task={service:kitchen(f,staff?citizen(staff.id):null),indoor:true,stage:-1,wait:0}
  return ''
 }
 if(op==='takeShift'){
  if(!present(s,actor,t.plot)||f.closed||j||!auto||value!==(f.wage??12))return 'Check the offer in the registry.'
  if(Object.values(s.work.economy.firms).some(o=>o.relief?.id===actor))return 'You already have a contract. Check the registry.'
  if(s.players.some(p=>p?.account===actor&&(p.visit||p.grip)))return 'Finish your current interaction first.'
  const contract={id:actor,salary:value}
  if(!startShift(f,contract))return 'Insufficient payroll. Check the registry.'
  f.relief=contract;contract.task=f.recipe?batchTask():t.estate?{indoor:true,stage:0,wait:0}:ticket(f)
  if(t.estate)delete s.players.find(o=>o?.account===actor).room.route
  return done('Shift started. Follow the gold marker.')
 }
 if(op==='apply'){
  if(f.closed||j)return 'Position unavailable.'
  if(Object.values(s.work.economy.firms).some(o=>o.relief?.id===actor))return 'Leave your current position or withdraw first.'
  f.relief={id:actor,offer:auto?f.wage??12:null,expires:reg.time+60}
  return done(auto?'Offer received.':'Application sent for review.')
 }
 if(!j)return 'Position unavailable.'
 if(op==='respond'||op==='reject'){
  if(actor!==operator||actor===j.id||j.salary&&!j.ask)return 'No pending application for this operator.'
  if(op==='reject'){
   if(j.salary){delete j.ask;delete j.expires}
   else delete f.relief
   return done('Request declined.')
  }
  if(value<10||value>20)return 'Offer 10 to 20 credits.'
  j.offer=value;delete j.ask;j.expires=reg.time+60
  return done('Offer sent.')
 }
 if(j.id!==actor)return 'This is another worker’s contract.'
 if(op==='leave'){
  cancelShift(f,j);delete f.relief
  return done(j.salary?'Job ended.':'Application withdrawn.')
 }
 if(j.task?.service)return 'Finish restaurant service first.'
 if(op==='finishPost'){
  const task=j.task,room=s.players.find(o=>o?.account===actor)?.room
  if(!t.estate||f.closed||!task?.indoor||task.batch||task.stage!==value||task.pending!==value||
    room?.plot!==t.plot||room.route?.length!==0||!inReach(room,f.posts[value])||
    task.motion>.85||task.motion<=0)return 'Wait for the gold star.'
  task.stars=(task.stars||0)+1
  task.motion=0
  return ''
 }
 if((op==='workHere'||op==='walkPost'||op==='task')&&t.estate&&(j.task?.batch||op==='workHere'&&j.task?.indoor)){
  const p=s.players.find(o=>o?.account===actor)
  const site=s.sites.find(o=>o.lot+6===t.plot)
  const g=(j.task.batch?f.recipe:f.posts)[j.task.stage]
  if(!g||value!==j.task.stage||j.shiftPay==null||!present(s,actor,t.plot)||p.visit||f.closed)return 'Check your shift.'
  if(j.task.pending!=null||j.task.remaining)return 'Already working.'
  if(op==='workHere'){
   if(j.task.wait>0)return 'Wait for the batch.'
   const path=inReach(p.room,g)?[]:walkPath(layout(site).interior,p.room,g)
   if(!path)return 'Route blocked. Move closer and try again.'
   p.room.route=path
   j.task.pending=value;j.task.motion=j.task.batch?.45:1.45
   return ''
  }
  if(op==='walkPost'){
   p.room.route=walkPath(layout(site).interior,p.room,g)
   return p.room.route?'Walking to '+g.key+'. Move to cancel.':'Route blocked.'
  }
  if(!inReach(p.room,g))return 'Stand at the gold post.'
  if(j.task.wait>0)return 'Wait for the batch.'
  delete p.room.route
  p.room.a=Math.atan2(g.surface.x-p.room.x,p.room.z-g.surface.z)
  if(j.task.stage===5)j.task.golden=(j.task.ovenTime||0)<2.5
  completeStep(f,j.task,site)
  t.rev++;reg.version++
  return j.task.finished?'Shift paid · '+j.shiftPay+' cr':f.recipe[j.task.stage].action
 }
 if(op==='task'){
  if(j.shiftPay==null||!present(s,actor,t.plot)||!j.task||j.task.stage>=4)return 'Start a shift at the entrance.'
  if(t.estate){
   const p=s.players.find(o=>o?.account===actor)
   const goal=f.posts[j.task.stage]
   if(!goal||value!==j.task.stage||j.task.remaining||j.task.pending!=null||p.visit||Math.hypot(p.room.x-goal.x,p.room.z-goal.z)>.82)return 'Stand at the marked work post.'
   j.task.remaining=4
   return goal.action+' · stay here for 4 seconds'
  }
  const goal=station(t.plot,j.task)
  if(!s.players.some(p=>p?.account===actor&&Math.hypot(p.x-goal.x,p.z-goal.z)<.82))return 'Move to '+goal.name+'.'
  const supply=supplyFor(s,j.task)
  if(supplyKind(j.task)){
   if(!supply||supply.worker!=='p'+s.players.findIndex(p=>p?.account===actor))return 'Check your supplies.'
   if(!supply.docked){
    if(!supply.owner)return 'Pick up your '+supply.name+' first.'
    if(value!==3||Math.hypot(supply.x-goal.x,supply.z-goal.z)>1.7)return 'Place the supply at the station.'
    dock(supply,goal);t.rev++;reg.version++
    return 'Placed '+supply.name+'.'
   }
   if(j.task.type===0&&j.task.stage===1&&!j.task.rolling){
    if(value!==3)return 'Pick up the rolling pin.'
    j.task.rolling=true;t.rev++;reg.version++
    return 'Rolling pin collected.'
   }
  }
  if(j.task.wait>0)return 'The loaf is still baking.'
  if(j.task.type===0&&j.task.stage===3&&!j.task.removed){
   if(value!==0)return 'Take the loaf out.'
   j.task.removed=true;t.rev++;reg.version++
   return 'Loaf collected.'
  }
  if(!perform(f,j.task,value))return 'Check the order and try again.'
  if(j.task.stage<4&&j.task.type===0&&j.task.stage===3)j.task.removed=false
  t.rev++;reg.version++
  return j.task.stage===4?'Order complete. Earned '+j.shiftPay+' cr.':'Step complete.'
 }
 if(f.closed)return 'Workshop closed.'
 if(op==='askPay'){
  if(j.shiftPay!=null)return 'Finish your current shift first.'
  if(value<10||value>20)return 'Request 10 to 20 credits.'
  j.ask=value;j.offer=null;j.expires=reg.time+60
  if(auto){
   const ceiling=Math.max(f.wage??12,12+Math.max(0,(f.balance||0)-(f.locked||0)))
   j.offer=Math.min(value,ceiling);delete j.ask
   return done(j.offer===value?'Request accepted. Confirm the rate.':'Counteroffer · '+j.offer+' cr per shift.')
  }
  return done('Wage request sent.')
 }
 if(op==='sign'){
  if(j.shiftPay!=null||!j.offer||value!==j.offer||j.offer===j.salary)return 'Review the current offer.'
  j.salary=j.offer;delete j.offer;delete j.expires
  return done('Agreed · '+value+' cr per shift.')
 }
 if(op==='clockIn'){
  if(s.players.some(p=>p?.account===actor&&p.grip))return 'Put down your object first.'
  if(!j.salary||j.shiftPay!=null)return 'Check your contract.'
  if(t.estate&&s.players.some(p=>p?.account===actor&&(p.visit||p.grip)))return 'Finish your current interaction first.'
  if(!present(s,actor,t.plot))return t.estate?'Enter the building to start your shift.':'Stand on foot at the workshop entrance.'
  if(!startShift(f,j))return 'Payroll is short. Wait for sales.'
  if(t.estate)delete s.players.find(o=>o?.account===actor).room.route
  j.task=f.recipe?batchTask():t.estate?{indoor:true,stage:0,wait:0}:ticket(f)
  return done(f.recipe?'Shift started. Collect flour from the bin.':t.estate?'Shift started. Use the three gold posts.':'Shift started. Complete the order below.')
 }
 return 'Unknown action.'
}
function updateShift(s,t,f,dt){
 const j=f.relief,reg=s.registry
 if(!j)return
 if(j.expires<=reg.time){
  if(!j.salary)delete f.relief
  delete j.offer;delete j.ask;delete j.expires;t.rev++;reg.version++
 }
 if(j.shiftPay==null)return
 j.task??=ticket(f)
 delete j.remaining
 if(j.task.service){
  const k=j.task.service
  if(k.mode==='abort'||!present(s,j.id,t.plot)||f.closed){
   cancelShift(f,j);delete j.task;t.rev++;note(reg,t,'Service ended',j.id,0)
   return
  }
  if(k.mode!=='won'||k.served!==k.target)return
  j.task.stage=4;j.task.stars=Math.max(1,3-k.lost-Number(k.burns>0))
  const book=f.dining??={days:0,covers:0,best:0}
  book.days++;book.covers+=k.served;book.best=Math.max(book.best,k.best)
  const sales=k.served*(f.price??f.product.price)
  f.sold+=k.served;f.till+=sales;s.work.economy.sales+=sales;s.work.economy.exports+=sales+k.tips
  reg.accounts[j.id].cash+=k.tips
  reg.accounts[j.id].tips=(reg.accounts[j.id].tips||0)+k.tips
  j.lastService={day:k.day,tips:k.tips,sales,served:k.served,best:k.best}
  note(reg,t,'Dining tips',j.id,k.tips)
 }else delete j.lastService
 if(j.task.indoor&&j.task.pending!=null){
  const p=s.players.find(o=>o?.account===j.id),room=p?.room
  const k=j.task.pending,g=(j.task.batch?f.recipe:f.posts)[k]
  if(!room?.route||room.plot!==t.plot||j.task.stage!==k||f.closed){
   delete j.task.pending
  }else if(!room.route.length){
   if(!inReach(room,g)){delete j.task.pending;p.notice='Move closer and try again.'}
   else{
    room.a=g.surface?Math.atan2(g.surface.x-room.x,room.z-g.surface.z):layout(s.sites.find(o=>o.lot+6===t.plot)).team[k].a
    if((j.task.motion-=dt)<=0){
     delete j.task.pending
     if(j.task.batch)employment(s,t,j.id,'task',k)
     else j.task.remaining=dt
    }
   }
  }
 }
 if(j.task.batch&&j.task.stage===5&&j.task.wait<=0)j.task.ovenTime=(j.task.ovenTime||0)+dt
 if(j.task.indoor&&j.task.remaining){
  const p=s.players.find(o=>o?.account===j.id),goal=f.posts[j.task.stage]
  if(p?.room?.plot!==t.plot||Math.hypot(p.room.x-goal.x,p.room.z-goal.z)>.82){
   delete j.task.remaining
   if(p)p.notice='Work paused. Return to the marked post.'
  }else if((j.task.remaining-=dt)<=0){
   delete j.task.remaining
   s.sites.find(o=>o.lot+6===t.plot).staff[j.task.stage].done++
   if(++j.task.stage===3){j.task.stage=4;p.notice='Shift paid · '+j.shiftPay+' cr'}
   t.rev++;reg.version++
  }
 }
 j.task.wait=Math.max(0,j.task.wait-dt)
 if(!present(s,j.id,t.plot)||t.estate&&f.closed){
  cancelShift(f,j);delete j.task;t.rev++
  note(reg,t,'Shift interrupted',j.id,0)
 }else if(j.task.batch?j.task.finished:j.task.stage===4){
  const pay=settleShift(s.work.economy,f,j,reg.accounts[j.id])
  j.lastPay=pay
  j.lastStars=j.task.stars||0
  j.bestStars=Math.max(j.bestStars||0,j.lastStars)
  if(j.task.batch){
   j.lastBatch={pay,golden:!!j.task.golden}
   if(j.task.golden)j.golden=(j.golden||0)+1
   const worker=s.players.find(o=>o?.account===j.id)
   worker.firstLoaf=true
   worker.notice='Shift paid · '+pay+' cr'
  }
  const member=s.players.find(o=>o?.account===j.id)
  if(member?.career&&pay>0)paidShift(member,t.estate||f.product?.name||products[f.type]?.name||'Workshop',j.task.golden||j.lastStars===3)
  if(member?.profession&&pay>0)completeWork(s,member,t.plot,j.task.golden||j.lastStars===3)
  delete j.task;j.completed=(j.completed||0)+1;t.rev++
  note(reg,t,'Shift paid',j.id,pay)
 }
}
export function transact(s,actor,request){
 const reg=s.registry,{plot,rev,op,value}=request
 const t=Number.isInteger(plot)&&reg?.titles[plot]
 if(!t||t.rev!==rev)return 'Property changed. Review the current listing.'
 if(!Number.isSafeInteger(value)||value<0||value>1000000)return 'Invalid amount.'
 if(!holder(s,actor)||actor===town)return 'Account unavailable.'
 if(t.industry&&!['buy','rent','withdraw','list','offer','notice','give'].includes(op))
  return manageWorks(s,t,actor,request,holder,note)
 if(op==='toCounter'){
  const f=s.work.economy?.firms[plot],p=s.players.find(o=>o?.account===actor)
  if(!f?.recipe||!present(s,actor,plot)||f.closed)return 'Enter the bakery first.'
  const site=s.sites.find(o=>o.lot+6===plot)
  p.room.route=walkPath(layout(site).interior,p.room,f.recipe.at(-1))
  return p.room.route?'Walking to the counter.':'Route blocked.'
 }
 if(op==='purchase'){
  const e=s.work.economy,f=e?.firms[plot],wallet=holder(s,actor)
  if(!t.estate||!f||!present(s,actor,plot)||value!==(f.price??f.product.price))return 'Enter this business and check the price.'
  if(f.recipe&&!inReach(s.players.find(o=>o?.account===actor).room,f.recipe.at(-1)))return 'Walk to the sales counter first.'
  if(!sell(e,f,wallet))return 'Closed, out of stock or insufficient credits.'
  wallet.items??={}
  const item=f.product.item
  wallet.items[item]=(wallet.items[item]||0)+1
  note(reg,t,'Purchased '+item,actor,value)
  return 'Purchased '+item+' · '+wallet.items[item]+' held.'
 }
 if(['dine','finishPost','takeShift','workHere','walkPost','task','apply','leave','respond','reject','askPay','sign','clockIn'].includes(op)){
  const result=employment(s,t,actor,op,value)
  syncSupplies(s)
  return result
 }
 if(['salary','wage','open','close','price','order','stockMode','hireMode','hire','release'].includes(op)){
  if(actor!==(t.lease?.tenant||t.owner))return 'Only the operator can manage this business.'
  const e=s.work.economy,f=e?.firms[plot]
  if(!f)return 'Choose a completed workshop.'
  const staff=s.people.filter(p=>p.resident?.shop===plot)
  const r=s.people[value]?.resident
  let action
  switch(op){
   case 'wage':
    if(value<10||value>20)return 'Starting pay must be 10 to 20 credits.'
    f.wage=value;action='New hires earn '+value+' per shift';break
   case 'salary':{
    const employee=staff.find(p=>p.id===request.worker)
    if(!employee||value<1||value>20)return 'Select an employee and offer 1 to 20 credits.'
    const worker=employee.resident,name=citizen(employee.id)
    const minimum=worker.counterPay??Math.min(12,10+Math.floor(worker.shifts/3))
    if(value<minimum){
     worker.counterPay=minimum;worker.payFloor=minimum;action=name+' counters at '+minimum+' per shift'
    }else{
     worker.salary=value;delete worker.counterPay
     delete worker.raise;worker.nextReview=worker.shifts+3
     if(worker.application?.rate<=value)delete worker.application
     action=name+' accepts '+value+' from next shift'
    }
    break
   }
   case 'open':
    if(t.estate&&value!==f.type)return 'The blueprint determines this business.'
    if(value!==f.type&&(f.relief?.task||staff.some(p=>p.resident.task)))return 'Finish active orders before changing business.'
    if(!products[value])return 'Choose a business.'
    delete f.price
    f.type=value;f.closed=false;action='Opened '+(f.product??products[value]).name
    break
   case 'close':
    f.closed=true;action='Closed';break
   case 'price':
    if(value<3||value>20)return 'Set a price from 3 to 20.'
    f.price=value;action='Price '+value;break
   case 'order':{
    if(f.stock>12)return 'Stock limit is 16.'
    const wallet=holder(s,actor),reserve=Math.min(f.till,8),charge=8-reserve
    if(available(wallet)<charge)return 'Insufficient available credits.'
    credit(wallet,-charge);f.till-=reserve;f.stock+=4;f.spent+=8;e.imports+=8
    action='Ordered 4 · wallet debit '+charge;break
   }
   case 'stockMode':
    f.manualStock=!f.manualStock
    if(!f.manualStock&&!f.stock&&f.till>=8){
     f.stock+=4;f.till-=8;f.spent+=8;e.imports+=8
    }
    action=f.manualStock?'Manual stock':'Auto stock';break
   case 'hireMode':
    f.manualHire=!f.manualHire;action=f.manualHire?'Manual hiring':'Auto hiring';break
   case 'hire':{
    if(!hireWorker(s,s.people[value],plot))return 'No vacancy or worker unavailable.'
    action='Hired '+citizen(value);break
   }
   case 'release':
    if(!r||r.shop!==plot||r.phase!=='home')return 'Wait until this employee returns home.'
    delete r.raise;delete r.application;delete r.salary;delete r.counterPay;delete r.shop;delete r.path;delete r.slot;f.manualHire=true
    action='Released '+citizen(value);break
  }
  t.rev++;note(reg,t,action,actor,0)
  return action+'.'
 }
 if(t.lease){
  if(op!=='notice'||![t.owner,t.lease.tenant].includes(actor)||t.lease.ending)return 'The lease locks this title.'
  t.lease.ending=true;change(reg,t,'Notice',actor)
  return 'Lease ends after the paid term.'
 }
 if(op==='buy'||op==='rent'){
  if(actor===t.owner||!value||value!==(op==='buy'?t.price:t.rate))return 'Listing or price changed.'
  if(op==='rent'&&Object.values(reg.titles).some(o=>o.kind===t.kind&&o.lease?.tenant===actor))return 'Already leasing this property type.'
  if(!pay(s,actor,t.owner,value,op==='rent'?'lease':null))return 'Insufficient available credits.'
  if(op==='buy')t.owner=actor
  else t.lease={tenant:actor,rate:value,due:reg.time+term,paid:1,ending:false}
  t.price=t.rate=0
  change(reg,t,op==='buy'?'Bought':'Leased',actor,value)
  return op==='buy'?'Purchase complete.':'Lease signed. First term paid.'
 }
 if(t.owner!==actor)return 'Only the owner can do that.'
 if(op==='withdraw'&&(t.price||t.rate)){
  t.price=t.rate=0;change(reg,t,'Withdrawn',actor)
  return 'Listing withdrawn.'
 }
 if(t.price||t.rate)return 'Withdraw the current listing first.'
 if(op==='give'){
  const buyer=value>=100000?npc(value-100000):'p'+value
  const valid=value>=100000?!!s.people[value-100000]?.resident||!!(t.industry&&crewWallet(s,s.people[value-100000])):s.players.some(p=>p?.account===buyer)
  if(!valid||buyer===actor)return 'Select a different connected builder or resident.'
  t.owner=buyer;change(reg,t,'Gift to '+label(buyer),actor)
  return 'Title transferred.'
 }
 if(!value||!['list','offer'].includes(op))return 'Choose a positive whole-credit price.'
 if(op==='list')t.price=value
 else t.rate=value
 change(reg,t,op==='list'?'For sale':'For lease',actor,value)
 return op==='list'?'Listed for sale.':'Offered for lease.'
}
function citizens(s,reg){
 for(const t of Object.values(reg.titles)){
  const manager=t.lease?.tenant||t.owner,f=s.work.economy?.firms[t.plot]
  if(t.industry){tradeInvestors(s,reg,t,f,transact);continue}
  if(f&&manager.startsWith('n')&&(reg.time>=(f.review||0)||s.people.some(p=>p.resident?.shop===t.plot&&p.resident.application&&p.resident.raise))){
   f.review=reg.time+15
   const manage=(op,value=0)=>transact(s,manager,{...t,op,value})
   if(f.closed)manage('open',f.type)
   if(!f.stock)manage('order')
   const rate=f.sold>0&&f.sold!==f.lastSold?12:11
   if(f.wage!==rate)manage('wage',rate)
   for(const p of s.people){
    const r=p.resident
    if(r?.shop!==t.plot)continue
    const committed=s.people.reduce((n,q)=>q!==p&&q.resident?.shop===t.plot?n+Math.max(0,(q.resident.salary??12)-12,(q.resident.shiftPay??12)-12):n,0)
    const affordable=(f.balance||0)>=committed+Math.max(0,(r.raise||0)-12)
    const offer=r.counterPay??(r.raise&&affordable?r.raise:Math.max(rate,r.payFloor||0))
    if(r.raise&&!affordable||!r.raise&&r.salary>12&&f.sold!==f.lastSold)continue
    if(r.counterPay||(r.salary??12)!==offer)
     transact(s,manager,{...t,op:'salary',worker:p.id,value:offer})
   }
   if(f.manualHire)manage('hireMode')
   const price=(f.product??products[f.type]).price+(f.stock<=1?1:f.sold===f.lastSold?-1:0)
   if(price!==(f.price??(f.product??products[f.type]).price))manage('price',price)
   f.lastSold=f.sold
  }
  if(t.lease)continue
  const age=reg.time-t.since
  if(t.owner.startsWith('n')&&age>=60){
   const op=t.rate||t.price?'withdraw':t.lastOffer==='offer'?'list':'offer'
   const value=op==='withdraw'?0:op==='list'?cost(t.kind):3
   transact(s,t.owner,{...t,op,value})
   if(op!=='withdraw')t.lastOffer=op
   continue
  }
  if(age<30||!(t.price||t.rate))continue
  const amount=t.price||t.rate
  if(amount>(t.price?cost(t.kind):4))continue
  for(const p of s.people){
   const r=p.resident,id=npc(p.id)
   if(!r?.moved||t.owner===id)continue
   const bid=t.price&&available(r)>=t.price+4?t.price:t.rate
   if(!bid||available(r)-(s.privateCars&&r.schedule?.target?r.schedule.price:0)<bid+4)continue
   if((t.kind==='house'?r.home:r.shop)!==t.plot)continue
   if(Object.values(reg.titles).some(o=>o.owner===id||o.lease?.tenant===id))continue
   transact(s,id,{...t,op:bid===t.price?'buy':'rent',value:bid})
   break
  }
 }
}
export function registryStep(s,dt){
 const reg=register(s)
 if(!reg)return
 reg.time+=dt
 for(const t of Object.values(reg.titles)){
  const l=t.lease
  if(l&&reg.time>=l.due){
   if(!l.ending&&l.paid<3&&pay(s,l.tenant,t.owner,l.rate,'lease')){
    l.paid++;l.due+=term;change(reg,t,'Renewed',l.tenant,l.rate)
   }else{
    delete t.lease;change(reg,t,'Lease ended',l.tenant)
   }
  }
  const e=s.work.economy,house=t.kind==='house'
  const source=house?e?.houses[t.plot]:e?.firms[t.plot]
  if(!source)continue
  if(t.industry){settleWorks(s,t,source,holder,note);continue}
  const count=house?source.received:source.sold
  if(!house){
   if(source.served&&(source.served.left-=dt)<=0)delete source.served
   updateShift(s,t,source,dt)
   const margin=(count-t.settled)*((source.price??(source.product??products[source.type]).price)-2)
   if(margin>0){
    source.till-=margin;source.balance=(source.balance||0)+margin;t.settled=count
   }
   if(!source.balance)continue
   const staff=s.people.filter(p=>p.resident?.shop===t.plot)
   const npcManaged=(t.lease?.tenant||t.owner).startsWith('n')
   const target=staff.reduce((sum,{resident:r})=>sum+Math.max(0,(r.salary??12)-12,(r.shiftPay??12)-12,npcManaged?(r.raise||0)-12:0),0)
   const hiring=source.closed?0:(2-staff.length)*Math.max(0,(source.wage??12)-12)
   const payout=source.balance-Math.max(target+hiring+Math.max(0,(source.relief?.salary||0)-12,(source.relief?.shiftPay||0)-12),source.locked||0)
   if(payout<=0)continue
   source.balance-=payout;source.distributed=(source.distributed||0)+payout
   const recipient=t.lease?.tenant||t.owner
   credit(holder(s,recipient),payout,'profit');t.profit+=payout
   note(reg,t,'Profit',recipient,payout)
   continue
  }
  if(count<=t.settled)continue
  const recipient=t.lease?.tenant||t.owner,amount=count-t.settled
  credit(holder(s,recipient),amount,'rent')
  t.settled=count;t.rent+=amount
  note(reg,t,'Rent',recipient,amount)
 }
 syncSupplies(s)
 if(reg.time>=reg.next){reg.next=reg.time+5;citizens(s,reg)}
}
export function propertyView(s,i){
 const reg=s.registry,me=s.players[i].account
 if(!reg)return
 const crew=s.camp?.crew?workers(s).map(o=>{
  const m=crewWallet(s,o)
  return {id:o.id,earned:m.earned||0,cash:m.cash||0,available:!m.away&&!m.trade&&!m.contract&&!o.building&&o.leader==null}
 }):[]
 return {me,crew,materials:s.camp?.pack,builders:s.players.filter(Boolean).map(p=>p.account),wallet:reg.accounts[me],version:reg.version,now:Math.floor(reg.time),
  titles:Object.values(reg.titles),history:reg.history}
}
