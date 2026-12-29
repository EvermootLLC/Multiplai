import {growthReport} from './growth-hud.js?v=sprout1'
// Update only when the simulation publishes a new camp snapshot. Keep the
// same buttons, focus and scroll position as the task list changes.
export function crewPanel({grid,summary,tile,group,send}){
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
 group('Personal goals')
 const cards=node(grid,'div','crewCards')
 const log=node(grid,'div','crewLog')
 const tip=node(grid,'div','crewHelp')
 tip.textContent='Your orders take priority. The crew uses its own supplies. Hunger rises over time. Rest restores energy.'
 return (s,p)=>{
  const c=s.camp?.crew
  if(!c||last===c)return
  last=c
  const people=Object.entries(c.members)
  const crew=people.filter(([,m])=>!m.away)
  const items=s.camp.items.filter(o=>o.communal)
  const fire=items.find(o=>o.kind==='fire')
  summary.textContent=!c.enabled?'Autonomy paused':!c.site?'Scouting for a clearing':crew.length+' available · '+Math.round(Math.hypot(p.x-c.site.x,p.z-c.site.z))+' m away'
  visit.disabled=!c.site
  const title=c.enabled?'Pause crew':'Resume crew'
  mode.querySelector('b').textContent=title;mode.ariaLabel=title
  mode.querySelector('small').textContent=c.enabled?'Keep all supplies':'Work together'
  phase.textContent=c.enabled?c.phase:'Camp crew paused'
  const inventory=Object.entries(c.stock).filter(([,n])=>n>0).map(([k,n])=>n+' '+(k==='meal'&&n>1?'meals':k)).join(' · ')
  const beds=items.filter(o=>o.kind==='bag').length
  store.textContent=[fire&&(fire.lit?'Fire · '+fire.fuel+' s':'Fire out'),beds&&beds+' bed'+(beds===1?'':'s'),inventory||'No supplies stored yet'].filter(Boolean).join('   /   ')
  cards.replaceChildren()
  if(!people.length)node(cards,'span').textContent='Pip, Bolt and free walkers will choose their own tasks here.'
  for(const [name,m] of people){
   const t=m.task,active=!m.away&&c.enabled
   const card=node(cards,'article')
   const heading=node(card,'header')
   node(heading,'b').textContent=name
   node(heading,'span').textContent=!active?m.away||'Paused':t?.label||(m.cargo?'Deliver supplies':m.blocked?'Finding a route':'On standby')
   const why=!active?'Camp tasks on hold':t?.why||(m.cargo?'Heading back with supplies':m.blocked?'Waiting to try another approach':'No urgent needs')
   node(card,'small').textContent=m.skill+' · '+why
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
 let last,on
 const node=(parent,tag,cls)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  parent.append(el)
  return el
 }
 const goal=node(grid,'div','crewGoal')
 const label=node(goal,'strong'),why=node(goal,'small')
 const stage=node(goal,'b'),meter=node(goal,'progress')
 const guides=node(goal,'small')
 meter.max=360;meter.ariaLabel='Construction progress'
 const supplies=node(goal,'small')
 const site=tile('compass','Visit project','Walk to the site',()=>send({type:'lab',op:'visitGrowth'}),'primary')
 const mode=tile('clock','Pause growth','Keep camp active',()=>{})
 mode.onclick=()=>send({type:'lab',op:'growth',value:!on})
 group('Town life')
 const stats=node(grid,'div','growthStats')
 const counters=['Homes','Workplaces','Local residents','Employed'].map(text=>{
  const cell=node(stats,'span'),count=node(cell,'b')
  node(cell,'small').textContent=text
  return count
 })
 const history=node(grid,'div','crewLog')
 const help=node(grid,'div','crewHelp')
 help.textContent='Pip and Bolt use crew supplies and leave your plots free. Choose Later in Companions to snooze a suggestion.'
 return (s,p)=>{
  const c=s.camp?.crew,d=c?.town
  if(!d||last===d)return
  last=d
  const idea=d.current||d.idea
  const report=growthReport(s,p)
  on=report.on
  const next=on?'Pause growth':'Resume growth'
  mode.querySelector('b').textContent=next;mode.ariaLabel=next
  mode.querySelector('small').textContent=on?'Keep camp active':'Enable Teamwork'
  const lot=d.current?.lot??d.history[0]?.lot
  const t=lot&&s.sites.find(o=>o.lot===lot)
  site.disabled=!t
  site.querySelector('small').textContent=d.current?.name||d.history[0]?.name||'No site yet'
  summary.textContent=(on?'Teamwork':'Paused')+' · '+d.history.length+' completed'
  label.textContent=idea?.headline||(d.history.length?'Town report':'First steps')
  why.textContent=idea?(idea.who?'Bolt':'Pip')+' · '+idea.why:d.history.length?'The guides check local housing, jobs and services.':'The crew brings a starter kit for the first building while others set up camp.'
  stage.textContent=report.status
  guides.textContent='Pip · '+report.actions[0]+'   /   Bolt · '+report.actions[1]
  meter.hidden=!d.current
  meter.value=t?.ticks||0
  supplies.textContent=d.cost?'Crew supplies · '+Object.entries(d.cost).map(([k,n])=>Math.min(n,Math.max(0,c.stock[k]-(k==='wood'?3:0)))+'/'+n+' '+k).join(' · '):d.current?.kit||d.kit?'First build · Town starter kit':d.current?'Materials delivered from camp':''
  const residents=s.people.filter(o=>o.resident?.moved)
  const ready=s.sites.filter(o=>o.ready),homes=ready.filter(o=>o.id.startsWith('House/')).length
  const numbers=[homes,ready.length-homes,residents.filter(o=>o.resident.home!==8).length,residents.filter(o=>o.resident.shop!=null).length]
  counters.forEach((el,i)=>el.textContent=numbers[i])
  history.replaceChildren()
  if(d.history.length){
   node(history,'h3').textContent='Completed projects'
   for(const t of d.history)node(history,'small').textContent=t.name+' · '+t.by+(t.paved?' · Connected':'')
  }
 }
}
