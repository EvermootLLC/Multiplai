import {icon} from './quay-icons.js?v=hud7'
import {library,layout} from './evermoot.js?v=freight1'
import {architecture} from './architecture.js?v=town1'

// Group by the player's purpose. Original blueprint families still determine
// employment, skills and ownership. Keep the duplicate jail ID loadable.
const uses={
 House:'Homes',Tavern:'Food & drink','Food Production':'Food & drink',Market:'Shopping',
 Workshop:'Workshops',Artisan:'Workshops',Farm:'Farms & storage',Stockpile:'Farms & storage',
 School:'Learning & research','Research & Discovery':'Learning & research',Medical:'Healthcare',
 Civic:'Civic & faith',Church:'Civic & faith',Office:'Civic & faith','Burial & Memorial':'Civic & faith',
 Entertainment:'Leisure',Military:'Defense & safety',Castle:'Defense & safety','Detention & Confinement':'Defense & safety',
 Infrastructure:'Public works','Construction & Building':'Public works','Sanitation & Waste':'Public works',
 'Resource Gathering':'Industry','Resource Processing':'Industry'
}
const group=b=>b.id==='Civic/jail'?'Defense & safety':/bakery|tea house|banquet hall/i.test(b.name)?'Food & drink':uses[b.family]
const first=['House/cottage','Tavern/fox','Workshop/bakery','Market/stall','House/terrace','Medical/hospital','School/village','Workshop/blacksmith','Farm/barn','Civic/townHall','House/flats','Farm/windmill']
const key=id=>id==='Detention & Confinement/jail'?'Civic/jail':id
export const catalog=library.filter(b=>key(b.id)===b.id).map((b,index)=>{
 const category=group(b),{w,d}=architecture(b),size=w*d<=480?'Small':w*d<=800?'Medium':'Large'
 const tags=[b.name,b.family,category,b.id,b.family==='Tavern'?'restaurant diner dinner chef inn':'',
  b.family==='House'?'residential home housing':'',/hospital/i.test(b.name)?'helipad helicopter medical':'',
  ...b.team.map(t=>t[0]),...b.uses.map(t=>t[0])]
 return {b,index,category,w,d,size,terms:tags.join(' ').toLowerCase()}
})
const entries=new Map(catalog.map(q=>[q.b.id,q]))
export const planInfo=b=>entries.get(key(b.id))
export const fitsPlot=({w,d},plot)=>w<=plot.w&&d<=plot.d||d<=plot.w&&w<=plot.d
export function thumbnail(b){
 const {index}=planInfo(b),icon=document.createElement('i')
 icon.className='houseIcon';icon.setAttribute('aria-hidden','true')
 icon.style.backgroundPosition=(index%12)*100/11+'% '+Math.floor(index/12)*100/12+'%'
 return icon
}
export function planButton(button,b){
 const name=document.createElement('span')
 name.textContent=b.name
 button.classList.add('planButton')
 button.title='Browse buildings · '+b.name
 button.setAttribute('aria-label','Choose building · '+b.name)
 button.replaceChildren(thumbnail(b),name)
}

