import {conquest} from './conquest.js?v=ops12'
import {operation} from './operations.js?v=ops12'
import {support} from './mission-gear.js?v=ops8'
import {missions} from './scenario-list.js?v=ops1'
import {player,advance} from './sim.js?v=ops12'
import {walkers} from './people.js?v=ops12'
import {useWeapon,present,sight,fireRay} from './field.js?v=ops12'
import {weaponFor} from './field-language.js?v=ops11'
import {requestWalk} from './walk-to.js?v=ops11'
import {forget} from './navigation.js?v=ops10'
import {ramp} from './chassis.js?v=ops10'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const chest=o=>({x:o.x,y:(o.y||0)+1.1,z:o.z})
const point=(x,z)=>({x,z})
const walker=o=>'walker '+(o.id+1)
const alive=o=>o&&!o.down&&present(o)
function order(o,op,target,center){
 if(o.tactic?.op===op&&o.tactic?.target===target&&o.tactic?.center===center)return
 forget(o)
 if(op)o.tactic={op,target,center}
 else delete o.tactic
}
export function scenario(id,hard=false,free=false,operations=false){
 const info=Object.hasOwn(missions,id)&&missions[id]
 if(!info)throw Error('Invalid scenario')
 const jungle=id==='vietnam',west=id==='western',space=id==='marine'
 // Scenario pages never load a town or open its worker or save database.
 ramp.height=0
 const p=Object.assign(player(0,19),{y:0,name:'Player',kit:{style:info.style,weapon:info.gear.toLowerCase()},step:6})
 const bots=['Pip','Bolt'].map((name,i)=>({name,leader:0,owner:0,x:i?2.2:-2.2,z:16.6,a:0,y:0,vx:0,vz:0,
  kit:{style:info.style,color:i?'orange':'teal',weapon:west?'pistol':jungle?'rifle':'pulse rifle'},stance:'cover'}))
 const city={rev:0,items:[],plots:[],blank:true}
 const plan={lab:true,freeLand:true,blocks:[],city,pad:[0,0],finish:[0,0]}
 const s={players:[p],bots,cars:[],people:[],props:[],field:{shots:[]},freeLand:true,lab:true,streetTick:0,city,
  crate:{x:-1,z:-14,hidden:!west||free,holder:-1}}
 const input={angle:0,f:0,r:0,action:'',boost:false}
 const props=[],foes=[]
 function prop(type,x,z,w,d,h,detail){
  if(west&&operations==='conquest'&&Math.abs(x-21)<w/2+3.5)x=21+(x<21?-1:1)*(4+w/2)
  props.push({type,x,z,w,d,h,detail})
  if(w)plan.blocks.push([type==='crate'||type==='bag'?'bench':'solid',x,z,w,d,h])
 }
 for(const sign of [-1,1]){
  plan.blocks.push(['solid',sign*(operations?76:26),0,1,operations?154:56,14],['solid',0,sign*(operations?76:27),operations?154:54,1,14])
 }
 const m={id,info,free,equip,s,p,bots,plan,props,input,foes,hard,stage:0,ticks:0,kos:0,wave:0,charge:0,link:100,
  seconds:hard?Math.floor(info.limit*.75):info.limit,notice:'',noticeAt:-1000,interact,step,objective,walk,command,focus,
  mag:west?6:jungle?24:32,ammo:0,reload:0,shots:0,hits:0}
 m.ammo=m.mag
 support(m,notice)
 function notice(line){m.notice=line;m.noticeAt=m.ticks}
 function spawn(x,z,name,enemy=true){
  const o=walkers(s.people.length+1).at(-1)
  Object.assign(o,{x,z,y:0,a:Math.PI,vx:0,vz:0,name,labHold:true,enemy})
  s.people.push(o)
  if(enemy){
   o.leader=0;o.post=point(x,z)
   o.kit={style:space?'marine':west?'hunter':'soldier',color:'red',weapon:space?'smg':west?'pistol':'rifle'}
   o.tactic={op:'hold',center:o.post}
   o.cool=hard?.9:1.3
   foes.push(o)
  }
  return o
 }
 let scout
 if(operations&&!free)operation(m,{spawn,prop,finish,notice})
 else if(jungle){
  m.pad=point(14,8)
  prop('hut',-11,-12,7,6,4)
  prop('hut',10,-18,6,6,4)
  prop('radio',-6,-17,1.5,1.5,3)
  prop('tent',-13,10,7,5,3.4)
  prop('bag',-4,4,4,1,1.05)
  prop('bag',6,-7,4,1,1.05)
  prop('crate',-7,-3,2,2,1.45)
  prop('crate',10,2,2,2,1.25)
  prop('huey',17,8,3,7,2.8)
  for(const [x,z] of [[-7,12],[6,10],[-10,4],[10,5],[5,1],[-5,-8],[13,-8],[-14,-18],[6,-22],[-3,-23],[-16,-5],[20,-3]])prop('palm',x,z,.7,.7,7)
  if(!free){
   scout=m.scout=spawn(-2,-14,'Lan',false)
   scout.kit={style:'medic',color:'white',weapon:'fists'}
   spawn(4,-10,'Thorn');spawn(-8,-20,'Ash')
   if(hard)spawn(12,-5,'Coal')
  }
 }else if(west){
  m.station=point(7,15)
  for(const side of [-1,1])for(const [i,z] of [-17,-6,5,16].entries()){
   prop('front',side*13,z,8,9,i===1?6.8:5.2,{side,index:i,label:(side>0?['HOTEL','FEED','SALOON','DEPOT']:['BANK','SHERIFF','TRADING CO.','LIVERY'])[i]})
  }
  prop('wagon',-5,6,2.5,4,1.6)
  prop('wagon',6,-8,2.5,4,1.6)
  prop('crate',4,1,2,2,1.45)
  prop('crate',-4,-10,2,2,1.2)
  prop('crate',-6,-9,1.7,1.8,1.5)
  prop('tower',5,-22,3.6,3.6,8)
  if(!free){
   spawn(3,-13,'Dust');spawn(-6,-17,'Flint')
   if(hard)spawn(7,4,'Cole')
  }
 }else{
  m.core=point(0,0)
  prop('relay',0,-3,2.6,2.6,7.5)
  for(const side of [-1,1]){
   for(const z of [-12,9])prop('hangar',side*19,z,9,11,6,{side})
   prop('tower',side*13,-21,3,3,10)
   prop('crate',side*6,side*5,3,2,1.4)
   prop('crate',side*9,-side*9,2,3,1.8)
  }
 }
 // Free play keeps the site and squad but has no mission actors or deadline.
 // Recycle a single drill roster, with no old shots or stale walker targets.
 const loadouts={vietnam:{'Service rifle':24,Pistol:12,Shotgun:6},western:{Revolver:6,Shotgun:2,'Hunting bow':1},marine:{'Pulse rifle':32,SMG:24,Sniper:5}}
 m.gear=info.gear;m.options=Object.keys(loadouts[id])
 function equip(name){
  if(!free||!m.options.includes(name)||name===m.gear)return
  cancelBurst();m.burstMode=false
  m.gear=name;p.kit.weapon=name.toLowerCase()
  m.mag=m.ammo=loadouts[id][name];m.reload=0;delete m.selected
  notice('Equipped '+name)
 }
 function drill(){
  m.marked=m.jammed=null
  cancelBurst()
  if(foes.length){
   for(const b of bots){order(b,null);delete b.fight}
   s.people.length=foes.length=s.field.shots.length=0
   delete m.selected
   notice('Drill ended · Explore or start again')
   return
  }
  m.wave++
  const points=[[-3,-18],[4,-13],[6,4],[-4,11],[2,20],[-7,-5],[3,10],[-6,0],[2,-4],[-3,22],[6,-19],[0,13],[0,-22]]
  const open=points.map(([x,z])=>point(x,z)).filter(pt=>gap(pt,p)>10&&
    !plan.blocks.some(([,x,z,w,d])=>Math.abs(pt.x-x)<w/2+.75&&Math.abs(pt.z-z)<d/2+.75))
  for(const [i,pt] of open.slice(0,3).entries())spawn(pt.x,pt.z,['Flint','Ash','Cole'][i]).alert=true
  notice('Drill '+m.wave+' · Hold Fire or F to engage')
 }
 function wave(){
  const routes=[ [[-9,-17],[9,-17]], [[-12,4],[12,3],[6,-18]], [[-11,-11],[11,-11],[-12,13],[12,13]] ]
  if(m.wave&&p.hp!=null)p.hp=Math.min(100,p.hp+(hard?22:35))
  const coords=routes[m.wave++]
  if(hard)coords.push([0,20])
  for(const [x,z] of coords)spawn(x,z,'Raider')
  notice('Wave '+m.wave+' of 3 · Keep the relay clear')
 }
 const hostiles=()=>foes.filter(alive)
 function focus(){
  const range=m.arm?.range||weaponFor(p).range
  const seen=hostiles().filter(o=>gap(p,o)<=range&&sight(s,plan,chest(p),chest(o)))
  return seen.find(o=>o===m.selected)||seen.sort((a,b)=>gap(a,p)-gap(b,p))[0]
 }
 function objective(){
  if(m.battle)return m.battle.objective()
  if(m.ops)return m.ops.objective()
  if(free){
   const remaining=hostiles().length
   return {title:p.fall?'Recovering…':foes.length?(remaining?remaining+' opponents left':'Drill complete'):'Explore '+info.region,
    detail:foes.length?'Knockouts are temporary. End the drill at any time.':'Try weapons in Squad or start a combat drill.',
    action:foes.length?'End drill':'Start drill',close:true,distance:0,range:0,pt:p}
  }
  let title,action,pt,range=2.6,detail
  if(jungle){
   pt=m.stage?m.pad:scout
   title=m.stage?'Escort Lan to the Huey':'Reach the missing scout'
   detail=m.stage?'Stay with Lan until she reaches the clearing.':'Follow the trail to Lan by the radio hut.'
   action=m.stage?'Extract':'Rescue'
   if(m.stage)range=3.4
  }else if(west){
   const carrying=s.crate.holder===0
   pt=carrying?m.station:s.crate
   title=carrying?'Return the payroll':'Recover the payroll'
   detail=carrying?'Your hands are full. Let the squad cover you.':'Take the strongbox outside the bank.'
   action=carrying?'Deliver':'Pick up'
   range=carrying?3:2.1
  }else{
   pt=m.core
   title=m.stage?'Hold the relay · '+m.wave+'/3':'Start the relay'
   detail=m.stage?'Stay within 7 m to transmit. Clear each wave.':'Activate the beacon in the landing circle.'
   range=m.stage?7:3
   action=m.stage?(hostiles().length?'Face raider':'Check link'):'Activate'
  }
  const distance=gap(p,pt),close=distance<range
  if(jungle&&m.stage&&close&&gap(scout,pt)>5){action='Wait for Lan';detail='Lead Lan closer to the landing pad.'}
  return {title,detail,pt,distance,range,close,action}
 }
 function walk(dest=objective().pt){
  if(m.result||p.fall||p.train)return
  delete input.walk
  const err=requestWalk(s,plan,p,input,dest)
  if(err)notice(err)
 }
 function finish(ok,reason){
  m.result={ok,reason,score:Math.max(0,Math.ceil(m.seconds)*2+m.kos*100+(ok?500:0)+(hard&&ok?250:0))}
  delete input.walk
 }
 function interact(){
  if(free){drill();return}
  if(m.result||p.fall||p.traverse||p.air)return
  const q=objective()
  if(!q.close){if(input.walk)delete input.walk;else walk();return}
  delete input.walk
  if(m.ops)return
  if(jungle){
   if(!m.stage){
    scout.leader=0;m.stage=1
    spawn(17,-4,'Rush')
    if(hard)spawn(-6,2,'Ember')
    notice('Lan is following · Get to the landing pad')
   }else if(gap(scout,m.pad)<=5&&!scout.fall)finish(true,'Lan reached the evacuation helicopter.')
   else notice('Stay near the pad while Lan catches up.')
  }else if(west){
   if(s.crate.holder===0){input.action='use';m.stage=2}
   else input.action='use'
  }else if(!m.stage){m.stage=1;wave()}
 }
 function command(verb,who='both'){
  if(m.result)return
  const text=verb.toLowerCase().trim()
  if(/^pip\b/.test(text))who='pip'
  if(/^bolt\b/.test(text))who='bolt'
  const mode=/hold|stay|wait/.test(text)?'hold':/cover|guard|protect/.test(text)?'cover':/attack|fire|engage|push/.test(text)?'attack':/follow|regroup|rally/.test(text)?'follow':null
  if(!mode||/\b(no|not|dont|never|stop|don’t|don't)\b/.test(text))return notice('Try “Pip, cover me” or “Bolt, hold here”.')
  m.marked=null
  for(const b of bots)if(who==='both'||who===b.name.toLowerCase()){
   b.stance=mode;b.post=point(b.x,b.z);order(b,null)
  }
  notice((who==='both'?'Squad':who==='pip'?'Pip':'Bolt')+' · '+({attack:'Engage',cover:'Cover me',follow:'Regroup',hold:'Hold position'})[mode])
 }
 function think(){
  const enemies=hostiles()
  for(const o of enemies){
   const goals=[...s.players,...bots].filter(alive).sort((a,b)=>gap(a,o)-gap(b,o))
   const target=goals[0]
   if(target&&(space||gap(target,o)<(hard?28:19)||o.hp!=null))o.alert=true
   if(o.alert&&target)order(o,'attack',target===p?'player':target.name.toLowerCase())
   else order(o,'hold',null,o.post)
  }
  if(scout?.leader===0){
   // Leave formation at the landing site so escort spacing cannot strand Lan.
   if(gap(p,m.pad)<5){scout.boardSpot??=point(13,7);order(scout,'hold',null,scout.boardSpot)}
   else if(scout.tactic)order(scout,null)
  }
  for(const b of bots)if(!b.fall){
   if(m.marked&&alive(m.marked)){order(b,'attack',walker(m.marked));continue}
   const target=enemies.filter(o=>o.alert||b.stance==='attack').sort((a,c)=>gap(b,a)-gap(b,c))[0]
   if(b.stance==='hold')order(b,'hold',null,b.post)
   else if(target&&b.stance!=='follow'&&(b.stance==='attack'||gap(target,p)<22&&gap(b,p)<12))order(b,'attack',walker(target))
   else if(b.tactic)order(b,null)
  }
 }
 const skill=jungle?'Recon':west?'Quickdraw':'Shield'
 Object.assign(m,{skill,active:0,recover:0,activate,reloadNow,cancelBurst,remaining:0,burstMode:false,loadTime:0})
 function cancelBurst(){
  if(m.remaining){
   const debt=m.burstEnd-m.ticks-28*m.remaining
   p.cool=Math.max(p.cool||0,debt/60)
   m.remaining=0
  }
 }
 function reloadNow(){
  if(m.reload||m.ammo===m.mag||p.fall||s.crate.holder>=0||m.result)return
  cancelBurst()
  // Swing out the cylinder, feed one round every twelve ticks, then close.
  m.loadTime=m.reload=m.gear==='Revolver'?18+12*(m.mag-m.ammo):west?90:72
 }
 function activate(){
  if(m.result||p.fall||p.armorUnit||m.recover)return
  m.active=jungle?360:west?270:330
  m.recover=m.active+540
  if(jungle)notice('Recon · Enemy positions marked for 6 s')
  if(west){
   if(s.crate.holder===0){
    for(const b of bots)b.stance='attack'
    notice('Cover fire · Pip and Bolt engage the outlaws')
   }else{
    if(!m.battle){m.reload=0;m.ammo=m.mag}
    notice(m.battle?'Quickdraw · Faster fire':'Quickdraw · Full cylinder and faster shots')
   }
  }
  if(space){
   p.barrier=60
   notice('Shield up · 60 extra HP · Double relay speed')
  }
 }
 function step(control={}){
  if(m.result)return
  m.ticks++;s.streetTick=m.ticks
  if(!free)m.seconds-=1/60
  if(!m.battle&&m.seconds<=0){finish(false,'Time ran out.');return}
  if(m.recover)m.recover--
  if(m.active&&!--m.active)delete p.barrier
  if(m.until<=m.ticks||m.marked&&!alive(m.marked)){
   m.marked=m.jammed=null;delete m.until
  }
  if(m.jammed)for(const o of m.jammed)if(alive(o))o.cool=Math.max(o.cool||0,.04)
  if(m.battle)return m.battle.step(control)
  if(m.ticks%8===1)think()
  if(west&&m.active&&s.crate.holder===0)for(const b of bots)if(b.cool>0)b.cool-=.02
  Object.assign(input,{f:control.f||0,r:control.r||0,angle:control.angle||0,hold:!!control.hold,boost:!!control.boost})
  if(control.jump)input.action='jump'
  if(p.fall||p.air||p.traverse||!m.burstMode)cancelBurst()
  if(m.reload>0){
   const cylinder=m.gear==='Revolver'
   if(cylinder&&control.pressed&&m.ammo&&!(p.cool>0))m.reload=0
   else{
    m.reload--
    if(cylinder&&m.reload>=6&&(m.reload-6)%12===0&&m.reload<=m.loadTime-24)m.ammo++
    if(!m.reload)m.ammo=m.mag
   }
  }
  if(control.fire&&!m.reload&&!p.fall&&s.crate.holder<0&&!p.traverse&&!p.air&&!(p.cool>0)){
   if(control.ray){
    if(fireRay(s,plan,p,control.ray,true,west&&m.active)){
     m.shots++;m.ammo--
     if(m.burstMode&&m.gear==='Service rifle'){
      if(!m.remaining){
       m.remaining=Math.min(3,m.ammo+1)
       m.burstEnd=m.ticks+28*m.remaining
      }
      // Compress the pulses, then repay their normal recovery. Cancelling
      // the remaining shots still leaves the full recovery already owed.
      m.remaining--
      if(m.remaining)p.cool=.132
      else p.cool=Math.max(.46,(m.burstEnd-m.ticks)/60)
     }
     if(!m.ammo)reloadNow()
    }
   }else{
   const t=focus()
   if(t){
    p.aim=walker(t);useWeapon(s,plan,0);delete p.aim
    if(p.cool>0){if(west&&m.active)p.cool*=.45;m.ammo--;m.shots++;if(!m.ammo)reloadNow()}
   }else if(m.ticks-m.noticeAt>95)notice('No target in sight · Move closer or leave cover')
  }
  }
  // Leave a window to reach cover. Veteran crews fire more frequently.
  for(const o of foes)if(o.cool>0&&!o.down)o.cool+=space?(hard?.0075:.009):(hard?.005:.006)
  advance(s,plan,m.wing?[input,m.wing()]:[input],1/60)
  if(control.precision&&!p.fall&&!p.traverse&&!p.fight)p.a=control.angle||0
  if(!free&&!m.ops&&p.fall){finish(false,'You were knocked out.');return}
  for(const o of foes){
   if(o.fall&&!o.down){o.down=true;o.leader=null;m.kos++}
   if(o.down&&!o.fall)o.onFinch=true
  }
  if(m.ops)return m.ops.tick()
  if(west&&!free){
   if(m.stage===2){
    if(s.crate.holder===-1){finish(true,'The payroll is aboard the train.');return}
    m.stage=1
   }
   if(!m.stage&&s.crate.holder===0){
    p.haul='gold';delete p.kit.weapon;m.stage=1
    // The two abilities belong to different legs of this one-way trip.
    m.active=m.recover=m.reload=0;delete m.selected
    spawn(-8,14,'Ace')
    if(hard)spawn(6,9,'Knox')
    notice('Payroll secured · Cover fire ready')
   }
  }
  if(space&&!free&&m.stage){
   const count=hostiles().length
   if(gap(p,m.core)<7)m.charge=Math.min(100,m.charge+(m.active?200:100)/(60*24))
   if(!count&&m.wave<3&&m.charge>=m.wave*30)wave()
   if(count&&gap(p,m.core)>7)m.link=Math.max(0,m.link-4/60)
   if(!m.link)finish(false,'The undefended relay went offline.')
   else if(!count&&m.wave===3&&m.charge>=100)finish(true,'Transmission complete. All three waves cleared.')
  }
  if(p.notice){if(!p.notice.includes('knocked out'))notice(p.notice);delete p.notice}
 }
 if(operations==='conquest'&&!free)conquest(m,{spawn,order,finish,notice})
 return m
}
