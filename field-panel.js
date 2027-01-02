import {citizen} from './character-names.js?v=roster1'
import {rolePicker} from './role-picker.js?v=roster1'
import {campPanel} from './camp-panel.js?v=ops11'
import {arsenal,styles,palette,weaponFor,loadouts} from './field-language.js?v=ops11'

const node=(tag,text,cls)=>{
 const o=document.createElement(tag)
 if(text)o.textContent=text
 if(cls)o.className=cls
 return o
}
const cap=v=>v[0].toUpperCase()+v.slice(1)
const icons={
 Camp:'M3 20 14 3M21 20 10 3M2 20h20m-14 0 4-7 4 7',
 Tactics:'M4 3l6 3 9 12m-5-1 6-5m-3 5 4 4M20 3l-6 3-9 12m5-1-6-5m3 5-4 4',
 Arsenal:'M3 9h18v11H3zM8 9V5h8v4M3 13h18m-9-1v4',
 Roles:'M8 4 2 8l3 5 2-1v8h10v-8l2 1 3-5-6-4q-4 6-8 0',
 Vehicles:'M4 11l2-6h12l2 6M3 11h18v7H3zM6 18v2m12-2v2M6 14h2m8 0h2'
}
function button(title,fn,css){
 const b=node('button',title,css);b.type='button';b.onclick=fn;return b
}
function icon(b,key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[key])
 svg.append(path);b.prepend(svg)
}
function selector(name,list,selected){
 const el=node('select')
 el.setAttribute('aria-label',name)
 for(const [value,label] of list)el.add(new Option(label,value))
 if(list.some(([k])=>k===selected))el.value=selected
 return el
}
export function fieldPanel(state,execute,stop,send,orders){
 const dialog=node('dialog'),launch=button('Field orders',()=>open()),fire=button('Use',()=>strike())
 launch.id='fieldOpen';icon(launch,'Tactics')
 launch.title='Squads, gear & vehicles · Z'
 const bar=node('div',null,'fieldLaunch')
 const base=button('Camp',()=>open('Camp'),'openCamp');icon(base,'Camp')
 const roles=button('Roles',()=>open('Roles'),'openRoles');icon(roles,'Roles')
 roles.title='Change outfits and weapons or spawn characters'
 bar.append(roles,launch,base)
 orders.querySelector('#ask').after(bar)
 const mic=window.SpeechRecognition||window.webkitSpeechRecognition
 if(mic){
  const voice=button('Dictate',()=>{
   if(voice.listening){voice.listening.stop();return}
   const speech=new mic(),input=orders.querySelector('input'),initial=input.value
   speech.lang='en-US';speech.maxAlternatives=1
   speech.onresult=e=>{
    const text=e.results[0][0].transcript
    input.value=((/^(?:pip|bolt),\s*$/i.test(initial)&&!/\b(pip|bolt|squad|followers)\b/i.test(text)?initial:'')+text).slice(0,180)
    input.dispatchEvent(new Event('input'));input.focus()
   }
   speech.onerror=()=>{tip.textContent='Voice unavailable. Type your order instead.'}
   speech.onend=()=>{voice.textContent='Dictate';voice.listening=null}
   try{speech.start();voice.textContent='Stop';voice.listening=speech}catch{speech.onerror()}
  })
  const tip=node('small','Dictation may use your browser’s online speech service. Review before sending.')
  bar.append(voice,tip);orders.addEventListener('close',()=>voice.listening?.abort())
 }
 dialog.id='fieldPanel';dialog.setAttribute('aria-label','Field orders')
 fire.id='fieldStrike';fire.hidden=true
 document.body.append(dialog,fire)
 let actor='Pip',target='Bolt',tab='Tactics',shade='blue',outfit='soldier',kind='Melee',who
 const headline=node('header'),tabs=node('div',null,'fieldTabs'),content=node('section')
 headline.append(node('strong','Field orders'),button('×',()=>dialog.close()))
 headline.lastChild.ariaLabel='Close field orders'
 dialog.append(headline,tabs,content)
 const camping=campPanel({node,button,send,close:()=>dialog.close()})
 const tell=text=>{dialog.close();execute(text)}
 const action=(label,verb,css)=>button(label,()=>tell(verb),css)
 function draw(){
  headline.firstChild.textContent=tab==='Roles'?'Roles & outfits':'Field orders'
  content.replaceChildren()
  const {s,p}=state()
  const participants=[['Player','You · '+p.name,p],['Pip','Pip',s.bots[0]],['Bolt','Bolt',s.bots[1]],...s.people.filter(o=>!o.resident?.inside).map(o=>[o.name,o.name+(o.fall?.remaining?' · KO':o.kit?.style?' · '+(loadouts[o.kit.style]?.label||cap(o.kit.style)):''),o])]
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===tab))
  function grid(cols=3){const g=node('div',null,'fieldGrid');g.style.setProperty('--cols',cols);content.append(g);return g}
  function label(title){content.append(node('h4',title))}
  const help=t=>content.append(node('p',t))
  if(tab==='Camp')return camping.paint({s,p,content,grid,help,label,draw})
  if(tab==='Vehicles'){
   const c=s.cars[p.car]||s.cars[p.ride]
   if(p.transit||c){
    if(c?.model==='Horse'){label('Horse');grid().append(action('Dismount','Exit vehicle'));return}
    label(c?.model||'Public transport')
    grid(2).append(action('Change seats','Change seats','selected'),action('Exit','Exit vehicle'))
    if(p.freeSeat&&c?.traffic==null)grid(2).append(action('Pip drives','Pip, take the wheel'),action('Bolt drives','Bolt, take the wheel'))
    help(p.transit?'Drive with forward. Release to brake or hand back control by changing seats.':'Stop before switching. Set a waypoint to ask a guide to drive.')
    return
   }
   if(document.body.dataset.sandbox==='western'){
    label('Livery')
    grid(2).append(action('Ride horse','Ride horse'),action('Drive wagon','Drive wagon'))
    label('Railroad')
    grid(2).append(action('Drive train','Drive train'),action('Ride train','Ride in train'))
    help('Build a train line in the city builder first.')
    return
   }
   label('Huey · .50 cal side gun')
   grid(2).append(action('Pilot Huey','Pilot Huey'),action('Man side gun','Man the Huey minigun','splitTeams'))
   help('T switches seats. Aim with WASD or the stick. Hold Space or Fire. Start with practice rings, then switch targets.')
   label('Motorworks')
   help('Choose a vehicle to board. A missing road model spawns on open ground.')
   for(const model of ['Comet','Outpost','Rivet','Parcel','Anvil','Howler','Traffic',...(s.cars.some(c=>c.residentCar)?['Resident car']:[]),'Helicopter','Bus','Train']){
    const pilot=model==='Helicopter'
    const row=grid();row.append(node('b',model),action(pilot?'Pilot':'Drive',(pilot?'Pilot ':'Drive ')+model),action('Ride','Ride in '+model))
   }
   help('Traffic needs roads. Buses and trains need a line. Ride in a helicopter calls a guide.')
   return
  }
  const teams=p.teams
  const colors=teams?teams.map((t,j)=>[cap(t.color)+' team',cap(t.color)+' · '+(j?'Bolt':'Pip')+' + '+t.ids.length]):
   [...new Set(participants.slice(1).map(([, ,o])=>o.kit?.color).filter(Boolean))].map(t=>[cap(t)+' team',cap(t)+' team'])
  const list=teams?[['Both teams','Both squads'],...colors,['Pip alone','Pip alone',s.bots[0]],['Bolt alone','Bolt alone',s.bots[1]],...participants.filter(([n])=>n!=='Pip'&&n!=='Bolt')]:[...participants,...colors,['Squad','Squad'],['Pip and Bolt','Pip and Bolt']]
  for(const [k,v] of Object.entries(loadouts))if(participants.some(([,,o])=>o!==p&&o.kit?.style===k))list.push([({legionary:'Legionaries',vietnam:'Vietnam soldiers',marine:'Space marines',hunter:'Hunters',ranger:'Rangers'})[k],v.label+' group'])
  list.push(...['Walkers','Everyone','Infantry','Archers','Gunners'].map(t=>[t,t]))
  if(teams&&['Pip','Bolt'].includes(actor))actor=colors[actor==='Pip'?0:1][0]
  if(!teams&&['Both teams','Pip alone','Bolt alone'].includes(actor))actor=actor==='Bolt alone'?'Bolt':'Pip'
  if(tab==='Tactics'){
   const setup=node('details',null,'battleSetup')
   setup.open=!teams
   setup.append(node('summary','Spawn two squads'))
   const colors=Object.keys(palette).map(k=>[k,cap(k)])
   const roles=[['Romans','Romans'],['space marines','Space marines'],['hunters','Hunters'],['rangers','Rangers'],['Vietnam soldiers','Vietnam soldiers']]
   const sides=['Pip','Bolt'].map((name,j)=>{
    const row=node('div',null,'battleRow'),count=selector(name+' recruits',Array.from({length:31},(_,n)=>[String(n+1),String(n+1)]),'10')
    const color=selector(name+' team color',colors,j?'blue':'red')
    const role=selector(name+' squad role',roles,roles[j][0])
    row.append(node('b',name),count,color,role);setup.append(row)
    return ()=>name+' lead '+count.value+' '+color.value+' '+role.value
   })
   const spawn=wait=>tell(sides.map(f=>f()).join(' and ')+(wait?' and hold':''))
   setup.append(node('p','Up to 32 recruits and residents combined. Captains are extra.'))
   const controls=node('div',null,'fieldGrid')
   controls.style.setProperty('--cols',2)
   controls.append(button('Form up',()=>spawn(true)),button('Spawn & fight',()=>spawn(false),'selected'))
   setup.append(controls)
   content.append(setup)
   if(!teams){
    grid(1).append(action('Split into two teams','Split into two teams','splitTeams'))
    help('Pip leads red and Bolt leads blue. Splits your recruits or adds walkers if needed.')
   }else{
    const row=grid(2)
    for(const [j,t] of teams.entries()){
     const guide=s.bots[j],name=j?'Bolt':'Pip'
     const card=button(name+' · '+cap(t.color),()=>{actor=colors[j][0];target=colors[1-j][0];draw()},'teamCard')
     card.setAttribute('aria-pressed',String(actor===colors[j][0]))
     card.style.setProperty('--side','#'+palette[t.color].toString(16).padStart(6,'0'))
     card.append(node('small',(t.ids.length+1)+' members · '+(guide.fall?'Recovering':guide.building?'Building':guide.decision|| (guide.tactic?cap(guide.tactic.op):cap(t.formation)))))
     row.append(card)
    }
    grid(3).append(button('Both teams',()=>{actor='Both teams';draw()},actor==='Both teams'?'selected':''),action('Rebalance','Split into two teams '+teams.map(t=>t.color).join(' and ')),action('Merge','Merge teams'))
   }
  }
  who=selector('Give orders to',list,actor)
  actor=who.value
  who.onchange=()=>{actor=who.value;draw()}
  const person=list.find(a=>a[0]===actor)?.[2]
  const side=teams?colors.findIndex(([k])=>k===actor):-1
  const note=person?[person.fall?.remaining?'Knocked out':person.fall?'Recovering':person.decision||person.tactic?.op||'Ready',weaponFor(person).name,person.kit?.color,loadouts[person.kit?.style]?.label||person.kit?.style].filter(Boolean).map(cap).join(' · '):side>=0?[(side?'Bolt':'Pip'),...teams[side].ids.map(citizen)].join(' · '):'Orders apply to the selected group.'
  label(tab==='Roles'?'Choose a character or squad':'Give orders to')
  content.append(who)
  help(note)
  const prefix=actor+', '
  if(tab==='Tactics'){
   const enemies=participants.filter(([name])=>name!==actor&&name+' alone'!==actor)
   if(side>=0){
    enemies.unshift(colors[1-side])
    if(target===(side?'Bolt':'Pip')||teams[side].ids.some(n=>target===citizen(n)))target=colors[1-side][0]
   }
   label('Target')
   const aim=selector('Target',enemies,target)
   target=aim.value;aim.onchange=()=>{target=aim.value;draw()}
   content.append(aim)
   if(actor==='Player'){
    grid(2).append(action('Attack','Player attack '+target,'selected'),action('Clear target','Player cease fire'))
    help('Use F or the weapon button to strike again. Without a lock you target the nearest character.')
   }else{
    grid().append(action('Attack',prefix+'attack '+target),action('Guard',prefix+'guard '+target),action(person?'Duel':teams?'Teams fight':'Free-for-all',person?prefix+'duel '+target:teams?'Both teams fight each other':prefix+'fight each other'))
    label('Camp & formation')
    grid().append(...[['Shield wall','form a shield wall'],['Spread out','spread out'],['Take cover','take cover'],['Scavenge','scavenge'],['Guard camp','guard camp'],['Break ranks','break formation']].map(([text,verb])=>action(text,prefix+verb)))
    label('Area & movement')
    grid().append(...[['Patrol here','patrol here'],['Patrol GPS','patrol the waypoint'],['Guard GPS','guard the waypoint'],['Flank left','flank left'],['Advance','advance'],['Flank right','flank right'],['Hold','hold position'],['Fall back','fall back'],['Regroup','regroup']].map(([text,verb])=>action(text,prefix+verb)))
    label('Practice')
    if(teams){
     grid().append(action('Line',prefix+'form a line'),action('Wedge',prefix+'form a wedge'),action('Column',prefix+'form a column'))
     grid(2).append(action('Move to GPS',prefix+'move to waypoint'),action('Cease fire',prefix+'cease fire','warn'),action('+ 4 walkers','Spawn 4 walkers'),action('Stop both teams','Both teams cease fire','warn'))
    }else grid(2).append(action('Pip vs Bolt','Pip and Bolt fight each other','selected'),action('Cease fire','Everyone cease fire','warn'),action('+ 4 walkers','Spawn 4 walkers'),action('Form squad','Form a squad'))
    help('Stand still near a duel for a side view. Walk or drag to take back the camera. Everyone recovers after a knockdown.')
   }
  }else if(tab==='Arsenal'){
   const categories=grid()
   for(const name of ['Melee','Ranged','Guns'])categories.append(button(name,()=>{kind=name;draw()},kind===name?'selected':''))
   label('Equip immediately')
   const g=grid(2)
   for(const w of arsenal.filter(w=>w.category===kind)){
    const b=action(cap(w.name),prefix+'equip '+w.name,w===weaponFor(person)&&person?'equipped':'')
    b.append(node('small',w.power+' hit · '+w.range+' m · '+w.delay+' s'))
    g.append(b)
   }
   help('Training weapons have unlimited ammunition. Select You to equip yourself, then use F or tap the weapon button.')
  }else{
   label('Tap a role to equip '+(actor==='Player'?'yourself':actor))
   rolePicker({button,node,content,prefix,person,loadouts,tell})
   help('A role changes the outfit and weapon. + Spawn adds a new character. Team colors stay the same.')
   help('Try “'+(actor==='Player'?'Make me a Roman':actor+', be a Roman')+'” or “Spawn 3 space marines”.')
   label('Outfit only · keep weapon')
   const g=grid()
   for(const style of Object.keys(styles))g.append(button(loadouts[style]?.label||cap(style),()=>{outfit=style;draw()},outfit===style?'selected':''))
   label('Color · '+cap(shade))
   const swatches=grid(7)
   for(const [color,tint] of Object.entries(palette)){
    const b=button(color===shade?'✓':'',()=>{shade=color;draw()},'swatch')
    b.style.setProperty('--color','#'+tint.toString(16).padStart(6,'0'))
    b.ariaLabel=color;b.setAttribute('aria-pressed',String(color===shade));swatches.append(b)
   }
   grid(2).append(action('Color only',prefix+'wear '+shade),action('Reset outfit',prefix+'reset outfit'))
   grid(1).append(action('Wear '+shade+' '+outfit,prefix+'wear '+shade+' '+outfit,'selected'))
  }
 }
 for(const name of Object.keys(icons)){
  const b=button(name,()=>{tab=name;draw()})
  icon(b,name);tabs.append(b)
 }
 function open(preferred,member){
  if(preferred)tab=preferred
  if(member)actor=member
  camping.reset()
  const {p}=state()
  if(p.room)return
  if(orders.open){
   const guide=orders.querySelector('#ask input').value.match(/^(Pip|Bolt),/)
   if(guide&&!member)actor=guide[1]
   orders.close()
  }
  if(p.car>=0||p.ride>=0||p.transit)tab='Vehicles'
  stop();document.exitPointerLock?.();draw();dialog.showModal();dialog.scrollTop=0
 }
 function strike(){if(!fire.hidden)send({type:'lab',op:'strike'})}
 function update(p){
  fire.hidden=(!p.aim&&(!p.kit?.weapon||p.kit.weapon==='fists'))||p.room||p.car>=0||p.ride>=0||p.transit||p.grip||p.onFinch||p.fall
  if(!fire.hidden){
   const label=cap(weaponFor(p).name)+(p.aim?' · '+cap(p.aim):'')+(matchMedia('(pointer:coarse)').matches?'':' [F]')
   if(fire.textContent!==label)fire.textContent=label
  }
 }
 return {open,dialog,strike,update}
}
