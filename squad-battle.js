import {suspendSite} from './evermoot.js?v=freight1'
import {words,veto} from './amp-language.js?v=squadflight1'
import {actorKey,loadouts,palette} from './field-language.js?v=freight1'
import {captains,sideKeys,title} from './team-orders.js?v=freight1'
import {townWalkers} from './people.js?v=trade1'
import {forget} from './navigation.js?v=sides1'
import {enlist,unassign} from './squad.js?v=ward2'
import {clear,resetMotion} from './traversal.js?v=high1'
import {terrain} from './terrain.js?v=high1'
import {cancelFight} from './brawl.js?v=ward2'

const numbers='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
const label=['red','blue']
const shapes={legionary:'line',marine:'wedge',hunter:'arc',ranger:'loose',vietnam:'grid'}
const hint='Try “Pip lead 10 red Romans and Bolt lead 10 blue space marines”. Add “and hold” to wait.'
const fight=/ (?:and |then |and then )?(?:(?:have|make|let) (?:them|both teams|the squads) |both teams |both squads )?(?:go to battle|fight|battle|spar|attack|duel|engage)(?: each other| one another| the other team)?(?: using (?:their |their respective )?(?:tactics|formations)(?: and formations)?)?$/
const hold=/ (?:and |then |and then )?(?:hold(?: position| fire)?|wait|stand by|form up|line up|stand down)$/
const quantity=new RegExp('\\b(?:lead|command|raise|recruit|spawn|charge of|command of) (?:a |your )?(?:(?:squad|team) of )?(?:\\d|(?:'+numbers.join('|')+'|thirty)\\b)')
export function formationRequest(text,teams){
 const line0=words(text.replace(/&/g,' and ')).replace(/\b(?:bold|volt)\b/g,'bolt').replace(/\bgrey\b/g,'gray')
 let line=line0.replace(/\b(pip|bolt) (leads|commands)\b/g,(_,name,verb)=>name+' '+verb.slice(0,-1))
 // Leave non-numeric guide requests, ordinary spawns and the original
 // two-team split to their own handlers.
 if(!quantity.test(line)||/\b(?:two|2) (?:teams|squads)\b/.test(line))return
 if(!/\b(?:pip|bolt)\b/.test(line)&&!/^spawn /.test(line))return
 if(!/\b(?:lead|command|raise|charge of|vs|versus)\b/.test(line)&&!/\b(?:romans?|marines?|legion\w*|rangers?|hunters?|vietnam)\b/.test(line))return
 if(veto(text)||/[?]/.test(text)||/\d[.,]\d|(?:^|\s)-\d/.test(text))return {error:hint}
 line=line.replace(/^(?:please |hey |can you |could you |lets |i want )+/,'').replace(/ please$/,'')
 const wait=hold.test(line),battle=fight.test(line)
 if(wait||battle)line=line.replace(wait?hold:fight,'')
 const parts=line.replace(/(?:^| )(?:let|tell|have|ask) (?=pip |bolt )/g,' ').trim().split(/ (?:and then|then|and|while|vs|versus) | (?=(?:pip|bolt) (?:lead|command|spawn|recruit) )/)
 const units=[]
 // Parse complete clauses. No partial spawns on an unknown role or extra order.
 for(const part of parts){
  const m=part.match(/^(?:(?:let|tell|have|ask) )?(?:(pip|bolt) (?:please |to )?)?(?:(lead|command|raise|spawn|recruit|take charge of|take command of) )?(?:(?:a |your )?(?:team|squad) of )?(.+)$/)
  if(!m||(!units.length&&!m[2])||units.length>=2)return {error:hint}
  const j=m[1]?captains.indexOf(m[1]):units.length?1-units[0].j:0
  if(units.some(u=>u.j===j))return {error:'Use Pip once and Bolt once.'}
  const args=m[3].split(' '),n=args.shift()
  let count=/^\d+$/.test(n)?Number(n):numbers.indexOf(n)
  if(n==='thirty')count=30
  if((count===20||count===30)&&numbers.indexOf(args[0])>0&&numbers.indexOf(args[0])<10)count+=numbers.indexOf(args.shift())
  const color=Object.hasOwn(palette,args[0])?args.shift():teams?.[j].color??label[j]
  const style=actorKey(args.join(' '))
  if(!Object.hasOwn(loadouts,style))return {error:hint}
  if(count<1||count>32)return {error:'Choose 1 to 32 recruits in total. Captains are extra.'}
  units.push({j,color,style,count})
 }
 if(units.reduce((n,u)=>n+u.count,0)>32)return {error:'The two squads share a limit of 32 recruits. Try 16 per side.'}
 if(units.length===1&&battle)return {error:'Name both captains to stage a battle.'}
 if(units.length===2?units[0].color===units[1].color:teams?.[1-units[0].j].color===units[0].color)return {error:'Choose two different team colors.'}
 return {units,wait:wait||units.length===1}
}

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const shift=(o,a,front,right)=>({x:o.x+Math.sin(a)*front+Math.cos(a)*right,z:o.z-Math.cos(a)*front+Math.sin(a)*right})
// The captain occupies the middle of the first rank. Rank coordinates
// transform with the viewer's heading, including a mirrored opponent.
function slot(style,index,n){
 if(style==='marine'){
  const k=index%7,row=Math.ceil(k/2)
  return {side:(k%2?1:-1)*row*1.37,back:row*.58+Math.floor(index/7)*2.35}
 }
 const columns=style==='legionary'?7:6
 const row=Math.floor(index/columns),width=Math.min(n-row*columns,columns)
 const k=index%columns,center=Math.floor(width/2)
 const pos=(k===0?center:k<=center?k-1:k)-(width-1)/2
 if(style==='legionary')return {side:pos*1.08,back:row*1.14}
 if(style==='hunter')return {side:pos*1.55,back:row*2+Math.abs(pos)*.5}
 return {side:pos*(style==='ranger'?1.92:1.55),back:row*2.25+(k%2)*.72}
}
function findGround(s,plan,p,units,moving){
 const fixed=[...s.people,...s.bots,...s.players,...s.props].filter(o=>o&&!moving.has(o)&&!o.hidden)
 const free=q=>clear(s,plan,q.x,q.z,terrain(q.x,q.z))&&!s.cars.some(c=>gap(q,c)<2.5)&&!fixed.some(o=>gap(q,o)<1.15)
 const paired=units.length===2
 for(const turn of [0,.42,-.42,.88,-.88,1.57,-1.57,Math.PI]){
  for(const d of paired?[9,13,17]:[6,10,14]){
   const yaw=p.a+turn,center=shift(p,yaw,d,0)
   let fits=true,depth=0
   for(const u of units){
    const a=paired?yaw+(u.j?-1:1)*Math.PI/2:yaw
    u.slots=[]
    for(let k=0;k<=u.count;k++){
     const {side,back}=slot(u.style,k,u.count+1)
     const q=shift(center,a,-(paired?6.15:0)-back,side)
     if(!free(q)){fits=false;break}
     depth=Math.max(depth,Math.abs(side))
     u.slots.push({...q,a,side,back})
    }
    if(!fits)break
   }
   // Reserve a traversable strip between the two front lines.
   if(fits&&paired)for(let x=-6;x<=6&&fits;x+=.8)for(let z=-depth;z<=depth;z+=.95){
    if(!free(shift(center,yaw,z,x))){fits=false;break}
   }
   if(fits)return {center,yaw}
  }
 }
}

