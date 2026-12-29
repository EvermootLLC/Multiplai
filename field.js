import {fieldPlan,weaponFor} from './field-language.js?v=brawl1'
import {forget,navigate,rest} from './navigation.js?v=orders1'
import {clear} from './traversal.js?v=high1'
import {terrain} from './terrain.js?v=high1'
import {launch} from './people.js?v=brawl1'
import {waypoints} from './walk-to.js?v=orders1'
import {enlist} from './squad.js?v=orders1'
import {layout,library} from './evermoot.js?v=brawl1'
import {parcel} from './land.js?v=plots1'
import {advanceFight,cancelFight,defense,engage,separate,windup} from './brawl.js?v=brawl1'

const names=['pip','bolt'],dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const title=v=>v[0].toUpperCase()+v.slice(1)
const xy=o=>({x:o.x,z:o.z})
const level=o=>o.y??terrain(o.x,o.z)
const present=o=>o&&!o.fall&&!o.hidden&&!o.room&&!o.onFinch&&!o.onTransit&&!o.transit&&!o.boarding&&!(o.ride>=0)&&!(o.car>=0)&&!o.resident?.inside&&o.resident?.phase!=='home'&&!o.job&&!o.taxi&&!o.building&&!o.grip&&!o.atWork&&!o.resident?.shiftPay
function actors(s,i){
 const roster=new Map([['player',s.players[i]],['pip',s.bots[0]],['bolt',s.bots[1]]])
 for(const o of s.people)roster.set('walker '+(o.id+1),o)
 return roster
}
function location(s,p,name){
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
// Validate the entire utterance, including group membership and both sides of
// a duel, before assigning anyone. The client can send only words.
export function issue(s,plan,i,text,miss){
 const request=fieldPlan(text)
 if(!request)return
 if(request.error)return miss&&request.error.startsWith('Choose one outfit')?miss(request.error):request.error
 const p=s.players[i],roster=actors(s,i),keys=[...roster.keys()].slice(1)
 const changes=[],notes=[],kits=new Map(),assigned=new Set()
 const followers=keys.filter(k=>roster.get(k).leader===i)
 const squad=followers.length?followers:names
 const weapon=k=>weaponFor({kit:kits.get(k)||roster.get(k).kit})
 const select=k=>{
  if(roster.has(k))return [k]
  if(k==='squad'||k==='followers')return squad
  if(k==='guides')return names
  if(k==='recruits'||k==='walkers')return keys.slice(2).filter(n=>roster.get(n).leader===i||roster.get(n).tester)
  const all=[...new Set([...names,...followers,...keys.slice(2).filter(n=>roster.get(n).tester)])]
  if(k==='all')return all
  if(/ (team|squad)$/.test(k))return all.filter(n=>(kits.get(n)||roster.get(n).kit)?.color===k.split(' ')[0])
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
  if(!group.length)return 'No matching fighters. Spawn walkers or equip a group first.'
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
   target=keys.filter(k=>!group.includes(k)&&(!/walker|npc/.test(target)||k.startsWith('walker'))&&present(roster.get(k))).sort((a,b)=>dist(first,roster.get(a))-dist(first,roster.get(b)))[0]
  }
  if(['guard','attack','duel'].includes(op))group=group.filter(k=>k!==target)
  if(!group.length)return 'Choose a different target.'
  if(meters!=null&&(meters<2||meters>60))return 'Choose a distance from 2 to 60 metres.'
  if(op==='attack'&&/ (team|squad)$/.test(target)){
   const rival=select(target),first=roster.get(group[0])
   target=rival.filter(k=>!group.includes(k)&&present(roster.get(k))).sort((a,b)=>dist(first,roster.get(a))-dist(first,roster.get(b)))[0]
  }
  const victim=roster.get(target)
  if(victim&&!present(victim))return title(target)+' is busy or recovering.'
  if(['attack','duel'].includes(op)&&!victim)return 'Name a target, like Bolt, me or Walker 1.'
  if(op==='duel'&&group.length!==1)return 'Name one opponent or say “fight each other”.'
  if(op==='spar'&&group.length<2)return 'Choose two fighters, like Pip and Bolt.'
  const center=['guard','patrol'].includes(op)&&!victim?location(s,p,target):null
  if(['guard','patrol'].includes(op)&&!center&&!victim){
   const reason='Choose here, a finished building or a waypoint on the map.'
   if(!miss||/\b(?:pin|gps|waypoint|marker|there|walker|destination)\b/.test(target)||library.some(b=>b.name.toLowerCase()===target||b.id.split('/').at(-1)===target))return reason
   return miss(reason)
  }
  if(op==='duel')group.push(target)
  if(op==='formation')changes.push(()=>p.formation=({wall:'line',triangle:'wedge',v:'wedge',circle:'ring'}[step.shape]||step.shape))
  for(const [j,k] of group.entries()){
   const o=roster.get(k)
   if(!present(o)||o.resident&&o.leader!==i||o.owner!=null&&o.owner!==i||o.leader!=null&&o.leader!==i||p.convoy?.bot===names.indexOf(k)||k==='player'&&s.crate.holder===i)return title(k)+' is unavailable. Choose a free fighter on foot.'
   if(op==='kit'){dress(k,step.kit);continue}
   if(step.weapon)dress(k,{weapon:step.weapon})
   if(step.shoot&&!weapon(k).speed)dress(k,{weapon:'bow'})
   let tactic
   if(['spar','attack','duel'].includes(op)){
    const enemy=op==='attack'?target:group[(j+1)%group.length]
    tactic={op:'attack',target:enemy}
   }else if(op==='guard'||op==='patrol'){
    const r=meters||(op==='guard'?2.5:7),base=victim||center,angle=j*2*Math.PI/group.length
    const path=[]
    if(op==='patrol')for(let a=0;a<8;a++){
     const q=point(s,plan,base,r,angle+a*Math.PI/4)
     if(q)path.push(q)
    }
    if(op==='patrol'&&path.length<2)return 'Not enough clear ground. Try a smaller patrol.'
    tactic={op,center:xy(base),r,angle,path,index:0,target:op==='guard'&&victim?target:null}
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
  const label=op==='kit'?Object.values(step.kit).filter(Boolean).join(' ')||'original outfit':op==='move'?step.direction:op==='formation'?step.shape:op
  notes.push(title(who)+' · '+label+(step.target?' '+(target||step.target):''))
 }
 s.field??={shots:[]}
 if(request.steps.some(({op})=>['spar','duel','attack'].includes(op)))s.field.round=(s.field.round??0)+1
 for(const [k,kit] of kits){
  const o=roster.get(k)
  if(kit.weapon!==o.kit?.weapon)cancelFight(o)
  o.kit=kit
 }
 for(const apply of changes)apply()
 if(p.aim&&assigned.has('player')){
  const message=strike(s,plan,roster,'player',p.aim)
  if(message)notes.push(message)
 }
 return notes.join('  /  ')
}
function sight(s,plan,a,b){
 const n=Math.ceil(dist(a,b)*2)
 for(let k=1;k<n;k++){
  const t=k/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t
  if(terrain(x,z)>y||plan.blocks.some(([,cx,cz,w,d,h])=>Math.abs(cx-x)<w/2&&Math.abs(cz-z)<d/2&&terrain(x,z)+(h||4)>y)||
    s.cars.some(c=>Math.hypot(c.x-x,c.z-z)<1.2&&Math.abs((c.y||0)+.85-y)<.95))return false
 }
 return true
}
const chest=o=>({...xy(o),y:level(o)+1.1})
function impact(s,roster,from,to,power,origin,move='shoot',side=1,blocked=false){
 const o=roster.get(to),p=roster.get('player')
 if(!present(o))return
 const d=dist(o,origin)||1
 const dx=(o.x-origin.x)/d,dz=(o.z-origin.z)/d
 o.hp=Math.max(0,(o.hp??100)-power);o.flash=blocked?.08:.21;o.heal=4
 s.field.hitId=(s.field.hitId??0)+1
 o.hit={id:s.field.hitId,phase:0,side,move,power,blocked,dx,dz,ko:!o.hp}
 const impulse=blocked?1.4:Math.min(6.4,2.5+power*.13)
 if(o.hp>0){
  if(!o.air&&!o.traverse){o.vx=dx*impulse;o.vz=dz*impulse}
  if(!blocked&&o.fight&&o.fight.phase<o.fight.contact&&power>=19)delete o.fight
  return
 }
 launch(o,dx,dz,Math.min(9,3.4+power*.11))
 cancelFight(o);delete o.tactic;delete o.aim
 if(o===p&&s.crate.holder===0){s.crate.holder=-1;if(p.step===3)p.step=2}
 for(const a of roster.values()){
  if(a.fight?.target===to||a.tactic?.bout?.target===to)cancelFight(a)
  if(a.tactic?.op==='attack'&&a.tactic.target===to)delete a.tactic
  if(a.aim===to)delete a.aim
 }
 s.field.shots=s.field.shots.filter(q=>q.to!==to&&q.from!==to)
 p.notice=title(from)+' wins · '+title(to)+' is recovering.'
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
 const w=weaponFor(o),a=chest(o),end=chest(b)
 if(o.cool>0)return
 const d=Math.hypot(dist(a,end),a.y-end.y)
 if(d>w.range)return 'Move within '+w.range+' m of '+title(target)+'.'
 if(!sight(s,plan,a,end))return 'Line of sight blocked.'
 o.a=Math.atan2(b.x-o.x,o.z-b.z);o.swing=.25
 const move=choice?.move||(w.speed?'shoot':w.name!=='fists'?'swing':d>1.4?'kick':o.lastPunch==='jab'?'hook':'jab')
 windup(o,w,target,d,move,choice?.side??(move==='jab'?-1:1))
 if(k==='player')o.lastPunch=move
 if(k==='player'){o.lastStrike=target;o.hostile=2}
 if(w.speed)s.field.shots.push({from:k,to:target,origin:a,end,age:0,time:Math.max(.06,d/w.speed),power:w.power,gun:w.category==='Guns'})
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
 const active=o=>o.tactic||o.fight||o.hit||o.hp!=null||o.flash>0||o.cool>0||o.swing>0||o.hostile>0
 if(!s.players[0]||!f.shots.length&&!active(s.players[0])&&!s.bots.some(active)&&!s.people.some(active))return
 const roster=actors(s,0),p=roster.get('player')
 for(const [k,o] of roster){
  if(o.cool>0)o.cool-=dt
  if(o.swing>0)o.swing-=dt
  if(o.flash>0)o.flash-=dt
  if(o.fight&&(!present(o)||o.air||o.traverse||k!=='player'&&(!o.tactic?.bout||o.leader!==0)))cancelFight(o)
  advanceFight(o,dt,f=>contact(s,plan,roster,k,f))
  if(o.hp!=null&&!o.fall){
   if(o.hp===0)o.hp=100
   else if((o.heal-=dt)<0)o.hp=Math.min(100,o.hp+dt*12)
   if(o.hp>=100){delete o.hp;delete o.heal}
  }
 }
 for(const q of [...f.shots]){
  if((q.age+=dt)<q.time)continue
  const b=roster.get(q.to)
  f.shots=f.shots.filter(a=>a!==q)
  if(present(b)&&dist(b,q.end)<.96&&Math.abs(level(b)+1.1-q.end.y)<1&&sight(s,plan,q.origin,q.end))impact(s,roster,q.from,q.to,q.power,q.origin)
 }
 const threats=[...roster].filter(([,o])=>present(o)&&o.tactic?.op==='attack')
 if(p.hostile>0&&present(p)){p.hostile-=dt;threats.push(['player',p])}
 for(const [k,o] of roster){
  const t=o.tactic
  if(!t)continue
  if(o.leader!==0||!present(o)){delete o.tactic;continue}
  let goal=t.center,enemy=t.op==='attack'?t.target:null
  if(t.op==='guard'||t.op==='patrol'){
   const ward=roster.get(t.target)
   if(t.target&&!ward){delete o.tactic;p.notice=title(k)+' · Guard target unavailable.';continue}
   // Continue watching the last ground position during interior or air travel.
   if(ward&&(present(ward)||ward.car>=0||ward.ride>=0)){t.center.x=ward.x;t.center.z=ward.z}
   const anchor=t.center
   const danger=threats.find(([n,a])=>n!==k&&n!==t.target&&((a.tactic?.target||a.lastStrike)===t.target||(a.tactic?.target||a.lastStrike)===k||!ward&&dist(a,anchor)<t.r+3)&&dist(a,anchor)<Math.max(13,t.r+4))
   enemy=danger?.[0]
   if(t.op==='guard')goal=point(s,plan,anchor,t.r,t.angle)||anchor
   else{
    goal=t.path[t.index]
    if(dist(o,goal)<.8){t.index=(t.index+1)%t.path.length;goal=t.path[t.index]}
   }
  }
  if(enemy){
   const b=roster.get(enemy)
   if(!present(b)){cancelFight(o);if(t.op==='attack')delete o.tactic;continue}
   const w=weaponFor(o),d=Math.hypot(dist(o,b),level(o)-level(b))
   if(d<=Math.max(3.5,w.range)&&sight(s,plan,chest(o),chest(b))&&!o.air&&!o.traverse&&Math.abs(level(o)-level(b))<w.range*.85){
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
}
