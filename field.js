import {rayHit,pointHit} from './hulls.js?v=ops11'
import {formationRequest,deploy,startBattle,rankOrder,trackBattle} from './squad-battle.js?v=ops12'
import {rollCall} from './character-names.js?v=roster1'
import {fieldPlan,weaponFor,loadouts,roleSpawn} from './field-language.js?v=ops11'
import {forget,navigate,rest} from './navigation.js?v=ops10'
import {clear} from './traversal.js?v=ops10'
import {terrain} from './terrain.js?v=high1'
import {launch} from './people.js?v=ops12'
import {waypoints} from './walk-to.js?v=ops11'
import {enlist} from './squad.js?v=ops12'
import {layout,library} from './evermoot.js?v=ops12'
import {parcel} from './land.js?v=plots1'
import {advanceFight,cancelFight,defense,engage,separate,windup} from './brawl.js?v=ops11'
import {decide,shelter,shieldDamage,wallSlot} from './field-brain.js?v=ops11'
import {approachNode,candidates,reservations,strikeNode,reach} from './gather.js?v=ops11'
import {nodes,standing} from './forest.js?v=ops11'
import {campStatus,harvestCache} from './camp.js?v=ops11'
import {teamRequest,sideKeys,teamSummary} from './team-orders.js?v=ops11'