// Build both rosters and check every position before committing either one.
// Reissuing a deployment can reuse the previous squad's practice recruits.
export function deploy(s,plan,i,request,available){
 const p=s.players[i],{units,wait}=request
 if(!available(p,i)||p.air||p.traverse||p.convoy||s.crate.holder===i)return 'Stand outside on foot with your hands free to deploy a squad.'
 const ready=o=>available(o,i)&&!o.air&&!o.traverse&&!o.fight&&o.tactic?.op!=='attack'&&!o.resident
 const previous=[],moving=new Set(),templates=townWalkers(),added=[],interrupt=[]
 for(const u of units){
  const captain=s.bots[u.j],former=p.teams?.[u.j].ids.map(n=>s.people[n])||[]
  const job=captain.building&&s.sites?.find(t=>t.founded&&!t.ready&&!t.suspended&&t.bot===u.j)
  if(job)interrupt.push(job)
  if(!ready(job?{...captain,building:false,atWork:false}:captain)||former.some(o=>!o?.tester||!ready(o)))return 'Use cease fire and wait for free captains and recovered practice recruits.'
  moving.add(captain);previous.push(...former)
  u.members=former.slice(0,u.count)
  for(const o of u.members)moving.add(o)
 }
 const spare=previous.filter(o=>!moving.has(o))
 const released=new Set(interrupt.flatMap(t=>t.crew||[]))
 const idle=s.people.filter(o=>o.tester&&o.leader==null&&ready(released.has(o.id)?{...o,building:false,atWork:false}:o)&&!previous.includes(o)&&!o.tactic)
 for(const u of units)while(u.members.length<u.count){
  const fresh=templates[s.people.length+added.length]
  const o=spare.shift()||idle.shift()||fresh
  if(!o)return 'Town limit · 32 recruits and residents. Try fewer troops.'
  if(o===fresh)added.push(o)
  u.members.push(o);moving.add(o)
 }
 const ground=findGround(s,plan,p,units,moving)
 if(!ground)return 'Need a clear field for both ranks. Move away from buildings and vehicles.'
 for(const site of interrupt)suspendSite(s,site)
 for(const o of added){o.tester=true;o.labHold=true}
 s.people.push(...added)
 for(const o of spare){unassign(s,o);o.labHold=true;delete o.shieldWall}
 s.field??={shots:[]}
 const teams=p.teams??=label.map(color=>({color,formation:'column',ids:[]}))
 for(const u of units){
  const {j,color,style,members,slots}=u
  teams[j]={color,formation:shapes[style],ids:members.map(o=>o.id)}
  const captain=s.bots[j]
  Object.assign(captain,{owner:i,goal:null,patrol:false})
  const squad=[captain,...members]
  squad.forEach((o,k)=>{
   const {x,z,a,side,back}=slots[k]
   cancelFight(o);enlist(o,i);forget(o)
   Object.assign(o,{x,z,a,vx:0,vz:0,walking:false,kit:{style,color,weapon:loadouts[style].weapon}})
   resetMotion(o)
   o.shieldWall=style==='legionary'
   o.tactic={op:'hold',center:{x,z},rank:{side,back,a,j,x,z}}
  })
 }
 p.guide=units[0].j
 if(units.length===1){
  const u=units[0],other=teams[1-u.j]
  if(other.color===u.color)other.color=label.find(c=>c!==u.color)
  delete s.field.battle
  return title(captains[u.j])+' + '+u.count+' · '+title(u.color)+' · '+loadouts[u.style].label+' · Holding'
 }
 s.field.battle={...ground,colors:teams.map(t=>t.color),alive:teams.map(t=>t.ids.length+1),ready:true}
 if(!wait)startBattle(s,p)
 return teams.map((t,j)=>title(captains[j])+' + '+t.ids.length+' '+t.color).join('  /  ')
}
export function startBattle(s,p){
 const b=s.field.battle
 const groups=p.teams.map((t,j)=>[s.bots[j],...t.ids.map(n=>s.people[n])])
 const keys=p.teams.map(sideKeys)
 s.field.round=(s.field.round??0)+1
 b.ready=false;b.start=s.streetTick+180
 for(const [j,group] of groups.entries()){
  const rivals=groups[1-j],goals=keys[1-j],taken=new Set()
  for(const o of group){
   // Mirror the two wings so both lines close without criss-crossing.
   if(taken.size===goals.length)taken.clear()
   const rank=o.tactic.rank
   let best=Infinity,target
   for(const [n,q] of rivals.entries()){
    if(taken.has(n))continue
    const other=q.tactic.rank,cost=Math.abs(rank.side+other.side)+.45*other.back
    if(cost<best){best=cost;target=n}
   }
   taken.add(target)
   o.tactic={op:'attack',rank,target:goals[target],goals}
  }
 }
}
// A knockout ends a fighter's round even if they wake up before it ends.
export function trackBattle(s,p,roster){
 const b=s.field.battle
 if(!b)return
 if(!p.teams||(b.finish&&s.streetTick>b.finish)){delete s.field.battle;return}
 if(b.finish)return
 for(const j of [0,1]){
  b.colors[j]=p.teams[j].color
  const group=sideKeys(p.teams[j],j).map(k=>roster.get(k))
  const active=group.filter(o=>o?.tactic?.rank)
  if(b.ready&&active.length!==b.alive[j]){delete s.field.battle;return}
  b.alive[j]=active.length
 }
 if(!b.ready&&(!b.alive[0]||!b.alive[1])){
  b.finish=s.streetTick+165
  s.field.shots=s.field.shots.filter(q=>!roster.get(q.from)?.tactic?.rank)
  for(const o of roster.values())if(o.tactic?.rank){cancelFight(o);delete o.tactic;delete o.shieldWall}
 }
}

// Give each rank a shared advance speed and a fixed lateral lane. Once the
// lines meet, the existing role tree takes over for individual skirmishes.
export function rankOrder(s,o,dist,weapon){
 const r=o.tactic.rank,b=s.field.battle
 const elapsed=(s.streetTick-b.start)/60
 const style=o.kit?.style
 if(b.ready||elapsed<0)return {name:style==='legionary'?'Braced':'Formed up',wait:true}
 if(r.contact)return
 const melee=!weapon.speed
 const speed=melee?4.55:style==='marine'?1.85:.55
 const delay=melee?Math.min(.08,Math.abs(r.side)*.024):.085*(Math.round(Math.abs(r.side)*2)%5)
 if(dist<(melee?2.65:style==='marine'?7:10)||elapsed>(melee?3.2:1.6)||o.hit&&!o.hit.blocked&&style!=='legionary'){
  r.contact=true
  return
 }
 const dest=shift(r,r.a,Math.max(0,elapsed-delay)*speed,0)
 return {name:melee?'Shield advance':style==='marine'?'Wedge advance':style==='hunter'?'Firing arc':style==='vietnam'?'Bounding fire':'Loose formation',dest,fire:!melee&&elapsed>=delay}
}
