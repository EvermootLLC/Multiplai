import {industries,tradeKinds,tradeSite,firmFor} from './industry.js?v=trade1'
import {sum,capacity} from './camp.js?v=trade1'

// One plot per outdoor site, outside both village and free-build lot ranges.
export const priceBook={wood:2,stone:3,iron:5,planks:3,scrap:5}
const unitCost={wood:1,iron:2}
const float=12
export const operator=t=>t.lease?.tenant||t.owner
export const workers=s=>s.people.filter(o=>!o.resident&&s.camp?.crew?.members[o.name])
export const crewWallet=(s,o)=>o&&s.camp?.crew?.members[o.name]
export function registerWorks(s,reg,note){
 const e=s.work?.economy,c=s.camp
 if(!e||!c?.crew)return
 for(const site of c.items){
  if(!tradeSite(site))continue
  const kind=site.kind,plot=1001+tradeKinds.indexOf(kind)
  site.plot=plot
  if(reg.titles[plot])continue
  // A single public works budget per world. Seed working cash is a
  // transfer from that account, never sales income or owner profit.
  const town=reg.accounts.town
  if(e.worksGrant==null){
   e.worksGrant=640;town.cash+=e.worksGrant
  }
  const spec=industries[kind],keys=spec.raw||[spec.product]
  const t=reg.titles[plot]={plot,owner:'town',kind:'industry',industry:kind,estate:spec.name,rev:1,since:reg.time,
   price:24,rate:3,rent:0,profit:0,settled:0}
  const seed=Math.min(town.cash,float)
  town.cash-=seed
  e.firms[plot]={industry:kind,product:{name:spec.name,item:keys.join(' / '),price:priceBook[keys[0]]},
   inventory:Object.fromEntries(keys.map(k=>[k,0])),prices:Object.fromEntries(keys.map(k=>[k,priceBook[k]])),
   stock:0,sold:0,till:seed,seed,orders:0,payroll:0,locked:0,wage:3,spent:0,revenue:0,distributed:0,
   closed:false,manualHire:false,manualStock:false,employee:null}
  note(reg,t,'Registered',t.owner,0)
 }
}
const fee=k=>industries[k].feed?unitCost[industries[k].feed]*industries[k].units:0
export function startLoad(s,m,k){
 const f=firmFor(s,k)
 if(!f||f.closed||m.contract||f.till-f.locked<f.wage+fee(k))return false
 m.contract={kind:k,pay:f.wage,inputs:fee(k)}
 f.locked+=f.wage+fee(k)
 return true
}
export function cancelLoad(s,m){
 if(!m.contract||m.cargo)return
 const {kind,pay,inputs}=m.contract
 firmFor(s,kind).locked-=pay+inputs
 delete m.contract
}
export function payInputs(s,m){
 const {kind,inputs}=m.contract,f=firmFor(s,kind)
 f.till-=inputs;f.spent+=inputs;f.locked-=inputs
 s.registry.accounts.town.cash+=inputs;m.contract.inputs=0
}
// An interrupted delivery keeps the original pay and material claim on
// the carrier, including through a save, a new hire or a change of owner.
export function finishLoad(s,o,m){
 const {kind,pay}=m.contract,e=s.work.economy,f=firmFor(s,kind)
 for(const [k,n] of Object.entries(m.cargo)){
  f.inventory[k]+=n;f.stock+=n
 }
 f.locked-=pay;f.till-=pay;f.payroll+=pay;f.orders++
 e.wages+=pay
 m.cash=(m.cash||0)+pay;m.earned=(m.earned||0)+pay
 e.log.unshift({id:o.id,kind:'wage',amount:pay,plot:1001+tradeKinds.indexOf(kind)})
 e.log.length=Math.min(8,e.log.length)
 delete m.contract;delete m.cargo
 s.registry.version++;s.camp.rev++
 return 'delivered to '+industries[kind].name.toLowerCase()+' · earned '+pay+' cr'
}
function sellLot(e,f,k,n,price,buyer){
 const cost=n*price
 if(!n||f.closed||n>f.inventory[k]||buyer&&(buyer.cash||0)-(buyer.due||0)<cost)return false
 if(buyer)buyer.cash-=cost
 else{
  e.exports+=cost
  f.exported??={};f.exported[k]=(f.exported[k]||0)+n
 }
 f.inventory[k]-=n;f.stock-=n;f.sold+=n;f.till+=cost;f.revenue+=cost;e.sales+=cost
 return true
}
// Only completed, delivered goods can enter the public stockpile. Keep
// any surplus on the firm's books for retail or a wholesale sale.
export function supplyTown(s,targets,pile){
 if(!pile)return
 const c=s.camp.crew,e=s.work?.economy,town=s.registry?.accounts.town
 if(!town||!e)return
 let room=pile.capacity-sum(c.stock)
 for(const site of s.camp.items){
  if(!tradeSite(site))continue
  const kind=site.kind,f=firmFor(s,kind)
  if(!f||f.closed)continue
  for(const [k,stock] of Object.entries(f.inventory)){
   const price=f.prices[k],need=Math.max(0,targets[k]-c.stock[k])
   const n=Math.min(stock,room,need,Math.floor(town.cash/price))
   if(price<=priceBook[k]+1&&n>0&&sellLot(e,f,k,n,price,town)){
    c.stock[k]+=n;room-=n;s.camp.rev++;s.registry.version++
   }
  }
  site.stopped=f.till-f.locked<f.wage+fee(kind)&&!f.locked?'Fund payroll':
   Object.entries(f.prices).some(([k,v])=>v>priceBook[k]+1)?'Price above town bid':
   Math.min(...Object.values(f.prices))>town.cash?'Town budget low':null
 }
}
export function settleWorks(s,t,f,holder,note){
 const reg=s.registry
 if(f.nextSettlement>reg.time)return
 f.nextSettlement=reg.time+1
 // Keep enough cash for open contracts and the next load. Deposits and
 // initial funding never count towards earnings.
 const earnings=f.revenue-f.spent-f.payroll-f.distributed-f.locked
 const payout=Math.min(earnings,f.till-Math.max(float,f.locked))
 const id=operator(t),wallet=holder(s,id)
 if(payout>0&&wallet){
  f.till-=payout;f.distributed+=payout;t.profit+=payout
  wallet.cash=(wallet.cash||0)+payout;wallet.profit=(wallet.profit||0)+payout
  wallet.propertyNet=(wallet.propertyNet||0)+payout
  note(reg,t,'Profit',id,payout)
 }
}
export function manageWorks(s,t,actor,req,holder,note){
 const {op,value,worker}=req,reg=s.registry,e=s.work.economy,f=e.firms[t.plot]
 const kind=t.industry,spec=industries[kind],site=s.camp.items.find(q=>q.plot===t.plot)
 const wallet=holder(s,actor),c=s.camp.crew
 const keys=Object.keys(f.inventory),key=Number.isInteger(worker)?keys[worker]:null
 const finish=(msg,n=0)=>{
  t.rev++;note(reg,t,msg,actor,n)
  c.next=s.streetTick+1;s.camp.rev++
  return msg+'.'
 }
 if(op==='material'){
  if(!actor.startsWith('p')||!key||value!==f.prices[key])return 'Check the current unit price.'
  if(sum(s.camp.pack)>=capacity)return 'Pack full. Store supplies first.'
  if(!sellLot(e,f,key,1,value,wallet))return 'Closed, out of stock or insufficient credits.'
  s.camp.pack[key]=(s.camp.pack[key]||0)+1
  return finish('Bought 1 '+key,value)
 }
 if(actor!==operator(t))return 'Only the operator can manage this business.'
 if(op==='price'){
  if(!key||value<1||value>12)return 'Set a unit price from 1 to 12.'
  f.prices[key]=value
  return finish(key+' price set to '+value+' cr')
 }
 // Operators can also sell a personally gathered unit through this
 // business. The unit leaves the player's pack and proceeds go to the till.
 if(op==='packSale'){
  const pack=s.camp.pack
  if(!actor.startsWith('p')||!key||f.closed||value!==priceBook[key]||!(pack[key]>0))return 'Check your pack and the current offer.'
  pack[key]--;f.inventory[key]++;f.stock++
  sellLot(e,f,key,1,value,null)
  return finish('Sold 1 '+key+' from pack for '+value+' cr',value)
 }
 if(op==='export'){
  if(!key||value!==f.inventory[key]||!value||f.closed)return 'Check the available stock.'
  const price=priceBook[key]
  if(!sellLot(e,f,key,value,price,null))return 'Unable to sell that lot.'
  return finish('Sold '+value+' '+key+' for '+value*price+' cr',value*price)
 }
 if(op==='fund'){
  if(value<1||value>100||wallet.cash-(wallet.due||0)<value)return 'Choose 1 to 100 available credits.'
  wallet.cash-=value;f.till+=value;f.funded=(f.funded||0)+value
  return finish('Added working cash',value)
 }
 if(op==='wage'){
  if(value<1||value>8)return 'Offer 1 to 8 credits per load.'
  f.wage=value
  return finish('Pay set to '+value+' cr per new load')
 }
 if(op==='close'||op==='open'){
  f.closed=op==='close'
  return finish(f.closed?'Closed':'Reopened')
 }
 if(op==='hireMode'){
  f.manualHire=!f.manualHire
  return finish(f.manualHire?'Manual hiring':'Auto hiring')
 }
 if(op==='release'){
  if(value!==f.employee)return 'The employee changed. Review the crew.'
  const o=s.people[value],m=crewWallet(s,o)
  if(m?.trade===kind)delete m.trade
  delete site.worker;f.employee=null;f.manualHire=true
  return finish('Released '+o.name)
 }
 if(op==='hire'){
  const o=s.people[value],m=crewWallet(s,o)
  if(f.closed||f.employee!=null||!m||o.resident||m.away||m.trade||m.contract||o.building||o.leader!=null||o.fall||
    tradeKinds.some(k=>firmFor(s,k)?.employee===value))return 'No vacancy or worker unavailable.'
  f.employee=o.id;f.manualHire=true
  return finish('Hired '+o.name+' as '+spec.role)
 }
 return 'Choose a production business action.'
}

