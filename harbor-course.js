import {width,depth,parcels} from './land.js?v=land1'
import {marketPanel} from './market-panel.js?v=land1'
import {plots,address} from './plots.js?v=land1'
import * as T from './three.module.min.js'

// Generated from the server's layout. Geometry batches share the gameplay collision footprints.
import {ramp} from './chassis.js?v=land1'
export function jump(scene,b){
 const {x,z,run:r,width:w,height:h}=ramp
 const deck=new T.BufferGeometry()
 deck.setAttribute('position',new T.Float32BufferAttribute([
  -r,0,-w,r,0,-w,r,0,w,-r,0,w,0,h,1.25-w,0,h,w-1.25
 ],3))
 deck.setIndex([0,4,1,1,4,5,1,5,2,2,5,3,3,5,4,3,4,0])
 deck.computeVertexNormals()
 const mesh=new T.Mesh(deck,new T.MeshLambertMaterial({color:0xe98932,flatShading:true,side:T.DoubleSide}))
 mesh.position.set(x,.021,z);scene.add(mesh)
 for(const sign of [-1,1])for(let i=1;i<=3;i++){
  const d=i*1.5
  const bar=b(0xffefc7,x+sign*d,.04+h*(1-d/r),z,.23,.025,2.1)
  bar.rotation.z=-sign*Math.atan(h/r)
 }
}
export function harborCourse(plan,scene,box,batch,send,stopDriving){
 const fixed=new T.Group()
 scene.add(fixed)
 const b=(...args)=>box(fixed,...args)

 const cream=0xfff0ce,ink=0x253944,wood=0xaa6744,asphalt=0x485760
 function sign(text,x,y,z,w,h,color='#153845'){
  const c=document.createElement('canvas')
  c.width=768;c.height=144
  const ctx=c.getContext('2d')
  ctx.fillStyle=color;ctx.fillRect(0,0,768,144)
  ctx.font='900 76px system-ui';ctx.textAlign='center';ctx.fillStyle='#fffae7'
  ctx.fillText(text,384,100,700)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
  m.position.set(x,y,z);scene.add(m)
 }
 if(plan.lab){
  b(0x91bd82,0,-.51,0,width,1,depth)
  b(0xe3c591,10,-.003,-5,29,.006,13)
  for(const side of [-1,1])b(0xdda877,10+side*14.5,0,-5,.18,.01,13)
  // Keep the middle band free for the village, stations and test props.
  for(const {x,z,col,row} of parcels){
   b((col+row)%2?0xa3c987:0x99c586,x,-.009,z+13,40,.008,30)
   for(const side of [-1,1]){
    b(cream,x+side*19,-.003,z-.85,2,.006,.14)
    b(cream,x+side*20,-.003,z+.12,.14,.006,2)
   }
   if(!col){
    b(0xc8b786,0,-.006,z-6,width-2,.009,5)
    b(0xead49d,0,-.003,z-6,width-2,.004,4.45)
   }
  }
  for(let i=-2;i<=2;i++){
   const x=44*i
   for(const [z,d] of [[-78,82],[63,112]]){
    b(0xd7c491,x,-.004,z,5,.008,d)
    b(0xead49d,x,0,z,4.45,.003,d)
   }
  }
 }else{
 b(0xc49e77,0,-.51,0,88,1,80)
 b(0x95bc75,0,-.055,0,87,.1,79)
 b(0xe7cea4,0,-.023,0,26,.04,18)
 b(0xe6d3b3,10,-.021,-10,5,.04,8)
 for(const s of [-1,1]){
  b(0xdec9aa,0,-.04,s*15,80,.08,10)
  b(asphalt,0,-.032,s*15,80,.08,9.9)
  b(asphalt,s*36,-.031,0,8,.08,36)
  for(let j=-30;j<=30;j+=4)b(cream,j,.011,15*s,2,.009,.11)
  for(let j=-10;j<=10;j+=4)b(cream,36*s,.012,j,.11,.009,2)
  for(let j=-8;j<=8;j+=2)b(cream,10,.017,15*s+j*.36,3,.008,.29)
  for(let j=-6;j<=6;j+=4)b(cream,36*s+j*.43,.015,0,.86,.01,2.5)
 }
 for(const [k,x,z,w,d,h] of plan.blocks){
  if(k==='rail'){
   b(0x426070,x,.24,z,w,.5,d)
   for(let i=-36;i<=36;i+=4)b(cream,x+(w>1?i:0),.57,z+(d>1?i:0),.28,1.15,.28)
   b(wood,x,1.04,z,w,.14,d)
  }else if(k==='tree'){
   b(wood,x,1.35,z,.44,2.7,.44)
   b(0x32835d,x,3.3,z,2.8,2.65,2.6)
   b(0x63a958,x-.23,4.65,z,2,1.2,2)
   b(0x4d9554,x+.99,3.2,z+.3,1.6,2.1,1.75)
  }else if(k==='bench'){
   b(wood,x,.52,z,w,.17,d)
   for(const j of [-.72,.72])b(ink,x+j,.23,z,.15,.46,.63)
  }else if(k==='step'){
   b(0xc47e46,x,h/2,z,w,h,d)
   for(const j of [-.8,.8])b(0x67483c,x+j,h/2,z,.11,h+.02,d+.03)
  }else{
   const dir=z<0?1:-1,f=z+dir*d/2
   const wall=k==='cafe'?0xe6a245:k==='shop'?0x5ba59e:0xd18060
   b(wall,x,h/2,z,w,h,d)
   b(ink,x,h,z,w+.46,.38,d+.5)
   b(cream,x,h-.38,z,w+.15,.23,d+.2)
   for(const side of [-1,1])b(cream,x+side*(w/2-.23),h/2,f,.34,h,.28)
   for(let j=0;j<Math.floor(h/3);j++){
    const y=1.65+j*3
    for(const offset of [-3.6,-1.8,0,1.8,3.6]){
     b(cream,x+offset,y,f,1.55,2.22,.18)
     b(0x285468,x+offset,y,f+.12*dir,1.32,2,.12)
     b(0x6b9eab,x+offset,y+.59,f+.2*dir,1.3,.69,.04)
     b(cream,x+offset,y-1.08,f+.1*dir,1.72,.16,.42)
    }
   }
   b(ink,x,1.37,f+.23*dir,1.6,2.74,.2)
   b(0x80bdc3,x,1.68,f+.35*dir,1.3,1.78,.08)
   for(let i=-7;i<=7;i++)b(i%2?cream:k==='cafe'?0xce4f3d:0x22646b,x+i*.6,3.02,f+.58*dir,.6,.29,1.5)
   if(dir>0)sign(k==='cafe'?'SUNRISE CAFÉ':k==='shop'?'WORKSHOP':'QUAY HOUSE',x,3.76,f+.23,5.2,.95)
  }
 }
 // Distinct painted practice pads and a finish stripe across the north lane.
 const [px,pz]=plan.pad
 b(0x187e77,px,.003,pz,4,.011,4)
 for(const dx of [-1.85,1.85])b(cream,px+dx,.014,pz,.08,.01,4)
 for(let i=0;i<10;i++)for(let j=0;j<2;j++)
  b((i+j)%2?cream:ink,plan.finish[0]+j*.7,.02,plan.finish[1]+(i-4.5)*.7,.7,.009,.7)
 for(const x of [23.8,28.2,33])b(cream,x,.011,-8.7,.12,.02,5.4)
 for(const x of [-24.8,-21.2])b(cream,x,.011,22.5,.12,.02,5)
 jump(scene,b)
 }
 batch(fixed)
 const target=new T.Mesh(new T.RingGeometry(1.17,1.34,48),new T.MeshBasicMaterial({color:0xffdf66}))
 target.rotation.x=-Math.PI/2;scene.add(target)
 return lesson(plan,target,send,stopDriving)
}