const names=['pip','bolt'],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const title=v=>v[0].toUpperCase()+v.slice(1)
const xy=o=>({x:o.x,z:o.z})
const level=o=>o.y??terrain(o.x,o.z)
export const present=o=>o&&!o.fall&&!o.hidden&&!o.room&&!o.onFinch&&!o.onTransit&&!o.transit&&!o.boarding&&!(o.ride>=0)&&!(o.car>=0)&&!o.resident?.inside&&o.resident?.phase!=='home'&&!o.job&&!o.taxi&&!o.building&&!o.grip&&!o.atWork&&!o.resident?.shiftPay
function actors(s,i){
 const roster=new Map([['player',s.players[i]],['pip',s.bots[0]],['bolt',s.bots[1]]])
 if(s.operation&&s.players[1])roster.set('wing',s.players[1])
 for(const o of s.people)roster.set('walker '+(o.id+1),o)
 return roster
}
function location(s,p,name){
 if(['camp','campfire','camp fire','base','stockpile','palisade'].includes(name)){
  const kind=['stockpile','palisade'].includes(name)?name:'fire'
  const item=s.camp?.items.filter(o=>o.kind===kind).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  return item&&xy(item)
 }
 if(['area','here','this area','area around me','area around here','area here','around','this spot','nearby','position','this position','plaza'].includes(name))return name==='plaza'?{x:10,z:1}:xy(p)
 if(['vehicle','my car','car','nearest car','nearest vehicle'].includes(name)){
  const car=s.cars.slice().sort((a,b)=>dist(p,a)-dist(p,b))[0]
  if(car)return xy(car)
 }
 if(['waypoint','map pin','pin','gps','there','marker','destination','gps waypoint'].includes(name))return p.gps&&xy(p.gps)
 const site=s.sites?.filter(t=>t.ready&&[t.id.split('/').at(-1),parcel(t.lot,s.sites)?.code,layout(t).b.name].some(n=>n?.toLowerCase()===name)).sort((a,b)=>dist(p,a.placement?.door||layout(a).door)-dist(p,b.placement?.door||layout(b).door))[0]
 if(site)return xy(site.placement?.door||layout(site).door)
}
function point(s,plan,center,r,angle){
 for(const scale of [1,.7,.45])for(const a of [angle,angle+.33,angle-.33]){
  const x=center.x+r*scale*Math.cos(a),z=center.z+r*scale*Math.sin(a)
  if(clear(s,plan,x,z,terrain(x,z)))return {x,z}
 }
}
const available=(o,i)=>present(o)&&(!o.resident||o.leader===i)&&(o.owner==null||o.owner===i)&&(o.leader==null||o.leader===i)
function manage(s,plan,i,request,spawn){
 const p=s.players[i],old=p.teams
 if(request.op==='status')return old?teamSummary(old):'Say “split into two teams” to give Pip and Bolt their own squads.'
 if(request.op==='merge'&&!old)return 'The squad is already together.'
 if(!present(p)||p.convoy||p.traverse||p.air||s.bots.some(b=>!available(b,i)))return 'Both guides and you need to be free on foot to organize teams.'
 const roster=actors(s,i)
 const original=old?.flatMap(sideKeys).map(k=>roster.get(k)).filter(Boolean)||[]
 if(original.some(o=>!available(o,i)))return 'Wait for your squad to return or recover before changing teams.'
 if(request.op==='assign'){
  if(s.field?.battle?.ready)return 'Start the battle or say “Both teams cease fire” before moving recruits.'
  const {id,side}=request,unit=old[side],o=s.people[id]
  if(!unit||!o||!available(o,i)||o.leader!==i&&!o.tester)return 'Choose a free recruit and a team, like “Finn join Pip”.'
  if(unit.ids.includes(id))return 'Walker '+(id+1)+' is already with '+title(names[side])+'.'
  if([...original,o].some(q=>q.fight||q.tactic?.op==='attack')||s.field.shots.length)return 'Say “Everyone cease fire” before changing sides.'
  const captain=s.bots[side]
  const tactic=captain.tactic
  if(captain.leader!==i||tactic?.target==='walker '+(id+1))return 'Regroup that team before adding this recruit.'
  for(const t of old)t.ids=t.ids.filter(n=>n!==id)
  unit.ids.push(id);enlist(o,i);forget(o)
  o.kit={...o.kit,color:unit.color}
  if(tactic){
   o.tactic=structuredClone(tactic)
   delete o.tactic.rank
   if(tactic.op==='guard')o.tactic.angle+=Math.PI/unit.ids.length
   if(tactic.op==='patrol')o.tactic.index=(tactic.index+1)%tactic.path.length
   if(tactic.op==='hold')o.tactic.center=point(s,plan,tactic.center,1.5,unit.ids.length*2.4)||xy(o)
  }
  return teamSummary(old)
 }
 if(request.op==='colors'){
  old.forEach((t,j)=>{
   t.color=request.colors[j]
   for(const k of sideKeys(t,j)){
    const o=roster.get(k)
    o.kit={...o.kit,color:t.color}
   }
  })
  return teamSummary(old)
 }
 const pool=s.people.filter(o=>o.leader===i||o.tester&&o.leader==null&&available(o,i)&&!o.resident)
 if(request.op==='split'&&pool.some(o=>!available(o,i)))return 'Wait for your followers to be free on foot before splitting up.'
 // Provision practice walkers on a staged list so a blocked spawn cannot
 // leave half a squad in the world. Do not draft people from their jobs.
 if(request.op==='split'&&pool.length<2){
  const people=s.people.slice()
  spawn({...s,people},plan,p,pool.length?1:4,true)
  const added=people.slice(s.people.length)
  if(pool.length+added.length<2)return 'Need one follower per guide. Make room nearby or recruit two walkers.'
  s.people.push(...added);pool.push(...added)
 }
 const group=request.op==='merge'?original:[...s.bots,...pool]
 s.field??={shots:[]}
 delete s.field.battle
 const refreshed=actors(s,i)
 s.field.shots=s.field.shots.filter(q=>!group.includes(refreshed.get(q.from))&&!group.includes(refreshed.get(q.to)))
 for(const o of group){cancelFight(o);enlist(o,i);forget(o)}
 for(const o of s.bots)Object.assign(o,{owner:i,goal:null,patrol:false})
 p.guide=0
 if(request.op==='merge'){
  delete p.teams
  return 'Squads merged · '+group.length+' following you.'
 }
 // Keep membership separate from equipment so a disguise or a change of
 // uniform can never redirect the next order to the opposite side.
 p.teams=request.colors.map((color,j)=>{
  const recruits=pool.filter((_,n)=>n%2===j)
  for(const o of [s.bots[j],...recruits])o.kit={...o.kit,color}
  return {color,formation:'column',ids:recruits.map(o=>o.id),rally:{x:p.x,z:p.z,a:p.a}}
 })
 return teamSummary(p.teams)
}
// Validate the entire utterance, including group membership and both sides of
// a duel, before assigning anyone. The client can send only words.
export function issue(s,plan,i,text,miss,spawn){
 const teams=s.players[i].teams
 const role=roleSpawn(text)
 if(role){
  const {style,count}=role,player=s.players[i],kit=loadouts[style]
  if(count<1||count>32)return 'Choose 1 to 32 recruits.'
  if(!present(player)||player.air||player.traverse)return 'Spawn recruits on foot outdoors.'
  const people=s.people.slice()
  if(spawn({...s,people},plan,player,count,true,true)!==count)return 'Not enough open ground or room for those recruits.'
  const recruits=people.slice(s.people.length)
  for(const o of recruits)o.kit={style,weapon:kit.weapon}
  s.people.push(...recruits)
  s.field??={shots:[]}
  return kit.label+' · '+rollCall(recruits)
 }
 const deployment=formationRequest(text,teams)
 if(deployment)return deployment.error||deploy(s,plan,i,deployment,available)
 const team=teamRequest(text,teams)
 if(team?.error)return team.error
 if(team?.op)return manage(s,plan,i,team,spawn)
 const request=fieldPlan(team?.text??text)
 if(!request)return
 if(request.error)return miss&&request.error.startsWith('Choose one outfit')?miss(request.error):request.error
 const p=s.players[i],roster=actors(s,i),keys=[...roster.keys()].slice(1)
 const arena=s.field?.battle
 if(arena?.ready&&teams&&request.steps.length===1&&request.steps[0].op==='spar'&&['guides','squad','followers','all'].includes(request.steps[0].who)){
  if(teams.flatMap(sideKeys).some(k=>!available(roster.get(k),i)||!roster.get(k).tactic?.rank))return 'Wait for both squads to be ready.'
  startBattle(s,s.players[i])
  return 'Both squads ready · 3 seconds'
 }
 const taken=[],caches=new Set(),claims=reservations(s)
 for(const a of roster.values()){
  if(a.tactic?.op==='cover')taken.push(a.tactic.center)
  if(a.tactic?.op==='forage')caches.add(a.tactic.id)
 }
 const changes=[],notes=[],kits=new Map(),assigned=new Set()
 const followers=keys.filter(k=>roster.get(k).leader===i)
 const squad=followers.length?followers:names
 const sides=teams?.map(sideKeys)
 const side=k=>sides?.findIndex(g=>g.includes(k))??-1
 const teamIndex=k=>teams?.findIndex(t=>k===t.color+' team'||k===t.color+' squad')??-1
 const friendly=(a,b)=>side(a)>=0&&side(a)===side(b)
 const weapon=k=>weaponFor({kit:kits.get(k)||roster.get(k).kit})
 const select=k=>{
  if(k.endsWith(' solo'))return [k.split(' ')[0]]
  if(teams){
   const j=names.includes(k)?names.indexOf(k):teamIndex(k)
   if(j>=0)return sides[j].slice()
   if(k==='guides'||k==='squad'||k==='followers')return sides.flat()
   if(/ (team|squad)$/.test(k))return []
  }
  if(roster.has(k))return [k]
  if(k==='squad'||k==='followers')return squad
  if(k==='guides')return names
  if(k==='recruits'||k==='walkers')return keys.slice(2).filter(n=>roster.get(n).leader===i||roster.get(n).tester)
  const all=[...new Set([...names,...followers,...keys.slice(2).filter(n=>roster.get(n).tester)])]
  if(k==='all')return all
  if(/ (team|squad)$/.test(k))return all.filter(n=>(kits.get(n)||roster.get(n).kit)?.color===k.split(' ')[0])
  if(Object.hasOwn(loadouts,k))return all.filter(n=>(kits.get(n)||roster.get(n).kit)?.style===k)
  const types={archers:'Ranged',infantry:'Melee',gunners:'Guns'}
  return all.filter(n=>k==='ranged'?weapon(n).speed:weapon(n).category===types[k])
 }
 function dress(k,kit){
  const next={...(kits.get(k)||roster.get(k).kit),...kit}
  kits.set(k,next)
 }
 function assign(k,tactic){
  const o=roster.get(k)
  if(assigned.has(k))return false
  assigned.add(k)
  changes.push(()=>{
   cancelFight(o)
   if(k!=='player'){
    enlist(o,i);forget(o)
    if(names.includes(k)){o.owner=i;o.goal=null;o.patrol=false;p.guide=names.indexOf(k)}
    if(tactic)o.tactic=tactic
   }
   if(tactic?.op==='attack'&&k==='player')p.aim=tactic.target
  })
  return true
 }
 const duplicate='Give each fighter one movement or combat order at a time.'
 for(const step of request.steps){
  const {who,op,meters}=step
  let group=select(who),target=step.target
  if(!group.length)return teams?'Choose '+teams[0].color+', '+teams[1].color+' or both teams.':'No matching fighters. Spawn walkers or equip a group first.'
  if(group.some(k=>!roster.has(k)))return 'Roster changed. Split into two teams again.'
  if(op==='cease'){
   changes.push(()=>{
    for(const k of group){const o=roster.get(k);cancelFight(o);delete o.tactic;delete o.aim;forget(o)}
    s.field.shots=s.field.shots.filter(a=>!group.includes(a.from)&&who!=='all')
    if(who==='all'||who==='player'){cancelFight(p);delete p.aim;delete p.hostile}
   })
   notes.push('Standing down');continue
  }
  if(['nearest','nearest target','nearest walker','nearest npc','closest','closest target','closest walker','target'].includes(target)){
   const first=roster.get(group[0])
   target=keys.filter(k=>!group.includes(k)&&!friendly(group[0],k)&&(!/walker|npc/.test(target)||k.startsWith('walker'))&&present(roster.get(k))).sort((a,b)=>dist(first,roster.get(a))-dist(first,roster.get(b)))[0]
  }
  const rival=teamIndex(target)
  const versus=teams&&(
   op==='spar'&&sides.every(g=>g.every(k=>group.includes(k)))||
   op==='duel'&&(rival>=0||group.length>1&&names.includes(target)))
  if(versus){
   if(op==='duel'){
    const j=rival>=0?rival:names.indexOf(target)
    if(group.some(k=>side(k)===j))return 'Choose the opposite team.'
   }
   group=sides.flat()
  }
  if(teams&&['attack','duel'].includes(op)&&!versus&&group.some(k=>rival>=0?side(k)===rival:friendly(k,target)))return 'That target is on your side. Choose the opposite team.'
  if(teams&&op==='spar'&&!versus&&group.length>1&&group.every(k=>friendly(group[0],k)))return 'Use “both teams fight each other” to face the other squad.'
  if((op==='guard'||op==='patrol')&&rival>=0)target=names[rival]
  if(!versus&&['guard','attack','duel'].includes(op))group=group.filter(k=>k!==target)
  if(!group.length)return 'Choose a different target.'
  if(meters!=null&&(meters<2||meters>60))return 'Choose a distance from 2 to 60 metres.'
  if(!teams&&op==='attack'&&/ (team|squad)$/.test(target)){
   const rival=select(target),first=roster.get(group[0])
   target=rival.filter(k=>!group.includes(k)&&present(roster.get(k))).sort((a,b)=>dist(first,roster.get(a))-dist(first,roster.get(b)))[0]
  }
  const victim=roster.get(target)
  if(victim&&!present(victim))return title(target)+' is busy or recovering.'
  if(['attack','duel'].includes(op)&&!victim&&rival<0)return 'Name a target, like Bolt, me or Mira.'
  if(op==='duel'&&!versus&&group.length!==1)return 'Name one opponent or say “fight each other”.'
  if(op==='spar'&&group.length<2)return 'Choose two fighters, like Pip and Bolt.'
  const center=['guard','patrol','post'].includes(op)&&!victim?location(s,p,target):null
  if(['guard','patrol','post'].includes(op)&&!center&&!victim){
   const reason='Choose here, a finished building or a waypoint on the map.'
   if(!miss||/\b(?:pin|gps|waypoint|marker|there|walker|destination|camp|campfire|base|stockpile|palisade)\b/.test(target)||library.some(b=>b.name.toLowerCase()===target||b.id.split('/').at(-1)===target))return reason
   return miss(reason)
  }
  if(op==='duel'&&!versus)group.push(target)
  if(teams&&op==='regroup')changes.push(()=>{
   for(const j of [0,1])if(group.includes(names[j]))delete teams[j].rally
  })
  if(op==='formation')changes.push(()=>{
   const shape=({wall:'line',triangle:'wedge',v:'wedge',circle:'ring'}[step.shape]||step.shape)
   if(!teams)p.formation=shape==='shield wall'?'line':shape
   else for(const j of [0,1])if(group.includes(names[j]))teams[j].formation=shape==='shield wall'?'line':shape
  })
  for(const [j,k] of group.entries()){
   const o=roster.get(k)
   if(!available(o,i)||p.convoy?.bot===names.indexOf(k)||k==='player'&&s.crate.holder===i)return title(k)+' is unavailable. Choose a free fighter on foot.'
   if(op==='kit'){dress(k,step.kit);continue}
   if(step.weapon)dress(k,{weapon:step.weapon})
   if(step.shoot&&!weapon(k).speed)dress(k,{weapon:'bow'})
   let tactic
   if(['spar','attack','duel'].includes(op)){
    if(versus||rival>=0){
     const goals=sides[versus?1-side(k):rival].filter(n=>present(roster.get(n))&&roster.get(n).leader===i)
     if(!goals.length)return 'No opposing fighters are available.'
     const rank=versus?sides[side(k)].indexOf(k):j
     tactic={op:'attack',target:goals[rank%goals.length],goals}
    }else{
     const enemy=op==='attack'?target:group[(j+1)%group.length]
     tactic={op:'attack',target:enemy}
    }
   }else if(op==='harvest'){
    if(!s.camp)return 'Gathering requires a camp.'
    const {weight,capacity}=campStatus(s.camp,p)
    if(weight>=capacity)return 'Pack full. Deposit your supplies first.'
    for(const q of candidates(s,o,step.kind).filter(q=>!claims.has(q.id)).slice(0,5)){
     const center=approachNode(s,plan,o,q)
     if(!center)continue
     claims.add(q.id)
     tactic={op,id:q.id,kind:q.resource,center,best:dist(o,center),stuck:0,elapsed:0,gained:0}
     break
    }
    if(!tactic)return 'No reachable '+step.kind+' for that many gatherers. Send a smaller group.'
   }else if(op==='forage'){
    const choices=s.camp?.caches.filter(c=>c.ready&&!caches.has(c.id)).sort((a,b)=>dist(o,a)-dist(o,b))||[]
    const cache=choices.find(q=>dist(o,q)<=4||waypoints(s,plan,o,q))
    if(!cache)return 'No reachable supplies for that many scavengers. Send one guide or wait for caches to refill.'
    const {weight,capacity}=campStatus(s.camp,p)
    if(weight>=capacity)return 'Pack full. Deposit your supplies first.'
    caches.add(cache.id);tactic={op,id:cache.id,center:xy(cache),best:dist(o,cache),stuck:0}
   }else if(op==='cover'){
    const enemy=[...roster.entries()].filter(([id,n])=>n.tactic?.op==='attack'&&!friendly(k,id)&&n.tactic.target===k).sort((a,b)=>dist(o,a[1])-dist(o,b[1]))[0]?.[1]
    const face=enemy||{x:p.x+Math.sin(p.a)*28,z:p.z-Math.cos(p.a)*28}
    const q=shelter(s,plan,o,face,taken,sight)
    if(!q)return 'No clear cover for this group. Face a nearby palisade, barricade or parked car.'
    taken.push(q);tactic={op,center:q,face:xy(face)}
   }else if(op==='formation'&&step.shape==='shield wall'){
    const unit=side(k),lane=teams&&unit!==-1&&!group.includes(names[1-unit])?(unit?1:-1)*Math.max(1.9,group.length*.55):0
    tactic={op:'wall',index:j,count:group.length,lane}
   }else if(op==='guard'||op==='patrol'){
    const offset=teams&&side(k)===1&&!group.includes(names[0])?.5:0
    const r=meters||(op==='guard'?2.5:7),base=victim||center,angle=(j+offset)*2*Math.PI/group.length
    const path=[]
    if(op==='patrol')for(let a=0;a<8;a++){
     const q=point(s,plan,base,r,angle+a*Math.PI/4)
     if(q)path.push(q)
    }
    if(op==='patrol'&&path.length<2)return 'Not enough clear ground. Try a smaller patrol.'
    tactic={op,center:xy(base),r,angle,path,index:0,target:op==='guard'&&victim?target:null}
   }else if(op==='post'){
    const base=victim||center,r=j?1.55*Math.ceil(j/7):0
    const end=point(s,plan,base,r,j*2.4)
    if(!end)return 'No clear space at that destination.'
    tactic={op:'hold',center:end}
   }else if(op==='move'||op==='hold'){
    const dir=step.direction||'',side=/left/.test(dir)?-1:/flank|right/.test(dir)?1:0
    const angle=p.a+side*Math.PI/2+(/retreat|back|withdraw/.test(dir)?Math.PI:0)
    const end=op==='hold'?xy(o):point(s,plan,o,meters||8,angle-Math.PI/2)
    if(!end)return 'No open ground in that direction.'
    tactic={op:'hold',center:end}
   }
   if(k==='player'&&tactic?.op!=='attack')return 'Choose Pip, Bolt or a recruit for that order.'
   if(!assign(k,tactic))return duplicate
  }
  const label=op==='harvest'?'Gather '+step.kind:op==='kit'?[step.kit.color,loadouts[step.kit.style]?.label||step.kit.style,step.kit.weapon].filter(Boolean).join(' · ')||'original outfit':op==='move'?step.direction:op==='formation'?step.shape:op
  const address=teams&&group.length>1?(versus||who==='guides'?'Both teams':names.includes(who)?title(who)+'’s team':title(who))+' ('+group.length+')':title(who)
  notes.push(address+' · '+label+(step.target?' '+(target||step.target):''))
 }
 s.field??={shots:[]}
 if(request.steps.some(({op})=>['spar','duel','attack'].includes(op)))s.field.round=(s.field.round??0)+1
 for(const [k,kit] of kits){
  const o=roster.get(k)
  if(kit.weapon!==o.kit?.weapon)cancelFight(o)
  o.kit=kit
 }
 for(const apply of changes)apply()
 if(arena&&request.steps.some(step=>step.op!=='kit')&&teams?.flatMap(sideKeys).some(k=>!roster.get(k)?.tactic?.rank&&!roster.get(k)?.fall)){
  delete s.field.battle
  for(const o of roster.values())if(o.tactic?.rank){
   if(arena.ready||s.streetTick<arena.start)delete o.tactic
   else delete o.tactic.rank
   delete o.shieldWall
  }
 }
 if(p.aim&&assigned.has('player')){
  const message=strike(s,plan,roster,'player',p.aim)
  if(message)notes.push(message)
 }
 return notes.join('  /  ')
}
export function sight(s,plan,a,b){
 const n=Math.ceil(dist(a,b)*2)
 for(let k=1;k<n;k++){
  const t=k/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t
  if(terrain(x,z)>y||plan.blocks.some(([,cx,cz,w,d,h])=>Math.abs(cx-x)<w/2&&Math.abs(cz-z)<d/2&&terrain(x,z)+(h||4)>y)||
    s.cars.some(c=>Math.hypot(c.x-x,c.z-z)<1.2&&Math.abs((c.y||0)+.85-y)<.95))return false
 }
 return true
}
const chest=o=>({...xy(o),y:level(o)+1.1})
// A team battle is a single round. Once an opponent has been knocked down,
// standing back up never adds them to the target list again.
function retireTarget(o,key,roster){
 const t=o.tactic
 if(t?.op!=='attack')return
 if(t.goals)t.goals=t.goals.filter(k=>k!==key&&present(roster.get(k))&&roster.get(k).leader===o.leader)
 if(t.target!==key)return
 cancelFight(o)
 if(t.goals?.length)t.target=t.goals.slice().sort((a,b)=>dist(o,roster.get(a))-dist(o,roster.get(b)))[0]
 else if(t.rank)o.tactic={op:'hold',rank:t.rank,center:xy(o)}
 else delete o.tactic
}
function impact(s,roster,from,to,power,origin,move='shoot',side=1,blocked=false){
 const o=roster.get(to),p=roster.get('player')
 if(!present(o))return
 const d=dist(o,origin)||1
 const dx=(o.x-origin.x)/d,dz=(o.z-origin.z)/d
 if(s.conquest&&o.plating>0){
  const stopped=Math.min(power,o.plating)
  o.plating-=stopped;power-=stopped
  if(!power){o.flash=.13;return}
 }
 if((o===p||s.operation&&to==='wing')&&o.barrier>0){
  const stopped=Math.min(power,p.barrier)
  power-=stopped;p.barrier-=stopped
  if(!power)return
 }
 if(from==='wing'&&s.operation&&s.players[1])s.players[1].hitCount=(s.players[1].hitCount||0)+1
 if(from==='player')p.hitCount=(p.hitCount||0)+1
 const protectedPower=shieldDamage(o,roster,dx,dz,power)
 if(protectedPower<power){power=protectedPower;blocked=true}
 o.hp=Math.max(0,(o.hp??100)-power);o.flash=blocked?.08:.21;o.heal=4
 s.field.hitId=(s.field.hitId??0)+1
 o.hit={id:s.field.hitId,phase:0,side,move,power,blocked,dx,dz,ko:!o.hp}
 const impulse=blocked?1.4:Math.min(6.4,2.5+power*.13)
 if(o.hp>0){
  if(!(s.conquest&&o.armorUnit)&&!o.air&&!o.traverse){o.vx=dx*impulse;o.vz=dz*impulse}
  if(!blocked&&o.fight&&o.fight.phase<o.fight.contact&&power>=19)delete o.fight
  return
 }
 if(s.conquest&&o.armorUnit){o.hp=0;return}
 launch(o,dx,dz,Math.min(9,3.4+power*.11))
 o.fall.until=10
 cancelFight(o);delete o.tactic;delete o.aim;delete o.shieldWall;delete o.decision
 if(o===p&&s.crate.holder===0){s.crate.holder=-1;if(p.step===3)p.step=2}
 for(const a of roster.values()){
  if(a.fight?.target===to||a.tactic?.bout?.target===to)cancelFight(a)
  retireTarget(a,to,roster)
  if(a.aim===to)delete a.aim
 }
 s.field.shots=s.field.shots.filter(q=>q.to!==to&&q.from!==to)
 if(!s.field.battle)p.notice=(roster.get(from)?.name||title(from))+' knocked out '+(o.name||title(to))+' · 10 s'
}
function contact(s,plan,roster,k,f){
 const o=roster.get(k),b=roster.get(f.target),w=weaponFor(o)
 if(!present(b)||w.name!==f.weapon||o.air||o.traverse)return
 const d=dist(o,b)
 if(!d||Math.hypot(d,level(o)-level(b))>w.range||!sight(s,plan,chest(o),chest(b)))return
 const dx=(b.x-o.x)/d,dz=(b.z-o.z)/d
 if(Math.sin(f.yaw)*dx-Math.cos(f.yaw)*dz<.62)return
 const guard=defense(b,f,dx,dz)
 if(guard==='dodge')return
 const blocked=guard==='block'
 impact(s,roster,k,f.target,blocked?Math.ceil(f.power*.18):f.power,o,f.move,f.side,blocked)
}
function strike(s,plan,roster,k,target,choice){
 const o=roster.get(k),b=roster.get(target)
 if(!present(o)||!present(b)||k===target||o.traverse||o.air)return 'Choose an available target on foot.'
 const w=s.conquest&&o.armorUnit?{...weaponFor(o),power:15,range:41,delay:.23,speed:130}:weaponFor(o),a=chest(o),end=chest(b)
 if(o.cool>0)return
 const d=Math.hypot(dist(a,end),a.y-end.y)
 if(d>w.range)return 'Move within '+w.range+' m of '+title(target)+'.'
 if(!sight(s,plan,a,end))return 'Line of sight blocked.'
 o.a=Math.atan2(b.x-o.x,o.z-b.z);o.swing=.25
 const move=choice?.move||(w.speed?'shoot':w.name!=='fists'?'swing':d>1.4?'kick':o.lastPunch==='jab'?'hook':'jab')
 windup(o,w,target,d,move,choice?.side??(move==='jab'?-1:1))
 if(s.conquest&&o.clipSize&&!--o.rounds){
  o.cool=Math.max(o.cool,o.armorUnit?3:o.clipSize===1?1.2:1.85)
  o.rounds=o.clipSize
 }
 if(k==='player')o.lastPunch=move
 if(k==='player'){o.lastStrike=target;o.hostile=2}
 if(w.speed)s.field.shots.push({from:k,to:target,origin:a,end,age:0,time:Math.max(.06,d/w.speed),power:w.power,gun:w.category==='Guns'})
}

