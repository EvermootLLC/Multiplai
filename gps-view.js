import {maxStops,stopCount,progress} from './itinerary.js?v=stops1'

// The active leg uses the worker's current path or approved landing zone.
// Preview the rest from the last pin, without replanning in the renderer.
export function drawRoute(ctx,x,z,pin,flight,scale,full=false){
 const air=flight?.dest
 const goal=air&&['ride','stop'].includes(flight.stage)?flight.leg?.end||air:air||pin
 if(!goal)return
 const count=flight&&!air?.gps?1:stopCount(pin),multi=count>1,index=(pin?.done||0)+1
 const next=multi?pin.next||[]:[]
 let total=0
 const add=(u,v)=>{
  total+=Math.hypot(x-u,z-v)
  ctx.lineTo(u,v);x=u;z=v
 }
 function leg(end,active){
  ctx.beginPath();ctx.moveTo(x,z)
  if(!air)for(const [u,v] of end.path||[])add(u,v)
  add(end.x,end.z)
  if(active&&!air&&pin.blocked)return
  ctx.setLineDash(air||!active?[6/scale,4/scale]:[])
  ctx.lineWidth=(active?5:4.6)/scale;ctx.strokeStyle='#123154';ctx.stroke()
  ctx.lineWidth=(active?2.7:2.3)/scale;ctx.strokeStyle=active?'#46eaff':'#abffda';ctx.stroke()
 }
 function badge(point,n,active=false){
  const unit=(full?2:1)/scale
  ctx.setLineDash([]);ctx.lineWidth=1.6*unit
  ctx.beginPath();ctx.arc(point.x,point.z,8*unit,0,Math.PI*2)
  ctx.fillStyle=active?'#ffcf52':'#123154';ctx.fill()
  ctx.strokeStyle=active?'#123154':'#abffda';ctx.stroke()
  ctx.fillStyle=active?'#123154':'#fff'
  ctx.font='bold '+11*unit+'px system-ui'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(n,point.x,point.z)
 }
 ctx.save()
 ctx.lineCap='round';ctx.lineJoin='round'
 const startX=x,startZ=z
 x=goal.x;z=goal.z
 for(const stop of next)leg(stop,false)
 const remaining=total
 x=startX;z=startZ;leg(goal,true)
 for(let i=next.length-1;i>=0;i--)badge(next[i],index+i+1)
 if(multi&&full)badge(goal,index,true)
 ctx.restore()
 return {x:goal.x,z:goal.z,length:Math.round(total-remaining),total:Math.round(total),multi,index,count}
}

export function navigationPanel(map,send){
 const box=document.createElement('section')
 box.id='gpsControls';box.hidden=true
 box.innerHTML='<header><strong></strong><button id="unpin">Clear</button></header>'+
  '<div><select aria-label="Choose guide"><option>Pip</option><option>Bolt</option></select>'+
  '<button id="roadRide">Drive here</button><button id="skyRide">Fly here</button></div>'+
  '<section><span role="status"></span><button id="travelPin">Fast travel</button></section>'+
  '<output id="gpsError" hidden></output>'+
  '<ol id="gpsStops" aria-label="Route stops"></ol>'
 map.querySelector('canvas').after(box)
 const [clear,drive,fly,travel]=box.querySelectorAll('button')
 const name=box.querySelector('select'),title=box.querySelector('strong')
 const list=box.querySelector('ol'),note=box.querySelector('span')
 const error=box.querySelector('output')
 let pin,locked,signature,moving=null,lastSize=0
 const edit=(op,fields)=>send({type:'lab',op,done:pin?.done||0,...fields})
 const go=verb=>{
  send({type:'order',text:name.value+', '+verb+(stopCount(pin)>1?' the route':' me to my waypoint')})
  map.close()
 }
 drive.onclick=()=>go('Drive')
 fly.onclick=()=>go('Fly')
 clear.onclick=()=>edit('clearWaypoint')
 travel.onclick=()=>{edit('travelPin');map.close()}
 map.addEventListener('close',()=>{moving=null;signature=null})
 function pick(x,z){
  error.hidden=true
  if(map.airTrip&&(!map.airTrip.dest?.gps||stopCount(pin)<=1))return false
  if(moving!=null){
   edit('moveStop',{index:moving,x,z});moving=null
  }else if(locked&&stopCount(pin)===1)edit('waypoint',{x,z})
  else edit('addStop',{x,z})
  return true
 }
 function draw(current,route,riding){
  pin=current
  const flight=!!map.airTrip
  locked=flight||!!riding&&riding!=='manual'
  box.hidden=!pin||flight&&!route?.multi
  if(box.hidden){signature=null;moving=null;return}
  const {multi,count,index}=route
  const text=(multi?(locked||index>1?progress(pin):count+' stops'):pin.label)+' · '+route.total+' m'
  if(title.textContent!==text)title.textContent=text
  const stops=[pin,...(pin.next||[])]
  const key=JSON.stringify([index,locked,riding,flight,pin.blocked,stops.map(q=>[q.x,q.z,q.label])])
  if(signature!==key){
   signature=key;moving=null;error.hidden=true
   clear.hidden=flight
   clear.textContent=locked?'Cancel ride':'Clear'
   box.querySelector('div').hidden=!!riding||flight
   travel.hidden=!!riding||multi
   drive.textContent=multi?'Drive route':'Drive here'
   fly.textContent=multi?'Fly route':'Fly here'
   if(riding&&riding!=='manual')name.value=riding
   const scroll=list.scrollTop
   list.replaceChildren()
   list.hidden=locked&&!multi
   stops.forEach((q,i)=>{
    const n=index+i,row=document.createElement('li')
    const fixed=locked&&!i
    function button(text,label,action,disabled=false){
     const b=document.createElement('button')
     b.textContent=text;b.disabled=disabled
     b.ariaLabel=b.title=label;b.onclick=action
     row.append(b)
     return b
    }
    const label=q.label==='Map waypoint'?'Map · '+Math.round(q.x)+', '+Math.round(q.z):q.label
    const move=button(label,(fixed?'Current stop ':'Move stop ')+n+' · '+label,()=>{
     moving=moving===i?null:i
     for(const item of list.children)item.firstChild.setAttribute('aria-pressed',item===row&&moving!=null)
    },fixed)
    move.dataset.number=n
    if(!fixed)move.setAttribute('aria-pressed','false')
    if(multi){
     button('↑','Move stop '+n+' earlier',()=>edit('sortStop',{index:i,by:-1}),i<=(locked?1:0))
     button('↓','Move stop '+n+' later',()=>edit('sortStop',{index:i,by:1}),fixed||i===stops.length-1)
    }
    button('×','Remove stop '+n,()=>edit('removeStop',{index:i}),fixed)
    list.append(row)
   })
   list.scrollTop=stops.length>3&&stops.length>lastSize?list.scrollHeight:scroll
   lastSize=stops.length
  }
  const hint=moving!=null?'Tap the new location for stop '+(index+moving)+'.':locked&&!multi?'Tap the map to reroute your driver.':
   !flight&&pin.blocked?'No clear ground route. Try flying.':
   (count>=maxStops?maxStops+' stops max.':'Tap map to add a stop.')+
   (locked&&stops.length===1?'':' Tap a name to move it.')
  if(note.textContent!==hint)note.textContent=hint
 }
 return {draw,pick}
}
