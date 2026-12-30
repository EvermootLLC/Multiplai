import {sandboxGoals as goals} from './progress.js?v=trade1'
import {terrain} from './terrain.js?v=high1'
import {parcel} from './land.js?v=plots1'
import {layout} from './evermoot.js?v=freight1'

export {shoreline as coastline} from './scenery.js?v=grove1'

export function firstOrder(send,view,canvas,builder,desks){
 document.body.classList.add('quay')
 const card=document.createElement('aside')
 card.id='firstOrder'
 card.innerHTML='<header><span>FIRST ORDER</span><button aria-label="Minimize guide">−</button></header><strong></strong><p></p><progress max="100"></progress><button class="primary"><span></span></button>'
 const [collapse,primary]=card.querySelectorAll('button')
 const choose=document.createElement('button')
 choose.id='chooseSite';choose.textContent='Place a building'
 choose.onclick=()=>desks.show(5)
 card.append(choose)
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
  collapse.title=collapse.ariaLabel
  if(v)watch=false
 }
 minimize(small)
 collapse.onclick=()=>{minimize(!small);try{localStorage.setItem('quay:folded',JSON.stringify(small))}catch{}}
 canvas.addEventListener('pointerdown',()=>{watch=false})
 function state(h,p,cta,fn,progress){
  label(title,h);label(detail,p);label(primary.querySelector('span'),cta)
  primary.hidden=!cta;primary.onclick=fn;meter.hidden=progress==null
  if(progress!=null)meter.value=progress
 }
 return {update(s,p){
  document.body.classList.toggle('indoors',!!p.room)
  const stalled=s.sites?.find(t=>!t.ready&&t.blocked)
  const previous=site
  const food=t=>t.id.startsWith('Tavern/')||/bakery/i.test(t.id)
  const first=s.sites?.filter(food)||[]
  site=stalled||first.find(t=>!t.ready)||first.find(t=>t.lot===previous?.lot)||first[0]
  const dining=site?.id.startsWith('Tavern/')
  choose.hidden=!!site
  card.classList.toggle('sandbox',!site)
  if(site&&food(site)&&site.lot!==previous?.lot&&!done&&!p.career?.shifts){
   minimize(site.founded&&(small||matchMedia('(max-width:570px),(max-height:500px)').matches))
   watch=!site.ready&&!site.founded
  }
  label(card.querySelector('header span'),dining?'RESTAURANT':site?'FIRST ORDER':'SANDBOX')
  card.classList.toggle('dining',!!dining)
  if(p.career?.shifts||p.firstLoaf||(!stalled&&site&&s.work?.economy?.firms[site.lot+6]?.relief?.completed))done=true
  const exploring=s.people.some(o=>o.leader===0||o.tester)||s.props.some(o=>!o.kind)||s.city?.items.length||s.training||s.sites?.length||s.work?.state==='working'||s.work?.buildings?.length||s.cars.length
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
   tip.hidden=!!s.camp?.crew?.town&&idea?.kind==='build'||!idea||crew.mode==='quiet'||!!stalled||!!p.room||!!p.gps||!!p.marker||p.onFinch||p.car>=0||p.ride>=0||!!p.fall||!!p.transit||(!done&&!small)||(!done&&crew.showUntil<=s.streetTick)
   consult.hidden=dining||card.hidden||!!stalled||small||!site?.ready||idea?.kind!=='build'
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
   state('Shape your town','Draw a road, test traffic, then place homes and workplaces.','City builder',builder.open)
   return
  }
  guide=site.bot?'Bolt':'Pip'
  const {door}=site.placement||layout(site)
  if(!site.ready){
   if(site.suspended){
    watch=false
    state('Build on hold','Your progress is saved.','Town growth',()=>send({type:'order',text:'Open town growth'}),site.ticks/3.6)
    return
   }
   const helper=s.bots.find(o=>o.support?.lot===site.lot&&o.support.working)
   state(helper?'Pip & Bolt building':guide+' is building',site.blocked?'Move people, cars and props off the lot.':site.ticks?(site.ticks<120?'Laying the floor…':site.ticks<240?'Raising the walls…':dining?'Setting up the kitchen…':'Fitting out the bakery…'):'Heading to the construction site…',watch?'Back to player':'Watch build',()=>{watch=!watch},site.ticks/3.6)
  }else{
   const near=Math.hypot(p.x-door.x,p.z-door.z)<1.8
   const title=dining?layout(site).b.name:'Bakery open'
   const tip=dining?(near?'Enter and choose Run service.':'Visit lot '+parcel(site.lot).code+' for a paid dinner shift.'):(near?'Go inside and choose Take shift.':'Travel to the door to start your paid shift.')
   const place=dining?'restaurant':'bakery'
   state(title,tip,(near?'Enter ':'Go to ')+place,()=>{
    watch=false;view.cancel();send({type:'lab',op:near?'enterSite':'visitSite',lot:site.lot})
   })
  }
 },preview(camera,input){
  if(input.f||input.r||site?.ready)watch=false
  if(!watch||!site||card.hidden)return
  const {x,z,w,h,d}=(site.placement||layout(site)).exterior
  // Fit all eight corners in perspective. Leave space for the eaves,
  // entrance marker and HUD even on narrow phones and off-centre doors.
  const sx=Math.sin(.39),cx=Math.cos(.39),sy=Math.sin(.69),cy=Math.cos(.69)
  const tan=Math.tan(camera.fov*Math.PI/360),height=h*.43
  let distance=22
  for(const u of [-w/2-1,w/2+1])for(const v of [-d/2-2.5,d/2+1])for(const y of [-height,h+1-height]){
   const along=u*sx+v*cx,near=y*sy-along*cy
   const horizontal=Math.abs(v*sx-u*cx)/(camera.aspect*tan*.89)
   const vertical=Math.abs(y*cy+along*sy)/(tan*.77)
   distance=Math.max(distance,near+horizontal,near+vertical)
  }
  const focusY=height+terrain(x,z)
  camera.position.set(x-distance*sx*cy,focusY+distance*sy,z-distance*cx*cy)
  camera.lookAt(x,focusY,z)
  return site
 }}
}
