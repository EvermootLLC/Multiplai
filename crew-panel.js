import {industries,tradeKinds} from './industry.js?v=freight1'
import {districts,districtCounts} from './growth-plan.js?v=ward2'
import {growthReport} from './growth-hud.js?v=freight1'
const quantities=bag=>Object.entries(bag).filter(([,n])=>n>0).map(([k,n])=>n+' '+k).join(' · ')
const stockpile=items=>items.find(o=>o.kind==='stockpile'&&o.communal)
// Update only when the simulation publishes a new camp snapshot. Keep the
// same buttons, focus and scroll position as the task list changes.
export function crewPanel({grid,summary,tile,group,send,registry}){
 const node=(parent,tag,cls)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  parent.append(el)
  return el
 }
 let last
 const visit=tile('compass','Visit camp','Walk to the crew',()=>send({type:'lab',op:'visitCrew'}),'primary')
 const mode=tile('clock','Pause crew','Keep all supplies',()=>{})
 mode.onclick=()=>send({type:'lab',op:'crewMode',value:!last.enabled})
 const goal=node(grid,'div','crewGoal')
 const phase=node(goal,'strong'),store=node(goal,'small')
 const depot=node(grid,'div','crewGoal')
 const stage=node(depot,'strong'),goods=node(depot,'small'),transit=node(depot,'small'),gear=node(depot,'b')
 const walk=tile('compass','Visit stockpile','Watch deliveries',()=>send({type:'lab',op:'visitPile'}),'primary')
 tile('coin','Production market','Own, hire & sell',()=>registry.show('industry'),'primary')
 group('Deliveries')
 let rideOrder
 const ride=tile('car','Ride along','Join the next delivery',()=>send({type:'order',text:rideOrder}))
 const freight=node(grid,'div','crewGoal')
 const load=node(freight,'strong'),activeTrips=node(freight,'small'),record=node(freight,'small')
 activeTrips.style.whiteSpace=record.style.whiteSpace='pre-line'
 const route=r=>(industries[r.from]?.name||'Stockpile')+' → '+industries[r.to].name+' · '+r.by+' · '+r.qty+' '+r.feed+' · '+r.cost+' cr'
 group('Town production')
 const stations=tradeKinds.map(kind=>{
  const spec=industries[kind]
  const visit=tile('compass',spec.name,spec.detail,()=>send({type:'lab',op:'visitTrade',kind}))
  // Let four rows of production details set the grid track height.
  visit.style.minHeight='max-content'
  visit.style.height='max-content'
  const title=visit.querySelector('b'),detail=visit.querySelector('small')
  const status=node(title.parentElement,'small')
  status.style.color='var(--hub-gold)'
  const totals=node(title.parentElement,'small')
  return (c,items)=>{
   const site=items.find(o=>o.kind===kind)
   const builder=Object.entries(c.members).find(([,m])=>m.task?.kind===kind)
   visit.disabled=!site
   visit.setAttribute('aria-label',(site?'Visit ':'')+spec.name)
   title.textContent=spec.name+' · '+spec.lead
   detail.textContent=site?.worker?site.worker+' · '+spec.role:spec.detail
   status.textContent=!c.enabled||!c.town.enabled?'Paused':site?.status||(builder?'Building · '+builder[0]:!c.ironTools?'Needs iron tools':site?'Staffing':c.priority===kind?'Next up':'Planned')
   totals.textContent=site?(quantities(site.output)?'Made · '+quantities(site.output):spec.detail)+(quantities(site.need||{})?' · Need '+quantities(site.need):''):quantities(spec.cost)
  }
 })
 group('Personal goals')
 const cards=node(grid,'div','crewCards')
 const log=node(grid,'div','crewLog')
 const tip=node(grid,'div','crewHelp')
 tip.textContent='Your orders take priority. Businesses pay on delivery. The crew stockpile is separate from your pack.'
 return (s,p)=>{
  const c=s.camp?.crew
  if(!c)return
  const riding=s.cars[p.ride]?.freighter
  const active=s.cars.find(q=>q.access?.active&&q.access.seat&&q.load?.units)
  const rideTitle=riding?'Exit truck':p.awaitTruck?'Cancel ride along':'Ride along'
  rideOrder=riding?'Exit vehicle':p.awaitTruck?'Cancel ride along':active?'Ride in truck '+active.freighter:'Ride along on the next delivery'
  ride.hidden=!s.freeLand||!riding&&!p.awaitTruck&&(p.car>=0||p.ride>=0||!!p.onFinch||!!p.transit)
  const detail=riding?'Truck '+riding+' · Leave when stopped':p.awaitTruck?'Waiting for the next load':active?'Truck '+active.freighter+' · '+active.run:'Join the next delivery'
  if(ride.ariaLabel!==rideTitle){ride.ariaLabel=rideTitle;ride.querySelector('b').textContent=rideTitle}
  if(ride.querySelector('small').textContent!==detail)ride.querySelector('small').textContent=detail
  if(last===c)return
  last=c
  const people=Object.entries(c.members)
  const crew=people.filter(([,m])=>!m.away)
  const items=s.camp.items.filter(o=>o.communal)
  for(const draw of stations)draw(c,items)
  const jobs=[c.town.current,c.town.parallel].filter(Boolean)
  const fleet=(s.cars||[]).filter(q=>q.freighter)
  const trips=people.filter(([,m])=>m.ship).map(([,m])=>route(m.ship)+(m.away?' · Paused':''))
  for(const job of jobs){
   const t=s.sites.find(q=>q.lot===job.lot),f=t?.freight
   if(!f||f.arrived)continue
   const truck=f.truck&&!f.truck.done?f.truck:null
   const step=truck?'Truck '+truck.id+' · '+truck.phase:t.suspended?'Paused':f.stage==='site'?'To site':f.stage==='mill'?'Collecting planks':f.stage==='handoff'?'Recovering load':'Collecting supplies'
   trips.push((f.by||'Crew')+' → '+job.name+' · '+step+' · '+quantities(job.cost))
  }
  for(const [,m] of people)if(m.task?.truck&&!m.task.truck.done){
   const r=m.task.truck
   trips.push('Truck '+r.id+' · '+r.phase+(r.qty?' · '+r.qty+' units → '+r.label:''))
  }
  load.textContent=trips.length?trips.length+' active '+(trips.length===1?'delivery':'deliveries'):'No open trade or site deliveries'
  activeTrips.textContent=trips.join('\n')
  activeTrips.hidden=!trips.length
  // Show the most recent receipt for each supplier and destination.
  // Frequent mill trips should not hide the slower iron route.
  const recent=(c.deliveries||[]).filter((r,i,list)=>i===list.findIndex(q=>q.from===r.from&&q.to===r.to)).map(r=>'Paid · '+route(r))
  if(fleet.length)recent.unshift(fleet.length+' haul truck'+(fleet.length===1?'':'s')+' · '+(c.haulage?.units||0)+' units hauled')
  const done=c.town.history.find(j=>j.courier)
  if(done)recent.push('Built · '+done.name+' · Supplied by '+done.courier+(done.truck?' · Truck '+done.truck:''))
  record.textContent=recent.join('\n')||'Workers bring wood to the sawmill and iron to the blacksmith. Builders collect supplies before starting work.'
  const fire=items.find(o=>o.kind==='fire')
  summary.textContent=!c.enabled?'Autonomy paused':!c.site?'Scouting for a clearing':crew.length+' available · '+Math.round(Math.hypot(p.x-c.site.x,p.z-c.site.z))+' m away'
  visit.disabled=!c.site
  const title=c.enabled?'Pause crew':'Resume crew'
  mode.querySelector('b').textContent=title;mode.ariaLabel=title
  mode.querySelector('small').textContent=c.enabled?'Keep all supplies':'Work together'
  phase.textContent=c.enabled?c.phase:'Camp crew paused'
  const pile=stockpile(items),hauls={}
  for(const [,m] of people)if(m.cargo)for(const [k,n] of Object.entries(m.cargo)){
   const reserved=m.ship?.feed===k?m.ship.qty:0
   hauls[k]=(hauls[k]||0)+n-reserved
  }
  const total=Object.values(c.stock).reduce((a,b)=>a+b,0)
  stage.textContent=pile?'Crew stockpile · '+total+' / '+pile.capacity:'First deliveries · 4 wood + 1 stone for storage'
  goods.textContent=(quantities(c.stock)||'Waiting for supplies')+(c.stock.planks?' · Planks at sawmill':'')
  transit.textContent='To storage · '+quantities(hauls)
  transit.hidden=!quantities(hauls)
  gear.textContent=c.ironTools?'Iron tools · 2× per swing · '+(c.crafted*2)+' scrap forged':'Iron tools need 2 wood, 1 stone and 2 iron'
  walk.hidden=!pile
  if(pile)walk.querySelector('small').textContent=Math.ceil(Math.hypot(p.x-pile.x,p.z-pile.z))+' m away'
  const beds=items.filter(o=>o.kind==='bag').length
  store.textContent=[fire&&(fire.lit?'Fire · '+fire.fuel+' s':'Fire out'),beds&&beds+' bed'+(beds===1?'':'s')].filter(Boolean).join('   /   ')
  cards.replaceChildren()
  if(!people.length)node(cards,'span').textContent='Pip, Bolt and free walkers will choose their own tasks here.'
  for(const [name,m] of people){
   const t=m.task,active=!m.away&&c.enabled
   const card=node(cards,'article')
   const heading=node(card,'header')
   node(heading,'b').textContent=name
   node(heading,'span').textContent=!active?m.away||'Paused':t?.label||(m.cargo?'Deliver supplies':m.blocked?'Finding a route':'On standby')
   const why=!active?'Camp tasks on hold':t?.why||(m.cargo?'Heading back with supplies':m.blocked?'Waiting to try another approach':'No urgent needs')
   node(card,'small').textContent=(industries[m.trade]?.role||m.skill)+' · '+why+(m.earned?' · '+m.earned+' cr earned':'')
   const needs=node(card,'footer')
   for(const key of ['hunger','energy']){
    const pct=Math.round(m[key])
    const group=node(needs,'span')
    group.textContent=(key==='hunger'?'Hunger ':'Energy ')+pct+'%'
    const meter=node(group,'i')
    meter.style.setProperty('--level',pct+'%')
    if(key==='hunger'?pct>=64:pct<=38)meter.className='low'
   }
  }
  log.replaceChildren()
  if(c.history.length){
   node(log,'h3').textContent='Recent teamwork'
   for(const line of c.history)node(log,'small').textContent=line
  }
 }
}

