import {citizen} from './character-names.js?v=roster1'
import {products,wage,rent} from './village-economy.js?v=trade1'

export function marketPanel(map){
 const box=document.createElement('details')
 box.id='market'
 box.innerHTML='<summary>Village economy</summary><article></article>'
 map.querySelector('canvas').before(box)
 const article=box.querySelector('article')
 let previous
 function update(work,people){
  if(!box.open)return
  const e=work?.economy
  if(!e){
   previous=null
   article.textContent='Ask Pip and Bolt to build a village to open shops and create jobs.'
   return
  }
  const residents=people.filter(p=>p.resident)
  const key=[e.wages,e.rent,e.sales,JSON.stringify(e.firms),Object.keys(e.houses),...residents.map(p=>p.id+p.resident.phase+p.resident.activity)].join()
  if(key===previous)return
  previous=key
  article.innerHTML=`
   <header><span>Wages<b>${e.wages}</b></span><span>Rent paid<b>${e.rent}</b></span><span>Purchases<b>${e.sales}</b></span></header>
   <p>Credits · ${wage} export revenue per shift · ${rent} rent on return home</p>
   <h3>Residents</h3>
   <section><b>Wallet</b><b>Activity</b><b>Rent due</b></section>
   ${residents.map(({id,resident:r})=>`<section><span>${citizen(id)} · ${r.cash}</span><span>${r.activity||r.phase} ${r.shop!=null?r.salary+' cr/shift':''}</span><span>${r.home===8?'Commuter':'H'+(r.home+1)} · ${r.due}</span></section>`).join('')}
   <h3>Local businesses</h3>
   ${Object.entries(e.firms).map(([plot,f])=>{
    if(f.industry)return '<section><b>'+f.product.name+'</b><span>'+Object.entries(f.inventory).map(([k,n])=>n+' '+k).join(' · ')+'</span><span>'+f.payroll+' wages</span></section>'
    const product=f.product??products[f.type]
    return `<section><b>W${Number(plot)+1} ${product.name}</b><span>${product.item} · ${f.closed?'Closed':f.price??product.price}</span><span>${f.stock} in stock</span></section>
    <section><span>${f.sold} sold</span><span>${f.till} in till</span><span>${f.payroll} wages</span></section>
    <section><span>${f.output?.loaves||0} loaves</span><span>${f.output?.crates||0} crates stocked</span><span>${f.output?.meals||0} served</span></section>`
   }).join('')}
   <p>Exports ${e.exports} · Restocking ${e.imports}</p>
   <h3>Recent payments</h3>
   ${e.log.slice(0,4).map(t=>`<section><span>${citizen(t.id)}</span><span>${t.kind} · ${t.kind==='rent'?'H':'W'}${t.plot+1}</span><b>${t.amount>0?'+':''}${t.amount}</b></section>`).join('')}`
 }
 return {box,update}
}