// The client supplies a camera ray, never an actor ID or damage value.
// Trace from the lens and check the muzzle separately for shoulder cover.
export function fireRay(s,plan,p,ray,mission=false,quick=false,stats){
 const w=s.conquest&&stats?{...weaponFor(p),...stats}:weaponFor(p)
 if(!w.speed||!present(p)||p.traverse||p.air||p.cool>0||s.crate.holder>=0||!Array.isArray(ray)||ray.length!==6||!ray.every(Number.isFinite))return
 const [x,y,z,u,v,t]=ray,n=Math.hypot(u,v,t)
 const origin={x:p.x,y:level(p)+1.31,z:p.z}
 if(Math.hypot(x-p.x,y-origin.y,z-p.z)>15||Math.abs(n-1)>.001)return
 const lens={x,y,z},at=d=>({x:x+d*u,y:y+d*v,z:z+d*t})
 const start=(p.x-x)*u+(origin.y-y)*v+(p.z-z)*t
 if(start< -1||Math.hypot(at(start).x-p.x,at(start).z-p.z)>2)return
 let end=at(start+w.range),to='',nearest=Infinity
 const roster=actors(s,0)
 for(const [key,o] of roster){
  if(o===p||!present(o)||o.down||dist(p,o)>w.range)continue
  if(mission?!o.enemy:((o.leader===0||s.bots.includes(o))&&key!==p.aim))continue
  if(o.bounds){const hit=rayHit(o.bounds,x,y,z,u,v,t,start+w.range);if(hit>0&&hit<nearest){nearest=hit;end=at(hit);to=key}continue}
  const a=chest(o),depth=(a.x-x)*u+(a.y-y)*v+(a.z-z)*t
  if(depth<=0||depth>=nearest||depth<start-.32)continue
  const pt=at(depth)
  if(dist(pt,o)>(s.conquest&&o.armorUnit?1.05:.5)||pt.y<level(o)+.03||pt.y>level(o)+2.06)continue
  nearest=depth;end=pt;to=key
 }
 // Shorten missed tracers at cover. A third-person peek does not bypass a wall.
 if(!sight(s,plan,lens,end))to=''
 if(!sight(s,plan,origin,end)){
  to=''
  let lo=0,hi=1
  const point=k=>({x:origin.x+k*(end.x-origin.x),y:origin.y+k*(end.y-origin.y),z:origin.z+k*(end.z-origin.z)})
  for(let i=0;i<7;i++){
   const mid=(lo+hi)/2
   if(sight(s,plan,origin,point(mid)))lo=mid
   else hi=mid
  }
  end=point(lo)
 }
 p.a=Math.atan2(u,-t);p.swing=.25;p.hostile=2
 const distance=dist(origin,end)
 windup(p,w,to,distance,'shoot',1)
 if(quick)p.cool*=.45
 s.field??={shots:[]}
 s.field.shots.push({from:s.operation&&p===s.players[1]?'wing':'player',to,origin,end,age:0,time:Math.max(.055,distance/w.speed),power:w.power,gun:w.category==='Guns',manual:true})
 return true
}

