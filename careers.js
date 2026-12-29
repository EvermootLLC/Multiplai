import {citizen} from './character-names.js?v=roster1'
import {library} from './homes.js?v=town1'
import {products} from './village-economy.js?v=settle1'

// Stable profession names pool practice across related blueprints and employers.
const families=new Map(library.map(b=>[b.name,b.family]))
const roles={School:'Educator',Office:'Administrator',Medical:'Medic',Workshop:'Craftsperson',Market:'Merchant',Tavern:'Caterer',Farm:'Farmer',Military:'Guard',Civic:'Public servant',Entertainment:'Performer',Infrastructure:'Engineer',Artisan:'Artisan',Church:'Chaplain',Castle:'Steward',Stockpile:'Storekeeper','Food Production':'Cook','Resource Gathering':'Gatherer','Resource Processing':'Processor','Construction & Building':'Builder','Research & Discovery':'Researcher','Detention & Confinement':'Warden','Sanitation & Waste':'Sanitation worker','Burial & Memorial':'Caretaker'}
export function trade(name){
 if(/bakery|bakehouse/i.test(name))return 'Baker'
 if(/café|cafe|tea house/i.test(name))return 'Barista'
 if(/grocer|general store/i.test(name))return 'Merchant'
 if(/smith|forge|smelter/i.test(name))return 'Smith'
 if(/tailor|weaver|clothier/i.test(name))return 'Tailor'
 return roles[families.get(name)]||'Craftsperson'
}
const field=f=>trade(f.product?.name||products[f.type]?.name||'Workshop')
export const paths=[
 ['maker','Maker','Produce one extra item per shift, up to 16 in stock.'],
 ['broker','Broker','Outside orders pay one extra credit each to you and the business.'],
 ['coach','Coach','Give two extra practice points to colleagues in this field.']
]
export const relationship=n=>n>=8?'Close friend':n>=3?'Friend':n?'Acquaintance':'New face'
export const qualified=t=>t.shifts>=2&&t.points>=6
const lead=t=>t.points>=15&&t.shifts>=5
export const rankOf=t=>t.path?(lead(t)?'Lead ':'')+paths.find(a=>a[0]===t.path)[1]:qualified(t)?'Qualified':t.points>=3?'Skilled':'Apprentice'
const profile=o=>o.profession??={trades:{},links:{}}
const training=(o,key)=>profile(o).trades[key]??={points:0,shifts:0}
export const personName=id=>id==='pip'?'Pip':id==='bolt'?'Bolt':id==='player'?'You':citizen(Number(id.slice(1)))
const identity=(s,o)=>o===s.players[0]?'player':o===s.bots[0]?'pip':o===s.bots[1]?'bolt':'n'+o.id
export function initializeCareers(s,p){
 if(p.profession)return
 profile(p)
 for(const [name,n] of Object.entries(p.career.skills)){
  const t=training(p,trade(name))
  t.shifts+=n;t.points+=2*n
 }
 // Earlier residents only retained a lifetime total, without job history.
 for(const o of s.people)if(!o.profession&&o.resident?.shifts)profile(o).prior=o.resident.shifts
}
export function connect(s,a,b,reason){
 if(!s.players?.[0]?.profession||a===b)return
 for(const [from,to] of [[a,b],[b,a]]){
  const id=identity(s,to)
  const link=profile(from).links[id]??={trust:0}
  link.trust=Math.min(10,link.trust+1)
  link.reason=reason; summaries.delete(from)
 }
}
const strongest=o=>Object.entries(o.profession?.trades||{}).sort((a,b)=>b[1].points-a[1].points)[0]
const summaries=new WeakMap()
export function resume(o){
 if(!o.profession)return
 if(summaries.has(o))return summaries.get(o)
 const [job,t]=strongest(o)||[]
 const contact=Object.entries(o.profession.links).filter(([id])=>id!=='player').sort((a,b)=>b[1].trust-a[1].trust)[0]
 const result={job,rank:t&&rankOf(t),count:t?.shifts,points:t?.points,prior:o.profession.prior,
  friend:contact&&[contact[0],contact[1].trust]}
 summaries.set(o,result);return result
}
export function preference(s,o,f,staff){
 if(!o.profession)return 0
 const trained=o.profession.trades[field(f)]
 return (trained?.path?4:trained?.shifts?1:0)+staff.filter(q=>o.profession.links[identity(s,q)]?.trust>=3).length*2
}
export function completeWork(s,o,plot,perfect=false){
 const player=s.players?.[0]
 if(!player?.profession)return
 const e=s.work.economy,f=e.firms[plot],job=field(f),t=training(o,job)
 const coworkers=s.people.filter(q=>q!==o&&q.resident?.shop===plot)
 const peers=coworkers.filter(q=>q.resident?.moved)
 // The player builds trust through their own shifts, never from idling on payroll.
 const bond=Math.max(0,...peers.map(q=>o.profession.links[identity(s,q)]?.trust||0))
 const coach=Math.max(0,...peers.map(q=>{
  const mentor=q.profession?.trades[job]
  return mentor?.path==='coach'?(lead(mentor)?3:2):0
 }))
 summaries.delete(o)
 const gain=2+Number(!!perfect)+(bond>=8?2:bond>=3?1:0)+coach
 const ready=qualified(t)
 t.points+=gain;t.shifts++
 for(const q of peers)connect(s,o,q,'Worked together')
 if(o!==player&&qualified(t)&&!t.path){
  t.path=f.stock<=1?'maker':peers.some(q=>!q.profession?.trades[job]?.shifts)?'coach':paths[o.id%3][0]
 }
 let benefit=''
 const bonus=lead(t)?2:1
 if(t.path==='maker'&&f.stock<16){
  const extra=Math.min(bonus,16-f.stock)
  f.stock+=extra;benefit='+'+extra+' stock'
 }
 if(t.path==='broker'){
  const w=o===player?s.registry.accounts[o.account]:o.resident
  e.exports+=1+bonus;f.balance=(f.balance||0)+1;w.cash+=bonus;w.earned+=bonus
  t.commission=(t.commission||0)+bonus;benefit='+'+bonus+' cr commission'
 }
 if(t.path==='coach'&&o===player&&peers.length){
  for(const q of peers){training(q,job).points+=1+bonus;summaries.delete(q)}
  benefit='Coached '+peers.length
 }
 if(o===player){
  const result=job+' +'+gain+' practice'+(benefit?' · '+benefit:'')+(!ready&&qualified(t)?' · Choose a specialty':'')
  o.profession.last=result
  o.notice=result
 }
}
export function careerAction(s,p,m){
 const data=p.profession
 if(m.op==='specialize'){
  const t=Object.hasOwn(data.trades,m.field)&&data.trades[m.field]
  if(!t||!qualified(t)||!paths.some(a=>a[0]===m.path))return 'Earn 6 practice points and finish two shifts in this field.'
  if(Object.values(s.work?.economy?.firms||{}).some(f=>f.relief?.id===p.account&&f.relief.task))return 'Finish your shift before changing specialties.'
  t.path=m.path
  return m.field+' · '+rankOf(t)+' selected'
 }
 if(m.op!=='checkIn')return
 const q=[...s.bots,...s.people].find(o=>identity(s,o)===m.contact)
 if(!q)return 'Contact unavailable.'
 const previous=data.links[m.contact]
 if(!previous&&(p.room||q.resident?.inside||q.onFinch||q.onTransit||q.ride>=0||Math.hypot(q.x-p.x,q.z-p.z)>5))return 'Get within 5 m to introduce yourself.'
 const day=Math.floor(s.minutes/1440)
 if(previous?.day===day)return 'Catch up again tomorrow.'
 connect(s,p,q,previous?'Caught up':'Met in town')
 const link=data.links[m.contact]
 link.day=day
 let note=''
 if(link.trust>=3){
  const [job,t]=strongest(q)||[]
  if(t?.path){training(p,job).points++;note=' · +1 '+job+' practice'}
  else{
   const [field,skill]=strongest(p)||[]
   if(skill?.path&&q.resident){training(q,field).points++;summaries.delete(q);note=' · Shared '+field+' advice'}
  }
 }
 const lines=q===s.bots[0]?['Glad you stopped by!','Let’s build something together.','I’ll give our next project an extra hand.']:q===s.bots[1]?['Ready when you are.','Good work out there.','Count on me for a faster build.']:['Nice to meet you!','Good to see you again.','I enjoy working with you.']
 return personName(m.contact)+' · '+(note?relationship(link.trust):lines[Math.min(link.trust,3)-1])+' · '+link.trust+'/10'+note
}
