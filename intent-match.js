import {actorAliases,displayActors} from './character-names.js?v=roster1'
import {words,veto} from './amp-language.js?v=squadflight1'
import {subject,actorKey,arsenal,palette,styles} from './field-language.js?v=freight1'

// A sentence encoder scores meaning. Literal names, quantities and roles
// come from the player, never from the nearest example's incidental wording.
const title=s=>s.replace(/\b\w/g,c=>c.toUpperCase())
const invalid=/\b(no|wont|without|cannot|wouldnt|couldnt|didnt|isnt|arent|dont|stop trying|or|unless|before|after|instead|until|whether|then|while|forget|ignore|confirm plan|cancel plan|reset|delete|erase|demolish|sell|purchase|nowhere|donate|give away|firefighter|ambulance|emergency)\b/
const blocked=/\b(and|but|also)\b/
const exact=(text,term)=>(' '+text+' ').includes(' '+term+' ')
const numeral=['zero','one','two','three','four','five','six','seven','eight','nine','ten']
const colored=Object.keys(palette)
const plainActor=k=>k==='guides'?'Pip and Bolt':k==='all'?'Everyone':title(k)
export function decode(text){
 if(typeof text!=='string'||text.length>180||veto(text)||/&|[;!?.]\s*\w/.test(text))return
 let q=words(actorAliases(text)).replace(/\b(?:volt|bold)\b/g,'bolt')
  .replace(/\b(pip|bolt) and (bolt|pip)\b/g,'$1 $2')
  .replace(/\b(?:squad members|teammates|squad mates)\b/g,'squad')
  .replace(/\b(walker|recruit|npc|pedestrian) (one|two|three|four|five|six|seven|eight|nine|ten)\b/g,(_,a,b)=>a+' '+numeral.indexOf(b))
 if(!q||invalid.test(q)||blocked.test(q))return
 q=q.replace(/^(?:hey |hi |hello |please |(?:can|could|would|will) you |(?:get|tell|ask|have|order) (?=(?:my |the )?(?:pip|bolt|squad|walkers?|followers?|guides?|team)\b))+/,'')
 q=q.replace(/\b(?:folow|fallow|follw)\b/g,'follow')
 const head=q.replace(/^(?:my |the )/,'').match(subject)
 const who=head?actorKey(head[1]):''
 if(head)q=q.replace(/^(?:my |the )/,'').slice(head[0].length)
 q=q.replace(/^(?:please |to |(?:can|could|would|will) you |i (?:want|need|would like) (?:you )?to )+/,'').replace(/ (please|thanks)$/,'').trim()
 if(!q||q.length<3)return
 const targets=q.match(/\b(?:pip|bolt|(?:walker|npc|recruit|pedestrian) \d+|(?:red|blue|purple|green|yellow|orange|black|white|navy|brown|pink|teal|gray) team)\b/g)||[]
 if(targets.length>1)return
 const named=targets[0]&&actorKey(targets[0])
 if(named===who)return
 const me=/\b(me|my|myself|us)\b/.test(q)
 const other=named?title(named):me?'me':''
 let line=targets.length?q.replace(targets[0],'my teammate'):q
 const number=q.match(/\b\d+\b/g)||[]
 const count=number[0]||numeral.findIndex(k=>exact(q,k))
 const weapon=arsenal.slice(1).filter(w=>[w.name,...w.aliases].some(k=>exact(q,k))).sort((a,b)=>b.name.length-a.name.length)[0]?.name
 const paint=colored.filter(t=>exact(q,t))
 if(paint.length>1)return
 const style=Object.keys(styles).find(t=>[t,...styles[t].split('|')].some(k=>exact(q,k)))
 const place=/\b(pin|waypoint|marker|destination|gps)\b/.test(q)?'the waypoint':''
 const area=place||(/\b(here|area|perimeter|around|nearby|rounds|spot|surroundings|neighborhood|position|block|vicinity)\b/.test(q)?'here':'')
 const building=/\b(bakery|hospital|school|library|workshop|blacksmith|restaurant|tavern|cottage|clinic|warehouse|general store|town hall|infirmary)\b/.exec(q)?.[0]
 if(!place&&building&&/\b(defend|guard|protect|patrol|rounds|perimeter|watch|eye on)\b/.test(q))line=line.replace(building,'this building')
 return {line,q,who,named,other,count,number,place,area,building,weapon,paint:paint[0],style}
}
const readOnly=new Set(['Status report','Squad status','Convoy status','Project status','Car status','How fast am I going','Open the map','Show stats','Open companions','What does our town need','Open GPS'])
const movement=new Set(['Follow me','Come here','Wait here','Hold position','Regroup','Guard $ward','Patrol $area'])
const violent=/^(Attack|Duel|Shoot|Fight) /
function instantiate(ctx,kind,cmd){
 const {who,other,named,place,area,building,count,number,q,weapon,paint,style}=ctx
 if(kind==='none')return
 if(cmd==='Guard $ward'&&/\b(scrap|hit|beat|beating|attack|duel|spar|punch|fight|brawl|shoot|strike)\b/.test(q)&&!/\b(protect|guard|safe|shield|keep|defend)\b/.test(q))return
 if(cmd==='Take the wheel'&&!/\b(drive|driver|driving|take over|steer|chauffeur)\b/.test(q))return
 if(cmd==='Unequip weapon'&&!/\b(holster|away|down|unarm|remove|hide|put|unarmed|drop|disarm)\b/.test(q))return
 if(cmd==='Build a village'&&!/\b(start|make|put|build|establish|found|construct|place|create|plan|develop|want|need)\b/.test(q))return
 const guide=who==='pip'||who==='bolt'
 if(kind==='general'&&guide&&!readOnly.has(cmd)&&!/^Spawn |^Apply for|^Open |^Show |^Find /.test(cmd))return
 if(kind==='build'&&!/\b(build|create|set|erect|put|raise|construct|make|establish|place|open|found|start|install|develop|need|want)\b/.test(q))return
 if(kind==='build'&&/\b(sparring match|each other|fight|protect|watch|patrol|guard|defend)\b/.test(q))return
 if(cmd.startsWith('Shoot ')&&!/\b(shoot|shooting|fire|firing|snipe|open up|blast|gun|rifle|pistol|arrows|bow|volley|rounds)\b/.test(q))return
 if(violent.test(cmd)&&/\b(guard|protect|defend|safe|safety|save|cover|danger|keep|shield|secure|bodyguard|watch|escort|defense)\b/.test(q))return
 if(violent.test(cmd)&&!named&&!/\b(fight|duel|attack|battle|shoot|punch|hit|spar|charge|shooting|sparring|duke|brawl|beat|showdown|skirmish|scrap|match|head to head)\b/.test(q))return
 if(/^Ride in |^Drive /.test(cmd)&&kind==='general'&&cmd!=='Drive car'&&cmd!=='Ride in car'&&!exact(q,cmd.split(' ').at(-1).toLowerCase()))return
 if(/waypoint/.test(cmd)&&!place)return
 if(/^(?:Drive|Fly) me to/.test(cmd)&&!/(?:drive|fly|travel|take|bring|drop|transport|ferry|deliver|car|helicopter|air|chauffeur|ride|taxi)/.test(q))return
 const field=['field','kit','color','style'].includes(kind)
 if(who&&!guide&&!field&&!(kind==='guide'&&cmd==='Follow me')&&!(kind==='general'&&cmd==='Squad status'))return
 if(who==='player'&&kind==='field'&&!/^(Attack|Shoot|Unequip|Reset|Cease)/.test(cmd))return
 if(named&&!/\$(opponent|ward)/.test(cmd))return
 if(number.length&&!named&&!cmd.includes('$count')&&cmd!=='Patrol $area')return
 if(kind==='build'&&building&&!cmd.toLowerCase().includes(building))return
 if(kind==='kit'&&weapon&&cmd!=='Equip '+weapon)return
 if(kind==='color'||kind==='style'){
  if(!paint&&!style)return
  if(kind==='color'&&cmd!=='Wear '+paint||kind==='style'&&cmd!=='Wear '+style)return
 }
 let order=cmd
 if(cmd.includes('$count')){
  if(number.length>1||count!==-1&&(+count<1||+count>32))return
  order=cmd.replace('$count',count===-1?1:count)
 }
 if(cmd.includes('$opponent')){
  if(!other||!named&&!/\b(me|myself)\b/.test(q))return
  order=cmd.replace('$opponent',other)
 }
 if(cmd==='Fight each other'&&(guide||who?.startsWith('walker ')||!who&&!/\b(each other|one another|everyone)\b/.test(q)))return
 if(cmd==='Guard $ward'){
  if(!named&&!place&&!building&&!other&&!area)return
  order='Guard '+(named?other:place||building||other||area)
 }
 if(cmd==='Patrol $area'){
  if(!area&&!building||number.length>1||number.length&&(!/\b(meters?|metres?|m)\b/.test(q)||+count<2||+count>60))return
  order='Patrol '+(place||building||area)+(number.length?' '+count+' meters':'')
 }
 if(kind==='color'||kind==='style')order='Wear '+[paint,style].filter(Boolean).join(' ')
 if(violent.test(cmd)&&weapon)order+=' with a '+weapon
 if(cmd==='Follow me'&&who&&!guide)order=who==='guides'?'Follow me':'Regroup'
 if(who&&kind!=='general')order=plainActor(who)+', '+order
 if(!who&&kind==='field'&&cmd.startsWith('Form '))order='Squad, '+order
 if(order==='Spawn 1 walkers')order='Spawn 1 walker'
 if(order.length>180)return
 const safe=readOnly.has(cmd)||movement.has(cmd)&&!!who&&who!=='player'&&!named&&!building&&!number.length&&!/\b(him|her|them|he|she|it|somebody|someone)\b/.test(q)
 return {order,safe,cmd}
}
export function indexVectors(list,bytes){
 if(!list.length||bytes.length!==list.length*384)throw Error('Mismatched intent index')
 const inv=new Float32Array(list.length)
 for(let i=0;i<list.length;i++){
  let norm=0
  for(let k=i*384;k<(i+1)*384;k++)norm+=bytes[k]*bytes[k]
  inv[i]=1/Math.sqrt(norm||1)
 }
 return {list,bytes,inv}
}
export function rank(ctx,embedding,index){
 const {list,bytes,inv}=index
 const byOrder=new Map()
 // Collapse synonyms before computing the margin between competing meanings.
 let bestRaw=-1
 for(let i=0;i<list.length;i++){
  let score=0
  for(let j=0,k=384*i;j<384;j++,k++)score+=embedding[j]*bytes[k]
  score*=inv[i]
  bestRaw=Math.max(bestRaw,score)
  if(score<.4)continue
  const [label,kind,cmd]=list[i],entry=instantiate(ctx,kind,cmd)
  if(!entry)continue
  if(ctx.who&&['Hold position','Wait here'].includes(cmd)){
   if(ctx.who==='pip'||ctx.who==='bolt')entry.order=plainActor(ctx.who)+', Wait here'
  }
  if(!byOrder.has(entry.order)||byOrder.get(entry.order).score<score)byOrder.set(entry.order,{...entry,score,label})
 }
 const matches=[...byOrder.values()].sort((a,b)=>b.score-a.score)
 const top=matches[0],margin=top?top.score-(matches[1]?.score||0):0
 if(!top||top.score<.55||top.score<bestRaw-.13)return {options:[]}
 // A close embedding can still mean the opposite, especially for two
 // people named together. Never offer an attack beside a protective order.
 const options=matches.filter(o=>violent.test(o.cmd)===violent.test(top.cmd)&&o.score>=Math.max(.50,top.score-.09)).slice(0,3).map(o=>displayActors(o.order))
 const auto=top.safe&&top.score>=.73&&margin>=.085&&top.score>=bestRaw-.002&&
  !/\b(stop|quit|cancel|avoid|why|should|how do|how can|would happen|what happens|example|help|instead|unable|trouble|doesnt|broken|will not|dangerous|tried|suppose|imagine|wrong|away|lack|anything|something|somebody)\b/.test(ctx.q)
 return {options,auto,score:top.score,margin}
}
