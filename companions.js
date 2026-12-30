import {blocked,layout,station} from './evermoot.js?v=freight1'
import {parcel,parcels} from './land.js?v=plots1'
import {forget,navigate,rest} from './navigation.js?v=sides1'
import {services} from './growth-plan.js?v=ward2'
import {population} from './capacity.js?v=density1'
import {address} from './amp-language.js?v=squadflight1'

const names=['Pip','Bolt']
const modes=['team','advice','quiet']
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const free=b=>!b.building&&!b.taxi&&!b.fall&&!b.job&&!b.patrol&&!b.goal&&b.owner==null&&b.leader==null&&!(b.ride>=0)&&!b.onFinch&&!b.onTransit&&!b.grip
const remember=(c,line)=>{c.log=[line,...c.log.filter(s=>s!==line)].slice(0,4)}
const clock=s=>s.streetTick||0

// Rank options from current facts. Only the worker resolves lot, plan and guide.
function readTown(s,p,c){
 const sites=(s.sites??=[]),titles=Object.values(s.registry?.titles||{})
 const residents=s.people.filter(o=>o.resident?.moved)
 const commuters=residents.filter(o=>o.resident.home===8).length
 const seeking=residents.filter(o=>o.resident.shop==null).length
 const houses=titles.filter(t=>t.kind==='house'),homes=houses.length
 const beds=houses.reduce((n,t)=>{
  if(t.lease||t.owner!=='town'&&!t.rate)return n
  const capacity=s.neighborhood&&['B6','C6','D6','E6'].includes(parcel(t.plot-6)?.code)?1:2
  return n+Math.max(0,capacity-s.people.filter(o=>o.resident?.home===t.plot).length)
 },0)
 const firms=s.work?.economy?.firms||{}
 const shops=titles.filter(t=>t.kind==='workshop'&&firms[t.plot]&&!firms[t.plot].closed)
 const pending=sites.find(t=>!t.ready)
 const suggestions=[]
 const add=(who,key,headline,why,action,extra={})=>suggestions.push({who,key,headline,why,action,...extra})
 const count=(n,text)=>n+' '+text+(n===1?'':'s')
 c.summary=count(homes,'home')+' · '+count(shops.length,'open workplace')+' · '+count(residents.length,'resident')+' · '+seeking+' without jobs'
 const stalled=sites.find(t=>!t.ready&&t.blocked)
 if(stalled){
  const code=parcel(stalled.lot).code,label=stalled.obstruction?.label||'obstacle'
  add(1,'blocked'+code,'Lot '+code+' is blocked',label==='player'?'Step off the lot so we can finish.':'I found a '+label+' in the building area. Clear it to resume work.','Show blocker',{kind:'block'})
 }
 for(const t of titles){
  const f=firms[t.plot]
  if(!f||t.kind!=='workshop'||(t.lease?.tenant||t.owner)!==p.account)continue
  const name=t.estate||f.product?.name||'Workshop',code=parcel(t.plot-6)?.code
  const why=f.closed?'The business is closed. Review its operating settings.':f.stock===0?'The shelves are empty. Work a shift or review the restock cost.':f.relief?.ask?'An employee is waiting for your wage decision.':null
  if(why)add(1,'manage'+t.plot,name+(code?' · '+code:''),why,'Review business',{kind:'registry'})
 }
 const team=1+s.people.filter(o=>o.leader===0).length+s.bots.filter(o=>o.leader===0).length
 if(!s.freeLand&&team>4&&!p.transit&&p.car<0&&p.ride<0&&!p.gps&&!pending)
  add(1,'transit','Travel together',team+' of us won’t fit in a four-seat car. We can use the bus and train together.','Plan a trip',{kind:'transit'})
 // A workplace brings two employees. Reserve housing while the other
 // captain builds it, using the same capacity and snooze rules as live jobs.
 const incoming=s.freeLand&&pending?.founded&&!pending.suspended&&!pending.id.startsWith('House/')&&
  sites.filter(t=>!t.ready).length===1
 if(!pending||incoming){
  const vacant=s.freeLand?[]:parcels.filter(q=>!sites.some(t=>t.lot===q.lot))
  const plan=s.freeLand?s.camp?.crew?.town:null
  const room=!plan||sites.length<plan.districts*8
  // Empty roster slots and local job seekers can staff a new firm. Save
  // enough applicants for existing vacancies, including people moving in.
  const workers=population-s.people.length+s.people.filter(o=>!o.tester&&o.leader==null&&!o.building&&
   (o.resident?.shop==null||shops.some(t=>t.plot===o.resident.shop))).length
  const staffed=!plan||workers>=2*(shops.length+1)
  // Favor a short walk from the need, with a deterministic address tie-break.
  function propose(who,id,title,why){
   if(s.freeLand){
    if(!staffed&&!id.startsWith('House/')){
     add(who,'staffing','Need two available workers','There are too few workers for a new business. Free up space for more residents.','View neighborhood',{kind:'town'})
     return
    }
    const bot=[who,1-who].find(i=>free(s.bots[i]))
    if(bot!=null&&sites.length<30)add(who,'build-'+id,title,why,names[bot]+' · Find a site',{kind:'build',id,bot})
    return
   }
   const anchor=sites.find(t=>t.ready&&(layout(t).b.family==='House')===(who===1))
   const origin=anchor?parcel(anchor.lot,sites):{x:10,z:11}
   const options=vacant.slice().sort((a,b)=>distance(a,origin)-distance(b,origin)||a.lot-b.lot)
   const lot=options.find(q=>!blocked(s,{lot:q.lot,id}))
   if(!lot)return
   const prior=c.ideas.find(o=>o.id===id&&o.lot===lot.lot)?.bot
   const bot=prior!=null&&free(s.bots[prior])?prior:free(s.bots[who])?who:free(s.bots[1-who])?1-who:null
   add(who,'build-'+id+'-'+lot.lot,title+' · '+lot.code,why+(bot==null?' Both guides are busy.':' I checked the lot. It’s clear.'),bot==null?'Check guides':names[bot]+' · Build on '+lot.code,{kind:'build',id,lot:lot.lot,bot})
  }
  // A home may finish before its partner's workplace. Workers can already
  // be moving in, so count those reserved beds toward the incoming demand.
  const short=plan?homes*2<Math.min(workers,2*(shops.length+Number(!!incoming))):!homes&&shops.length
  if(room&&(short||commuters>beds)){
   const choices=[['cottage','a cottage'],['terrace','a brick townhouse'],['villa','a courtyard villa'],['commoner','a family home']]
   const [id,label]=choices[s.freeLand?homes%choices.length:0]
   propose(0,'House/'+id,'Build '+label,incoming?'The new '+layout(pending).b.name+' will need housing for its workers.':commuters?count(commuters,'commuter')+' from outside town. Let’s offer local housing.':'We need another home for local workers.')
  }
  if(room&&!pending&&!shops.length){
   if(!titles.some(t=>t.kind==='workshop'))propose(1,'Workshop/bakery','Start a bakery',homes?'We have homes but no workplaces. A bakery adds jobs.':'A bakery gives you a paid shift and gets the town hiring.')
   else add(1,'reopen','No open workplaces','Review closed businesses before adding another.','Review businesses',{kind:'registry'})
  }else if(room&&!pending&&seeking&&(!plan||!sites.some(t=>t.id==='Market/generalStore'))&&shops.every(t=>residents.filter(o=>o.resident.shop===t.plot).length>=2)){
   propose(1,'Market/generalStore','Open a market',seeking+' residents have no job and the open workplaces are fully staffed.')
  }else if(room&&!pending&&homes&&shops.length&&!sites.some(t=>t.id==='Market/generalStore')){
   propose(1,'Market/generalStore','Add a general store','We have homes and work. A market would add another shopping choice.')
  }
  // Grow local services only once there are households to support them.
  if(room&&!pending&&s.freeLand&&homes&&commuters<=beds&&shops.length&&sites.some(t=>t.id==='Market/generalStore')&&!suggestions.some(i=>i.kind==='build')){
   const locals=residents.filter(o=>o.resident.home!==8).length
   const serves=family=>sites.some(t=>t.ready&&t.id.startsWith(family+'/'))
   if(locals>=4&&!serves('Medical'))propose(0,'Medical/healerHut','Open a healer’s hut',locals+' locals have no clinic. We can provide care kits and jobs.')
   else if(locals>=6&&!serves('School'))propose(1,'School/village','Build a village school',locals+' residents live here. A school adds teaching jobs and study kits.')
   // A player-built market can be the first employer. Later, backfill a
   // lost bakery before expanding the trades. Count player bakeries too.
   else if(plan&&locals>=2&&!sites.some(t=>t.id==='Workshop/bakery'||firms[6+t.lot]?.recipe))
    propose(1,'Workshop/bakery','Start a bakery','Local bakers can supply bread and two more jobs.')
   else if(locals>=8&&shops.length>=4&&shops.length<4*plan?.districts){
    // Each workplace brings two jobs. The existing housing rule pairs it
    // with a home, so a shortage of beds always takes priority.
    const next=services.find(([id])=>!sites.some(t=>t.id===id))
    if(next)propose(1,...next)
   }
  }
  if(room&&plan&&!pending&&workers<2*shops.length&&!suggestions.some(i=>i.kind==='build'||i.key==='staffing'))
   add(1,'staffing','Need more local workers','Existing jobs need workers first. Free up space for more residents.','View neighborhood',{kind:'town'})
  const bakery=sites.find(t=>t.ready&&firms[6+t.lot]?.recipe&&!firms[6+t.lot].closed)
  if(!pending&&bakery&&!p.career.shifts)add(0,'shift'+bakery.lot,'Your first shift','The bakery on '+parcel(bakery.lot).code+' is open. I can take you to its door.','Visit bakery',{kind:'visit',lot:bakery.lot})
  if(s.freeLand?sites.length>=30:vacant.length===0)add(1,'full','Every lot is in use','Check which properties can be improved before clearing land.','Review property',{kind:'registry'})
 }
 if(p.career.bank)add(0,'rewards','Collect '+p.career.bank+' credits','You have town rewards waiting. They’re separate from your wages.','Open Goals',{kind:'goals'})
 if(!suggestions.length&&!pending&&homes&&shops.length)add(0,'routines','Follow the commute','See which residents have work, where they live and how they travel.','View neighborhood',{kind:'town'})
 const active=suggestions.filter(o=>!(c.snoozed?.[o.key]>clock(s)))
 c.ideas=active.slice(0,4)
 // The crew reads this same shortlist. Keep its next job in view even
 // when four player businesses are asking for attention.
 if(s.freeLand){
  const next=active.find(o=>o.kind==='build')||active.find(o=>o.key==='staffing')
  if(next&&!c.ideas.includes(next))c.ideas[3]=next
 }
}

