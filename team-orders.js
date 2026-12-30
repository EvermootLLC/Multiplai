import {words,veto} from './amp-language.js?v=squadflight1'
import {palette} from './field-language.js?v=freight1'

export const captains=['pip','bolt']
export const title=t=>t[0].toUpperCase()+t.slice(1)
const colors=Object.keys(palette).join('|')
const pair=new RegExp('^(?:(?:one|first|the first|1|pip|pips)(?: side| team| squad)? (?:is |in |wears? |wearing |be |leads? |take |takes |gets? )?(?:the )?)?('+colors+')(?: team| side| squad)? (?:and |vs |versus )?(?:(?:one|the other|other|second|the second|2|bolt|bolts)(?: side| team| squad)? (?:is |in |wears? |wearing |be |leads? |take |takes |gets? )?(?:the )?)?('+colors+')(?: team| side| squad)?$')
const split=/^(?:(?:pip|bolt|pip and bolt|bolt and pip|squad|everyone|both guides|followers|you two) )?(?:(?:split|divide|break)(?: up)?(?: (?:us|everyone|them|the squad|the group|the walkers|my followers|the followers|your followers|the recruits))?(?: up)? (?:in|into)|form|make|create|set up|organize into) (?:two|2)(?: separate| equal| even)? (?:teams|squads|groups|sides)\b/
const forbidden=/\b(?:no|cannot|wont|until|before|after|unless|or|should|why|example|cancel|forget|ignore|instead)\b/
const need='Try “split into two teams, one side red and the other blue”. Choose two different colors.'
export function teamRequest(text,teams){
 const line=words(text.replace(/[;&]/g,' and ').replace(/[,!.]\s*(?=(?:pip|bolt|(?:\w+ )?(?:team|squad))\b)/gi,' and ')).replace(/^(?:hey |please |can you |could you |lets )+/,'').replace(/ please$/,'').replace(/\b(?:bold|volt)\b/g,'bolt').replace(/\bgrey\b/g,'gray')
 const global=line.replace(/^(?:pip and bolt|bolt and pip|pip|bolt|everyone|squad) /,'')
 const setup=line.match(split)||line.match(/^(?:(?:have |let )?(?:pip and bolt|bolt and pip|both guides) (?:each )?(?:take|lead|command) (?:your own|separate|two|2|different|their own) (?:teams|squads))\b/)
 const labels=(setup?line.slice(setup[0].length).trim():global)
  .replace(/^(?:(?:with|make|have|and|then|color|colour|set|use|in) )+/,'')
 const both=labels.match(pair)||line.match(pair)
 if(setup||both&&(teams||/^(?:one|first|the first) (?:team|side|squad)\b/.test(labels))){
  if(veto(text)||forbidden.test(line)||labels&&(!both||both[1]===both[2]))return {error:need}
  return {op:setup||!teams?'split':'colors',colors:both?both.slice(1):['red','blue']}
 }
 if(/^(?:(?:split|divide|break) (?:up |us |the squad )?(?:into|in)|(?:make|create|form) (?:two|2) (?:squads|teams))\b/.test(global))return {error:need}
 if(/^(?:merge|reunite|combine|join|disband|unsplit)(?: the| both| my| our)? (?:squads|teams|sides)(?: back)?(?: together| into (?:one|1)(?: team| squad)?)?$|^(?:back to|form) (?:one|1) (?:team|squad)$/.test(global))return {op:'merge'}
 if(/^(?:team|teams|squads|both teams|both squads) (?:status|report|roster)$|^(?:show|list) (?:my |the )?(?:teams|squads)$/.test(global)||teams&&/^(?:squad status|who is on each team)$/.test(line))return {op:'status'}
 if(!teams)return
 const assign=global.match(/^(?:assign|move|send|add|put|transfer) (?:walker|recruit|npc) (\d+) (?:to|into|on|with) (?:the )?([a-z]+)(?: team| squad| side)?$/)||
  global.match(/^(?:walker|recruit|npc) (\d+) (?:join|follow) (?:the )?(?!me\b)([a-z]+)(?: team| squad| side)?$/)
 if(assign){
  const guide=assign[2].replace(/^(pip|bolt)s$/,'$1')
  return {op:'assign',id:Number(assign[1])-1,side:teams.findIndex((t,j)=>t.color===guide||captains[j]===guide)}
 }
 // Convert only the address of a clause. A reference to a person inside a
 // target stays singular, while "Bolt's squad" identifies a whole side.
 const [a,b]=teams.map(t=>t.color)
 const colorOf=name=>teams[captains.indexOf(name)].color
 const sides=new RegExp('^(?:'+a+'(?: team| squad| side)? and '+b+'|'+b+'(?: team| squad| side)? and '+a+')(?: team| squad| side)?\\b')
 const normalized=line
  .replace(/^(?:pip and bolt|bolt and pip|both pip and bolt|both bolt and pip)(?: and (?:their|your) (?:teams|squads|followers))? /,'guides ')
  .replace(/^(follow me|come here|regroup|hold position|cease fire|stand down|fight each other) (?:and )?both (?:teams|squads)$/,'guides $1')
  .replace(/\b(pip|bolt|guides) (?:tell|ask|order|command|make|have|get|bring) (?:all )?(?:your|the|his|her|their) (?:team|teams|squad|squads|group|crew|followers|recruits|troops|people) (?:to )?/g,'$1 ')
  .replace(/\b(pip|bolt) (?:and |with )?(?:your|all your|their|his|her) (?:team|squad|followers|recruits|troops|crew)\b/g,'$1')
  .replace(new RegExp('^(?:pip|bolt) (?:and )?(?=(?:both (?:teams|squads)|(?:'+a+'|'+b+') (?:team|squad))\\b)'),'')
  .replace(/\b(pip|bolt)s? (?:team|squad|side|group|crew|followers|recruits)\b/g,(_,name)=>colorOf(name)+' team')
  .replace(/\b(?:team|squad|side) (red|blue|orange|yellow|green|teal|navy|purple|pink|white|gray|brown|black)\b/g,'$1 team')
  .replace(sides,'both teams')
  .replace(/\b(?:both(?: of the)?|all|the two|two|2) (?:teams|squads|sides|groups)\b/g,'guides')
  .replace(/^both /,'guides ')
  .replace(/^(?:(?:have|make|let) them (?:fight|battle|attack|spar)(?: each other| one another)?|(?:start|begin) (?:the )?(?:fight|battle|round))$/,'guides fight each other')
  .replace(/^(?:teams|squads|both|everyone|everybody) (?:fight|battle|duel|spar)(?: each other| one another)?$/,'guides fight each other')
  .replace(/\b(?:the )?(?:other|opposing|enemy|opposite) (?:team|squad|side)\b/g,'opposing team')
  .replace(/\b(pip|bolt) (?:alone|only|by yourself)\b/g,'$1 solo')
 const clauses=normalized.split(/ (and then|and|while|then) /)
 const lead=new RegExp('^(?:(?:hey |please |tell |order |ask |have |the |can you |could you )+)?(pip solo|bolt solo|pip|bolt|guides|both guides|squad|followers|everyone|'+a+'|'+b+')(?: (?:team|squad|side))? (?:please |to |can you |could you )?(.+)$')
 for(let i=0;i<clauses.length;i+=2){
  const m=clauses[i].match(lead)
  if(!m)continue
  const name=m[1],side=name===a||name==='pip'?0:name===b||name==='bolt'?1:-1
  let act=m[2].replace(/^(?:wait(?: here| there)?|stay(?: here| there)?|stop|stand still|hold here)$/,'hold position')
   .replace(/^(?:follow(?: me)?|come here|come with me|come to me|get over here|fall in|follow behind me)$/,'regroup')
   .replace(/^(?:go|move|head|march|run|advance) (?:to |towards? )?(?:the |my )?(waypoint|marker|pin|gps|plaza|here|there)$/,'move to $1')
   .replace(/^(?:go|move|head|push|take|go to|move to) (?:the )?(left|right)(?: flank| side)?(?= |$)/,'flank $1')
   .replace(/^(?:take|use|assume|get into) (?:a )?(line|wedge|ring|column|square|arc|grid|diamond|loose)(?: formation)?$/,'form a $1')
   .replace(/^patrol$/,'patrol here')
   .replace(/^(?:fight|attack|charge|battle|engage)(?: the enemy| the other side)?$/,verb=>side>=0?'attack opposing team':/^(fight|battle)$/.test(verb)?'fight each other':verb)
  if(side>=0)act=act.replace(/\bopposing team\b/g,teams[1-side].color+' team')
  act=act.replace(new RegExp(' ((?:'+a+'|'+b+'))(?: squad| side)?$'),(all,color)=>/^(?:attack|engage|fight|battle|charge|rush|target|guard|defend|protect|shoot|duel|spar|fire|hit|cover|assault)\b/.test(act)?' '+color+' team':all)
  clauses[i]=(name===a||name===b?name+' team':name)+' '+act
 }
 return {text:clauses.join(' ')}
}

export function teamSummary(teams,short=false){
 if(short)return teams.map(t=>title(t.color)+' '+(t.ids.length+1)).join(' · ')
 return teams.map((t,j)=>title(t.color)+' · '+title(captains[j])+' + '+t.ids.length).join('   /   ')
}
export function sideKeys(team,j){
 return [captains[j],...team.ids.map(id=>'walker '+(id+1))]
}

// Let the normal AMP planners own projects, rides and other specialist
// actions. Resolve the address only, including in parallel build orders.
export function captainOrder(text,teams){
 if(!teams||veto(text))return text
 const prefix=new RegExp('(^|\\s+(?:and|while)\\s+)(?:the )?(?:('+teams.map(t=>t.color).join('|')+') (?:team|squad|side)|(pip|bolt)(?:[’\\x27]?s)? (?:team|squad|crew))[, ]+','gi')
 return text.replace(prefix,(_,join,color,guide)=>join+(guide||captains[teams.findIndex(t=>t.color===color.toLowerCase())])+', ')
}
