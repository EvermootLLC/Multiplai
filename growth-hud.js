// Use the same worker state for the compact HUD and the full Town screen.
// Only the worker decides whether an order commits or a guide can leave.
export const growthOn=(c,p)=>c.enabled&&c.town.enabled&&p.companions?.mode==='team'
const compact={
 'Chop wood':'Chopping','Mine stone':'Mining stone','Mine iron':'Mining iron',
 'Build lumber camp':'Lumber camp','Build mine':'Mine','Build sawmill':'Sawmill','Build blacksmith':'Blacksmith','Saw planks':'Sawing',
 'Build stockpile':'Stockpile','Craft iron tools':'Toolmaking','Forge fittings':'Forging',
 'Haul to stockpile':'Hauling','Deliver to camp':'Hauling',
 'Gather timber':'Getting wood','Gather scrap':'Getting scrap','Gather food':'Foraging',
 'Deliver supplies':'Hauling','Build storage chest':'Making chest','Build sleeping bag':'Making bed',
 'Build campfire':'Making fire','Return to camp':'Going to camp','Rest in bed':'Resting',
 'Eat a meal':'Eating','Eat trail food':'Eating','Tend the fire':'Tending fire','Store spare timber':'Storing wood','Cook a meal':'Cooking'
}
function guide(s,c,b,i){
 const m=c.members[b.name]
 const site=b.building&&s.sites.find(t=>!t.ready&&!t.suspended&&t.bot===i)
 if(b.fall)return 'Recovering'
 if(b.fight||b.tactic)return 'On orders'
 if(b.leader!=null)return 'Following'
 if(site)return site.blocked?'Blocked':site.ticks?'Building':site.freight&&!site.freight.arrived?'Supplying':'To site'
 if(b.support)return b.support.working?'Helping':'To site'
 if(b.building||b.atWork&&!b.campDuty)return 'Working'
 if(b.taxi||b.job||b.onFinch||b.onTransit||b.ride>=0)return 'Travelling'
 if(b.patrol)return 'Patrolling'
 if(b.order==='wait')return 'Holding'
 if(b.goal)return 'Moving'
 if(!c.enabled)return 'Paused'
 if(m?.blocked)return 'Rerouting'
 if(m?.cargo&&!m.task?.cut)return 'Haul '+Object.keys(m.cargo).find(k=>m.cargo[k])
 if(m?.task)return compact[m.task.label]||m.task.label
 if(m?.cargo)return 'Hauling'
 return 'Standby'
}
const short=name=>name.replace(/^Compact /,'')
function project(idea){
 const label=idea.headline.replace(/^(?:Open|Build|Start|Add) (?:a |an )?/,'')
 return label[0].toUpperCase()+label.slice(1)
}
export function growthReport(s,p){
 const c=s.camp.crew,d=c.town,on=growthOn(c,p)
 const t=d.current&&s.sites.find(t=>t.lot===d.current.lot)
 const actions=s.bots.slice(0,2).map((b,i)=>guide(s,c,b,i))
 const name=t?short(d.current.name):''
 const other=d.parallel&&s.sites.find(o=>o.lot===d.parallel.lot)
 const percent=other&&t?Math.floor((t.ticks+other.ticks)/7.2):t?Math.floor(t.ticks*100/360):0
 let status=d.status,hold=false
 if(!on){
  status=!d.enabled?(t&&other?'Both projects paused':t?name+' paused · '+percent+'%':'Town projects paused'):!c.enabled?'Crew paused':p.companions.mode==='quiet'?'Quiet mode':'Advice only'
 }else if(p.teams||s.field?.battle?.start){
  status='Squads on duty · Dismiss to build';hold=true
 }else if(actions.every(a=>a==='Following')){
  status='Dismiss squad to free guides';hold=true
 }else if(t&&other){
  const pair=[t,other],blocked=pair.find(q=>q.blocked)
  const active=pair.filter(q=>!q.suspended&&!q.ready)
  for(const q of active){
   const job=q===t?d.current:d.parallel
   const label=short(job.name).replace('Brick townhouse','Terrace').replace('General store','Market')
    .replace("Healer's hut",'Clinic').replace('Courtyard villa','Villa').replace('Village school','School').replace("Commoner's house",'House')
   actions[q.bot]=q.blocked?'Blocked':label+(q.ticks?' '+Math.floor(q.ticks/3.6)+'%':'')
  }
  if(blocked){
   status=blocked.obstruction?.label==='player'?'Step off the building site':'Site blocked by '+(blocked.obstruction?.label||'obstacle')
   hold=true
  }else if(pair.some(q=>q.suspended)){
   status='Waiting for a free guide';hold=true
  }else{
   const n=active.reduce((n,q)=>n+(q.crew?.length||0),0)
   status=active.length===2?'2 crews · '+n+' builder'+(n===1?'':'s'):short(t.ready?d.current.name:d.parallel.name)+' ready'
  }
 }else if(t?.ready)status=name+' ready'
 else if(t?.blocked){
  const what=t.obstruction?.label
  status=what==='player'?'Step off the building site':'Site blocked by '+(what||'obstacle')
  hold=true
 }else if(t&&!t.suspended){
  status=name+' · '+(t.ticks?percent+'% built':t.freight&&!t.freight.arrived?t.freight.stage==='site'?'Supplies on the way':'Collecting supplies':t.travel>1800?'Route blocked':'Heading to site')
  hold=t.travel>1800&&!t.ticks
 }else if(t||status==='Waiting for a free guide'||actions.every(a=>['Following','Holding','On orders','Travelling','Recovering'].includes(a))){
  status='Waiting for a free guide';hold=true
 }else if(status==='Waiting for a suggestion'||status==='Watching for new needs'){
  if(p.companions.ideas.some(o=>o.key==='reopen')){status='Reopen a workplace';hold=true}
  else if(Object.values(p.companions.snoozed||{}).some(until=>until>s.streetTick)){status='Suggestion snoozed';hold=true}
 }else if(d.idea&&status.startsWith('Collecting ')&&d.cost){
  const need=Object.entries(d.cost).map(([k,n])=>[k,n+(k==='wood'?3:0)-c.stock[k]])
   .filter(([,n])=>n>0).map(([k,n])=>n+' '+k)
  status=project(d.idea)+' · '+(need.length?'Need '+need.join(', '):'Supplies ready')
  if(status.length>37)status=project(d.idea)+' · Need '+need[0]+' + more'
  hold=!!need.length
 }else if(d.idea&&status==='Building the crew stockpile'){
  status=project(d.idea)+' · Need stockpile';hold=true
 }else if(d.idea&&/^(Mining iron for tools|Preparing iron tools)$/.test(status)){
  status=project(d.idea)+' · '+(c.stock.iron<2?'Need '+(2-c.stock.iron)+' iron':'Making tools');hold=true
 }else if(d.idea&&status==='Waiting for campfire'){
  status=project(d.idea)+' · Need campfire';hold=true
 }else if(status.startsWith('Starting in ')){
  status=(d.idea?.headline||'Next build')+' · '+Math.ceil(Math.max(0,d.due-s.streetTick)/60)+'s'
 }else hold=/^No clear|^Waiting|^All 30|^Looking for|^Collecting|^Drawing limit|^Need two/.test(status)
 return {on,actions,status,hold,percent}
}