function lesson(plan,target,send,stopDriving){
 const stages=[
  ['Ask a guide to follow','Tap Pip or Bolt, or press Q nearby.'],
  ['Walk to the teal square','Use the stick or WASD. Drag to look.'],
  ['Pick up the crate','Stand beside the striped crate. Tap Pick up or press E.'],
  ['Set it down','Tap Drop or press E again.'],
  ['Take the wheel','Find Comet on North Street. Tap Drive or press E.'],
  ['Cross the finish stripe','Push forward or hold W. Follow North Street west.'],
  ['Free play','Try the CLIMB steps west of the square or the orange vehicle jump on South Street.']
 ]
 if(plan.lab)stages[6]=['Command sandbox',matchMedia('(pointer:coarse)').matches?'Tap Stations or Commands':'L · Stations   /   C · Commands   /   O · Map']
 const style=document.createElement('style')
 style.textContent=`
 #quayTip,#quayMap{font:14px system-ui;color:#f4faf9;background:#102b39f2;border:1px solid #ffffff26;border-radius:14px;box-shadow:0 6px 18px #14233324;text-align:left}
 #quayTip{position:fixed;z-index:9;top:74px;left:14px;padding:12px 16px;max-width:min(295px,76vw);cursor:pointer;display:grid;gap:4px}
 #quayTip small,#quayMap small{color:#81efce;font-size:11px;letter-spacing:1.4px;font-weight:800}
 #quayTip strong{font-size:17px}#quayTip span{color:#d0e1eb;font-size:13px}
 #quayMap{width:min(430px,90vw);padding:18px;max-height:85vh;overflow:auto}
 #quayMap::backdrop{background:#09253570}#quayMap h2{margin:5px 0 10px}
 #quayMap canvas{display:block;position:static;z-index:auto;height:auto;width:100%;border-radius:9px}
 #market{margin:6px 0 10px;background:#071f2c;border-radius:10px;padding:10px 12px;color:#dbeae9;font-size:12px;font-variant-numeric:tabular-nums}
 #market summary{color:#82efd3;cursor:pointer;font-size:15px;font-weight:700;padding:4px 0}
 #market[open]~:not(footer),#quayMap:has(#market[open]) h2{display:none}
 #quayMap:has(#market[open]) footer{position:sticky;bottom:0;background:#102b39;padding:5px 0}
 #market header,#market section{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:5px}
 #market header{margin-top:9px;color:#b6cdd6}
 #market header b{display:block;font-size:22px;color:white}
 #market section{border-top:1px solid #ffffff19;padding:4px 0}
 #market section :last-child{text-align:right}
 #market p{color:#b6cdd6;margin:6px 0}
 #market h3{color:#ffcf7d;font-size:13px;margin:12px 0 5px}
 #residents{margin:10px 0;padding:10px;border-radius:10px;background:#071f2c;font-size:12px}
 #residents strong{color:#81efce;font-size:14px}
 #residents p{margin:4px 0 8px;color:#b6cdd6}
 #residents section{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;padding:5px 0;border-top:1px solid #ffffff20}
 #residents b{color:#ffcf7d;font-weight:600}
 #residents em{display:block;font-style:normal;color:#b6cdd6;font-size:11px}
 #quayMap button{background:#8decce;color:#153543;border:none;border-radius:9px;padding:10px 16px;font-weight:700;cursor:pointer}
 #quayMap footer{display:flex;justify-content:space-between}
 #quayMap li{padding:2px}#quayMap li.now{color:#8debd1;font-weight:bold}
 @media(max-width:580px){#quayTip{top:66px;left:10px;padding:8px 12px}}
 `
 const tip=document.createElement('button'),map=document.createElement('dialog')
 tip.id='quayTip';map.id='quayMap'
 tip.innerHTML='<small></small><strong></strong><span></span>'
 map.innerHTML='<small>LITTLE QUAY &nbsp; / &nbsp; 88 × 80 M</small><h2>Village map</h2><canvas width="704" height="640"></canvas><div id="residents" hidden></div><div style="margin-top:8px;font-size:12px"><span style="color:#ffce55">▲ NPC traffic</span> &nbsp; <span style="color:#ff8774">▲ Spin or rollover</span> &nbsp; <span style="color:#b9fff1">● Walkers</span> &nbsp; <span style="color:#ffae49">● Residents</span></div><ol>'+stages.slice(0,6).map(s=>'<li>'+s[0]+'</li>').join('')+'</ol><footer><button>Reset steps</button><button>Back to game</button></footer>'
 if(plan.lab){
  map.querySelector('small').textContent='LITTLE QUAY   /   '+width+' × '+depth+' M'
  map.querySelector('h2').textContent='Building grounds'
  const canvas=map.querySelector('canvas')
  const hint=document.createElement('p')
  hint.textContent='Tap a built lot to visit its door, or open ground to travel on foot.'
  canvas.before(hint);canvas.style.cursor='crosshair'
  canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect()
   const x=((e.clientX-rect.left)/rect.width-.5)*width,z=((e.clientY-rect.top)/rect.height-.5)*depth
   const lot=parcels.find(q=>Math.abs(q.x-x)<21&&Math.abs(q.z+11-z)<19)
   const built=lot&&work?.estates?.some(b=>b.plot===lot.lot+6)
   send(built?{type:'lab',op:'visitSite',lot:lot.lot}:{type:'lab',op:'travel',x,z})
   map.close()
  }
  const home=document.createElement('button')
  home.textContent='Return to plaza';home.onclick=()=>{send({type:'lab',op:'travel',x:10,z:1});map.close()}
  hint.append(' ',home)
 }
 document.head.append(style);document.body.append(tip,map)
 const market=marketPanel(map)
 const panel=map.querySelector('#residents')
 let work,rosterKey
 function village(){
  const buildings=[...(work?.buildings||[]),...(work?.estates||[])].filter(b=>b.style)
  panel.hidden=!buildings.length
  map.querySelector('ol').hidden=plan.lab||buildings.length>0&&stage===6
  if(panel.hidden){rosterKey=null;return}
  const list=people.filter(p=>p.resident)
  const homes=buildings.filter(b=>b.kind==='house').length
  const jobs=buildings.filter(b=>b.kind==='workshop').length
  const residents=list.filter(p=>p.resident.moved&&p.resident.home!==8).length
  const hired=list.filter(p=>p.resident.shop!=null).length
  const shifts=work.life?.shifts||0,nails=work.life?.nails||0
  const key=[homes,jobs,shifts,nails,residents,hired,...list.map(p=>[p.id,p.resident.home,p.resident.shop,p.resident.phase])].join()
  if(key!==rosterKey){
   rosterKey=key
   panel.innerHTML='<strong>'+residents+'/'+(2*homes)+' residents · '+hired+'/'+(2*jobs)+' jobs filled</strong>'+
    '<p>'+shifts+(shifts===1?' shift':' shifts')+' finished · '+nails+(nails===1?' nail':' nails')+' added to shared stock</p>'+
    '<section><b>Walker</b><b>Home</b><b>Workshop</b></section>'+
    list.map(p=>{
     const {home,shop,phase}=p.resident
     const label=(n,k)=>n==null?'Seeking job':n===8?'Commuter':k+(n+1)+' '+address(n)
     return '<section><span>Walker '+(p.id+1)+'<em>'+phase+'</em></span><span>'+label(home,'H')+'</span><span>'+label(shop,'W')+'</span></section>'
    }).join('')
  }
  ctx.save()
  ctx.font='bold 2.15px system-ui';ctx.textAlign='center'
  for(const b of buildings){
   if(b.estate)continue
   const [x,z]=plots[b.plot]
   ctx.fillStyle=b.kind==='house'?'#174e5b':'#a54121'
   ctx.fillRect(x-2.5,z-2,5,4)
   ctx.fillStyle='#fff';ctx.fillText((b.kind==='house'?'H':'W')+(b.plot+1),x,z+.77)
  }
  ctx.restore()
 }
 let player=plan.spawn,point,stage=0,last='',cars=[],people=[]
 const ctx=map.querySelector('canvas').getContext('2d')
 function draw(){
  if(market.box.open){market.update(work,people);return}
  const scale=plan.lab?704/width:8
  ctx.setTransform(scale,0,0,scale,352,320)
  const rect=(x,z,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x-w/2,z-h/2,w,h)}
  rect(0,0,plan.lab?width:88,plan.lab?depth:80,'#9cbc89')
  if(plan.lab)for(let i=-2;i<=2;i++)for(const [z,d] of [[-78,82],[63,112]])rect(i*44,z,5,d,'#ead49d')
  if(plan.lab)for(const q of parcels){
   rect(q.x,q.z+13,40,30,'#afd29e')
   rect(q.x,q.z-6,44,5,'#ead49d')
  }
  if(!plan.lab)for(const s of [-1,1]){rect(0,15*s,80,10,'#526472');rect(36*s,0,8,36,'#526472')}
  ctx.save()
  ctx.lineCap='round'
  for(const [lines,preview] of [[plan.roads||[],false],[plan.previews||[],true]]){
   ctx.setLineDash(preview?[.7,.65]:[])
   ctx.strokeStyle=preview?'#ffec89':'#6e5b4c'
   ctx.lineWidth=preview?.48:1.8
   for(const entry of lines){
    const [x,z,u,v]=preview?entry:entry.line
    ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(u,v);ctx.stroke()
   }
  }
  ctx.restore()
  for(const [k,x,z,w,d] of plan.blocks)rect(x,z,w,d,k==='tree'?'#2d7a58':k==='step'?'#9b6936':'#fff1d4')
  if(plan.lab&&plan.training)rect(ramp.x,ramp.z,2*ramp.run,2*ramp.width,"#ffa546")
  if(!plan.lab){
  rect(ramp.x,ramp.z,2*ramp.run,2*ramp.width,'#ffa546')
  rect(...plan.pad,4,4,'#117e75')
  rect(...plan.finish,2,7,'white')
  ctx.font='bold 2.6px system-ui';ctx.textAlign='center';ctx.fillStyle='#132f39'
  for(const [x,z,t] of [[0,-34,'NORTH STREET'],[25,0,'CARS'],[0,16,'JUMP'],[-5,-4,'CLIMB'],[10,7,'START'],[-10,-20,'FINISH']])ctx.fillText(t,x,z)
  }
  if(plan.lab)for(let i=0;i<6;i++)rect(10+(i-2)*4.6,-9,3.8,2.3,"#184654")
  village()
  if(plan.lab){
   ctx.save();ctx.textAlign='center'
   for(const {x,z,lot,code} of parcels){
    const b=work?.estates?.find(o=>o.plot===lot+6)
    ctx.fillStyle=b?'#123545':'#446b52'
    if(b)ctx.fillRect(x-19,z+4,38,17)
    ctx.fillStyle=b?'#fff1c2':'#446b52'
    ctx.font='bold 6px system-ui';ctx.fillText(code,x,z+12)
    if(b){ctx.font='bold 5px system-ui';ctx.fillText(b.estate,x,z+18,36)}
   }
   ctx.fillStyle='#143744';ctx.font='bold 5px system-ui';ctx.fillText('CENTRAL PLAZA',10,-16)
   ctx.restore()
  }
  for(const person of people){
   if(person.ride>=0||person.resident?.phase==="home")continue
   ctx.beginPath();ctx.arc(person.x,person.z,.72,0,Math.PI*2)
   ctx.fillStyle=person.fall?'#ff8774':person.leader!=null?'#ffe177':person.resident?'#ffae49':'#b9fff1';ctx.fill()
   ctx.lineWidth=.27;ctx.strokeStyle='#142333';ctx.stroke()
  }
  for(const v of cars){
   if(v.escort){ctx.beginPath();ctx.arc(...v.pos,2.45,0,Math.PI*2);ctx.fillStyle="#64ffdf";ctx.fill()}
   if(v.traffic==null){rect(v.pos[0],v.pos[1],2.6,1.9,'#163745');continue}
   ctx.save();ctx.translate(...v.pos);ctx.rotate(v.a)
   ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo(1.35,1.4);ctx.lineTo(0,.84);ctx.lineTo(-1.35,1.4);ctx.closePath()
   ctx.fillStyle=v.crashed?'#ff6551':'#ffce55';ctx.fill()
   ctx.strokeStyle='#142333';ctx.lineWidth=.23;ctx.stroke();ctx.restore()
  }
  for(const [q,c] of [[point,'#ffdb60'],[player,'#1780da']])if(q){
   ctx.beginPath();ctx.arc(...q,plan.lab?3:1.65,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=.37;ctx.stroke()
  }
  map.querySelectorAll('li').forEach((li,i)=>{li.className=i===stage?'now':'';li.textContent=(i<stage?'✓ ':'')+stages[i][0]})
 }
 function show(economy=false){market.box.open=economy===true;stopDriving();document.exitPointerLock?.();draw();map.showModal();map.scrollTop=0}
 if(plan.lab)map.querySelector('footer button').hidden=true
 tip.onclick=show
 map.querySelector('footer button:last-child').autofocus=true
 map.querySelector('footer button').onclick=()=>{send('courseReset');map.close()}
 map.querySelector('footer button:last-child').onclick=()=>map.close()
 document.addEventListener('keydown',e=>{
  if(e.code!=='KeyO'||e.repeat||e.target.matches('input,textarea,select')||document.querySelector('dialog[open]:not(#quayMap)'))return
  e.preventDefault();e.stopImmediatePropagation();map.open?map.close():show()
 },true)
 return {show,update(s,p){
  work=s.work
  stage=s.course??0;player=p.pos;cars=s.vehicles||[];people=s.people||[]
  const prop=s.props?.[0],car=s.vehicles?.find(c=>c.id==='Comet'&&c.driver==null)||s.vehicles?.find(c=>c.driver==null)
  point=s.marker||[null,plan.pad,prop?[prop[2],prop[4]]:plan.crate,null,car?.pos||[26,-15],plan.finish,null][stage]
  target.visible=!!point
  if(point)target.position.set(point[0],.046,point[1])
  const d=point?Math.round(Math.hypot(point[0]-player[0],point[1]-player[1])):0
  const count=people.filter(o=>o.resident?.moved).length
  const key=stage+'-'+d+'-'+(s.place||'')+'-'+count
  if(last!==key){
   last=key
   tip.children[0].textContent='LITTLE QUAY   /   '+(plan.lab?'LAB':stage<6?(stage+1)+' OF 6':'DONE')+(matchMedia('(pointer:coarse)').matches?'   ·   MAP':'   ·   MAP [O]')+(count?' · '+count+' residents':'')
   tip.children[1].textContent=(s.place||(plan.lab?'Little Quay':stages[stage][0]))+(point?' · '+d+' m':'')
   tip.children[2].textContent=s.place?'Say “Clear marker” to resume the course.':stages[stage][1]
  }
  if(map.open)draw()
 }}
}