// Draw from the same local geometry as interior collisions and job targets.
export function planDrawing(ctx,l,k){
 const {bounds:b}=l
 ctx.fillStyle='#f4e5ca';ctx.fillRect(-b.w/2,-b.d/2,b.w,b.d)
 for(const [items,color] of [[l.rooms,'#e3cdaa'],[l.props,'#b5754b'],[l.segments,'#263d49']]){
  ctx.fillStyle=color
  for(const {x,z,w,d} of items)ctx.fillRect(x-w/2,z-d/2,Math.max(2.6/k,w),Math.max(2.6/k,d))
 }
 ctx.fillStyle='#006b65';ctx.lineWidth=1/k;ctx.strokeStyle='#eafff6'
 for(const {x,z} of l.uses){ctx.beginPath();ctx.arc(x,z,Math.max(.26,3.9/k),0,7);ctx.fill();ctx.stroke()}
 ctx.fillStyle='#eb602b';ctx.fillRect(l.door.x-1.2,l.door.z-.35,2.4,Math.max(.8,7/k))
}
function planCard(b){
 const c=document.createElement('canvas'),l=layout({id:b.id,lot:31}),ctx=c.getContext('2d')
 c.width=320;c.height=194
 const k=Math.min(288/l.bounds.w,170/l.bounds.d)
 ctx.translate(160,97);ctx.scale(k,k);planDrawing(ctx,l,k)
 return c
}
export function browsePlans(selected,onPick,plot){
 const dialog=document.createElement('dialog')
 dialog.id='planGallery';dialog.ariaLabel='Building catalog';dialog.className='planning'
 dialog.innerHTML='<header><div><strong>Buildings</strong><small role="status"></small></div><button aria-label="Close catalog" title="Close catalog (Esc)">'+icon('close')+'</button></header>'+
 '<div class="planFilters"><input type="search" autocomplete="off" aria-label="Search buildings" placeholder="Name, trade or task"><select aria-label="Building category"></select>'+
 '<select aria-label="Building size"><option value="">All sizes</option><option>Small</option><option>Medium</option><option>Large</option></select></div>'+
 '<nav aria-label="View plans"><button title="Show building exteriors">'+icon('house')+'Buildings</button><button title="Show rooms and work spots">'+icon('stations')+'Floor plans</button><button title="Filter buildings by plot dimensions" hidden></button></nav>'+
 '<section></section><footer></footer>'
 document.body.append(dialog)
 const find=dialog.querySelector('input'),[group,size]=dialog.querySelectorAll('select')
 const [close,models,plans,fit]=dialog.querySelectorAll('button')
 const list=dialog.querySelector('section'),note=dialog.querySelector('footer'),count=dialog.querySelector('small')
 group.add(new Option('All categories',''))
 for(const g of new Set(Object.values(uses)))group.add(new Option(g,g))
 if(plot){
  fit.hidden=false;fit.textContent='Fits '+plot.id
  fit.title='Fit '+(+plot.w.toFixed(1))+' × '+(+plot.d.toFixed(1))+' m in either direction'
 }
 // Avoid allocating a full catalog of canvases on small devices.
 const lazy=new IntersectionObserver(items=>{
  for(const {target,isIntersecting} of items){
   if(!target.isConnected)continue
   if(isIntersecting&&!target.firstChild)target.append(planCard(entries.get(target.dataset.id).b))
   if(!isIntersecting&&target.firstChild)target.replaceChildren()
  }
 },{root:list,rootMargin:'180px'})
 let floor=false,onlyFit=!!plot
 function render(){
  lazy.disconnect()
  const words=find.value.trim().toLowerCase().split(/\s+/)
  const choices=catalog.filter(q=>(!group.value||q.category===group.value)&&(!size.value||q.size===size.value)&&
    (!onlyFit||fitsPlot(q,plot))&&words.every(t=>q.terms.includes(t)))
  const rank=q=>first.indexOf(q.b.id)+1||100
  choices.sort((a,b)=>rank(a)-rank(b)||a.b.name.localeCompare(b.b.name))
  count.textContent=choices.length+' of '+catalog.length+' plans'
  dialog.classList.toggle('floorPlans',floor)
  for(const [btn,v] of [[models,!floor],[plans,floor],[fit,onlyFit]])btn.setAttribute('aria-pressed',v)
  note.textContent=floor?'Teal dots mark activities · Orange marks the entrance':onlyFit?'Fits '+plot.id+' in either direction · Leave room for the entrance':size.value?({Small:'Up to 480 m²',Medium:'Over 480 to 800 m²',Large:'Over 800 m²'})[size.value]:'Select a building · Width × depth in metres'
  list.replaceChildren()
  if(!choices.length){
   const clear=document.createElement('button')
   clear.textContent='No matches · Clear filters'
   clear.onclick=()=>{find.value=group.value=size.value='';onlyFit=false;render()}
   list.append(clear);return
  }
  for(const {b,w,d,category} of choices){
   const card=document.createElement('button')
   card.dataset.plan=b.id;card.setAttribute('aria-pressed',key(b.id)===key(selected.id))
   const title=document.createElement('strong'),details=document.createElement('small')
   title.textContent=b.name;details.textContent=w+' × '+d+' m'
   card.title=category+' · '+b.team.map(a=>a[0]).join(' · ')
   if(floor){
    const slot=document.createElement('span')
    slot.className='floorSlot';slot.dataset.id=b.id
    card.append(slot);lazy.observe(slot)
   }else card.append(thumbnail(b))
   card.append(title,details)
   card.onclick=()=>{dialog.close();onPick(b)}
   list.append(card)
  }
  list.scrollTop=0
 }
 plans.onclick=()=>{floor=true;render()}
 models.onclick=()=>{floor=false;render()}
 fit.onclick=()=>{onlyFit=!onlyFit;render()}
 find.oninput=group.onchange=size.onchange=render
 close.onclick=()=>dialog.close()
 dialog.onclose=()=>{lazy.disconnect();dialog.remove()}
 close.autofocus=true
 render();dialog.showModal()
}
