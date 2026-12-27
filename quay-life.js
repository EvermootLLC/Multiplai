import {layout} from './evermoot.js?v=squadflight1'

export {shoreline as coastline} from './scenery.js?v=squadflight1'

export function firstOrder(send,view,canvas){
 document.body.classList.add('quay')
 const card=document.createElement('aside')
 card.id='firstOrder'
 card.innerHTML='<header><span>FIRST ORDER</span><button aria-label="Minimize guide">−</button></header><strong></strong><p></p><progress max="100"></progress><button class="primary"></button>'
 const [collapse,primary]=card.querySelectorAll('button')
 const title=card.querySelector('strong'),detail=card.querySelector('p'),meter=card.querySelector('progress')
 document.body.append(card)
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
  site=s.sites?.find(t=>t.bot!=null&&/bakery/i.test(t.id))
  if(site&&s.work?.economy?.firms[site.lot+6]?.relief?.completed)done=true
  if(p.room){watch=false;done=true}
  card.hidden=!!p.room||!!p.gps||!!p.marker||s.people.some(o=>o.leader===0)||done||s.people.some(o=>o.tester)||s.props.some(o=>!o.kind)||s.training||p.car>=0||p.ride>=0||!!p.fall||(!site&&((s.sites?.length||0)>0||s.work?.state==='working'||s.work?.buildings?.length>0||s.cars.length>0))
  if(card.hidden){watch=false;return}
  if(!site){
   const n=s.bots.findIndex(b=>!b.job&&!b.building&&b.owner==null&&b.leader==null)
   if(n<0){
    const follower=s.bots.findIndex(b=>b.leader===0&&!b.job&&!b.building)
    const name=follower===0?'Pip':'Bolt'
    if(follower>=0)state('Gather your crew','Let '+name+' leave your squad to work on the bakery.','Ask '+name+' to wait',()=>send({type:'order',text:name+', wait here'}))
    else state('Guides busy','Check their progress or use Place now in Stations → Evermoot.','Check guides',()=>document.getElementById('commands').click())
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
   state(guide+' is building',site.blocked?'Move people, cars and props off the lot.':site.ticks?(site.ticks<120?'Laying the floor…':site.ticks<240?'Raising the walls…':'Fitting out the bakery…'):'Heading to the construction site…',watch?'Back to player':'Watch build',()=>{watch=!watch},site.ticks/3.6)
  }else{
   const near=Math.hypot(p.x-door.x,p.z-door.z)<1.8
   state('Bakery open',near?'Go inside and choose Take shift.':'Travel to the door to start your paid shift.',near?'Enter bakery':'Go to bakery',()=>{
    watch=false;view.cancel();send({type:'lab',op:near?'enterSite':'visitSite',lot:site.lot})
   })
  }
 },preview(camera,input){
  if(input.f||input.r||site?.ready)watch=false
  if(!watch||!site||card.hidden||site.blocked)return
  const {door,exterior:bounds}=layout(site)
  const d=Math.max(22,bounds.w*(camera.aspect<.8?2.55:1.14))
  camera.position.set(door.x-d*.42,d*.68,door.z-d*.68)
  camera.lookAt(bounds.x,bounds.h*.28,door.z+bounds.d*.35)
 }}
}
