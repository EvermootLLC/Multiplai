import {products} from './village-economy.js?v=deeds1'

// Browser equivalent of the town registry's revision-checked deeds and
// prepaid rental terms. Plot numbers are stable within a Little Quay save.
export const term=60, startingCash=60
const town='town'
const npc=id=>'n'+id
const account=()=>({cash:startingCash,rent:0,profit:0,lease:0})
export const label=id=>id===town?'Town':id?.startsWith('n')?'Walker '+(Number(id.slice(1))+1):'Builder '+id?.slice(1)
function holder(s,id){
 return id.startsWith('n')?s.people[Number(id.slice(1))]?.resident:s.registry.accounts[id]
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
 const buildings=s.work?.buildings
 if(!buildings?.some(b=>b.style))return
 const reg=s.registry??={accounts:{town:{cash:0}},titles:{},time:0,next:5,version:0,history:[]}
 for(const p of s.players)if(p?.account)reg.accounts[p.account]??=account()
 for(const b of buildings){
  if(!b.style||reg.titles[b.plot])continue
  const {plot,kind}=b,owner=b.builder||town
  if(owner!==town)reg.accounts[owner]??=account()
  const e=s.work.economy
  const t=reg.titles[plot]={plot,kind,owner,rev:1,since:reg.time,
   price:owner===town?cost(kind):0,rate:owner===town?3:0,rent:0,profit:0,
   // Older accumulated receipts stay in their original accounts.
   settled:kind==='house'?e?.houses[plot]?.received||0:e?.firms[plot]?.sold||0}
  note(reg,t,'Registered',owner,0)
 }
 return reg
}
export function transact(s,actor,request){
 const reg=s.registry,{plot,rev,op,value}=request
 const t=Number.isInteger(plot)&&reg?.titles[plot]
 if(!t||t.rev!==rev)return 'Property changed. Review the current listing.'
 if(!Number.isSafeInteger(value)||value<0||value>1000000)return 'Invalid amount.'
 if(!holder(s,actor)||actor===town)return 'Account unavailable.'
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
  const valid=value>=100000?!!s.people[value-100000]?.resident:s.players.some(p=>p?.account===buyer)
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
   if(!bid||available(r)<bid+4)continue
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
  const count=house?source.received:source.sold
  if(count<=t.settled)continue
  const type=house?'rent':'profit',recipient=t.lease?.tenant||t.owner
  // Keep two credits from each sale for the existing four-unit restock.
  const amount=(count-t.settled)*(house?1:products[source.type].price-2)
  if(!house){source.till-=amount;source.distributed=(source.distributed||0)+amount}
  credit(holder(s,recipient),amount,type)
  t.settled=count;t[type]+=amount
  note(reg,t,house?'Rent':'Profit',recipient,amount)
 }
 if(reg.time>=reg.next){reg.next=reg.time+5;citizens(s,reg)}
}
export function propertyView(s,i){
 const reg=s.registry,me=s.players[i].account
 if(!reg)return
 return {me,builders:s.players.filter(Boolean).map(p=>p.account),wallet:reg.accounts[me],version:reg.version,now:Math.floor(reg.time),
  titles:Object.values(reg.titles),history:reg.history}
}
