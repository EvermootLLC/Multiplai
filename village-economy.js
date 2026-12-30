import {front} from './plots.js?v=ward2'

export const wage=12,rent=4
export const products=[
 {name:'Bakery',item:'bread',price:5,color:0xc95533},
 {name:'Greengrocer',item:'fruit',price:6,color:0x287b59},
 {name:'Café',item:'lunch',price:7,color:0x35649a}
]
export function counter(plot,store){
 if(store?.door?.nx!=null){
  const {x,z,nx,nz}=store.door
  return {x:x+nx*1.3,z:z+nz*1.3}
 }
 const [x,z]=front(plot)
 return {x:x+.53,z:z-.4}
}
// All money is integer credits. Only outside orders and wholesale deliveries
// cross the village boundary. Opening inventory is supplied with the stall.
export function openMarket(w){
 const e=w.economy??={firms:{},houses:{},exports:0,wages:0,rent:0,sales:0,imports:0,log:[]}
 let index=0
 for(const b of [...w.buildings,...(w.estates||[])]){
  if(!b.style)continue
  if(b.kind==='house')e.houses[b.plot]??={received:0}
  if(b.kind==='workshop'){
   e.firms[b.plot]??={type:b.type??index%products.length,...(b.product?{product:b.product}:{}),payroll:0,orders:0,stock:4,till:0,sold:0,spent:0}
   index++
  }
 }
 return e
}
function post(e,p,kind,amount,plot){
 e.log.unshift({id:p.id,kind,amount,plot})
 e.log.length=Math.min(e.log.length,8)
}
// The export contract pays the firm on delivery. Reserve any difference
// before dispatch so another employee cannot spend the same revenue.
export function startShift(f,r){
 if(r.shiftPay!=null)return true
 const rate=r.salary??wage,extra=Math.max(0,rate-wage)
 if((f.balance||0)-(f.locked||0)<extra)return false
 f.locked=(f.locked||0)+extra;r.shiftPay=rate
 return true
}
export function cancelShift(f,r){
 if(r.shiftPay==null)return
 f.locked-=Math.max(0,r.shiftPay-wage)
 delete r.shiftPay
}
export function payday(w,p){
 const e=openMarket(w),r=p.resident,firm=e.firms[r.shop]
 if(!firm||r.paidShift===r.shifts)return false
 r.paidShift=r.shifts
 const pay=settleShift(e,firm,r)
 if(r.home!==8)r.due=(r.due||0)+rent
 post(e,p,'wage',pay,r.shop)
 return true
}
export function settleShift(e,firm,r,wallet=r){
 const pay=r.shiftPay??wage
 cancelShift(firm,r)
 firm.orders++;e.exports+=wage
 firm.balance=(firm.balance||0)+wage
 firm.balance-=pay
 firm.payroll+=pay;e.wages+=pay
 wallet.cash=(wallet.cash||0)+pay
 wallet.earned=(wallet.earned||0)+pay
 return pay
}
export function payRent(w,p){
 const r=p.resident
 if(!r.due)return
 const e=w.economy,home=e.houses[r.home]
 const paid=Math.min(r.cash,r.due)
 if(!paid||!home)return
 home.received+=paid;e.rent+=paid
 r.cash-=paid;r.due-=paid;r.rentPaid=(r.rentPaid||0)+paid
 post(e,p,'rent',-paid,r.home)
}
export function chooseStore(w,p,route){
 const r=p.resident
 const offers=[]
 for(const [key,store] of Object.entries(w.economy.firms)){
  if(store.industry)continue
  const plot=Number(key),product=store.product??products[store.type],price=store.price??product.price
  const t=r.schedule
  const savings=r.byCar&&t?.target&&!(t.shortWalk&&r.shifts===1)?t.price:0
  if(store.closed||!store.stock||r.cash-r.due-savings<price)continue
  const out=route(w.roads,r.shop,plot),back=route(w.roads,plot,r.home)
  if(!out||!back)continue
  // Stay close to the normal commute but favour variety on later visits.
  const cost=(r.schedule&&r.shop===plot?1000:0)+out.length+back.length+price+(plot===r.lastStore?55:0)
  offers.push({plot,cost,path:[...out.path,counter(plot,store)],back:back.path})
 }
 return offers.sort((a,b)=>a.cost-b.cost)[0]
}
export function purchase(w,p){
 const r=p.resident,e=w.economy,plot=r.store
 const store=e.firms[plot]
 if(!store||store.industry||store.closed||!store.stock||r.boughtShift===r.paidShift||r.phase!=='shopping')return false
 const {x,z}=counter(plot,store),product=store.product??products[store.type],price=store.price??product.price
 if(Math.hypot(p.x-x,p.z-z)>.45||r.cash-r.due<price)return false
 if(!sell(e,store,r))return false
 r.spent=(r.spent||0)+price
 r.boughtShift=r.paidShift;r.lastStore=plot;r.food=product.item
 post(e,p,product.item,-price,plot)
 return true
}
export function sell(e,store,wallet){
 const price=store.price??(store.product??products[store.type]).price
 if(store.closed||store.stock<=0||wallet.cash-(wallet.due||0)<price)return false
 wallet.cash-=price
 store.stock--;store.sold++;store.till+=price;e.sales+=price
 if(!store.manualStock&&store.stock===0&&store.till>=8){
  store.till-=8;store.spent+=8;e.imports+=8;store.stock+=4
 }
 return true
}
