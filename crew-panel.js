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
