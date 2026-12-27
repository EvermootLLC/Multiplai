import {width,depth} from './land.js?v=land1'
import * as T from './three.module.min.js'
import {layout} from './evermoot.js?v=land1'

// Keep the playable field open. All scenery is beyond its rail.
export function coastline(scene,box,batch){
 const g=new T.Group(),put=(...a)=>box(g,...a)
 const pine=0x26685e,foam=0xe9f8e9,teal=0x347682,red=0xe15a38,wood=0x9e6640
 const roofs=[red,teal,0x3e556b,0xb97843]
 for(const side of [-1,1]){
  for(let i=-132;i<=132;i+=3){
   put(wood,i,.23,side*119.6,.24,.54,.26)
   put(foam,i,.52,side*119.6,.27,.09,.29)
   if(i<132)put(wood,i+1.5,.32,side*119.6,3,.12,.12)
  }
  for(let i=-120;i<=120;i+=3){
   put(wood,side*131.5,.23,i,.24,.54,.26)
   put(foam,side*131.5,.52,i,.27,.09,.29)
   if(i<120)put(wood,side*131.5,.32,i+1.5,.12,.12,3)
  }
  for(let i=0;i<42;i++){
   const x=side*(width/2+8+Math.sin(i*3)*3),z=(i-21)*6,h=3+Math.abs(Math.sin(i*32))*6
   put(0x558d71,x,0,z,14,3,7)
   put(wood,x,2,z,.7,4,.7)
   put(pine,x,h*.44+2,z,3,h*.8,3)
   put(0x478968,x,h*.85+2,z,1.85,h*.5,1.85)
  }
  for(let i=0;i<13;i++){
   const x=(i-6)*22,z=side*(depth/2+23+7*Math.sin(i*73))
   put(0x588a70,x,1,z,21,4,18)
   for(let j=0;j<4;j++){
    const a=x+j*5-8,h=4+Math.abs(Math.sin(a*6)*10)
    put(pine,a,h/2,z+6,3,h,3)
    put(0x43856a,a,h,z+6,2,3,2)
    put([0xf6c185,foam,0xe99779,0xa6d1cc][j],a,5.1,z-side*7,4,4,5)
    put(roofs[(j+i)%4],a,7.5,z-side*7,4.5,1.1,5.4)
    for(const dx of [-1,1])put(teal,a+dx,5,z-side*9.55,.8,1.5,.2)
   }
   put(foam,x,17+i%3*3,z+3,12,2,3)
   put(foam,x-2,19+i%3*3,z+3,6,2.8,3)
  }
 }
 for(const x of [-10,29]){
  const z=-depth/2-8
  put(0x55717a,x,0,z,10,3.9,10)
  for(let n=0;n<6;n++)put(n%2?red:foam,x,3+n*2,z,4-n*.24,2,4-n*.24)
  put(0x183e50,x,14,z,4,.5,4);put(0xffdd75,x,15.2,z,2.5,2,2.5);put(red,x,16.6,z,3.5,.8,3.5)
 }
 batch(g);scene.add(g)
}

export function firstOrder(send,view,canvas){
 document.body.classList.add('quay')
 const card=document.createElement('aside')
 card.id='firstOrder'
 card.innerHTML='<header><span>FIRST ORDER</span><button aria-label="Minimize guide">−</button></header><strong></strong><p></p><progress max="100"></progress><button class="primary"></button>'
 const [collapse,primary]=card.querySelectorAll('button')
 const title=card.querySelector('strong'),detail=card.querySelector('p'),meter=card.querySelector('progress')
 document.body.append(card)
 let small=false,watch=false,guide,site,done=false
 const label=(node,t)=>{if(node.textContent!==t)node.textContent=t}
 function minimize(v){
  small=v;card.classList.toggle('small',v);collapse.textContent=v?'+':'−'
  collapse.ariaLabel=v?'Show guide':'Minimize guide'
  if(v)watch=false
 }
 collapse.onclick=()=>minimize(!small)
 canvas.addEventListener('pointerdown',()=>{watch=false})
 function state(h,p,cta,fn,progress){
  label(title,h);label(detail,p);label(primary,cta)
  primary.hidden=!cta;primary.onclick=fn;meter.hidden=progress==null
  if(progress!=null)meter.value=progress
 }
 return {update(s,p){
  document.body.classList.toggle('indoors',!!p.room)
  site=s.sites?.find(t=>t.bot!=null&&/bakery/i.test(t.id))
  if(p.room){watch=false;done=true}
  card.hidden=!!p.room||done||p.car>=0||p.ride>=0||!!p.fall||(!site&&((s.sites?.length||0)>0||s.work?.state==='working'||s.work?.buildings?.length>0||s.cars.length>0))
  if(card.hidden){watch=false;return}
  if(!site){
   const n=s.bots.findIndex(b=>!b.job&&!b.building&&b.owner==null&&b.leader==null)
   guide=n===1?'Bolt':'Pip'
   state('The first loaf','Ask '+guide+' to build a bakery. Take a paid shift or explore on your own.',n<0?'':'Build with '+guide,()=>{
    view.cancel();watch=true;send({type:'order',text:guide+', build a bakery'})
   })
   return
  }
  guide=site.bot?'Bolt':'Pip'
  const {door}=layout(site)
  if(!site.ready){
   state(guide+' is building',site.blocked?'Clear the building footprint.':site.ticks?'Fitting out your bakery…':'Heading to the construction site…',watch?'Back to player':'Watch build',()=>{watch=!watch},site.ticks/3.6)
  }else{
   const near=Math.hypot(p.x-door.x,p.z-door.z)<1.8
   state('Bakery open','Step inside and take your first shift. No purchase required.',near?'Enter bakery':'Go to bakery',()=>{
    watch=false;view.cancel();send({type:'lab',op:near?'enterSite':'visitSite',lot:site.lot})
   })
  }
 },preview(camera,input){
  if(input.f||input.r)watch=false
  if(!watch||!site||card.hidden||site.blocked)return
  const {door,bounds}=layout(site)
  const d=camera.aspect<.8?24:15
  camera.position.set(door.x-d*.42,d*.68,door.z-d*.68)
  camera.lookAt(bounds.x,.75,door.z+2)
 }}
}
