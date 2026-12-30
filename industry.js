// Outdoor production sites use physical camp footprints and the shared town
// inventory. They don't consume a residential lot or a shop's payroll slots.
export const industries={
 lumber:{name:'Lumber camp',lead:'Pip',role:'Lumberjack',cost:{wood:3,stone:1},w:3.4,d:2.5,h:2.96,raw:['wood'],detail:'Fell trees and deliver logs'},
 mine:{name:'Mine',lead:'Bolt',role:'Miner',cost:{wood:3,stone:2},w:3.4,d:2.5,h:3.3,raw:['stone','iron'],detail:'Switch between stone and iron'},
 mill:{name:'Sawmill',lead:'Pip',role:'Sawyer',cost:{wood:4,stone:1,scrap:1},w:3.4,d:2.5,h:3.1,feed:'wood',units:2,product:'planks',batch:4,detail:'2 wood → 4 planks'},
 smith:{name:'Blacksmith',lead:'Bolt',role:'Blacksmith',cost:{wood:3,stone:3,iron:1},w:3.4,d:2.5,h:3.68,feed:'iron',units:1,product:'scrap',batch:2,detail:'1 iron → 2 scrap'}
}
export const tradeKinds=Object.keys(industries)
export const firmFor=(s,k)=>s.work?.economy?.firms?.[1001+tradeKinds.indexOf(k)]
export const tradeSite=o=>o.communal&&Object.hasOwn(industries,o.kind)
export const tradeFor=name=>({ 'lumber camp':'lumber','logging camp':'lumber',mine:'mine',sawmill:'mill','saw mill':'mill',blacksmith:'smith',smithy:'smith',forge:'smith' })[name]
export const industryOn=(s,p)=>s.camp.crew.enabled&&s.camp.crew.town.enabled&&p.companions?.mode==='team'&&!p.teams&&!s.field?.battle?.start
export const canMill=s=>s.camp.items.some(o=>o.kind==='mill'&&o.worker&&o.communal&&!o.stopped)
export function bill(id,milled){
 const timber=milled?{wood:1,planks:4}:{wood:5}
 return id.startsWith('House/')?{...timber,stone:2}:{...timber,stone:3,scrap:1}
}
// A worker can hold one post. Keep the same crew through meal and rest
// breaks. If someone leaves on orders the next available hand takes over.
export function staff(s,free,active){
 const c=s.camp.crew,sites=s.camp.items.filter(tradeSite)
 const posts=Object.fromEntries(sites.map(site=>[site.kind,site]))
 const hands=free.filter(({o})=>!s.bots.includes(o)).sort((a,b)=>Number(!!a.o.hiredBuilder)-Number(!!b.o.hiredBuilder))
 const assigned=new Set()
 // A manual contract persists through time off and explicit commands.
 for(const site of sites){
  const f=firmFor(s,site.kind)
  if(f?.manualHire&&f.employee!=null)assigned.add(s.people[f.employee]?.name)
 }
 for(const m of Object.values(c.members))delete m.trade
 for(const site of sites){
  const f=firmFor(s,site.kind)
  if(f?.manualHire||f?.closed){
   const person=hands.find(({o})=>o.id===f.employee)?.o
   if(active&&!f.closed&&person)site.worker=person.name
   else delete site.worker
   site.status=f.closed?'Closed':!active?'Paused':f.employee==null?'Hiring needed':'Off duty'
   continue
  }
  const name=site.worker
  if(!active||assigned.has(name)||!hands.some(({o})=>o.name===name)){
   delete site.worker
   site.status=active?'Waiting for staff':'Paused'
  }else assigned.add(name)
 }
 // Prioritize processing posts when only one or two hands are available.
 // A short crew can still collect raw inputs with the standard tools.
 for(const k of ['mill','smith','lumber','mine']){
  const site=posts[k]
  if(!site||!active)continue
  const f=firmFor(s,k)
  if(f?.closed||f?.manualHire&&!site.worker)continue
  if(!site.worker){
   const match=hands.find(({o,m})=>!assigned.has(o.name)&&!m.task?.trade)
   if(!match)continue
   site.worker=match.o.name
   assigned.add(site.worker)
  }
  c.members[site.worker].trade=k
 }
 for(const site of sites){
  const f=firmFor(s,site.kind)
  if(f&&!f.manualHire&&!f.closed&&active)f.employee=hands.find(({o})=>o.name===site.worker)?.o.id??null
 }
 return posts
}
export function nextWorks(c,posts,active){
 if(!active||!c.ironTools||!c.town.history.length&&!c.priority)return []
 const order=c.priority?[c.priority,...tradeKinds.filter(k=>k!==c.priority)]:tradeKinds
 // One survey at a time per guide. Build the gathering sites first.
 const planned=[]
 for(const k of order){
  const def=industries[k]
  if(posts[k]||planned.some(other=>industries[other].lead===def.lead))continue
  planned.push(k)
 }
 return planned
}
export function targets(c,posts,active){
 const need={}
 if(!active)return need
 // Stage the next two lots, then reduce the reserve to one repair batch.
 const growing=!!(c.town.cost||c.town.reserve||c.town.current||c.town.history.length<c.town.districts*8)
 if(posts.lumber)need.wood=growing?10:5
 if(posts.mine){need.stone=growing?6:3;need.iron=growing?3:1}
 if(posts.mill)need.planks=growing?8:4
 if(posts.smith)need.scrap=growing?3:1
 return need
}
export function tradeStatus(s,c,posts,demand,fire){
 for(const site of Object.values(posts)){
  if(!site.worker)continue
  const spec=industries[site.kind],m=c.members[site.worker],k=spec.product
  const wanted=spec.raw||[k]
  site.need=Object.fromEntries(wanted.filter(key=>demand[key]>0).map(key=>[key,demand[key]]))
  const doing=m.task?.trade===site.kind||m.task?.collect||m.task?.deliver||m.task?.yard,f=firmFor(s,site.kind)
  site.status=site.stopped&&!doing&&!m.cargo?site.stopped:doing?m.task.label:m.cargo?'Hauling to stockpile':!Object.keys(site.need).length?'Stocked':
   site.kind==='smith'&&!fire?.lit?'Waiting for heat':k&&f?.inbound?f.inbound.by+' bringing '+f.inbound.qty+' '+spec.feed:k&&!(f?.inputs>=spec.units)?'Needs '+spec.feed:
   m.task?m.task.label:'Ready'
 }
}