export function growthPanel({grid,summary,tile,group,send}){
 let last,on,lastTick
 const node=(parent,tag,cls)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  parent.append(el)
  return el
 }
 const cards=[0,1].map(()=>{
  const goal=node(grid,'div','crewGoal')
  const label=node(goal,'strong'),why=node(goal,'small')
  const stage=node(goal,'b'),meter=node(goal,'progress')
  meter.max=360
  const guides=node(goal,'small')
  return {goal,label,why,stage,meter,guides}
 })
 const supplies=node(grid,'small')
 for(const card of cards){
  card.visit=tile('compass','Visit project','Walk to the site',()=>send({type:'lab',op:'visitGrowth',lot:card.lot}),'primary')
 }
 const dismiss=tile('people','Dismiss squad','Release all followers for town work',()=>send({type:'order',text:'Dismiss squad'}),'primary')
 const mode=tile('clock','Pause growth','Keep camp active',()=>{})
 mode.onclick=()=>send({type:'lab',op:'growth',value:!on})
 const district=node(grid,'h3')
 const street=tile('plan','Extend road','Add a connected street',()=>send({type:'order',text:'Extend the road network'}))
 const more=tile('house','Add neighborhood','Plan eight more sites and resume growth',()=>send({type:'order',text:'Build another neighborhood'}))
 const crew=tile('people','Camp crew','Town production',()=>send({type:'order',text:'Open camp crew'}),'primary')
 const walk=tile('compass','Visit stockpile','Watch deliveries',()=>send({type:'lab',op:'visitPile'}))
 group('Town life')
 const stats=node(grid,'div','growthStats')
 const counters=['Homes','Workplaces','Local residents','Employed'].map(text=>{
  const cell=node(stats,'span'),count=node(cell,'b')
  node(cell,'small').textContent=text
  return count
 })
 const history=node(grid,'h3'),visits=new Map()
 history.textContent='Completed projects'
 const help=node(grid,'div','crewHelp')
 help.textContent='Crews bring kits for one workplace and one home. Open Camp crew to visit production sites and check their output. Pip supplies planks and Bolt supplies stone and fittings. Each neighborhood aims for four homes and four workplaces.'
 return (s,p)=>{
  const c=s.camp?.crew,d=c?.town
  const tick=Math.floor(s.streetTick/12)
  if(!d||last===d&&lastTick===tick)return
  const changed=last!==d
  last=d;lastTick=tick
  const report=growthReport(s,p)
  on=report.on
  dismiss.hidden=!(on&&!p.teams&&!p.onFinch&&!p.transit&&p.car<0&&p.ride<0&&s.bots.every(b=>b.leader===0))
  const next=on?'Pause growth':'Resume growth'
  mode.querySelector('b').textContent=next;mode.ariaLabel=next
  mode.querySelector('small').textContent=on?'Keep camp active':'Enable Teamwork'
  summary.textContent=(on?(d.parallel?'Two crews':'Teamwork'):'Paused')+' · '+d.history.length+' completed'
  for(const [i,card] of cards.entries()){
   const {goal,label,why,stage,meter,guides,visit}=card
   const job=i?d.parallel:d.current
   goal.hidden=!!i&&!job
   visit.hidden=!job
   if(goal.hidden)continue
   const lot=card.lot=job?.lot
   const t=lot&&s.sites.find(o=>o.lot===lot)
   visit.disabled=!t
   const title=t?'Visit '+job.name.replace(/^Compact /,''):'Visit project'
   visit.querySelector('b').textContent=title;visit.ariaLabel=title
   visit.querySelector('small').textContent=t?'Walk to entrance':'No site yet'
   meter.hidden=!job||!t
   if(job&&t){
    const captain=t.bot?'Bolt':'Pip',team=(t.crew||[]).map(id=>s.people[id]?.name).filter(Boolean)
    label.textContent=captain+' · '+job.name
    why.textContent=job.why
    meter.value=t.ticks;meter.ariaLabel=job.name+' construction'
    const state=t.ready?'Complete':t.suspended?on?'Waiting for a guide':'Paused':t.blocked?'Blocked by '+(t.obstruction?.label||'obstacle'):
     t.ticks?'Building':t.freight&&!t.freight.arrived?'Waiting for supplies':t.travel>1800?'Route blocked':'Heading to site'
    stage.textContent=state+' · '+Math.floor(t.ticks/3.6)+'%'
    guides.textContent=t.ready?'':t.suspended?'Crew released':team.length?'Builders · '+team.join(' & '):'Working solo · seeking builders'
   }else{
    label.textContent=d.idea?.headline||(d.history.length?'Town report':'First steps')
    why.textContent=d.idea?.why||(d.history.length?'The guides check local housing, jobs and services.':'The crews bring kits for a workplace and a home.')
    stage.textContent=report.status
    guides.textContent='Pip · '+report.actions[0]+'   /   Bolt · '+report.actions[1]
   }
  }
  supplies.textContent=d.cost?'Next · '+Object.entries(d.cost).map(([k,n])=>Math.min(n,Math.max(0,c.stock[k]-(k==='wood'?3:0)))+'/'+n+' '+k).join(' · '):''
  supplies.hidden=!supplies.textContent
  const pile=stockpile(s.camp.items)
  walk.hidden=!pile
  if(pile)walk.querySelector('small').textContent=c.stock.wood+' wood · '+c.stock.stone+' stone · '+c.stock.iron+' iron'
  crew.querySelector('small').textContent=c.ironTools?'Production · '+c.stock.planks+' planks · '+c.stock.scrap+' scrap':c.phase
  const residents=s.people.filter(o=>o.resident?.moved)
  const ready=s.sites.filter(o=>o.ready),homes=ready.filter(o=>o.id.startsWith('House/')).length
  const counts=districtCounts(ready)
  const unfinished=counts.findIndex(n=>n<8)
  const index=unfinished<0?d.districts-1:Math.min(d.districts-1,unfinished)
  district.textContent=districts[index]+' · '+counts[index]+'/8 built'
  const roads=s.city?.items.filter(o=>o.kind==='road')||[]
  street.disabled=!roads.length
  street.querySelector('small').textContent=roads.length?'Connect to an existing street':'Draw a road or wait for the first street'
  more.hidden=d.districts>=districts.length
  const numbers=[homes,ready.length-homes,residents.filter(o=>o.resident.home!==8).length,residents.filter(o=>o.resident.shop!=null).length]
  counters.forEach((el,i)=>el.textContent=numbers[i])
  if(!changed)return
  history.hidden=!d.history.length
  // Keep buttons stable while the simulation updates. Every visit targets
  // its own lot even if another project finishes during the click.
  for(const [lot,button] of visits)if(!d.history.some(t=>t.lot===lot)){
   button.remove();visits.delete(lot)
  }
  for(const t of d.history.slice().reverse()){
   const lot=t.lot
   let button=visits.get(lot)
   if(!button){
    button=tile('compass','Visit '+t.name.replace(/^Compact /,''),'Walk to entrance',()=>send({type:'lab',op:'visitGrowth',lot}))
    const desc=button.querySelector('small')
    desc.id='growthLot'+lot;button.setAttribute('aria-describedby',desc.id)
    history.after(button);visits.set(lot,button)
   }
   button.disabled=!ready.some(o=>o.lot===lot)
   button.querySelector('small').textContent=t.by+' · '+(t.district?districts[t.district-1]+' · ':'')+(button.disabled?'Removed':t.paved?'Connected':'No road link')+(t.materials?' · '+(t.starter?'Starter kit':quantities(t.materials)):'')
  }
 }
}