export function growthHud({open,send,icon}){
 const card=document.createElement('aside')
 card.id='growthHud';card.hidden=true
 card.innerHTML='<button type="button" class="growthDetails" aria-label="View town growth">'+
  '<strong>'+icon+'Town growth <span aria-hidden="true">›</span></strong>'+
  '<span class="growthStatus"></span><span class="growthGuides"><span><b>Pip</b> <em></em></span><span><b>Bolt</b> <em></em></span></span></button>'+
  '<button id="growthToggle" type="button" role="switch" aria-label="Town growth" aria-checked="false"><span>Off</span></button>'
 const details=card.querySelector('.growthDetails'),toggle=card.querySelector('#growthToggle')
 const line=card.querySelector('.growthStatus'),jobs=card.querySelectorAll('em')
 details.onclick=open
 toggle.onclick=()=>send({type:'lab',op:'growth',value:toggle.getAttribute('aria-checked')!=='true'})
 document.body.append(card)
 const set=(node,text)=>{if(node.textContent!==text)node.textContent=text}
 let last
 return (s,p)=>{
  const hide=!s.camp?.crew?.town||!p.companions||!!p.room||p.onFinch||p.car>=0||p.ride>=0||!!p.transit||!!s.field?.battle?.start
  if(card.hidden!==!!hide)card.hidden=!!hide
  if(hide)return
  const {on,actions,status,hold,percent}=growthReport(s,p)
  const key=[on,...actions,status,hold,percent].join('|')
  if(key===last)return
  last=key
  toggle.setAttribute('aria-checked',String(on))
  toggle.title=on?'Pause town growth':'Resume town growth and Teamwork'
  set(toggle.firstChild,on?'On':'Off')
  set(line,status)
  actions.forEach((a,i)=>set(jobs[i],a))
  details.ariaDescription=status+'. Pip · '+actions[0]+'. Bolt · '+actions[1]
  card.dataset.mode=on?hold?'wait':'active':'off'
  card.style.setProperty('--built',percent+'%')
 }
}