export function observe(s,p){
 const c=p.companions??={mode:'team',log:[],ideas:[]}
 if(c.mode==='quiet'){c.ideas=[];return}
 readTown(s,p,c)
 const top=c.ideas[0]
 if(top&&c.last!==top.key&&clock(s)>=(c.next||0)&&!p.room&&p.car<0&&p.ride<0&&!p.transit&&!p.gps&&!p.fall&&!p.onFinch){
  c.last=top.key;c.next=clock(s)+1800;c.showUntil=clock(s)+720
 }
}

export function companionRequest(s,plan,p,m){
 const c=p.companions
 const op=m.lab?.op
 if(op==='companionMode'){
  if(!modes.includes(m.lab.value))return 'Choose a companion mode.'
  c.mode=m.lab.value;c.showUntil=0;c.last=null;observe(s,p)
  return {team:'Teamwork on. Free guides act on town needs.',advice:'Advice only. Guides wait for instructions.',quiet:'Companions quiet. Direct commands still work.'}[c.mode]
 }
 if(op==='companionSkip'||op==='companionAccept'){
  if(c.mode==='quiet')return 'Companions are quiet.'
  observe(s,p)
  const idea=c.ideas.find(o=>o.key===m.lab.key)
  if(!idea)return 'Town conditions changed. Check the latest suggestions.'
  c.showUntil=0
  if(op==='companionSkip'){
   c.snoozed??={};c.snoozed[idea.key]=clock(s)+18000;observe(s,p)
   return 'Suggestion snoozed for five minutes of play.'
  }
  if(idea.kind==='visit')return station(s,plan,p,{op:'visitSite',lot:idea.lot})
  if(idea.kind!=='build'||idea.bot==null||idea.bot!==m.lab.bot)return 'Guide availability changed. Check Companions.'
  const reply=station(s,plan,p,{op:'blueprint',value:idea.id,lot:idea.lot,bot:idea.bot})
  if(s.sites.some(t=>t.lot===idea.lot&&t.id===idea.id))remember(c,reply)
  observe(s,p)
  return reply
 }
 if(!m.text)return
 const {line:q,bot:n}=address(m.text)
 if(q==='open companions')return 'openCompanions'
 if(!/^(what (should (we|i) (do|build)( next)?|does (the |our |my )?town need|s next|next)|whats next|any (ideas|suggestions|advice)|what (do you recommend|do you suggest|can we improve|should i focus on|does tiny town need|is happening in town)|whats happening in town|how can (we|i) improve (tiny town|our town|the town)|suggest (an improvement|something)|(how is|hows) (the |our |my )?town( doing)?|town report|town status|companion(s| advice)|help the town)$/.test(q))return
 if(c.mode==='quiet')return 'Companions are quiet. Change mode in Town → Companions.'
 observe(s,p)
 if(c.mode==='team'&&s.camp?.crew?.enabled&&s.camp.crew.town?.enabled&&s.bots.every(o=>o.leader===0))
  return {question:names[n<0?0:n]+' · We’re following you',steps:[c.summary,'Choose “Dismiss squad” to release all followers so we can resume town work.'],options:['Dismiss squad','Open town growth']}
 const a=c.ideas.find(o=>o.who===n)||c.ideas[0]
 return {question:(n<0?names[a?.who??0]:names[n])+' · '+(a?.headline||'Town report'),steps:[c.summary,a?.why||'No urgent changes. Check the current projects.'],options:['Open companions']}
}

