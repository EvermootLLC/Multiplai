import {careerPanel} from './career-panel.js?v=plots1'
import {goals,rank} from './progress.js?v=plots1'
import {icon} from './quay-icons.js?v=squadflight1'
import {nearby} from './grip.js?v=plots1'

const $=id=>document.getElementById(id)
const entry=(glyph,title,key='')=>icon(glyph)+'<span>'+title+'</span>'+(key?'<kbd>'+key+'</kbd>':'')
export function townHud({builder,stop,desks,registry,send,state}){
 const bar=document.createElement('div'),panel=document.createElement('dialog')
 bar.id='townDock';bar.role='navigation';bar.ariaLabel='Town shortcuts'
 panel.id='townHub'
 panel.setAttribute('aria-labelledby','hubTitle')
 panel.innerHTML='<header><div><small>TINY TOWN</small><strong id="hubTitle"></strong></div><button aria-label="Close menu">'+icon('close')+'</button></header><p></p><section></section>'
 document.body.append(bar,panel)
 const badge=document.createElement('button')
 badge.id='goals';badge.ariaLabel='Goals';badge.title='Town goals (J)'
 badge.onclick=()=>open('Goals')
 document.querySelector('nav').prepend(badge)
 const stations=$('stations')
 const grid=panel.querySelector('section')
 panel.querySelector('button').onclick=()=>panel.close()
 function launch(id,glyph,label,key,run){
  const b=$(id)||document.createElement('button')
  b.id=id;b.innerHTML=entry(glyph,label,key);b.ariaLabel=label;b.title=label+' ('+key+')'
  if(run)b.onclick=run
  bar.append(b)
 }
 function transit(){
  $('transitMenu').open=true
  $('townTime').click()
  $('transitMenu').querySelector('summary').focus()
 }
 const routes=document.createElement('button')
 routes.textContent='Bus & train';routes.id='mapTransit'
 routes.onclick=()=>{$('quayMap').close();transit()}
 const map=$('quayMap')
 map.querySelector('footer').prepend(routes)
 map.querySelector('footer button:last-child').textContent='Close'
 function open(name,page){
  const {s,p,i}=state()
  if(!p||p.room)return
  stop()
  $('hubTitle').textContent=name
  grid.replaceChildren()
  const summary=panel.querySelector('p')
  const tile=(glyph,title,detail,fn)=>{
   const b=document.createElement('button')
   b.innerHTML=icon(glyph)+'<span><b></b><small></small></span>'
   b.querySelector('b').textContent=title
   b.querySelector('small').textContent=detail
   b.ariaLabel=title
   b.onclick=()=>{panel.close();fn()}
   grid.append(b)
  }
  const station=n=>()=>desks.show(n)
  const group=text=>{const h=document.createElement('h3');h.textContent=text;grid.append(h)}
  if(name==='Careers'||name==='People'){
   careerPanel({s,p,grid,summary,tile,group,send,open,station,page:name==='People'?page??0:null})
  }else if(name==='Companions'){
   const c=p.companions
   if(!c)return
   summary.textContent=c.mode==='quiet'?'Automatic help and suggestions are off. You can still give commands.':c.summary
   const note=text=>{const d=document.createElement('div');d.textContent=text;grid.append(d)}
   const request=(op,idea)=>()=>send({type:'lab',op,key:idea.key,bot:idea.bot})
   if(c.mode!=='quiet'){
    for(const [i,b] of s.bots.entries()){
     const status=b.building?'Building':b.job||b.taxi?'Driving or flying':b.leader!=null?'In your squad':b.support?.working?'Helping on site':b.support?'Heading to help':b.goal?'On the move':b.order==='wait'?'Holding position':'Available'
     if(i===0)group('On duty')
     const tag=document.createElement('span')
     tag.className='crewStatus';tag.textContent=(i?'Bolt':'Pip')+' · '+status;grid.append(tag)
    }
    if(!c.ideas.length)note('No new suggestions right now. We’ll keep checking on town.')
    for(const idea of c.ideas){
     const {kind}=idea
     group((idea.who?'Bolt':'Pip')+'  /  '+idea.headline)
     note(idea.why)
     const act=()=>{
      if(kind==='registry')return registry.show()
      if(kind==='transit')return transit()
      if(kind==='goals')return open('Goals')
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
     tile(kind==='build'?'house':'compass',idea.action,kind==='build'&&idea.bot!=null?'Start construction':'Open now',act)
     tile('talk','Later','Snooze for 5 min',request('companionSkip',idea))
    }
   }
   group('Companion settings')
   for(const [value,title,detail] of [['team','Teamwork','Free guides help with nearby builds.'],['advice','Advice only','Suggest improvements without joining builds.'],['quiet','Quiet','Only respond to direct orders.']]){
    tile('people',title,detail,()=>send({type:'lab',op:'companionMode',value}))
    grid.lastChild.setAttribute('aria-pressed',String(c.mode===value))
   }
   if(c.log.length){group('Recent teamwork');for(const line of c.log)note(line)}
  }else if(name==='Goals'){
   const c=p.career
   if(!c)return
   const left=goals.filter(g=>!c.done[g.id])
   const level=1+Math.floor(c.xp/100)
   summary.textContent='Level '+level+' · '+rank(c.xp)+' · '+c.xp+' XP · '+(100-c.xp%100)+' to next level'
   const meter=document.createElement('progress')
   meter.max=100;meter.value=c.xp%100;meter.ariaLabel='Level progress';grid.append(meter)
   const note=text=>{const d=document.createElement('div');d.textContent=text;grid.append(d)}
   if(c.bank){
    tile('coin','Collect '+c.bank+' credits','Add to your wallet',()=>send({type:'lab',op:'claimGoals'}))
    grid.lastChild.id='collectGoals'
   }
   const acts={'Buildings':station(5),'NPC lab':station(3),'Job board':station(1),'Property registry':()=>registry.show(),'Neighborhood':()=>$('townTime').click(),'Bus & train':transit}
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
    tile('jobs','Careers',unlocked?'Choose a specialty':'Skills and connections',()=>open('Careers'))
   }
   group('Work history · '+shifts(c.shifts))
   note('Earn 6 cr in '+shifts(3-c.shifts%3)+'. Each shift earns 15 XP. Get 10 extra for perfect work and 25 extra every fifth shift in a trade.')
   for(const [trade,n] of Object.entries(c.skills))note(trade+' · '+shifts(n))
   if(left.length>1)group('Other goals · Choose any order')
   for(const g of left.slice(1))tile('compass',g.name+' · '+c.counts[g.id]+'/'+g.target,g.tip+' '+reward(g)+' → '+g.action,acts[g.action])
   group('Completed · '+c.claimed+' credits collected')
   for(const g of goals)if(c.done[g.id])note('✓ '+g.name+' · '+reward(g))
  }else if(name==='Build'){
   summary.textContent='Draw your street layout, pick a lot or ask a guide to build.'
   tile('map','City builder','Draw streets and plots · Place and rotate buildings',builder.open)
   tile('house','Buildings','Evermoot plans and lots',station(5))
   const diner=s.sites?.find(t=>t.id.startsWith('Tavern/'))
   const bot=s.bots.findIndex(b=>!b.job&&!b.building&&!b.fall&&b.leader==null&&b.owner==null&&!(b.ride>=0))
   tile('shop','Restaurant',diner?diner.ready?'Visit the door · Enter → Run service':'Construction underway':bot<0?'Search for restaurant in Buildings':(bot?'Bolt':'Pip')+' builds The Crooked Fox',diner?diner.ready?()=>send({type:'lab',op:'visitSite',lot:diner.lot}):station(5):bot<0?station(5):()=>send({type:'lab',op:'blueprint',bot,value:'Tavern/fox'}))
   const bakery=s.sites?.find(t=>/bakery/i.test(t.id))
   tile('shop','Bakery',bakery?bakery.ready?'Visit the bakery':'Construction underway':bot<0?'Find a bakery in Buildings':'Build a bakery for a paid shift',bakery?bakery.ready?()=>send({type:'lab',op:'visitSite',lot:bakery.lot}):station(5):bot<0?station(5):()=>send({type:'order',text:(bot?'Bolt':'Pip')+', build a bakery'}))
   tile('tools','Workshop','Houses, villages and props',station(4))
   tile('car','Motorworks','Vehicles and traffic',station(0))
   tile('people','NPC lab','Walkers and formations',station(3))
   tile('shop','Businesses','Shops and housing',station(2))
   tile('bin','Demolish','Review before removing',station(6))
   grid.append(stations)
  }else if(name==='Town'){
   const count=(n,what)=>n+' '+what+(n===1?'':'s')
   summary.textContent=[count(s.sites?.length||0,'building site'),count(s.people.length,'pedestrian'),count(s.cars.length,'vehicle')].join(' · ')
   if(p.profession)tile('jobs','Careers','Specialties and friendships',()=>open('Careers'))
   if(p.companions)tile('people','Companions','Pip & Bolt · '+(p.companions.mode==='quiet'?'Quiet':p.companions.ideas.length+' suggestion'+(p.companions.ideas.length===1?'':'s')),()=>open('Companions'))
   if(p.career)tile('compass','Goals',p.career.xp+' XP · '+p.career.bank+' cr available',()=>open('Goals'))
   tile('compass','Bus & train','Plan a free trip together',transit)
   tile('people','Neighborhood','Clock, residents and routines',()=>$('townTime').click())
   tile('jobs','Job board','Find a shift or hire staff',station(1))
   tile('coin','Property registry','Buy, rent and manage',()=>registry.show())
   tile('shop','Businesses','Open a local shop',station(2))
   tile('map','Town map','Routes and destinations',()=>$('quayTip').click())
  }else{
   const props=s.props||[],held=props.find(o=>o.owner==='p'+i),helper=props.find(o=>o.leader===i&&o.owner?.startsWith('n'))
   const crate=s.crate.holder===i
   const hand=(op,o)=>()=>send({type:'grip',op,id:o?.id})
   summary.textContent=(s.property?.wallet.cash??60)+' credits · '+(held?'Carrying '+held.name:crate?'Carrying the delivery crate':'Hands free')
   if(held)tile('tools','Place '+held.name,'Put down the held item',hand('place',held))
   if(crate)tile('tools','Drop crate','Set it down here',()=>send({type:'action',action:'use'}))
   if(helper)tile('people','Follower · Drop',helper.name,hand('helper',helper))
   if(!held&&!crate&&p.car<0&&p.ride<0){
    for(const o of nearby(props,p).filter(o=>!o.kind||o.worker==='p'+i))tile('tools','Grab '+o.name,'Within reach',hand('grab',o))
   }
   tile('coin','Wallet & property','Balances and contracts',()=>registry.show())
   tile('tools','Workshop','Create loose props',station(4))
   group('Shared building supplies')
   const stock=Object.entries(s.work?.stock||{}).filter(([,n])=>n>0)
   const list=document.createElement('div')
   list.textContent=stock.map(([k,n])=>k+' × '+n).join('   ·   ')||'No supplies yet. Ask a guide to build a house to start gathering.'
   grid.append(list)
  }
  panel.showModal();panel.scrollTop=0
 }
 launch('commands','talk','Commands','C')
 launch('buildMenu','house','Build','B',()=>open('Build'))
 launch('townMenu','stations','Town','N',()=>open('Town'))
 launch('inventoryMenu','jobs','Inventory','I',()=>open('Inventory'))
 launch('mapMenu','map','Map','O',()=>$('quayTip').click())
 stations.onclick=()=>{panel.close();desks.show()}
 stations.remove()
 const tip=document.createElement('button')
 tip.id='crewTip';tip.hidden=true;tip.onclick=()=>open('Companions')
 document.body.append(tip)
 const shortcuts={KeyJ:'goals',KeyB:'buildMenu',KeyN:'townMenu',KeyI:'inventoryMenu'}
 return {panel,companions:()=>open('Companions'),key(code){
  if(code==='KeyU'&&state().p?.profession&&bar.getClientRects().length){open('Careers');return true}
  if(code==='KeyY'&&bar.getClientRects().length){open('Companions');return true}
  const target=shortcuts[code]
  if(!target||!bar.getClientRects().length)return false
  $(target).click();return true
 }}
}
