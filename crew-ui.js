const paths={
 train:'M4 16V5Q4 2 12 2T20 5V16H4M4 10H20M12 3V10M8 13H9M15 13H16M8 16L4 22M16 16L20 22M6 20H18',
 assault:'M12 2 3 6v6c0 4 4 8 9 10 5-2 9-6 9-10V6Z M8 13l4-4 4 4',
 medic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
 support:'M3 7h18v13H3z M3 11h18 M8 7V4h8v3 M10 11v3h4v-3',
 engineer:'M21 5a6 6 0 0 1-7 8L6 21l-3-3 8-8a6 6 0 0 1 8-7l-4 4 2 2Z',
 foot:'M15 3a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 13l2-4 6-2 4 5 4 1 M13 8l-3 6 6 3 1 5M10 14l-2 5-5 2',
 driver:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M3 11h18M12 11v10M8 11l4 4 4-4',
 gunner:'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0 M1 12h6m10 0h6M12 1v6m0 10v6m-1-11h2',
 seat:'M3 8h17l-4-4M21 16H4l4 4',
 reload:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
 board:'M13 3h8v18h-8M2 12h14l-5 5m5-5-5-5',
 exit:'M11 3H3v18h8M8 12h14l-5 5m5-5-5-5',
 down:'M12 3v14m-6-6 6 6 6-6M4 21h16',
 lock:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m5-3a3 3 0 1 1 6 0 3 3 0 1 1-6 0'
}
export const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
export function iconButton(el,key,label){
 if(el.dataset.symbol===key&&el.title===label)return
 el.dataset.symbol=key;el.title=label;el.setAttribute('aria-label',label)
 el.innerHTML=glyph(key)+'<span>'+label+'</span>'
}
export function loadout(m,dialog){
 const b=m.battle,manifest=dialog.querySelector('.manifest')
 const gear=manifest.querySelector('.picks')
 gear.id='supplies'
 for(const el of gear.children){
  el.title=el.lastChild.textContent
  el.setAttribute('aria-label',el.textContent)
 }
 const choice=manifest.querySelector('.instructions')
 choice.innerHTML='<b></b>'
 const top=manifest.querySelector('small')
 top.textContent='Hold two flags to drain Red tickets'
 const row=manifest.querySelector('ol')
 row.outerHTML='<div id="roles" class="picks">'+b.arms.slice(0,4).map((a,i)=>'<button title="'+a.perk+'">'+glyph(a.role.toLowerCase())+'<strong>'+a.role+'</strong></button>').join('')+'</div><p id="perk"></p><div id="transport">'+
 b.fleet.filter(v=>!v.red).map((v,i)=>'<button data-unit="'+i+'"><img alt="" src="'+b.photos[i]+'"><span>'+v.name+'</span></button>').join('')+'</div>'+
 '<div id="stations"><button id="foot">'+glyph('foot')+'On foot</button><button id="driver">'+glyph('driver')+'<span>Drive</span></button><button id="gunner">'+glyph('gunner')+'Gunner</button></div>'
 const $=id=>dialog.querySelector('#'+id)
 const roles=[...$('roles').children],vehicles=[...$('transport').children]
 if(b.train){
  const train=document.createElement('button')
  train.id='railDeploy';train.innerHTML=glyph('train')+' Payroll express'
  train.style.cssText='grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:8px'
  train.querySelector('svg').style.width='24px'
  train.onclick=()=>vehicle(-2)
  $('transport').append(train)
 }
 function select(i){
  b.select(i)
  roles.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  $('perk').textContent=m.arm.name+' · '+m.arm.mode+' · '+m.arm.perk
 }
 function vehicle(i,gun=false){
  const horse=b.fleet[i]?.mount==='Horse'
  if(b.train)$('railDeploy').setAttribute('aria-pressed',String(i===-2))
  $('gunner').disabled=horse||i===-2
  if(horse)gun=false
  m.vehicle=i;m.gunner=gun
  vehicles.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  ;[...$('stations').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i!==-2&&j===(i<0?0:gun?2:1))))
  $('driver').querySelector('span').textContent=horse?'Ride':i===2?'Pilot':'Drive'
  choice.querySelector('b').textContent=i===-2?'Hold gold 4s in motion · Z at throttle · V exit':i<0?'':horse?'WASD ride · Space stop · V dismount':gun?'NPC at controls · Fire to shoot':i===2?'Space ↑   X ↓   Z seat':'WASD drive · Space brake · Z seat'
  m.sendVehicle?.()
 }
 $('foot').onclick=()=>vehicle(-1)
 $('driver').onclick=()=>vehicle(m.vehicle<0?0:m.vehicle)
 $('gunner').onclick=()=>vehicle(m.vehicle<0?0:m.vehicle,true)
 roles.forEach((el,i)=>el.onclick=()=>select(i))
 vehicles.forEach((el,i)=>el.onclick=()=>vehicle(i,m.gunner))
 select(0);vehicle(-1)
}
