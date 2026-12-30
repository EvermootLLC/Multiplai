import {materialOrder} from './gather.js?v=freight1'
import {actorAliases} from './character-names.js?v=roster1'
import {words,veto} from './amp-language.js?v=squadflight1'

// One vocabulary for the command book, speech transcripts and the simulation.
// Range in metres, cooldown in seconds, speed in metres per second.
export const arsenal=[
 ['fists','Melee',1.65,12,.55,0,'unarmed|punch|bare hands|nothing'],
 ['dagger','Melee',1.9,15,.36,0,'knife|daggers'],
 ['sword','Melee',2.4,27,.72,0,'blade|longsword|saber|swords'],
 ['axe','Melee',2.25,38,1.08,0,'hatchet|battle axe|axes'],
 ['spear','Melee',3.45,24,.85,0,'pike|lance|spears'],
 ['hammer','Melee',2.2,48,1.32,0,'warhammer|war hammer|mace|sledgehammer'],
 ['staff','Melee',2.9,19,.54,0,'baton|quarterstaff|club|bat'],
 ['gladius','Melee',2.08,22,.51,0,'roman sword|short sword|roman short sword|gladii|gladiuses|gladius and shield|sword and shield'],
 ['machete','Melee',2.14,24,.6,0,'machetes|bush knife|jungle knife'],
 ['bow','Ranged',28,26,.95,25,'longbow|shortbow|arrows|bows|bow and arrow'],
 ['crossbow','Ranged',36,44,1.6,38,'cross bow|crossbows'],
 ['slingshot','Ranged',15,12,.4,21,'sling|sling shot'],
 ['javelin','Ranged',21,37,1.25,20,'throwing spear|throwing knives'],
 ['hunting bow','Ranged',32,35,1.24,29,'hunting bows|hunter bow|hunters bow|hunting longbow'],
 ['recurve','Ranged',26,20,.65,31,'recurve bow|recurve bows|ranger bow|rangers bow|recurves'],
 ['pistol','Guns',23,17,.42,57,'gun|handgun|sidearm|pistols|guns'],
 ['revolver','Guns',28,31,.85,64,'six shooter'],
 ['shotgun','Guns',12,46,1.15,45,'shot gun|shotguns'],
 ['smg','Guns',19,8,.15,53,'submachine gun|machine gun'],
 ['rifle','Guns',39,19,.36,74,'assault rifle|carbine|rifles'],
 ['sniper','Guns',65,60,2.15,92,'sniper rifle|marksman rifle'],
 ['pulse rifle','Guns',30,13,.25,46,'pulse rifles|plasma rifle|laser rifle|space rifle|blaster|pulse carbine'],
 ['service rifle','Guns',43,22,.46,78,'service rifles|vietnam rifle|jungle rifle|m16|m 16|m16a1|m 16 a1']
].map(([name,category,range,power,delay,speed,aliases])=>({name,category,range,power,delay,speed,aliases:aliases.split('|')}))
export const palette={red:0xef4344,orange:0xff8a32,yellow:0xffd844,green:0x39b76b,teal:0x1ad0ba,blue:0x3574ee,navy:0x263b70,purple:0x9755da,pink:0xff76b8,white:0xfcf4df,gray:0x8596a2,black:0x25303a,brown:0x995333}
export const loadouts={
 legionary:{label:'Roman legionary',weapon:'gladius'},
 hunter:{label:'Hunter',weapon:'hunting bow'},
 ranger:{label:'Ranger',weapon:'recurve'},
 marine:{label:'Space marine',weapon:'pulse rifle'},
 vietnam:{label:'Vietnam soldier',weapon:'service rifle'}
}
export const styles={
 legionary:'legionaries|legionnaire|legionnaires|legionaire|legionaires|legionairre|legionairres|roman|romans|roman soldier|roman soldiers|roman legionary|roman legionaries|roman legionnaire|roman legionnaires|roman legionairre|roman legionaire|centurion|centurions',
 hunter:'hunters|trapper|trappers|woodsman',marine:'space marine|space marines|marines|sci fi marine|space trooper|space troopers',
 vietnam:'vietnam soldier|vietnam soldiers|vietnam era soldier|vietnam era soldiers|vietnam war soldier|vietnam war soldiers|jungle soldier|jungle soldiers',
 knight:'armor|armour|plate|armored|knights',ranger:'archer|scout|hood|rangers',soldier:'military|army|tactical|guard|combat|soldiers',worker:'builder|construction|work|overalls',medic:'doctor|nurse|medical|paramedic',casual:'civilian|normal|shirt|everyday'
}
export const weaponFor=o=>arsenal.find(w=>w.name===o?.kit?.weapon)||arsenal[0]
export const fieldRows=[
 ['Choose a role','Open Commands → Roles. Pick a name or a team, then tap a kit. Spawn creates a new character.',['Spawn a Roman','Spawn 2 space marines','Make Pip a Roman','Bolt be a Vietnam soldier','Make me a space marine','Make my squad hunters','Red team be rangers']],
 ['Role kits','A kit equips the uniform and matching weapon while keeping team colors. Use wear for clothing alone.',Object.values(loadouts).map(k=>'Equip '+k.label+' kit')],
 ['Field tactics','Give the order to a team, guide or role. A shield wall faces forward.',['Pip form a shield wall','Bolt spread out','Hunters take cover','Rangers guard the camp','Squad patrol the campfire','Both teams break formation','Pip scavenge','Hunters gather supplies']],
 ['Squad battles','Each number counts recruits, plus their captain. A pair fights after 3 seconds. Add “and hold” to inspect ranks first.',['Pip, lead 10 red Romans and Bolt, lead 10 blue space marines','Bolt lead 6 green rangers','Pip lead 8 orange hunters and Bolt lead 8 purple Vietnam soldiers and hold','Both teams fight each other','Both teams cease fire']],
 ['Two squads','Split first. Address Pip, Bolt, either color or both teams. Say “Pip alone” for an individual order. Outfits do not change teams.',['Split into two teams, one side is red and one is blue','Team status','Pip, flank left and Bolt, flank right','Red team guard me and blue team patrol here','Pip’s squad equip swords and Bolt’s team equip bows','Both teams hold position','Red team attack blue team','Both teams fight each other','Both teams cease fire','Both teams follow me','Merge teams']],
 ['Squad leaders','Give a leader a field order to direct their whole squad. Rebalance adds new test walkers. Transfer an individual after combat ends.',['Finn join Pip','Assign Mira to blue team','Pip, tell your squad to guard me','Bolt, have your team patrol here','Red team move to my waypoint','Red team build a house and blue team build a workshop','Pip alone hold position','One side is green and the other is yellow']],
 ['Sparring','Knockouts last 10 seconds. Spawn recruits and tap their names to choose roles.',['Pip and Bolt, fight each other','Spawn 4 walkers','Mira, duel Finn','Squad, fight each other','Everyone cease fire']],
 ['Attack & protect','Attack orders pursue a named target. Guards intercept attackers.',['Pip, attack Bolt','Bolt, protect me','Pip, guard Mira','Squad, defend the waypoint','Archers, fire at Bolt','Squad, regroup']],
 ['Teams & loadouts','Address infantry, archers, gunners or a uniform color. Combine up to four compatible orders.',['Pip wear red and Bolt wear blue','Red team attack blue team','Pip equip a bow and guard me','Bolt wear blue armor and equip a sword','Mira wear a red medic uniform','Gunners hold fire','Squad equip rifles']],
 ['Patrol & maneuver','Use here, a map pin or a finished building. Distances are in metres.',['Pip, patrol here','Bolt, patrol the waypoint 12 meters','Squad, guard the bakery','Infantry, flank left','Squad, hold position','Followers, fall back 8 meters','Squad form a wedge']],
 ['Colors & uniforms','Choose a color, outfit or both. A new color keeps the previous outfit.',['Pip, wear red knight armor','Followers, wear blue','Bolt, dress as a medic','Squad, wear green ranger outfits','Everyone reset outfit']],
 ...['Melee','Ranged','Guns'].map(type=>[type,'Spawn directly in hand. F uses your weapon. Try “Pip equip a bow and attack Bolt”.',arsenal.filter(w=>w.category===type).map(w=>'Equip '+w.name)]),
 ['Vehicle access','Your squad shares keys. Right-click your vehicle to change sharing. Delivery crews keep the wheel while working.',['Share my car','Make my car private','Drive my car','Drive a shared vehicle','Ride in a squad car','Open deliveries','Ride along on the next delivery','Ride in truck 1','Cancel ride along','Drive the haul truck']],
 ['Driver & passenger','Pick a model or change seats when stopped. Buses and trains run on your lines.',['Drive a Comet','Ride as a passenger','Switch to driver','Exit vehicle','Pilot a helicopter','Ride in a helicopter','Drive bus','Drive train','Ride train']]
].map(([title,detail,lines])=>({group:'Field orders',title,detail,lines}))
// Resolve multi-word roles before shorter style names ("Vietnam soldier"
// is a single outfit). Keep ordinary aliases like "guard" as order verbs.
const roleNames=new Map()
for(const role of Object.keys(loadouts)){
 for(const name of [role,...styles[role].split('|')])if(!['archer','scout','hood'].includes(name))roleNames.set(name,role)
}
const rolePattern=[...roleNames.keys()].sort((a,b)=>b.length-a.length).join('|')
const roleWords=new RegExp('\\b(?:'+rolePattern+')\\b','g')
export const subject=new RegExp('^('+rolePattern+'|(?:red|blue|orange|yellow|green|teal|navy|purple|pink|white|gray|black|brown) (?:team|squad)|pip bolt|bolt pip|both guides|both bots|guides|bots|pip|bolt|walker \\d+|recruit \\d+|npc \\d+|pedestrian \\d+|squad|followers?|recruits|walkers|team|all|everyone|everybody|troops|units|infantry|foot soldiers|swordsmen|melee|archers|marksmen|bowmen|ranged|gunners|shooters|player|myself|me)\\b\\s*')
const aliases={team:'squad',troops:'all',units:'all',everyone:'all',everybody:'all','both guides':'guides','both bots':'guides',bots:'guides','pip bolt':'guides','bolt pip':'guides',marksmen:'archers',bowmen:'archers','foot soldiers':'infantry',swordsmen:'infantry',melee:'infantry',shooters:'gunners',myself:'player',me:'player',follower:'followers'}
const clean=t=>t.replace(/^(?:the |my |our |a |an )+/,'').trim()
export function actorKey(t){
 t=clean(t).replace(/^(?:npc|recruit|pedestrian) /,'walker ')
 return roleNames.get(t)??(Object.hasOwn(aliases,t)?aliases[t]:t)
}
export function equipment(value){
 const key=clean(value).replace(/^(?:some |two )/,'')
 return arsenal.find(w=>key===w.name||w.aliases.includes(key))?.name
}
function outfit(value){
 const full=/\b(?:kits?|loadouts?|load outs?)\b/.test(value)
 const parts=clean(value).replace(roleWords,name=>roleNames.get(name)).replace(/\b(legionary|marine|vietnam|ranger|hunter) armou?r\b/,'$1').replace(/\b(?:color|colour|uniforms?|outfits?|clothing|clothes|costumes?|gear|kits?|loadouts?|load outs?|in|to|a|an|like|as|the)\b/g,' ').replace(/\bgrey\b/,'gray').replace(/\bgold\b/,'yellow').replace(/\bviolet\b/,'purple').trim().split(/\s+/)
 const kit={}
 for(const k of parts){
  if(Object.hasOwn(palette,k)){if(kit.color)return;kit.color=k;continue}
  const style=Object.keys(styles).find(a=>a===k||styles[a].split('|').includes(k))
  if(!style||kit.style&&kit.style!==style)return
  kit.style=style
 }
 if(full){
  if(!Object.hasOwn(loadouts,kit.style))return
  kit.weapon=loadouts[kit.style].weapon
 }
 return kit
}
// Only complete spawn requests allocate people. Ordinary weapon spawns still
// go through the kit parser, and negative or compound requests cannot spawn.
export function roleSpawn(text){
 if(veto(text))return
 const line=words(text).replace(/^(?:(?:hey |please |can you |could you )|(?:pip|bolt) )+/,'').replace(/ please$/,'')
 const m=line.match(/^(?:spawn|create|add|summon) (?:me )?(?:(a|an|one|two|three|four|five|six|seven|eight|\d+) )?(.+)$/)
 if(!m||!roleNames.has(m[2]))return
 const numbers=['','one','two','three','four','five','six','seven','eight']
 const count=/^\d+$/.test(m[1])?Number(m[1]):Math.max(1,numbers.indexOf(m[1]))
 return {style:roleNames.get(m[2]),count}
}
function clause(value,last){
 let t=value.replace(/^(?:hey |hi |hello )?(?:(?:can|could|would|will) you )?(?:please )?(?:make |have |tell |ask |order |command )?(?:all (?:of )?(?=(?:my |the )?(?:troops|followers|walkers|units|guides|recruits)))?(?:my |the )?/,'').replace(/ please$/,'')
 const give=t.match(/^(?:give|hand|arm|outfit) (?:my |the )?(.+)$/)
 if(give)t=give[1]
 t=t.replace(/^i (?:want to |would like to )?(?=wear |dress |equip |put on |change into |be |become )/,'player ')
 const split=t.match(/^(equip|dress|arm) (?:my |the )?(.+?) (?:with|in|as) (.+)$/)
 if(split&&split[2].match(subject)?.[0]===split[2])t=split[2]+' '+(split[1]==='dress'?'wear':'equip')+' '+split[3]
 const m=t.match(/^((?:pip|bolt) solo)\b\s*/)||t.match(subject)
 let who=m?actorKey(m[1]):last
 t=t.slice(m?.[0].length||0).replace(/^(?:please |to |can you |could you |will you |would you )+/,'')
 if(give&&m&&m[1]==='me'&&!equipment(t)&&!outfit(t))return
 if(give&&m)t='equip '+t
 const role=t.replace(/^(?:i want you to |you should |you can )?/,'').replace(/^(?:be|become|act as|turn into|into|switch to|change to|take the role of|switch to the role of) /,'').replace(/^(?:a |an |the )/,'')
 if(m&&roleNames.has(role))t='equip '+role+' kit'
 const set=t.match(/^(?:spawn|create|get|give me|equip|arm|use|draw|wield|carry|take out) (?:me )?(?:with )?(.+?)(?: for (.+))?$/)
 if(set){
  const weapon=equipment(set[1])
  if(weapon)return {who:set[2]?actorKey(set[2]):who||'player',op:'kit',kit:{weapon}}
  const full=/\b(?:kits?|loadouts?|load outs?)\b/.test(set[1])
  if(full||t.startsWith('equip ')){
   const kit=outfit(set[1])
   if(kit&&Object.hasOwn(loadouts,kit.style))return {who:set[2]?actorKey(set[2]):who||'player',op:'kit',kit}
   if(full)return {error:'Choose a kit in Commands → Roles.'}
  }
  if(/^(?:equip|arm|wield|draw) /.test(t)&&!/^(?:draw|equip|arm) (?:a )?(?:road|path|trail|plot|route|line|bus|train|tool|hammer for work)/.test(t))t='wear '+set[1]
 }
 if(/^(?:unequip|disarm|holster)(?: weapons?| gun)?$/.test(t))return {who:who||'player',op:'kit',kit:{weapon:'fists'}}
 if(/^(?:reset|remove|default) (?:outfit|uniform|colors?|colours?)$/.test(t))return {who:who||'squad',op:'kit',kit:{style:null,color:null}}
 const resource=who&&who!=='player'&&materialOrder(t)
 if(resource?.action==='harvest')return {who,op:'harvest',kind:resource.kind}
 if(who&&who!=='player'&&/^(?:go )?(?:(?:scavenge|forage|scavenging|foraging)(?: (?:for )?(?:supplies|resources|materials|loot))?|(?:gather|find|collect|fetch|look for) (?:some |more )?(?:camp )?(?:supplies|resources|materials)|(?:do |make )?a supply run)$/.test(t))return {who,op:'forage'}
 const wear=t.match(/^(?:wear|dress|put on|change (?:your |their )?(?:outfits?|uniforms?|clothes|colou?rs?)|change into|switch to|color|colour|be dressed) (.+)$/)
 if(wear&&!/^switch to (?:the )?(?:passenger|driver)/.test(t)){
  const kit=outfit(wear[1])
  if(kit)return {who:who||'squad',op:'kit',kit}
  if(!t.startsWith('switch to'))return {error:'Choose one outfit and color from Field orders.'}
 }
 who=who||'squad'
 const move=t.match(/^move to (?:my |the )?(.+)$/)
 if(move&&m)return {who,op:'post',target:move[1]}
 const using=t.match(/ (?:with|using) (.+)$/),weapon=using&&equipment(using[1])
 if(weapon)t=t.slice(0,using.index)
 const hit=t.match(/^(fight|spar|duel|battle|vs|versus|attack|hit|strike|charge|rush at|engage|assault|rush|take out|go after|shoot|fire|open fire|volley|focus fire|target|snipe)(?: (?:at |on |with |against |to )?(.+))?$/)
 if(hit){
  const target=actorKey(hit[2]||'')
  const duel=/^(fight|spar|duel|battle|vs|versus)$/.test(hit[1])
  if(['each other','one another','among yourselves'].includes(target)||duel&&!target)return {op:'spar',who,weapon}
  return {op:duel?'duel':'attack',who,target,weapon,shoot:/fire|shoot|volley|snipe/.test(hit[1])}
 }
 if(/^(?:cease(?: fire)?|hold (?:your )?fire|stop (?:all )?(?:fighting|attacking|shooting|patrolling|guarding|firing)|stand down|disengage|cancel orders)$/.test(t))return {who:m||last?who:'all',op:'cease'}
 if(/^(regroup|rally|fall in|reform|return to me)$/.test(t)||m&&/^(follow me|come here)$/.test(t)&&!['pip','bolt','guides','squad','all'].includes(who))return {who,op:'regroup'}
 if(/^(?:hold|hold (?:your |this )?(?:ground|position|line)|brace|halt|stand fast|dig in)$/.test(t))return {who,op:'hold'}
 if(/^(?:(?:take|find|seek|use|get to|move to|go for|head for) (?:some |nearby |the nearest )?cover|get (?:down|behind cover)|duck for cover)$/.test(t))return {who,op:'cover'}
 if(/^(?:spread(?: out)?|fan out|disperse|space out|loosen formation)$/.test(t))return {who,op:'formation',shape:'loose'}
 if(/^(?:break (?:the )?(?:formation|shield wall|ranks)|lower shields|shields down)$/.test(t))return {who,op:'formation',shape:'column'}
 if(/^(?:(?:(?:form|form up|form up in|set up|make|use|assume|get into|hold|lock into) (?:a |the )?)?shield ?walls?(?: formation)?|(?:lock|raise|brace) (?:your )?shields|shields up)$/.test(t))return {who,op:'formation',shape:'shield wall'}
 const formation=t.match(/^(?:form|form up in|make|use|follow in) (?:a )?(line|wall|wedge|triangle|column|circle|ring|v|square|diamond|loose|grid|arc)(?: formation)?$/)
 if(formation&&(m||!['line','column','wedge','ring'].includes(formation[1])))return {who,op:'formation',shape:formation[1]}
 const n=t.match(/(?<!\bwalker |\bnpc |\brecruit |\bpedestrian )\b(\d+)(?: ?(?:meters?|metres?|m))?(?: radius)?\b(?=$| (?:around|near|at|here))/)
 const meters=n?+n[1]:null
 if(n)t=(t.slice(0,n.index)+t.slice(n.index+n[0].length)).replace(/ +/g,' ').trim()
 const patrol=t.match(/^(patrol|watch|guard|protect|defend|cover|keep watch over|stand guard)(?: (?:around |near |over |at |in )?(.+))?$/)
 if(patrol)return {who,op:patrol[1]==='patrol'?'patrol':'guard',target:actorKey(patrol[2]||'here'),meters}
 if(/^(advance|push|march|move up|move forward|flank(?: left| right)?|left flank|right flank|retreat|fall back|pull back|withdraw)$/.test(t))return {who,op:'move',direction:t,meters}
}
export function fieldPlan(text){
 if(typeof text!=='string'||text.length>180)return
 const raw=words(actorAliases(text).replace(/[;&]/g,' and ').replace(/^(pip|bolt),\s*(?=(?:pip|bolt)\s+(?:and|vs|versus)\s+)/i,'')).replace(/\b(?:bold|volt)\b/g,'bolt').replace(/\b(pip|bolt) and (pip|bolt)\b/g,'$1 $2').replace(/\bbow and arrow\b/g,'bow').replace(/\b(?:suit up in|change your outfit to|change their outfit to)\b/g,'wear').replace(/\b(?:the |my )?(?:player|myself)\b/g,'player').replace(/\b(walker|npc|recruit|pedestrian) (one|two|three|four|five|six|seven|eight|nine|ten)\b/g,(_,a,n)=>a+' '+('one two three four five six seven eight nine ten'.split(' ').indexOf(n)+1)).replace(/\b(?:the |my )?(?:squad members|squad mates|teammates)\b/g,'squad')
 const parts=raw.replace(/\b(?:gladius|sword) and shield\b/g,'gladius').split(/ (?:and then|and|then|while) /)
 const steps=[]
 for(const part of parts){
  const step=clause(part,steps.at(-1)?.who)
  if(!step){if(!steps.length)return;return {error:'Unclear field order. No changes made. Try one action per line.'}}
  if(step.error)return step
  steps.push(step)
 }
 if(veto(text)||/\b(?:no|cannot|wont|until|before|after)\b/.test(raw))return {error:'No orders issued. Use a direct command.'}
 if(steps.length>4)return {error:'Use up to four orders.'}
 return {steps}
}
