import {growthHud} from './growth-hud.js?v=freight1'
import {crewPanel,growthPanel} from './crew-panel.js?v=keys1'
import {careerPanel} from './career-panel.js?v=trade1'
import {sandboxGoals as goals,rank} from './progress.js?v=trade1'
import {icon} from './quay-icons.js?v=hud7'
import {nearby} from './grip.js?v=ops10'

const $=id=>document.getElementById(id)
const entry=(glyph,title,key='')=>icon(glyph)+'<span>'+title+'</span>'+(key?'<kbd>'+key+'</kbd>':'')
const symbols={
 back:'M20 12H4m7-7-7 7 7 7',
 restaurant:'M4 3v6q0 3 3 3t3-3V3M7 3v18M20 3q-6 2-6 11h6m0-11v18',
 bakery:'M6 19v-7a5 5 0 0 1-1-9h14a5 5 0 0 1-1 9v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2M9 7l2 3m3-3 2 3',
 plan:'M3 21V4h18v17H3zm0-9h6m4 0h8M9 4v8m5 0v4m0 3v2',
 train:'M5 15V6q0-3 7-3t7 3v9q0 2-2 2H7q-2 0-2-2M5 11h14M12 4v7M8 14h.3m7.4 0h.3M9 17l-4 4m10-4 4 4M7 20h10',
 key:'M14 13a6 6 0 1 0-3-3L3 18v3h4v-3h3v-2zm1-6h.3',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
 robot:'M12 3v4m-2-4h4M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2M8 12v2m8-2v2M10 17h4',
 box:'m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4l9 5'
}
const symbol=k=>symbols[k]?'<svg class="qIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>':icon(k)
const heading={'Town growth':'plan','Camp crew':'people',Town:'stations',Build:'house',Inventory:'box',Companions:'robot',Careers:'jobs',People:'people',Goals:'compass'}
const count=(n,what)=>n+' '+what+(n===1?'':'s')
export function townHud({builder,stop,desks,registry,send,state,roles}){
 const bar=document.createElement('div'),panel=document.createElement('dialog')
 bar.id='townDock';bar.role='navigation';bar.ariaLabel='Town shortcuts'
 panel.id='townHub'
 panel.setAttribute('aria-labelledby','hubTitle')
 panel.innerHTML='<header><div><span class="hubMark"></span><strong id="hubTitle"></strong></div><button aria-label="Close menu">'+icon('close')+'</button></header>'+
  '<div class="hubContext"><button hidden>'+symbol('back')+'<span></span></button><p></p></div><section></section>'
 document.body.append(bar,panel)
 const badge=document.createElement('button')
 badge.id='goals';badge.ariaLabel='Goals';badge.title='Town goals (J)'
 badge.onclick=()=>open('Goals')
 document.querySelector('nav').prepend(badge)
 const stations=$('stations')
 let watchCrew
 const grid=panel.querySelector('section')
 const back=panel.querySelector('.hubContext button')
 panel.querySelector('button').onclick=()=>panel.close()
 function launch(id,glyph,label,key,run){
  const b=$(id)||document.createElement('button')
  b.id=id;b.innerHTML=entry(glyph,label,key);b.ariaLabel=label;b.title=label+' ('+key+')'
  if(run)b.onclick=run
  bar.append(b)
 }
 const growth=growthHud({open:()=>open('Town growth'),send,icon:symbol('plan')})
 const map=$('quayMap')

 map.querySelector('footer button:last-child').textContent='Close'
 function open(name,page,origin){
  const {s,p,i}=state()
  if(!p||p.room||name==='Companions'&&!p.companions||name==='Goals'&&!p.career)return
  stop()
  document.exitPointerLock?.()
  panel.dataset.menu=name
  panel.querySelector('.hubMark').innerHTML=symbol(heading[name])
  $('hubTitle').textContent=name
  grid.replaceChildren()
  const summary=panel.querySelector('p')
  summary.textContent=''
  // Keep a return path for nested screens without stacking repeated roster pages.
  back.hidden=!origin
  back.onclick=null
  if(origin){
   back.querySelector('span').textContent=origin.name
   back.ariaLabel='Back to '+origin.name
   back.onclick=()=>{
    open(origin.name,origin.page,origin.origin)
    grid.querySelectorAll('button')[origin.index]?.focus({preventScroll:true})
    grid.scrollTop=origin.scroll
   }
  }
  let index,scroll
  function visit(target,n){
   if(target===name)return open(target,n,origin)
   if(target===origin?.name)return open(target,n,origin.origin)
   open(target,n,{name,page,origin,index,scroll})
  }
  const tile=(glyph,title,detail,fn,tone='')=>{
   const b=document.createElement('button')
   b.innerHTML=symbol(glyph)+'<span><b></b><small></small></span>'
   b.querySelector('b').textContent=title
   const desc=b.querySelector('small')
   desc.textContent=detail
   if(detail){
    desc.id='hubDetail'+grid.childElementCount
    b.setAttribute('aria-describedby',desc.id)
   }
   b.ariaLabel=title
   if(tone)b.dataset.tone=tone
   b.onclick=()=>{
    index=[...grid.querySelectorAll('button')].indexOf(b)
    scroll=grid.scrollTop
    panel.close();fn()
   }
   grid.append(b)
   return b
  }
  const station=n=>()=>desks.show(n)
  const group=text=>{const h=document.createElement('h3');h.textContent=text;grid.append(h)}
  watchCrew=null
  if(name==='Town growth'){
   watchCrew=growthPanel({grid,summary,tile,group,send})
   watchCrew(s,p)
  }else if(name==='Camp crew'){
   watchCrew=crewPanel({grid,summary,tile,group,send,registry})
   watchCrew(s,p)
  }else if(name==='Careers'||name==='People'){
   careerPanel({s,p,grid,summary,tile,group,send,open:visit,station,page:name==='People'?page??0:null})
  }else if(name==='Companions'){
   const c=p.companions
   summary.textContent=c.mode==='quiet'?'Quiet · Direct commands only':c.summary
   const note=text=>{const d=document.createElement('div');d.textContent=text;grid.append(d)}
   if(s.camp?.crew?.town)tile('plan','Town growth',s.camp.crew.town.status,()=>visit('Town growth'),'primary').className='campLink'
   const request=(op,idea)=>()=>send({type:'lab',op,key:idea.key,bot:idea.bot})
   if(c.mode!=='quiet'){
    for(const [i,b] of s.bots.entries()){
     const status=b.building?'Building':b.job||b.taxi?'Driving or flying':b.leader!=null?'In your squad':b.support?.working?'Helping on site':b.support?'Heading to help':b.campDuty?s.camp?.crew?.members[b.name]?.task?.label||'Helping at camp':b.goal?'On the move':b.order==='wait'?'Holding position':'Available'
     if(i===0)group('On duty')
     const tag=document.createElement('span')
     tag.className='crewStatus';tag.textContent=(i?'Bolt':'Pip')+' · '+status;grid.append(tag)
    }
    for(const idea of c.ideas){
     const {kind}=idea
     group((idea.who?'Bolt':'Pip')+'  /  '+idea.headline)
     note(idea.why)
     const act=()=>{
      if(kind==='registry')return registry.show()
      if(kind==='goals')return visit('Goals')
      if(kind==='town')return $('townTime').click()
      if(kind==='block'){
       const card=$('firstOrder')
       if(card.classList.contains('small'))card.querySelector('button').click()
       if(card.querySelector('.primary').textContent==='Show blocker')card.querySelector('.primary').click()
       return
      }
      if(kind==='build'&&idea.bot==null)return $('commands').click()
      request('companionAccept',idea)()
     }
     tile(kind==='build'?'house':'compass',idea.action,kind==='build'&&idea.bot!=null?'Start construction':'',act,'primary')
     tile('clock','Later','Snooze for 5 min',request('companionSkip',idea))
    }
   }
   group('How guides help')
   for(const [value,title,detail,glyph] of [['team','Teamwork','Act on ideas and help at camp','people'],['advice','Advice only','Suggest improvements','talk'],['quiet','Quiet','Wait for commands','robot']]){
    tile(glyph,title,detail,()=>send({type:'lab',op:'companionMode',value})).className='helpMode'
    grid.lastChild.setAttribute('aria-pressed',String(c.mode===value))
   }
   if(c.log.length){group('Recent teamwork');for(const line of c.log)note(line)}
  }else if(name==='Goals'){
   const c=p.career
   const left=goals.filter(g=>!c.done[g.id])
   const level=1+Math.floor(c.xp/100)
   summary.textContent='Level '+level+' · '+rank(c.xp)+' · '+c.xp+' XP · '+(100-c.xp%100)+' XP to level up'
   const meter=document.createElement('progress')
   meter.max=100;meter.value=c.xp%100;meter.ariaLabel='Level progress';grid.append(meter)
   const note=text=>{const d=document.createElement('div');d.textContent=text;grid.append(d)}
   if(c.bank){
    tile('coin','Collect '+c.bank+' credits','Add to your wallet',()=>send({type:'lab',op:'claimGoals'}))
    grid.lastChild.id='collectGoals'
   }
   const acts={'Buildings':station(5),'NPC lab':station(3),'Job board':station(1),'Property registry':()=>registry.show(),'Neighborhood':()=>$('townTime').click(),'Motorworks':station(0)}
   const reward=g=>g.xp+' XP'+(g.cash?' + '+g.cash+' cr':'')
   group(left.length?'Next goal · '+(goals.length-left.length)+' of '+goals.length+' complete':'All town goals complete')
   if(left.length){
    const g=left[0]
    tile('compass',g.name+' · '+c.counts[g.id]+'/'+g.target,g.tip+'  '+reward(g)+'  → '+g.action,acts[g.action])
    grid.lastChild.id='featuredGoal'
   }
   const shifts=n=>n===1?'1 shift':n+' shifts'
   if(p.profession){
    const unlocked=Object.values(p.profession.trades).some(t=>t.shifts>=2&&t.points>=6&&!t.path)
    tile('jobs','Careers',unlocked?'Choose a specialty':'Skills and connections',()=>visit('Careers'))
   }
   group('Work history · '+shifts(c.shifts))
   note('6 cr in '+shifts(3-c.shifts%3)+' · 15 XP per shift · +10 for perfect work · +25 every fifth shift in a trade')
   for(const [trade,n] of Object.entries(c.skills))note(trade+' · '+shifts(n))
   if(left.length>1)group('Other goals')
   for(const g of left.slice(1))tile('compass',g.name+' · '+c.counts[g.id]+'/'+g.target,g.tip+' '+reward(g)+' → '+g.action,acts[g.action])
   group('Completed · '+c.claimed+' credits collected')
   for(const g of goals)if(c.done[g.id])note('✓ '+g.name+' · '+reward(g))
  }else if(name==='Build'){
   const built=s.sites?.filter(t=>t.ready).length||0
   summary.textContent=[count(built,'building'),count(s.city?.plots?.length||0,'plot'),count(s.city?.lines?.length||0,'transit line')].join(' · ')
   tile('map','City builder','Roads, plots & transit',builder.open,'primary')
   tile('plan','Buildings','Plans & construction',station(5),'primary')
   group('Quick access')
   const diner=s.sites?.find(t=>t.id.startsWith('Tavern/'))
   const bot=s.bots.findIndex(b=>!b.job&&!b.building&&!b.fall&&b.leader==null&&b.owner==null&&!(b.ride>=0))
   function quick(site,title,glyph,build){
    const detail=site?site.ready?'Visit entrance':'Under construction':bot<0?'Browse plans':(bot?'Bolt':'Pip')+' will build'
    const run=site?.ready?()=>send({type:'lab',op:'visitSite',lot:site.lot}):site||bot<0?station(5):build
    tile(glyph,title,detail,run,'gold')
   }
   quick(diner,'Restaurant','restaurant',()=>send({type:'lab',op:'blueprint',bot,value:'Tavern/fox'}))
   const bakery=s.sites?.find(t=>/bakery/i.test(t.id))
   quick(bakery,'Bakery','bakery',()=>send({type:'order',text:(bot?'Bolt':'Pip')+', build a bakery'}))
   group('Sandbox')
   tile('tools','Workshop','Villages & props',station(4))
   tile('car','Motorworks','Vehicles & traffic',station(0))
   tile('people','NPC lab','Spawn & organize',station(3))
   tile('shop','Businesses','Shops & housing',station(2))
   tile('bin','Demolish','Review removal',station(6),'warning')
   grid.append(stations)
  }else if(name==='Town'){
   summary.textContent=[count(s.people.filter(o=>o.resident).length,'resident'),count(s.sites?.length||0,'site'),count(s.cars.length,'vehicle')].join(' · ')
   if(p.companions)tile('robot','Companions',p.companions.mode==='quiet'?'Quiet mode':p.companions.ideas.length?count(p.companions.ideas.length,'suggestion'):'Pip & Bolt',()=>visit('Companions'),'primary')
   if(p.career)tile('compass','Goals',p.career.bank?p.career.bank+' cr to collect':p.career.xp+' XP',()=>visit('Goals'),'gold')
   if(s.camp?.crew?.town)tile('plan','Town growth',s.camp.crew.town.status,()=>visit('Town growth'),'primary')
   if(s.camp?.crew)tile('people','Camp crew',s.camp.crew.enabled?s.camp.crew.phase:'Paused',()=>visit('Camp crew'),'primary')
   group('Work & property')
   tile('jobs','Job board','Shifts & hiring',station(1))
   if(p.profession)tile('stats','Careers','Skills & contacts',()=>visit('Careers'))
   tile('key','Property registry','Buy, sell & rent',()=>registry.show())
   tile('coin','Production market','Own, hire & sell',()=>registry.show('industry'))
   tile('shop','Businesses','Open a shop',station(2))
   group('Around town')
   tile('compass','Scenarios','Try other game modes',openModes)
   tile('clock','Neighborhood','Clock & routines',()=>$('townTime').click())
   tile('map','Town map','Routes & places',()=>$('quayTip').click())
   tile('car','Road traffic','Test your roads',station(0))
   tile('train','Transit','Bus & rail lines',()=>{
    builder.open()
    const tool=builder.panel.querySelector('[data-id="transit"]')
    if(builder.panel.open&&tool?.getAttribute('aria-pressed')==='false')tool.click()
   })
  }else{
   const props=s.props||[],held=props.find(o=>o.owner==='p'+i),helper=props.find(o=>o.leader===i&&o.owner?.startsWith('n'))
   const crate=s.crate.holder===i
   const hand=(op,o)=>()=>send({type:'grip',op,id:o?.id})
   summary.textContent=(s.property?.wallet.cash??60)+' credits · '+(held?'Carrying '+held.name:crate?'Carrying the delivery crate':'Hands free')
   if(roles)tile('people','Roles & outfits','You, Pip, Bolt or any recruit',roles,'primary')
   if(held)tile('box','Place '+held.name,'Put down here',hand('place',held),'primary')
   if(crate)tile('box','Drop crate','Put down here',()=>send({type:'action',action:'use'}),'primary')
   if(helper)tile('people','Follower · Drop',helper.name,hand('helper',helper))
   if(!held&&!crate&&p.car<0&&p.ride<0){
    for(const o of nearby(props,p).filter(o=>!o.kind||o.worker==='p'+i))tile('box','Grab '+o.name,'Within reach',hand('grab',o),'primary')
   }
   tile('coin','Wallet & property','Balances and contracts',()=>registry.show())
   tile('tools','Workshop','Create props',station(4))
   group('Shared building supplies')
   const stock=Object.entries(s.work?.stock||{}).filter(([,n])=>n>0)
   const list=document.createElement('div')
   list.className='hubStock'
   if(!stock.length)list.textContent='Ask Pip or Bolt to build a house to gather supplies.'
   for(const [k,n] of stock){
    const chip=document.createElement('span')
    chip.textContent=k+' × '+n
    list.append(chip)
   }
   grid.append(list)
  }
  if(!panel.open)panel.showModal()
  grid.scrollTop=0
 }
 let leaving=false
 function openModes(){
  if(leaving)return
  leaving=true
  stop()
  const go=e=>{
   clearTimeout(timer)
   document.removeEventListener('quaysave',go)
   if(!e?.detail&&!confirm('The town could not be saved. Leave for scenarios anyway?')){leaving=false;return}
   location.assign('./scenarios.html?v=ops10'+(document.body.dataset.sandbox?'&level=free':''))
  }
  const timer=setTimeout(go,3000)
  document.addEventListener('quaysave',go,{once:true})
  send({type:'save'})
 }
 launch('commands','talk','Commands','C')
 launch('buildMenu','house','Build','B',()=>open('Build'))
 launch('townMenu','stations','Town','N',()=>open('Town'))
 launch('inventoryMenu','jobs','Inventory','I',()=>open('Inventory'))
 launch('mapMenu','map','Map','O',()=>$('quayTip').click())
 launch('modesMenu','compass','Modes','',openModes)
 $('modesMenu').title='Play a scenario'
 stations.onclick=()=>{panel.close();desks.show()}
 stations.remove()
 const tip=document.createElement('button')
 tip.id='crewTip';tip.hidden=true;tip.onclick=()=>open('Companions')
 document.body.append(tip)
 const shortcuts={KeyJ:'goals',KeyB:'buildMenu',KeyN:'townMenu',KeyI:'inventoryMenu'}
 return {panel,growth:()=>open('Town growth'),crew:()=>open('Camp crew'),refreshCrew(s,p){growth(s,p);if(panel.open)watchCrew?.(s,p)},companions:()=>open('Companions'),key(code){
  if(code==='KeyU'&&state().p?.profession&&bar.getClientRects().length){open('Careers');return true}
  if(code==='KeyY'&&bar.getClientRects().length){open('Companions');return true}
  const target=shortcuts[code]
  if(!target||!bar.getClientRects().length)return false
  $(target).click();return true
 }}
}