// A supporting guide keeps no reservation. Explicit orders always have priority.
export function helpBuild(s,plan,b,n,dt){
 const c=s.players[0]?.companions
 if(!c)return false
 const task=c.mode==='team'&&free(b)&&b.order!=='wait'&&b.order!=='home'&&
  s.sites.find(t=>!t.ready&&!t.suspended&&t.bot===1-n&&!t.blocked&&!t.founded)
 const door=task&&(task.placement||layout(task)).door
 const target=door&&{x:door.x+(door.nx||0)*1.65-(door.nz??-1)*(n?2:-2),z:door.z+(door.nz??-1)*1.65+(door.nx||0)*(n?2:-2)}
 if(!task||distance(b,target)>35||Math.abs(target.z-b.z)>28){
  if(b.support){
   if(free(b)&&b.order!=='wait'&&b.order!=='home'&&c.mode==='team'&&s.sites.some(t=>t.lot===b.support.lot&&t.ready)){
    const [x,z]=b.support.origin
    if(!plan.blocks.some(([,u,v,w,d])=>Math.abs(x-u)<w/2+.5&&Math.abs(z-v)<d/2+.5))b.goal=b.support.origin
   }
   if(!b.goal&&!b.job&&!b.building&&b.leader==null)forget(b)
   delete b.support
  }
  return false
 }
 if(b.support?.lot!==task.lot){
  b.support={lot:task.lot,ticks:0,origin:[b.x,b.z]}
  forget(b)
 }
 const a=b.support
 if(++a.ticks>1500){a.working=false;return false}
 a.working=distance(b,target)<.85&&!b.air&&!b.traverse
 if(!a.working)navigate(s,plan,b,target,5,dt)
 else{
  rest(s,plan,b,dt);b.a=Math.PI
  // Extra effort counts only while the assigned builder is working too.
  if(s.bots[task.bot].atWork&&task.ticks>0&&task.ticks<359&&
    (b.profession?.links.player?.trust>=3?a.ticks%3!==0:a.ticks%2===0)){
   task.ticks++
   if(!task.assisted){
    task.assisted=true
    remember(c,names[n]+' teamed up with '+names[task.bot]+' on '+parcel(task.lot).code+'.')
   }
  }
 }
 return true
}
