import {goals} from './progress.js?v=goals1'
import {parcel} from './land.js?v=squadflight1'
import {layout} from './evermoot.js?v=career6'

export {shoreline as coastline} from './scenery.js?v=quay4'

export function firstOrder(send,view,canvas){
 document.body.classList.add('quay')
 const card=document.createElement('aside')
 card.id='firstOrder'
 card.innerHTML='<header><span>FIRST ORDER</span><button aria-label="Minimize guide">−</button></header><strong></strong><p></p><progress max="100"></progress><button class="primary"></button>'
 const [collapse,primary]=card.querySelectorAll('button')
 const consult=document.createElement('button')
 consult.hidden=true;consult.id='askCrew'
 consult.onclick=()=>document.getElementById('crewTip').click()
 card.append(consult)
 const cancel=document.createElement('button')
 cancel.hidden=true;cancel.textContent='Cancel build'
 cancel.style.cssText='width:100%;margin-top:8px;min-height:40px;color:#ffd6bd;background:#24394a'
 card.append(cancel)
 cancel.onclick=()=>{
  if(site?.blocked&&!site.ready)send({type:'lab',op:'cancelBuild',lot:site.lot,bot:site.bot,value:site.id})
 }
 const title=card.querySelector('strong'),detail=card.querySelector('p'),meter=card.querySelector('progress')
 const next=document.createElement('button')
 next.id='nextGoal';next.hidden=true
 next.onclick=()=>document.getElementById('goals').click()
 document.body.append(card,next)
 let small=matchMedia('(max-height:480px)').matches,watch=false,guide,site,done=false
 try{small=JSON.parse(localStorage.getItem('quay:folded'))??small}catch{}
 const label=(node,t)=>{if(node.textContent!==t)node.textContent=t}
 function minimize(v){
  small=v;card.classList.toggle('small',v);collapse.textContent=v?'+':'−'
  collapse.ariaLabel=v?'Show guide':'Minimize guide'
  if(v)watch=false
 }
 minimize(small)
 collapse.onclick=()=>{minimize(!small);try{localStorage.setItem('quay:folded',JSON.stringify(small))}catch{}}
 canvas.addEventListener('pointerdown',()=>{watch=false})
 function state(h,p,cta,fn,progress){
  label(title,h);label(detail,p);label(primary,cta)
  primary.hidden=!cta;primary.onclick=fn;meter.hidden=progress==null
  if(progress!=null)meter.value=progress
 }
 return {update(s,p){
  document.body.classList.toggle('indoors',!!p.room)
  const stalled=s.sites?.find(t=>!t.ready&&t.blocked)
  site=stalled||s.sites?.find(t=>t.bot!=null&&/bakery/i.test(t.id))
  if(p.career?.shifts||p.firstLoaf||(!stalled&&site&&s.work?.economy?.firms[site.lot+6]?.relief?.completed))done=true
  const exploring=s.people.some(o=>o.leader===0||o.tester)||s.props.some(o=>!o.kind)||s.training||s.sites?.length||s.work?.state==='working'||s.work?.buildings?.length||s.cars.length
  card.hidden=!!p.room||!!p.gps||!!p.marker||p.onFinch||p.car>=0||p.ride>=0||!!p.fall||(!stalled&&done)
  const c=p.career,badge=document.getElementById('goals')
  if(c&&badge){
   label(badge,'Lv '+(1+Math.floor(c.xp/100)))
   badge.classList.toggle('ready',c.bank>0)
   next.hidden=!done||!!stalled||!!p.room||!!p.gps||!!p.marker||p.onFinch||p.car>=0||p.ride>=0||!!p.fall||!!p.transit
   if(!next.hidden){
    const g=goals.find(o=>!c.done[o.id])
    label(next,c.bank?'Collect '+c.bank+' credits  ›':g?g.name+'  '+c.counts[g.id]+'/'+g.target+'  ›':'Trade skills · '+c.xp+' XP  ›')
   }
  }
  const tip=document.getElementById('crewTip'),crew=p.companions
  if(tip&&crew){
   const idea=crew.ideas.find(o=>o.kind!=='goals')
   tip.hidden=!idea||crew.mode==='quiet'||!!stalled||!!p.room||!!p.gps||!!p.marker||p.onFinch||p.car>=0||p.ride>=0||!!p.fall||!!p.transit||(!done&&!small)||(!done&&crew.showUntil<=s.streetTick)
   consult.hidden=card.hidden||!!stalled||small||!site?.ready||idea?.kind!=='build'
   if(!consult.hidden)label(consult,(idea.who?'Bolt':'Pip')+' · '+idea.headline+'  ›')
   if(!tip.hidden)label(tip,(idea.who?'Bolt':'Pip')+' · '+idea.headline+'  ›')
   document.getElementById('townMenu')?.classList.toggle('crewReady',!!idea&&crew.mode!=='quiet'&&crew.showUntil>s.streetTick)
  }
  if(stalled&&cancel.hidden)minimize(false)
  cancel.hidden=!stalled
  if(!card.hidden&&!site&&exploring&&!small&&!card.dataset.explored){
   card.dataset.explored='1';minimize(true)
  }
  if(stalled&&!card.hidden){
   const name=site.obstruction?.label||'obstacle'
   state('Lot '+parcel(site.lot).code+' blocked',name==='player'?'Step outside the marked lot to resume.':'Clear the marked '+name+' to resume construction.',watch?'Back to player':'Show blocker',()=>{watch=!watch})
   return
  }
  if(card.hidden){watch=false;return}
  if(!site){
   const n=s.bots.findIndex(b=>!b.job&&!b.building&&b.owner==null&&b.leader==null)
   if(n<0){
    const follower=s.bots.findIndex(b=>b.leader===0&&!b.job&&!b.building)
    const name=follower===0?'Pip':'Bolt'
    if(follower>=0)state('Gather your crew','Let '+name+' leave your squad to work on the bakery.','Ask '+name+' to wait',()=>send({type:'order',text:name+', wait here'}))
    else state('Guides busy','Check their progress or use Place now in Build → Buildings.','Check guides',()=>document.getElementById('commands').click())
    return
   }
   guide=n===1?'Bolt':'Pip'
   state('The first loaf','Build a bakery with '+guide+' and earn your first shift’s pay.','Build with '+guide,()=>{
    view.cancel();watch=true;send({type:'order',text:guide+', build a bakery'})
   })
   return
  }
  guide=site.bot?'Bolt':'Pip'
  const {door}=layout(site)
  if(!site.ready){
   const helper=s.bots.find(o=>o.support?.lot===site.lot&&o.support.working)
   state(helper?'Pip & Bolt building':guide+' is building',site.blocked?'Move people, cars and props off the lot.':site.ticks?(site.ticks<120?'Laying the floor…':site.ticks<240?'Raising the walls…':'Fitting out the bakery…'):'Heading to the construction site…',watch?'Back to player':'Watch build',()=>{watch=!watch},site.ticks/3.6)
  }else{
   const near=Math.hypot(p.x-door.x,p.z-door.z)<1.8
   state('Bakery open',near?'Go inside and choose Take shift.':'Travel to the door to start your paid shift.',near?'Enter bakery':'Go to bakery',()=>{
    watch=false;view.cancel();send({type:'lab',op:near?'enterSite':'visitSite',lot:site.lot})
   })
  }
 },preview(camera,input){
  if(input.f||input.r||site?.ready)watch=false
  if(!watch||!site||card.hidden)return
  const {door,exterior:bounds}=layout(site)
  const d=Math.max(22,bounds.w*(camera.aspect<.8?2.55:1.14))
  camera.position.set(door.x-d*.42,d*.68,door.z-d*.68)
  camera.lookAt(bounds.x,bounds.h*.28,door.z+bounds.d*.35)
 }}
}
