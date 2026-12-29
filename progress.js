import {products} from './village-economy.js?v=settle1'
// Stable IDs persist in the town save. The simulation alone grants rewards.
export const goals=[
 ['shop','Open for business','Build a bakery or another workplace.',1,30,6,'Buildings'],
 ['shift','First payday','Finish a paid shift inside a business.',1,50,10,'Job board'],
 ['home','Room to grow','Build a home for new residents.',1,40,8,'Buildings'],
 ['crew','Team captain','Have three followers at once.',3,40,0,'NPC lab'],
 ['settled','Good neighbors','Have four residents moved in at once.',4,60,12,'Neighborhood'],
 ['owner','Property ladder','Own a town property.',1,50,8,'Property registry'],
 ['trip','All aboard','Ride a bus or train to your destination.',1,40,0,'Bus & train'],
 ['gold','Perfect service','Earn a golden crust or three stars.',1,50,8,'Job board'],
 ['jobs','Local hiring','Have four residents employed at once.',4,60,12,'Neighborhood'],
 ['trades','New horizons','Work in two different business types.',2,70,12,'Job board'],
 ['master','Master of a trade','Complete five shifts in one trade.',5,80,16,'Job board'],
 ['district','High street','Have eight workplaces in town.',8,90,18,'Buildings'],
 ['town','Thriving town','House and employ twelve residents at once.',12,120,24,'Neighborhood']
].map(([id,name,tip,target,xp,cash,action])=>({id,name,tip,target,xp,cash,action}))
export const sandboxGoals=goals.map(g=>g.id==='trip'?{...g,name:'First street',tip:'Start NPC traffic on your own road.',action:'Motorworks'}:g)
export const rank=xp=>['Newcomer','Builder','Organizer','Developer','Planner','Town founder','City architect'][Math.min(6,Math.floor(xp/100))]
export function startCareer(s,p){
 if(!p.career){
  const c=p.career={xp:0,bank:0,claimed:0,shifts:0,trips:0,perfect:0,skills:{},done:{},counts:{}}
  for(const [plot,f] of Object.entries(s.work?.economy?.firms||{})){
   const j=f.relief
   if(j?.id!==p.account||!j.completed)continue
   const name=s.registry?.titles[plot]?.estate||f.product?.name||products[f.type]?.name||'Workshop'
   c.skills[name]=(c.skills[name]||0)+j.completed
   c.shifts+=j.completed
   if(j.golden||j.bestStars===3)c.perfect++
  }
  if(!c.shifts&&p.firstLoaf){c.shifts=1;c.skills.Bakery=1}
 }
 updateGoals(s,p)
}
export function paidShift(p,name,perfect){
 const c=p.career
 const n=c.skills[name]=(c.skills[name]||0)+1
 if(perfect)c.perfect++
 c.lastXP=15+(perfect?10:0)+(n%5===0?25:0)
 c.xp+=c.lastXP
 if(++c.shifts%3===0)c.bank+=6
 c.dirty=true
}
export function updateGoals(s,p){
 const c=p.career
 const titles=Object.values(s.registry?.titles||{})
 let settled=0,jobs=0
 // Home 8 is the commuter pool. Its workers have arrived, but live out of town.
 for(const o of s.people)if(o.resident?.moved&&o.resident.home!=null&&o.resident.home!==8){
  settled++
  if(o.resident.shop!=null)jobs++
 }
 const skills=Object.values(c.skills)
 const shop=titles.filter(t=>t.kind==='workshop').length
 const values={shop,shift:c.shifts,home:titles.filter(t=>t.kind==='house').length,
  crew:s.bots.filter(o=>o.leader===0).length+s.people.filter(o=>o.leader===0).length,
  settled,owner:+titles.some(t=>t.owner===p.account),trip:s.freeLand?+(!!s.trafficStarted):c.trips,gold:c.perfect,
  jobs,trades:skills.length,master:Math.max(0,...skills),district:shop,town:jobs}
 for(const g of goals){
  if(c.done[g.id])continue
  c.counts[g.id]=Math.min(g.target,values[g.id])
  if(c.counts[g.id]<g.target)continue
  c.done[g.id]=true
  c.xp+=g.xp;c.bank+=g.cash
 }
 c.dirty=false
}
export function claimGoals(s,p){
 const c=p.career,w=s.registry?.accounts[p.account]
 if(!c?.bank)return 'No rewards waiting.'
 if(!w)return 'Register a building to access your wallet.'
 const n=c.bank
 w.cash+=n;c.claimed+=n;c.bank=0;s.registry.version++
 return 'Town rewards · +'+n+' credits'
}