export function sandboxGun(s,plan,p,m){
 const w=weaponFor(p)
 if(!s.scenario||!w.speed||!present(p)||p.fall||p.grip||p.air||s.crate.holder>=0)return
 const mag=({revolver:6,pistol:12,rifle:24,shotgun:6,sniper:5,smg:32,'service rifle':24,'pulse rifle':32})[w.name]||1
 if(p.firearm?.name!==w.name)p.firearm={name:w.name,mag,ammo:mag,serial:0,until:0}
 const a=p.firearm
 if(a.until>s.streetTick)return
 if(a.until){a.ammo=mag;a.until=0}
 if(m.op==='reload'){
  if(a.ammo<mag)a.until=s.streetTick+72
 }else if(fireRay(s,plan,p,m.ray)){
  a.serial++
  if(!--a.ammo)a.until=s.streetTick+72
 }
}

export function useWeapon(s,plan,i){
 const roster=actors(s,i),p=roster.get('player')
 if(!p.aim&&!p.kit?.weapon)return 'Choose a weapon or target first.'
 const target=p.aim||[...roster.keys()].slice(1).filter(k=>present(roster.get(k))).sort((a,b)=>dist(p,roster.get(a))-dist(p,roster.get(b)))[0]
 if(!target)return 'No available targets.'
 return strike(s,plan,roster,'player',target)
}
// Route long approaches through town. Use the normal walker controller for
// corners, slopes, dynamic obstacles and climbing the last few metres.
const routes=new WeakMap()
function approach(s,plan,o,dest,pace,dt){
 let q=routes.get(o)
 if(dist(o,dest)>5&&(!q||(q.age-=dt)<=0||dist(q.end,dest)>3)){
  q={age:1.25,end:xy(dest),path:waypoints(s,plan,o,dest)||[]};routes.set(o,q)
 }
 if(q&&dist(q.end,dest)<2){
  while(q.path.length&&dist(o,q.path[0])<.55)q.path.shift()
  dest=q.path[0]||dest
 }
 navigate(s,plan,o,dest,pace,dt)
}
export function fieldStep(s,plan,dt){
 const f=s.field
 if(!f)return
 const active=o=>o.shieldWall||o.decision||o.tactic||o.fight||o.hit||o.hp!=null||o.flash>0||o.cool>0||o.swing>0||o.hostile>0
 if(!s.players[0]||!f.battle&&!f.shots.length&&!active(s.players[0])&&!s.bots.some(active)&&!s.people.some(active))return
 const roster=actors(s,0),p=roster.get('player')
 const allies=new Map(),taken=[],ranks=new Map()
 for(const a of roster.values())if(a.tactic?.op==='cover')taken.push(a.tactic.center)
 p.teams?.forEach((team,j)=>{for(const key of sideKeys(team,j))allies.set(key,j)})
 for(const [k,o] of roster){
  if(o.cool>0)o.cool-=dt
  if(o.swing>0)o.swing-=dt
  if(o.flash>0)o.flash-=dt
  if(o.fight&&(!present(o)||o.air||o.traverse||k!=='player'&&(!o.tactic?.bout||o.leader!==0)))cancelFight(o)
  advanceFight(o,dt,f=>contact(s,plan,roster,k,f))
  if(o.hp!=null&&!o.fall&&!(s.conquest&&o.armorUnit)){
   if(o.hp===0)o.hp=100
   else if((o.heal-=dt)<0)o.hp=Math.min(100,o.hp+dt*12)
   if(o.hp>=100){delete o.hp;delete o.heal}
  }
 }
 for(const q of [...f.shots]){
  if((q.age+=dt)<q.time)continue
  const b=roster.get(q.to)
  f.shots=f.shots.filter(a=>a!==q)
  if(present(b)&&(b.bounds?pointHit(b.bounds,q.end.x,q.end.y,q.end.z,.24):dist(b,q.end)<.96&&Math.abs(level(b)+1.1-q.end.y)<(q.manual?1.15:1))&&sight(s,plan,q.origin,q.end))impact(s,roster,q.from,q.to,q.power,q.origin)
 }
 const threats=[...roster].filter(([,o])=>present(o)&&o.tactic?.op==='attack')
 if(p.hostile>0&&present(p)){p.hostile-=dt;threats.push(['player',p])}
 for(const [k,o] of roster){
  const t=o.tactic
  delete o.decision
  if(t?.op!=='wall'&&!t?.rank)delete o.shieldWall
  if(!t)continue
  if(o.leader!==0||!present(o)){delete o.tactic;delete o.shieldWall;continue}
  if(s.conquest&&o.train){
   if(t.op==='attack'&&present(roster.get(t.target)))strike(s,plan,roster,k,t.target)
   continue
  }
  if(t.rank&&f.battle&&t.op==='hold'){
   rest(s,plan,o,dt)
   o.a=t.rank.a;o.shieldWall=o.kit?.style==='legionary';o.decision=o.shieldWall?'Braced':'Formed up'
   continue
  }
  if(t.op==='harvest'){
   const node=nodes[t.id],d=dist(o,t.center)
   if(d<t.best-.2){t.best=d;t.stuck=0}
   let msg
   o.decision='Gathering '+t.kind
   if(!node||!standing(s).includes(node))msg='Resource no longer available.'
   else if(t.stuck>6)msg='Route blocked.'
   else if(d>.23&&dist(o,node)>reach(node)-.45){
    t.stuck+=dt;approach(s,plan,o,t.center,5.5,dt)
   }else{
    rest(s,plan,o,dt);msg=strikeNode(s,o,t)
   }
   if(msg){p.notice=title(k)+' · '+msg;delete o.tactic;forget(o)}
   continue
  }
  if(t.op==='forage'){
   const q=s.camp?.caches.find(c=>c.id===t.id),d=dist(o,t.center)
   if(d<t.best-.25){t.best=d;t.stuck=0}
   if(!q?.ready||d<3.3||t.stuck>6){
    const msg=!q?.ready?'Cache emptied.':t.stuck>6?'Route blocked.':harvestCache(s,o,t.id)
    p.notice=title(k)+' · '+msg
    delete o.tactic;forget(o)
   }else{
    t.stuck+=dt;o.decision='Gathering '+q.kind;approach(s,plan,o,t.center,5.5,dt)
   }
   continue
  }
  if(t.op==='wall'||t.op==='cover'){
   const wall=t.op==='wall',q=wall?wallSlot(s,plan,p,t,ranks):t.center
   if(!wall&&s.streetTick%30===0&&sight(s,plan,chest(t.face),chest(q))){
    delete o.tactic;forget(o);p.notice=title(k)+' · Cover lost. Regrouping.'
    continue
   }
   if(wall&&(p.car>=0||p.ride>=0||p.room||p.onFinch||p.transit)){delete o.shieldWall;delete o.tactic;continue}
   const arrived=dist(o,q)<.42&&!o.air&&!o.traverse
   if(wall)o.shieldWall=arrived
   o.decision=wall?(arrived?'Braced':'Forming wall'):(arrived?'In cover':'Taking cover')
   if(!arrived){
    approach(s,plan,o,q,6.8,dt)
   }else{
    rest(s,plan,o,dt)
    o.a=wall?p.a:Math.atan2(t.face.x-o.x,o.z-t.face.z)
   }
   continue
  }
  let goal=t.center,enemy=t.op==='attack'?t.target:null
  if(t.op==='guard'||t.op==='patrol'){
   const ward=roster.get(t.target)
   if(t.target&&!ward){delete o.tactic;p.notice=title(k)+' · Guard target unavailable.';continue}
   // Continue watching the last ground position during interior or air travel.
   if(ward&&(present(ward)||ward.car>=0||ward.ride>=0)){t.center.x=ward.x;t.center.z=ward.z}
   const anchor=t.center
   const danger=threats.find(([n,a])=>n!==k&&n!==t.target&&(!allies.has(k)||allies.get(n)!==allies.get(k))&&((a.tactic?.target||a.lastStrike)===t.target||(a.tactic?.target||a.lastStrike)===k||!ward&&dist(a,anchor)<t.r+3)&&dist(a,anchor)<Math.max(13,t.r+4))
   enemy=danger?.[0]
   if(t.op==='guard')goal=point(s,plan,anchor,t.r,t.angle)||anchor
   else{
    goal=t.path[t.index]
    if(dist(o,goal)<.8){t.index=(t.index+1)%t.path.length;goal=t.path[t.index]}
   }
  }
  if(enemy){
   const b=roster.get(enemy)
   if(!present(b)||t.goals&&b.leader!==o.leader){cancelFight(o);retireTarget(o,enemy,roster);continue}
   const w=weaponFor(o),d=Math.hypot(dist(o,b),level(o)-level(b))
   const line=d<=Math.max(3.5,w.range)&&sight(s,plan,chest(o),chest(b))
   if(s.conquest&&o.armorUnit&&line){rest(s,plan,o,dt);strike(s,plan,roster,k,enemy);continue}
   if(t.rank&&f.battle){
    const order=rankOrder(s,o,d,w)
    if(order){
     o.decision=order.name
     o.shieldWall=o.kit?.style==='legionary'
     if(order.dest&&dist(o,order.dest)>.105)navigate(s,plan,o,order.dest,5.6,dt)
     else rest(s,plan,o,dt)
     if(!o.traverse&&!o.air){
      o.a=t.rank.a
      if(order.fire&&line&&!o.fight)strike(s,plan,roster,k,enemy)
     }
     continue
    }
    // Front-facing legionaries guard between swings. Closing a gap in
    // the wall restores the linked bonus, turning a flank exposes it.
    o.shieldWall=o.kit?.style==='legionary'&&w.name==='gladius'&&(!o.fight?.weapon||o.fight.phase>.65)
   }
   const decision=decide(s,plan,o,b,w,d,line,b.tactic?.target===k||b.aim===k,taken,sight)
   if(decision)o.decision=decision.name
   if(decision?.dest&&!o.fight?.weapon&&!o.traverse&&!o.air){
    const q=decision.dest
    taken.push(q)
    if(t.bout)cancelFight(o)
    if(dist(o,q)>.38)approach(s,plan,o,q,5.9,dt)
    else{rest(s,plan,o,dt);o.a=Math.atan2(b.x-o.x,o.z-b.z)}
    continue
   }
   if(line&&!o.air&&!o.traverse&&Math.abs(level(o)-level(b))<w.range*.85){
    const choice=engage(s,plan,o,b,k,enemy,w,d,dt,threats)
    if(choice)strike(s,plan,roster,k,enemy,choice)
    continue
   }
   goal=b
  }
  if(t.bout)cancelFight(o)
  if(dist(o,goal)>.45||o.air||o.traverse)approach(s,plan,o,goal,enemy?6:3.8,dt)
  else rest(s,plan,o,dt)
 }
 separate(s,plan,threats,dt)
 if(f.battle)trackBattle(s,p,roster)
}
