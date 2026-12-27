// Both maps draw in world coordinates. Air legs show the approved landing
// point. Ground travel uses the turns chosen by the simulation worker.
export function drawRoute(ctx,x,z,pin,flight,scale){
 const air=flight?.dest
 const goal=air&&flight.stage==='ride'?flight.leg?.end||air:air||pin
 if(!goal)return
 let length=0
 const add=(u,v)=>{
  length+=Math.hypot(x-u,z-v)
  ctx.lineTo(u,v);x=u;z=v
 }
 ctx.save()
 ctx.lineCap='round';ctx.lineJoin='round'
 ctx.beginPath();ctx.moveTo(x,z)
 if(!air)for(const [u,v] of pin.path||[])add(u,v)
 add(goal.x,goal.z)
 if(air)ctx.setLineDash([5/scale,4/scale])
 if(!air&&pin.blocked){ctx.restore();return {x:goal.x,z:goal.z,length:Math.round(length)}}
 ctx.lineWidth=5/scale;ctx.strokeStyle='#123154';ctx.stroke()
 ctx.lineWidth=2.7/scale;ctx.strokeStyle='#46eaff';ctx.stroke()
 ctx.restore()
 return {x:goal.x,z:goal.z,length:Math.round(length)}
}

export function navigationPanel(map,send){
 const box=document.createElement('section')
 box.id='gpsControls';box.hidden=true
 box.innerHTML='<header><strong></strong><button id="unpin">Clear</button></header>'+
  '<div><select aria-label="Choose guide"><option>Pip</option><option>Bolt</option></select>'+
  '<button id="roadRide">Drive here</button><button id="skyRide">Fly here</button></div>'+
  '<section><span>Tap again to move the pin</span><button id="travelPin">Fast travel</button></section>'
 map.querySelector('canvas').after(box)
 const [clear,drive,fly,travel]=box.querySelectorAll('button')
 const name=box.querySelector('select'),title=box.querySelector('strong')
 const go=verb=>{
  send({type:'order',text:name.value+', '+verb+' me to my waypoint'})
  map.close()
 }
 drive.onclick=()=>go('Drive')
 fly.onclick=()=>go('Fly')
 clear.onclick=()=>send({type:'lab',op:'clearWaypoint'})
 travel.onclick=()=>{send({type:'lab',op:'travelPin'});map.close()}
 return (pin,route,riding)=>{
  box.hidden=!pin||!!map.airTrip
  if(box.hidden)return
  const text=pin.label+' · '+route.length+' m'
  if(title.textContent!==text)title.textContent=text
  const reset=riding&&riding!=='manual'?'Cancel ride':'Clear'
  if(clear.textContent!==reset)clear.textContent=reset
  box.querySelector('div').hidden=!!riding
  travel.hidden=!!riding
  const hint=pin.blocked?'No clear ground route. Try flying.':riding==='manual'?'Follow the blue route.':riding?'Tap the map to reroute your driver.':'Tap again to move the pin'
  const note=box.querySelector('span')
  if(note.textContent!==hint)note.textContent=hint
  if(riding&&riding!=='manual'&&name.value!==riding)name.value=riding
 }
}
