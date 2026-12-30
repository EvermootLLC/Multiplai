import {materialOrder,requestHarvest} from './gather.js?v=freight1'
import {words,veto} from './amp-language.js?v=squadflight1'
import {campAction} from './camp.js?v=freight1'
import {requestWalk} from './walk-to.js?v=ward2'

export const campRows=[
 {group:'Field orders',title:'Town production',detail:'Pip organizes the lumber camp and sawmill. Bolt manages stone, iron and the blacksmith. Crews deliver wood to the sawmill, iron to the blacksmith and building supplies to each site. Crews load trucks for bulk deliveries on connected roads. Check deliveries and payments in Camp crew. Build requests prioritize a site while Town growth is on.',lines:['Open production','Open deliveries','Open production market','Build a lumber camp','Build a mine','Build a sawmill','Build a blacksmith','Visit lumber camp','Visit mine','Visit sawmill','Visit blacksmith']},
 {group:'Field orders',title:'Chopping & mining',detail:'Tap a tree, grey boulder or orange-veined iron deposit, or choose a resource in Camp. Move to stop swinging. Craft iron tools to double each hit. Gathered materials go in the camp pack.',lines:['Chop a tree','Mine stone','Mine iron','Find iron','Pip chop wood','Bolt mine iron','Pip gather wood and Bolt mine stone','Craft iron tools','Make scrap']},
 {group:'Field orders',title:'Town growth',detail:'Pause growth to draw your own roads in Build → City builder. Pip and Bolt build along curves and diagonals. Add neighborhood plans a third district and resumes growth.',lines:['Open town growth','Pause growth','Resume growth','Build along my roads','Extend road','Add neighborhood','Visit town project','Build a town','Automate','Use your own suggestions','Extend the road network','Build another neighborhood','Pause town growth','Resume town growth']},
 {group:'Field orders',title:'Camp crew',detail:'Pip, Bolt and free walkers cut trees, mine, haul to the stockpile and craft tools. Open Camp crew to see jobs, deliveries and supplies. Direct orders take priority.',lines:['Open camp crew','Visit crew camp','Visit stockpile','Pause autonomy','Resume autonomy']},
 {group:'Field orders',title:'Camp & supplies',detail:'Open Camp to place pieces on the map. Search nearby caches, cook, refill fuel and rest.',lines:['Set up camp','Find supplies','Scavenge','Pip scavenge','Bolt guard camp','Go to camp','Refuel campfire','Cook a meal','Eat a meal','Rest in sleeping bag']},
 {group:'Field orders',title:'Storage & defenses',detail:'Auto-build in front of you or pick exact locations from Camp. Stockpiles supply nearby construction.',lines:['Build a storage chest','Build a stockpile','Deposit supplies','Withdraw supplies','Build a barricade','Build a fence','Build a palisade','Squad take cover']},
 {group:'Field orders',title:'Huey crew',detail:'Switch between flight and the side gun. Practice on rings or select a field target.',lines:['Pilot Huey','Man the Huey minigun']}
]
const pieces={campfire:'fire','camp fire':'fire',fire:'fire',bedroll:'bag','sleeping bag':'bag',chest:'chest',storage:'chest','storage chest':'chest',stockpile:'stockpile','stock pile':'stockpile',fence:'fence',palisade:'palisade','palisade wall':'palisade',barricade:'barricade','defensive wall':'palisade',defenses:'barricade'}
const commands=[
 [/^(?:make|upgrade|build|craft|forge) (?:iron (?:axe and pick|tools|pickaxe|axe)|tools)$/,'upgrade'],
 [/^(?:make scrap|forge fittings|turn iron into scrap)$/,'forge'],
 [/^(?:make|start|set up|setup|create|pitch|build|establish) (?:a |our |my )?(?:base )?camp(?: here)?$/,'setup'],
 [/^(?:scavenge|forage|search cache|scavenge for supplies|collect supplies|loot cache|gather camp supplies)$/,'scavenge'],
 [/^(?:find|locate|walk to|go to) (?:the )?(?:next |nearest )?(cache|supplies|timber|salvage|forage)$/,'search'],
 [/^(?:return|go|walk|head)(?: back)? to (?:the |my |our )?(?:camp|campfire|base camp)$/,'home'],
 [/^(?:deposit|store|stash) (?:my |all )?(?:supplies|loot|materials|resources|everything)$/,'deposit'],
 [/^(?:withdraw|take|retrieve) (?:my |all )?(?:supplies|loot|materials|resources|everything)$/,'withdraw'],
 [/^(?:rest|sleep)(?: (?:in|at|on) (?:a |my |the )?(?:camp|sleeping bag|bedroll))?$/,'rest'],
 [/^(?:fuel|refuel|feed|stoke|add wood to) (?:the )?(?:camp ?fire|fire)$/,'fuel'],
 [/^(?:relight|light|ignite) (?:the )?(?:camp ?fire|fire)$/,'light'],
 [/^(?:put out|extinguish) (?:the )?(?:camp ?fire|fire)$/,'extinguish'],
 [/^cook(?: (?:a |the )?(?:meal|food|rations))?(?: at camp)?$/,'cook'],
 [/^eat(?: (?:a |the )?(?:meal|food|rations))?(?: at camp)?$/,'eat']
]
export function campOrder(text){
 if(veto(text))return
 const guide=words(text).match(/^(?:hey )?(pip|bolt) (.+)$/)
 if(guide){
  if(/^(?:pip|bolt) /.test(guide[2]))return
  const request=campOrder(guide[2])
  if(request&&['build','setup','fuel','light','extinguish','cook'].includes(request.action))return {...request,helper:guide[1]}
  return
 }
 const t=words(text).replace(/^(?:please |can you |could you )+/,'').replace(/ please$/,'')
 for(const [re,action] of commands){
  const m=t.match(re)
  if(m)return {action,kind:m[1]}
 }
 const harvest=materialOrder(t)
 if(harvest)return harvest
 const build=t.match(/^(build|make|place|craft|create|put down|set up|pitch|dismantle|remove) (?:a |my |the )?(.+?)(?: here)?$/)
 if(build&&Object.hasOwn(pieces,build[2]))return {action:['dismantle','remove'].includes(build[1])?'dismantle':'build',kind:pieces[build[2]]}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function campRequest(s,plan,p,a,m){
 const {action,kind}=m
 if(action==='stopHarvest')return 'Gathering stopped.'
 if(action==='harvest'||action==='locate')return requestHarvest(s,plan,p,a,m)
 if(m.helper){
  const bot=s.bots[m.helper==='pip'?0:1],name=m.helper==='pip'?'Pip':'Bolt'
  if(!bot||bot.owner!=null&&bot.owner!==0||bot.ride>=0||bot.building||bot.job||bot.taxi||bot.onFinch||bot.onTransit||bot.fall||bot.grip||bot.tactic?.op==='attack')return name+' is busy. Choose a free guide.'
  if(dist(bot,p)>10)return 'Call '+name+' closer to help with camp.'
  return name+' · '+campAction(s,plan,p,m)
 }
 if(action==='home'||action==='search'){
  const home=action==='home'
  if(p.room||p.fall||p.air||p.traverse||p.onFinch||p.car>=0||p.ride>=0||p.transit)return 'Go outdoors on foot first.'
  const targets=(home?s.camp.items.filter(o=>o.kind==='fire'):s.camp.caches.filter(o=>o.ready&&(!kind||kind==='cache'||kind==='supplies'||o.kind===kind))).sort((x,y)=>dist(p,x)-dist(p,y))
  if(!targets.length)return home?'Set up camp first.':'No matching caches are ready. Try another resource.'
  for(const q of targets.slice(0,3)){
   if(dist(p,q)<3.4)return home?'Already in camp.':'Close enough. Say “Scavenge” or open Camp.'
   const start=Math.atan2(p.z-q.z,p.x-q.x)
   for(const turn of [0,1,-1,2,-2,3]){
    const x=q.x+Math.cos(start+turn)*1.7,z=q.z+Math.sin(start+turn)*1.7
    if(!requestWalk(s,plan,p,a,{x,z})&&a.walk)return home?'Heading back to camp.':'Walking to '+q.kind+' · open Camp to scavenge on arrival.'
   }
  }
  return 'The route is blocked. Clear a path first.'
 }
 if(action==='dismantle'&&kind){
  const q=s.camp.items.filter(o=>o.kind===kind).sort((x,y)=>dist(p,x)-dist(p,y))[0]
  if(!q)return 'No matching camp piece nearby.'
  return campAction(s,plan,p,{action,id:q.id})
 }
 return campAction(s,plan,p,m)
}