// The same revision-checked actions serve resident owners and the player.
// Existing production workers get first refusal on affordable listings.
export function tradeInvestors(s,reg,t,f,transact){
 const id=operator(t),age=reg.time-t.since
 const act=(actor,op,value=0,worker)=>transact(s,actor,{plot:t.plot,rev:t.rev,op,value,worker})
 if(id.startsWith('n')&&reg.time>=(f.review||0)){
  f.review=reg.time+20
  if(f.closed)act(id,'open')
  if(f.manualHire&&f.employee==null)act(id,'hireMode')
  for(const [i,k] of Object.keys(f.inventory).entries()){
   const price=priceBook[k]+(f.stock>4?-1:0)
   if(f.prices[k]!==price)act(id,'price',price,i)
   if(f.inventory[k]&&(f.till-f.locked<f.wage+fee(t.industry)||f.inventory[k]>=4))act(id,'export',f.inventory[k],i)
  }
  const pay=f.till>=float&&f.sold>f.orders*2?4:3
  if(f.wage!==pay)act(id,'wage',pay)
  const owner=s.people[+id.slice(1)],wallet=owner?.resident||crewWallet(s,owner)
  if(f.till-f.locked<pay+fee(t.industry)&&wallet?.cash>16)act(id,'fund',6)
 }
 if(t.lease)return
 if(t.owner.startsWith('n')&&age>=120){
  act(t.owner,t.price?'withdraw':'list',t.price?0:24)
  return
 }
 if(age<(t.owner==='town'?100:30)||!(t.price||t.rate))return
 const bid=t.price||t.rate
 if(bid>(t.price?24:4))return
 const pool=[...workers(s),...s.people.filter(p=>p.resident?.moved)]
 pool.sort((a,b)=>Number(b.id===f.employee)-Number(a.id===f.employee))
 for(const p of pool){
  const a=p.resident||crewWallet(s,p),buyer='n'+p.id
  const savings=p.resident?.schedule?.target?p.resident.schedule.price||0:0
  if(buyer===t.owner||(a.cash||0)-(a.due||0)-savings<bid+4)continue
  if(Object.values(reg.titles).some(other=>other.industry&&(other.owner===buyer||other.lease?.tenant===buyer)))continue
  act(buyer,t.price?'buy':'rent',bid)
  if(operator(t)===buyer)break
 }
}
