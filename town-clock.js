import {parcel} from './land.js?v=squadflight1'

const stamp=m=>[Math.floor(m/60)%24,Math.floor(m)%60].map(v=>String(v).padStart(2,'0')).join(':')
export function almanac(scene,sun,send,stop){
 const hemi=scene.children.find(o=>o.isHemisphereLight)
 const base=hemi.intensity,fog=scene.fog.color.clone(),blue=fog.clone().setHex(0x142746)
 const light=sun.color.clone(),moon=light.clone().setHex(0x85acff),amber=light.clone().setHex(0xff8945)
 const clock=document.createElement('button'),panel=document.createElement('dialog')
 clock.id='townTime';clock.ariaLabel='Town clock and schedules'
 panel.id='timetable'
 panel.innerHTML='<header><strong></strong><button>Close</button></header>'+
 '<p>Town speed · A full day takes six minutes at 1×.</p><section><button>1×</button><button>2×</button><button title="Available from 20:00 until 06:00">Skip night</button></section>'+
 '<h3>Resident schedules</h3><article></article><footer><p>Place four furnished homes on B6–E6, a bakery on E5 and a general store on B5. Four residents will commute, work and shop daily.</p><button>Start neighborhood</button> <button>Use existing homes</button></footer>'+
 '<output></output>'
 document.body.append(clock,panel)
 clock.onclick=()=>{stop();document.exitPointerLock?.();panel.showModal()}
 panel.querySelector('header button').onclick=()=>panel.close()
 const speeds=panel.querySelectorAll('section button')
 speeds.forEach((b,i)=>b.onclick=()=>send({type:'lab',op:i===2?'dawn':'clock',value:i+1}))
 panel.querySelectorAll('footer button').forEach((b,i)=>b.onclick=()=>send({type:'lab',op:i?'commuters':'neighborhood'}))
 const list=panel.querySelector('article')
 list.onclick=e=>{
  if(!e.target.dataset.lot)return
  panel.close();send({type:'lab',op:'visitSite',lot:+e.target.dataset.lot})
 }
 let last=''
 function update(s){
  const m=s.minutes??720,now=m%1440
  // Smooth twilight without rebaking the reflection probe.
  const k=Math.max(0,Math.min(1,(Math.min(now,1440-now)-316)/126))
  const day=k*k*(3-2*k),warm=4*day*(1-day)
  scene.userData.foliage?.setRGB(.085+.915*day,.14+.86*day,.25+.75*day)
  scene.backgroundIntensity=.055+.945*day
  scene.environmentIntensity=.17+.55*day
  scene.fog.color.copy(blue).lerp(fog,day)
  if(scene.background?.isColor)scene.background.copy(scene.fog.color)
  sun.intensity=1.12+4.73*day
  sun.color.copy(moon).lerp(light,day).lerp(amber,warm*.83)
  hemi.intensity=base*(.52+.48*day)
  const time=stamp(m)
  if(clock.textContent!==time)clock.textContent=time
  if(!panel.open)return
  panel.querySelector('strong').textContent='Day '+(1+Math.floor(m/1440))+' · '+time
  speeds.forEach((b,i)=>b.setAttribute('aria-pressed',(s.clockRate||1)===i+1))
  speeds[2].disabled=now>=360&&now<1200
  panel.querySelector('footer').hidden=s.neighborhood===true||s.people.filter(o=>o.resident?.schedule).length>=4
  panel.querySelector('footer button').disabled=!!s.neighborhood
  const place=id=>s.work?.estates?.find(q=>q.plot===id)?.estate||'Town'
  const address=id=>place(id)+' '+(parcel(id-6)?.code??'')
  const rows=s.people.filter(o=>o.resident?.schedule).map(({id,resident:r})=>{
   const t=r.schedule,work=t.until>m||r.phase==='working'
   const state=work?'At work':r.phase==='home'?'Home':(t.driving?'Driving ':'')+r.phase
   const plot=work||r.phase==='to work'?r.shop:r.store??r.home
   return '<div><b>Walker '+(id+1)+' · '+stamp(t.start)+'–'+stamp(t.end)+'</b><br>'+address(r.home)+' → '+address(r.shop)+
    '<br><button data-lot="'+(plot-6)+'">'+state+(r.store!=null&&!work?' '+place(r.store):'')+' · Visit '+(parcel(plot-6)?.code??'')+'</button></div>'
  }).join('')
  if(rows!==last){list.innerHTML=rows;last=rows}
 }
 return {panel,update,reply:text=>{if(panel.open&&typeof text==="string")panel.querySelector('output').textContent=text}}
}
