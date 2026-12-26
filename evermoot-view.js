import * as T from './three.module.min.js'
import {library,layout,nearest,syncSites} from './evermoot.js?v=ebs1'

export function evermootView(plan,scene,box,batch,send,dialog){
 const hint=document.createElement('output')
 hint.hidden=true;hint.id='spotHint'
 hint.style.cssText='position:fixed;top:26%;left:50%;transform:translateX(-50%);background:#102938ed;color:#a4ffe1;border-radius:12px;padding:9px 14px;font:600 14px system-ui;pointer-events:none;text-align:center;max-width:70vw'
 document.body.append(hint)
 let spot,records,last='',choice=library.find(b=>b.name==='Compact Bakery'),sites=[],groups=[]
 function model(t,stage){
  const {rooms,segments,props,uses,door}=layout(t)
  const base=new T.Group(),roof=new T.Group()
  const wood=0x774932,trim=0x364b50,mint=0x4effc1,cream=0xffebbf
  const put=(c,x,y,z,w,h,d)=>box(base,c,x,y,z,w,h,d)
  rooms.forEach(({x,z,w,d},i)=>{
   put(i%2?0xe6c59a:0xd8ad82,x,.018,z,w,.036,d)
   if(w>2&&d>2){
    put(trim,x,.04,z,w*.66,.01,d*.57)
    put(i%2?0x39817b:0xb45842,x,.046,z,w*.66-.18,.01,d*.57-.18)
   }
   box(roof,trim,x,3.24,z,w+.28,.22,d+.28)
   box(roof,0x296466,x,3.41,z,w,.17,d)
   box(roof,0x39817b,x,3.58,z,w*.88,.17,d*.88)
  })
  if(stage>=1)for(const {x,z,w,d} of segments){
   put(cream,x,1.55,z,w,3.1,d)
   for(const y of [.2,2.92])put(wood,x,y,z,w+.09,.2,d+.09)
   for(const k of [-.5,.5])put(wood,x+k*w,1.54,z+k*d,.18,3.08,.18)
   if(Math.max(w,d)>3.1){
    const wide=w>d
    for(const [c,h,l,a] of [[trim,1.43,1.65,.17],[0x79b8bf,1.22,1.45,.18],[cream,1.27,.07,.19]])
     put(c,x,1.68,z,wide?l:a,h,wide?a:l)
   }
  }
  if(stage>=1){
   box(roof,trim,door.x,2.69,door.z,2.45,.23,1.04)
   for(const i of [-1,1])put(0xffc452,door.x+i*.89,1.94,door.z-.18,.18,.42,.2)
   put(mint,door.x,.052,door.z-.48,1.36,.02,.86)
  }
  if(stage>=2)for(const {x,z,w,d,type} of props){
   const layer=(c,y,h,f=1)=>put(c,x,y,z,w*f,h,d*f)
   if(/oven|forge|hearth|range|kiln/.test(type)){
    layer(trim,.75,1.5);layer(0xe76a36,.68,.45,1.02);layer(wood,1.56,.14,1.04)
    put(trim,x,2,z,w*.44,.94,d*.54)
   }else if(/shelf|rack|wardrobe|case|board|banner|altar/.test(type)){
    layer(wood,1,2)
    if(/board|banner/.test(type))layer(0x23534e,1.19,1.36,1.04)
    else for(let j=0;j<3;j++){
     layer(0xba8654,.48+j*.57,.12,1.06)
     for(let k=-2;k<=2;k++)put([0xc56646,cream,0x437470][(k+j+3)%3],x+(w>d?k*w*.17:0),.76+j*.57,z+(d>=w?k*d*.17:0),w>d?w*.14:w*1.025,.42,d>=w?d*.14:d*1.025)
    }
   }else if(type==='bed'){
    layer(wood,.24,.45);layer(cream,.55,.18);layer(0x528b99,.66,.1,.84)
    put(cream,x,.77,z+d*.3,w*.76,.17,d*.25)
   }else{
    const seat=['bench','pew','throne'].includes(type),h=seat?.46:.86
    for(const i of [-1,1])for(const j of [-1,1])put(wood,x+i*w*.38,h/2,z+j*d*.38,.13,h,.13)
    layer(wood,h,.14);layer(0xcc9158,h+.09,.05)
    if(!seat){
     if(/desk|table|prep|counter|bench/.test(type))put(cream,x,h+.14,z,w*.42,.05,d*.54)
     else {layer(0x91623d,h*.47,h*.9,.92);layer(trim,h+.2,.16,.7)}
    }
   }
  }
  if(t.ready)for(const u of uses){
   put(trim,u.x,.059,u.z,.57,.014,.57)
   put(mint,u.x,.07,u.z,.48,.014,.48)
   put(trim,u.x,.08,u.z,.28,.01,.28)
  }
  batch(base);batch(roof);scene.add(base,roof)
  return {base,roof,t}
 }
 function page(area,button,info){
  const family=document.createElement('select'),list=document.createElement('select')
  family.ariaLabel='Building family';list.ariaLabel='Blueprint'
  for(const f of new Set(library.map(b=>b.family)))family.add(new Option(f,f))
  family.value=choice.family
  area.append(family,list)
  const summary=document.createElement('p');area.append(summary)
  function show(){
   choice=library.find(b=>b.id===list.value)
   summary.textContent=choice.team.map(a=>a[0]).join(' · ')+'  /  '+choice.uses.length+' visitor spots'
  }
  function load(){
   list.replaceChildren(...library.filter(b=>b.family===family.value).map(b=>new Option(b.name,b.id,false,b===choice)))
   show()
  }
  family.onchange=load;list.onchange=show;load()
  for(const [bot,name] of ['Pip','Bolt'].entries())button(area,'Build with '+name,()=>send({type:'lab',op:'blueprint',bot,value:choice.id}))
  info('Two south plots · supplies included. Visit the entrance, walk inside and press E or tap Use on a mint square.')
  records=document.createElement('section');area.append(records);last='';refresh()
 }
 function refresh(){
  if(!records?.isConnected||!dialog.open)return
  const key=sites.map(t=>[t.id,t.ready,t.blocked,Math.floor(t.ticks/60)]).join()
  if(last!==key){
   last=key;records.replaceChildren()
   for(const t of sites){
    const row=document.createElement('div'),title=document.createElement('strong')
    title.textContent=layout(t).b.name+' · '+(t.lot?'West':'East')
    row.append(title,document.createElement('div'))
    function action(label,op){
     const btn=document.createElement('button');btn.textContent=label
     btn.onclick=()=>{
      if(op==='removeSite'&&!confirm('Clear '+layout(t).b.name+' and its work records?'))return
      if(op==='visitSite')dialog.close()
      send({type:'lab',op,lot:t.lot})
     }
     row.append(btn)
    }
    if(t.ready)action('Visit entrance','visitSite')
    action(t.ready?'Clear site':'Cancel build','removeSite')
    records.append(row)
   }
  }
  sites.forEach((t,i)=>{
   const detail=records.children[i].children[1]
   detail.style.cssText='margin:6px 0;font-size:13px;color:#a9d8de'
   detail.textContent=t.ready?t.staff.map((q,k)=>layout(t).team[k].action+' '+(q.posted?q.done:'…')).join(' · ')+
    Object.entries(t.counts).map(([k,v])=>' / '+k+' '+v).join(''):t.blocked?'Clear the footprint to finish.':t.ticks?'Building '+Math.floor(t.ticks/3.6)+'%':'Guide approaching…'
  })
 }
 let signature=''
 function update(s,p){
  sites=s.sites||[]
  const stage=t=>t.ready?3:Math.floor(t.ticks/120)
  const key=sites.map(t=>t.id+t.lot+stage(t)).join('|')
  if(key!==signature){
   signature=key;syncSites(plan,sites)
   for(const pair of groups)for(const g of [pair.base,pair.roof]){
    scene.remove(g);g.children.forEach(m=>m.dispose())
   }
   groups=sites.map(t=>model(t,stage(t)))
  }
  for(const {roof,t} of groups){
   const {bounds:o}=layout(t)
   roof.visible=t.ready&&(Math.abs(p.x-o.x)>o.w/2+3||Math.abs(p.z-o.z)>o.d/2+3)
  }
  spot=nearest(s,p)
  hint.hidden=!spot
  if(spot){
   const {u,t}=spot
   const label=p.visit?u.action+' · '+Math.ceil((240-p.visit.ticks)/60)+'s':u.action+'  [E]'+(u.worker==null?'':' · '+layout(t).team[u.worker].action)
   if(hint.textContent!==label)hint.textContent=label
  }
 }
 return {page,update,refresh,spot:()=>spot,use(){if(spot){send({type:'lab',op:'utility'});return true}}}
}
