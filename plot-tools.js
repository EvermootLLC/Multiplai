import {browsePlans,planButton,planDrawing,catalog,fitsPlot} from './building-catalog.js?v=freight1'
import {library,layout} from './evermoot.js?v=freight1'
import {contains,locate,checkLand,entranceBox} from './subdivision.js?v=ward2'
import {parcel} from './land.js?v=plots1'

export function plotTools(panel,state,submit,say){
 const bar=document.createElement('div')
 bar.className='plotBar';bar.hidden=true;bar.setAttribute('role','group');bar.ariaLabel='Building placement'
 bar.innerHTML='<button data-id="pickPlan"></button><select aria-label="Builder"><option value="">Instant</option><option value="0">Pip</option><option value="1">Bolt</option></select>'+
 '<button data-id="rotate" aria-label="Rotate building" title="Rotate clockwise (R)"></button><button data-id="place">Place</button>'
 panel.querySelector('.cityTools').before(bar)
 const [plan,worker,rotate,place]=bar.children
 let choice=library.find(b=>b.id==='House/cottage')
 planButton(plan,choice)
 plan.onclick=()=>{
  const plot=pos&&plotAt(state().s,pos)
  browsePlans(choice,b=>{
   choice=b;planButton(plan,b)
   if(plot){
    const l=layout({id:b.id,lot:31}),a=locate(l,plot.x,plot.z,turn)
    if(a.exterior.w>plot.w||a.exterior.d>plot.d){
     const next=locate(l,plot.x,plot.z,(turn+1)%4)
     if(next.exterior.w<=plot.w&&next.exterior.d<=plot.d)turn=(turn+1)%4
    }
   }
   preview()
  },plot)
 }
 let turn=0,pos,proposal
 function preview(){
  const l=layout({id:choice.id,lot:31}),[x,z]=pos||[0,0]
  const a=locate(l,x,z,turn),{w,d}=a.exterior
  const error=pos&&checkLand(state().s,a.exterior,layout,a.door)
  proposal=pos&&{...a,error}
  const face=['N','E','S','W'][turn]
  rotate.textContent='↻ '+face
  rotate.title='Front faces '+['north','east','south','west'][turn]+' · Rotate (R)'
  place.textContent=worker.value?'Assign':'Place'
  place.disabled=!pos||!!error
  place.title=error||(!pos?'Choose a position on the map':worker.value?'Assign construction to '+worker.selectedOptions[0].text:'Place building now')
  say(error||w+' × '+d+' m · '+(pos?'Arrow marks entrance':'Tap or drag to position'),!!error)
 }
 rotate.onclick=()=>{turn=(turn+1)%4;preview()}
 worker.onchange=preview
 place.onclick=()=>{
  if(!proposal||proposal.error)return
  submit({tool:'place',value:choice.id,turn,x:pos[0],z:pos[1],bot:worker.value?+worker.value:null})
 }
 function reset(){
  pos=proposal=null;place.disabled=true
 }
 return {
  show(tool){
   bar.hidden=tool!=='build'
   if(!bar.hidden)preview()
   else reset()
  },
  reset,
  move(p){pos=p;preview()},
  rotate(){rotate.click()},
  paint(ctx,screen,label,scale,tool,box){
   const s=state().s
   function draw(b,fill,color,dashed=false){
    const [x,z]=screen([b.x,b.z]),w=b.w*scale,d=b.d*scale
    ctx.fillStyle=fill;ctx.strokeStyle=color;ctx.lineWidth=2
    ctx.setLineDash(dashed?[6,4]:[])
    ctx.fillRect(x-w/2,z-d/2,w,d);ctx.strokeRect(x-w/2,z-d/2,w,d)
    ctx.setLineDash([])
   }
   for(const b of s.city?.plots||[]){
    draw(b,'#ffc04a25','#ffe29b',true)
    const [x,y]=screen([b.x,b.z-b.d/2])
    if(tool==='plot'||tool==='build'||tool==='erase'||tool==='lots')label(b.id+(scale>=4?' · '+(+b.w.toFixed(1))+' × '+(+b.d.toFixed(1))+' m':''),x,y,'#75430af5')
   }
   if(tool==='lots'||tool==='build')for(const t of s.sites||[]){
    const a=t.placement||layout(t),b=a.exterior
    draw(b,'#0c40551a','#ebfffbcc')
    if(tool==='lots'&&t.placement){
     const code=parcel(t.lot).code,name=layout(t).b.name
     label(b.w*scale>name.length*7+48?code+' · '+name:code,...screen([b.x,b.z]),t.ready?'#18695e':'#945a29')
    }
    const [x,y]=screen([a.door.x,a.door.z])
    ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2)
    ctx.fillStyle='#83ffdc';ctx.fill();ctx.strokeStyle='#123742';ctx.stroke()
   }
   if(box){
    const error=checkLand(s,box,layout)
    draw(box,error?'#dd523e63':'#f8bc3866',error?'#ff9178':'#fff0aa',true)
    const n=error?0:catalog.reduce((sum,q)=>sum+Number(fitsPlot(q,box)),0)
    const fit=error?'':n?' · '+n+(n===1?' plan':' plans'):' · No fit'
    label((+box.w.toFixed(1))+' × '+(+box.d.toFixed(1))+' m'+fit,...screen([box.x,box.z]))
   }
   if(tool==='build'&&proposal){
    const {error,exterior:b,door}=proposal
    const tint=error?'#ffb599':'#abffdf'
    if(b.w*scale>42&&b.d*scale>42){
     ctx.save();ctx.translate(...screen([b.x,b.z]));ctx.rotate(turn*Math.PI/2);ctx.scale(scale,scale)
     ctx.globalAlpha=.92
     planDrawing(ctx,layout({id:choice.id,lot:31}),scale)
     ctx.restore()
    }
    draw(entranceBox(door),error?'#d9453377':'#ffdc7788',tint,true)
    draw(b,error?'#c9312b99':'#00776436',tint)
    const [x,y]=screen([door.x,door.z])
    ctx.save();ctx.translate(x,y);ctx.rotate(turn*Math.PI/2)
    ctx.beginPath()
    for(const [u,v] of [[0,-22],[12,-9],[5,-9],[5,5],[-5,5],[-5,-9],[-12,-9]])ctx.lineTo(u,v)
    ctx.closePath();ctx.strokeStyle='#163343';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=tint;ctx.fill();ctx.restore()
    ctx.font='700 12px system-ui'
    const text=choice.name
    if(b.w*scale>ctx.measureText(text).width+24&&b.d*scale>58){
     const [sx,sy]=screen([b.x,b.z+(door.nz===1?-1:1)*b.d/2])
     label(text,sx,sy+(door.nz===1?-32:18))
    }
   }
  }
 }
}
export function rectangle([x,z],[u,v]){
 return {x:(x+u)/2,z:(z+v)/2,w:Math.abs(x-u),d:Math.abs(z-v)}
}
export const plotAt=(s,pos)=>s.city?.plots?.find(q=>contains(q,pos))
export const customAt=(s,pos)=>s.sites?.find(t=>t.placement&&contains(t.placement.exterior,pos))
