import {timetable,vehicle,planRide,colorOf} from './transit-lines.js?v=orders1'
const gap=([x,z],[u,v])=>Math.hypot(x-u,z-v)
export function lineTools(panel,state,submit,say,travel,back,svg){
 const bar=document.createElement('div')
 bar.className='lineTools';bar.hidden=true;bar.setAttribute('role','group');bar.ariaLabel='Transit tools'
 bar.innerHTML='<div><button data-id="streets">‹ Tools</button><button data-id="bus">Bus</button><button data-id="train">Train</button><button data-id="ride">Ride</button><select aria-label="Edit line"><option value="">Lines</option></select></div>'+
 '<div><button data-id="stop">Stop</button><button data-id="bend">Bend</button><button data-id="pop">Back</button><button data-id="reset">Clear</button><button data-id="openLine">Open line</button></div>'
 panel.querySelector('.cityTools').before(bar)
 const [row,actions]=bar.children,[leave,bus,train,ride,choose]=row.children
 const [stop,bend,pop,reset,save]=actions.children
 for(const [button,key,title] of [[bus,'bus','Draw an elevated busway'],[train,'transit','Draw an elevated railway'],[ride,'ride','Ride to a destination stop']]){
  button.insertAdjacentHTML('afterbegin',svg(key));button.title=title
 }
 leave.title='Return to construction tools'
 bend.title='Turn the line without adding a stop'
 pop.title='Undo the last point'
 choose.title='Edit a saved line'
 const west=document.body.dataset.sandbox==='western'
 if(west)bus.hidden=true
 let mode=west?'train':'bus',id='',points=[],halts=[],curve=false,confirm=false,waiting=false,rev=-1
 const city=()=>state().s.city
 function hint(){
  const {s}=state(),count=(s.boardings?.bus||0)+(s.boardings?.train||0)
  if(mode==='ride')return 'Tap a destination stop to ride with your squad'
  if(!points.length)return (mode==='train'?'Tap stations':'Tap stops')+' or drag · '+count+' boardings'
  if(curve)return 'Tap to bend without adding a stop'
  if(halts.length<2)return 'Place the next '+(mode==='train'?'station':'stop')+' at least 10 m away'
  return halts.length+' '+(mode==='train'?'stations':'stops')+' · Gold entrances link within 16 m'
 }
 function refresh(){
  const lines=city().lines||[]
  if(rev!==city().rev){
   rev=city().rev
   choose.replaceChildren(new Option('Lines '+lines.length,''))
   for(const l of lines)choose.add(new Option('Edit '+l.id,l.id))
   if(id&&!lines.some(l=>l.id===id))clear(west?'train':'bus')
  }
  choose.value=id
  choose.disabled=!lines.length
  for(const b of [bus,train,ride])b.setAttribute('aria-pressed',mode===b.dataset.id)
  actions.hidden=mode==='ride'
  stop.textContent=mode==='train'?'Station':'Stop'
  stop.title='Place a boarding point'
  reset.title=id?'Delete the selected line':'Discard this draft'
  save.title=id?'Save route changes':west?'Start running trains':'Start running trains or buses'
  bend.disabled=pop.disabled=!points.length
  stop.setAttribute('aria-pressed',!curve)
  bend.setAttribute('aria-pressed',curve)
  reset.disabled=!points.length&&!id
  reset.textContent=id?confirm?'Sure?':'Delete':'Clear'
  save.textContent=id?'Update':'Open line'
  save.disabled=waiting||halts.length<2||halts.at(-1)!==points.length-1
  say(hint())
 }
 function clear(kind){
  mode=west&&kind==='bus'?'train':kind;id='';points=[];halts=[];confirm=curve=false
 }
 function load(kind){
  clear(kind);refresh()
 }
 leave.onclick=back
 for(const b of [bus,train,ride])b.onclick=()=>{
  if(mode===b.dataset.id&&!id)return
  if(b===ride&&!city().lines?.length)return say('Open a line first.')
  load(b.dataset.id)
 }
 choose.onchange=()=>{
  const l=city().lines?.find(o=>o.id===choose.value)
  if(!l)return load(mode)
  clear(l.kind);id=l.id;points=l.points.slice();halts=l.halts.slice();refresh()
  say('Tap to extend · Back removes the last point')
 }
 stop.onclick=bend.onclick=e=>{curve=e.currentTarget===bend;confirm=false;refresh()}
 pop.onclick=()=>{
  points.pop();if(halts.at(-1)===points.length)halts.pop()
  curve=confirm=false;refresh()
 }
 reset.onclick=()=>{
  if(!id)return load(mode)
  if(!confirm){confirm=true;refresh();return say('Tap Sure? to close '+id)}
  waiting=true;submit({tool:'removeLine',id})
 }
 save.onclick=()=>{
  waiting=true;save.disabled=true
  submit({tool:'line',kind:mode,points,halts,id})
 }
 function add(q,asBend){
  if(points.length>=48)return say('Limit of 48 points',true)
  if(Math.abs(q[0])>124||Math.abs(q[1])>112)return say('Leave 8 m inside the map edge',true)
  if(points.length&&gap(q,points.at(-1))<2)return say('Leave 2 m between points',true)
  if(!asBend){
   if(halts.length>=12)return say('Limit of 12 stops',true)
   if(halts.some(i=>gap(q,points[i])<10))return say('Leave 10 m between stops',true)
   halts.push(points.length)
  }
  points.push(q);confirm=curve=false;refresh()
 }
 function touch(a,b,scale){
  if(mode==='ride'){
   const {all}=timetable(city()),{p}=state()
   const d=o=>Math.min(gap([o.x,o.z],b),gap([o.gate.x,o.gate.z],b))
   const dest=all.slice().sort((a,b)=>d(a)-d(b))[0]
   if(!dest||d(dest)*scale>Math.max(23,scale*2))return say('Tap a numbered stop')
   if(!planRide(city(),p,dest.gate,dest.id))return say('No ride from here. Try a connected stop farther away.',true)
   return travel(dest.id)
  }
  if(!points.length&&gap(a,b)>=10)add(a,false)
  add(b,curve)
 }
 function paint(ctx,screen,label,scale,active){
  const {s}=state(),table=timetable(city())
  const paths=city().lines||[]
  if(!paths.length&&!active)return
  ctx.save();ctx.lineJoin=ctx.lineCap='round'
  function route(path,tint,draft=false){
   ctx.beginPath()
   for(const q of path)ctx.lineTo(...screen(q))
   ctx.lineWidth=active?8:4;ctx.strokeStyle='#f7fff9';ctx.stroke()
   ctx.lineWidth=active?5:2;ctx.strokeStyle=tint
   if(draft)ctx.setLineDash([8,6])
   ctx.stroke();ctx.setLineDash([])
  }
  function dot(q,r,tint){
   ctx.beginPath();ctx.arc(...screen(q),r,0,Math.PI*2)
   ctx.fillStyle=tint;ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle='white';ctx.stroke()
  }
  const marks=[]
  for(const o of [...paths,...(active&&points.length&&mode!=='ride'?[{kind:mode,points,halts}]:[])]){
   if(active&&id&&o.id===id)continue
   const tint=colorOf(o.kind)
   route(o.points,tint,!o.id)
   if(!o.id)for(const q of o.points)dot(q,3,tint)
   for(const [n,i] of o.halts.entries()){
    const q=o.points[i]
    if(!active){dot(q,3,tint);continue}
    const [x,z]=q,[u,v]=o.points[i+1]||o.points[i-1]||[x+1,z]
    const f=(o.points[i+1]||i===0?1:-1)*5.3/(gap(q,[u,v])||1)
    const gate=[x-(v-z)*f,z+(u-x)*f]
    marks.push({q,gate,tint,code:o.id?o.id+'·'+(n+1):String(n+1),id:o.id})
   }
  }
  if(active){
   ctx.strokeStyle='#152c45';ctx.lineWidth=2
   for(const [i,m] of marks.entries()){
    ctx.beginPath();ctx.moveTo(...screen(m.q));ctx.lineTo(...screen(m.gate));ctx.stroke()
    ctx.setLineDash([2,5])
    for(const b of marks.slice(0,i))if(b.id!==m.id&&gap(m.gate,b.gate)<=16){
     ctx.beginPath();ctx.moveTo(...screen(m.gate));ctx.lineTo(...screen(b.gate));ctx.stroke()
    }
    ctx.setLineDash([])
   }
  }
  for(const l of Object.values(table.lines))for(let u=0;u<l.units;u++){
   const v=vehicle(l,u,s.streetTick||0,s.players?.[0]?.serviceOffsets)
   ctx.save();ctx.translate(...screen([v.x,v.z]));ctx.rotate(v.angle)
   ctx.fillStyle='#112536';ctx.fillRect(-7,-4,14,8)
   ctx.fillStyle='#ffe079';ctx.fillRect(-6,-3,10,6)
   ctx.restore()
  }
  for(const {q,gate,tint,code} of marks){
   const [x,y]=screen(q)
   dot(gate,4,'#ffb532');dot(q,6,tint)
   label(code,x,y+(gate[1]>=q[1]?-21:21),tint)
  }
  ctx.restore()
 }
 return {touch,paint,hint,show(active){bar.hidden=!active;if(active)refresh()},
  ack(error){if(waiting){waiting=false;if(!error)clear(mode);refresh()}},
  update(){if(!bar.hidden&&rev!==city().rev)refresh()}}
}
