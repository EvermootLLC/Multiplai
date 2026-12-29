// Only Tiny Town's solo sandbox can create people, traffic or objects.
// The shared course uses slot ownership for companions and personal progress.
import {population,through} from './capacity.js?v=density1'
export const activityRecipes={
 sprint:['Break into a run',275,26],releaseLedge:['Let go',220,26],stand:['Back on your feet',390,28],
 checkpoint:['Course checkpoint',640,46],marker:['Destination marked',520,31],
 recruit:['Squad joined',520,36],dismiss:['Squad released',480,27],
 guideOrder:['Guide assignment',530,32],formation:['Change formation',590,36],
 walkers:['New pedestrians',600,36],walkerMove:['Walker placed',480,29],
 clock:['Town time',510,26],dawn:['Morning',770,50],traffic:['New traffic',560,35],
 training:['Training opened',590,36],props:['Items ready',510,36],scrap:['Item recycled',360,22],
 rotate:['Turn item',210,22],adjust:['Adjust grip',170,16],helperDrop:['Helper set down',350,27],
 travelMode:['Commuting preference',565,24],panel:['Open activity panel',290,20],goal:['Goal achieved',850,42],
 levelUp:['New town level',970,50],reward:['Town credits collected',780,43]
}
export function activitySample(s,i){
 const p=s.players[i],lab=!!s.lab&&i===0&&s.players.length===1
 const members=[]
 let people=0,items=0,held=null,helper=null,traffic=0
 for(const o of s.people||[])if(o.leader===i){people++;members.push(o.id)}
 for(const o of s.props||[])if(!o.kind){
  items++
  if(o.owner==='p'+i)held=o
  if(o.leader===i&&o.owner?.startsWith('n'))helper=o
 }
 if(lab)for(const c of s.cars||[])if(c.traffic!=null&&(c.traffic<through||c.traffic>=population+through))traffic++
 const obj=held||helper
 const foot=!p.room&&!p.fall&&!p.air&&!p.traverse&&!(p.car>=0||p.ride>=0||p.onFinch||p.transit)
 return {
  lab,people,members,items,traffic,drivers:s.cars?.length||0,walkers:s.people?.length||0,
  neighborhood:!!s.neighborhood,training:!!s.training,crate:!!s.crate?.hidden,
  rate:s.clockRate||1,privateCars:!!s.privateCars,minutes:s.minutes,step:p.step||0,marker:p.marker,
  run:foot&&Math.hypot(p.vx||0,p.vz||0)>6.65,foot,drop:!!p.noGrab&&!!p.air,
  formation:p.formation,xp:p.career?.xp,claimed:p.career?.claimed,
  goals:Object.keys(p.career?.done||{}).length,
  held:obj?.id,turn:obj?.turn,side:obj?.side,height:obj?.height,depth:obj?.depth,
  helper:helper?.id,work:s.work?.state==='working'||s.work?.parallel?.state==='working'
 }
}
export function activityCues(a,b,cue,now,cut){
 const x=b.activities,y=a.activities
 x.sprintAt=y.sprintAt??-Infinity
 x.moveAt=y.moveAt??-Infinity
 if(!cut){
  if(x.run&&!y.run&&y.foot&&now-x.sprintAt>1250){cue('sprint','',.64,a);x.sprintAt=now}
  if(a.traverse==='climb'&&x.drop&&!y.drop)cue('releaseLedge','',.58)
  if(a.fall&&!b.fall&&x.foot)cue('stand','',.6)
  if(!x.lab&&y.step===1&&x.step===2)cue('checkpoint','Checkpoint')
  if(x.held!=null&&y.held===x.held){
   if(x.turn!==y.turn)cue('rotate','',.66)
   else if(now-x.moveAt>165&&(x.side!==y.side||x.depth!==y.depth||x.height!==y.height)){
    cue('adjust','',.45);x.moveAt=now
   }
  }else if(y.helper!=null&&x.helper==null&&x.held==null)cue('helperDrop','Set down',.65)
 }
 const placed=b.buildings.ready!==a.buildings.ready||b.buildings.shops!==a.buildings.shops||
  b.buildings.planned!==a.buildings.planned
 if(x.training&&!y.training)cue('training','Training ready')
 else if(x.marker&&x.marker!==y.marker&&!b.vehicle.route&&!placed&&x.drivers===y.drivers)cue('marker','Marked')
 const formed=x.formation&&x.formation!==y.formation
 if(formed)cue('formation',x.formation[0].toUpperCase()+x.formation.slice(1))
 else if(!x.work&&!y.work&&x.people>y.people&&x.neighborhood===y.neighborhood)
  cue('recruit','Squad +'+(x.people-y.people))
 if(!x.lab)return
 if(x.claimed>y.claimed)cue('reward','+'+(x.claimed-y.claimed)+' cr')
 if(Math.floor(x.xp/100)>Math.floor(y.xp/100))cue('levelUp','Level '+(1+Math.floor(x.xp/100))+' · +'+(x.xp-y.xp)+' XP')
 else if(x.goals>y.goals&&Number.isFinite(y.xp))cue('goal','Goal · +'+(x.xp-y.xp)+' XP')
 if(x.minutes-y.minutes>30)cue('dawn','Morning')
 if(x.rate!==y.rate)cue('clock','Time ×'+x.rate)
 if(x.privateCars!==y.privateCars)cue('travelMode',x.privateCars?'Car commutes':'Public transport')
 if(!formed&&!placed&&x.walkers>y.walkers&&!x.work&&x.neighborhood===y.neighborhood)
  cue('walkers','+'+(x.walkers-y.walkers)+' in town')
 if(x.traffic>y.traffic&&x.drivers>y.drivers)cue('traffic','Traffic added')
 if(x.items>y.items||y.crate&&!x.crate)cue('props',x.items>y.items?'Props ready':'Crate ready')
 else if(x.items<y.items)cue('scrap','Item removed')
}
// These one-shot replies are addressed to the requester. Old orders can
// linger on guide poses after the action has already completed.
export function activityReply(result,hadSquad){
 if(typeof result!=='string')return
 const car=/^(\w+) is ready\. Use Drive or E\.$/.exec(result)
 if(car)return ['rideReady',car[1]+' ready']
 if(/^(?:Walker \d+|[A-Z][a-z]+) placed\.$/.test(result))return ['walkerMove','Walker placed']
 const order=/^(Pip|Bolt) · (Holding position|Coming over|Heading home|On patrol)\.$/.exec(result)
 if(order)return ['guideOrder',order[1]+' · '+order[2]]
 if(result==='Squad dismissed.'&&hadSquad)return ['dismiss','Squad released']
 if(result==='The pedestrian is heading back to their route.')return ['dismiss','Walker released']
}
