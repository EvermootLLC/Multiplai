import {industries,firmFor} from './industry.js?v=freight1'
import {priceBook} from './industry-market.js?v=freight1'

const supply={mill:'lumber',smith:'mine'}
const wholesale={wood:1,iron:2}
const processor={lumber:'mill',mine:'smith'}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const site=(s,k)=>s.camp.items.find(o=>o.communal&&o.kind===k)
function clearOrder(s,m){
 const order=m.ship,b=firmFor(s,order.to)
 if(b?.inbound?.id===order.id){
  b.locked-=order.cost
  delete b.inbound
 }
 delete m.ship
}
export function planFreight(s,posts,demand,active){
 const c=s.camp.crew
 for(const to of Object.keys(supply)){
  const b=firmFor(s,to)
  if(!b)continue
  b.inputs??=0
  delete b.request
  const from=supply[to],f=firmFor(s,from),{feed,units,product}=industries[to]
  const incoming=b.inbound
  if(incoming){
   const m=c.members[incoming.by]
   if(m?.ship?.id===incoming.id&&(b.closed||incoming.from!=='town'&&f?.closed||
      s.streetTick-incoming.tick>3600&&(m.blocked||m.away)))clearOrder(s,m)
   if(b.inbound)continue
  }
  if(!active||b.closed||!posts[to]?.worker||b.inputs>=units||!demand[product]){
   delete b.waiting
   continue
  }
  b.waiting??=s.streetTick
  // Reserve enough for the processor's next wage. Prefer local producers
  // over emergency town supplies while the assigned worker is gathering.
  const budget=b.till-b.locked-b.wage
  const price=f?.prices[feed]
  const direct=f&&!f.closed&&posts[from]?.worker&&price<=priceBook[feed]+1&&budget>=units*price
  if(direct){
   b.request={from,feed,price,qty:Math.min(units*2,Math.floor(budget/price))}
   const worker=c.members[posts[from].worker]
   if(!worker?.cargo?.[feed]&&!worker?.task?.goods?.[feed])demand[feed]=Math.max(demand[feed],units)
  }
  if((!direct||s.streetTick-b.waiting>=1500)&&budget>=wholesale[feed]*units){
   if(c.stock[feed]>=units)b.request={from:'town',feed,price:wholesale[feed],qty:units}
   // A prioritized workshop may be built before the mine. Keep the
   // ordinary gathering jobs available until its supplier is staffed.
   else if(!posts[from]?.worker)demand[feed]=Math.max(demand[feed],units-c.stock[feed])
  }
 }
}
export function freightOptions(s,m,posts,pile,offer){
 if(m.ship){
  const {to,qty,feed}=m.ship,q=posts[to]
  if(q){
   offer('deliver'+to,155,'Deliver to '+industries[to].name,'Carrying '+qty+' '+feed,q,22,{item:q.id,bay:true,deliver:to})
   return true
  }
 }
 if(m.cargo){
  const from=m.contract?.kind,to=processor[from],order=to&&firmFor(s,to)?.request
  if(!m.dispatched&&order&&order.from===from&&m.cargo[order.feed]>=industries[to].units&&posts[from]){
   offer('collect'+to,152,'Load for '+industries[to].name,'Collect at '+industries[from].name,posts[from],18,{item:posts[from].id,bay:true,collect:to,from})
   return true
  }
  return false
 }
 if(pile)for(const to of Object.keys(supply)){
  const r=firmFor(s,to)?.request
  if(r?.from==='town')offer('collect'+to,97,'Supply '+industries[to].name,'Collect '+r.feed+' at stockpile',pile,20,{item:pile.id,collect:to,from:'town'})
 }
 return false
}
export function collect(s,o,m,t,item){
 const c=s.camp.crew,to=t.collect,b=firmFor(s,to),r=b?.request,from=t.from
 const town=from==='town',seller=town?null:firmFor(s,from)
 if(!item||gap(o,item)>3||!r||r.from!==from||b.closed||b.inbound||m.ship||
    (town?m.cargo||item.kind!=='stockpile':!seller||seller.closed||item.kind!==from||m.contract?.kind!==from||seller.prices[r.feed]!==r.price))return
 const {price,feed}=r,qty=Math.min(r.qty,(town?c.stock:m.cargo)?.[feed]||0),cost=price*qty
 if(qty<industries[to].units||b.till-b.locked<cost+b.wage)return
 if(town){c.stock[feed]-=qty;m.cargo={[feed]:qty}}
 const order={id:s.streetTick+'-'+to,tick:s.streetTick,by:o.name,from,to,price,feed,qty,cost}
 b.locked+=cost;b.inbound=order;m.ship=order;m.dispatched=true
 delete b.request
 s.camp.rev++;s.registry.version++
 return 'loaded '+qty+' '+feed+' for '+industries[to].name
}
// The carrier holds the only material balance until the handoff. The ID
// survives JSON saves where the buyer and carrier have separate objects.
export function deliver(s,o,m,item){
 const order=m.ship
 if(!order)return
 const {from,to,qty,feed,cost,id}=order,b=firmFor(s,to),f=from==='town'?null:firmFor(s,from)
 if(item!==site(s,to)||!item||gap(o,item)>3||b?.inbound?.id!==id||!(m.cargo?.[feed]>=qty))return
 if(b.closed||f?.closed){clearOrder(s,m);return 'returning undelivered '+feed}
 clearOrder(s,m)
 b.till-=cost;b.spent+=cost;b.inputs+=qty;b.bought=(b.bought||0)+qty
 delete b.waiting
 if(f){
  f.till+=cost;f.revenue+=cost;f.sold+=qty;f.wholesale=(f.wholesale||0)+qty
  s.work.economy.sales+=cost
 }else s.registry.accounts.town.cash+=cost
 m.cargo[feed]-=qty
 if(!m.cargo[feed])delete m.cargo[feed]
 const log=s.camp.crew.deliveries??=[]
 log.unshift({...order,arrived:s.streetTick});if(log.length>8)log.pop()
 s.camp.rev++;s.registry.version++
 return 'delivered '+qty+' '+feed+' to '+industries[to].name+' · '+cost+' cr'
}
