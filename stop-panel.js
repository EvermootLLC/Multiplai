import {citizen} from './character-names.js?v=roster1'
import {progress} from './itinerary.js?v=wait1'

export function stopPanel(send,stop){
 const card=document.createElement('section'),people=document.createElement('dialog')
 card.id='routeWait';people.id='routeCrew'
 card.innerHTML='<strong></strong><div><button id="stopExit">Get out</button><button id="stopRoster">Squad</button><button id="stopGo">Continue</button><button id="stopEnd">End</button></div>'
 people.innerHTML='<h2>Travel squad</h2><p>Pick up walkers within 12 m. Anyone you drop off stays here.</p><section></section><button>Done</button>'
 const style=document.createElement('style')
 style.textContent=`
 #routeWait,#routeCrew{color:#fff;background:#102b39f5;border:1px solid #ffffff38;border-radius:15px;padding:11px;font:14px system-ui;box-shadow:0 5px 14px #10233033}
 #routeWait{position:fixed;z-index:9;top:max(75px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);text-align:center;width:max-content;max-width:94vw}
 #routeWait div,#routeCrew section div{display:flex;align-items:center;justify-content:space-between;gap:7px;margin-top:8px}
 #routeWait button,#routeCrew button{font:bold 14px system-ui;padding:9px 12px;min-height:42px;border:0;border-radius:10px;color:white;background:#284e60}
 #routeWait #stopGo,#routeCrew>button{background:#8debcf;color:#103044}
 #routeWait #stopEnd{color:#ffbfa6}
 #routeCrew{width:min(360px,90vw);max-height:85dvh;overflow:auto;padding:18px}
 #routeCrew h2{margin:0}
 #routeCrew>button{width:100%;margin-top:14px}
 #routeCrew::backdrop{background:#09253580}
 body:has(dialog[open]) #routeWait,body.onShift #routeWait{display:none}
 body:has(#routeWait:not([hidden])) :is(#crewStatus,#firstOrder){display:none!important}
 @media(max-width:650px){#routeWait{top:68px;padding:8px;font-size:13px}#routeWait button{padding:8px 10px}}
 `
 document.head.append(style);document.body.append(card,people)
 const [exit,roster,go,end]=card.querySelectorAll('button')
 const request=(op,extra)=>send({type:'lab',op,...extra})
 exit.onclick=()=>request('leaveStop')
 go.onclick=()=>request('continueRoute')
 end.onclick=()=>request('endRoute')
 roster.onclick=()=>{stop();document.exitPointerLock?.();people.showModal()}
 people.querySelector('button').onclick=()=>people.close()
 let key
 card.hidden=true
 return (s,p)=>{
  const hold=p.gps?.hold
  card.hidden=!hold||!!p.room&&(!hold.air||p.room.floor!==3)||p.car>=0
  if(card.hidden){if(people.open)people.close();return}
  const aboard=p.onFinch||p.ride>=0
  const vehicle=hold.air?s.airTaxi:s.cars[s.bots[hold.bot]?.job?.car]
  if(!vehicle){card.hidden=true;return}
  const d=o=>Math.hypot(o.x-(p.room||p).x,o.z-(p.room||p).z)
  const next=p.gps.next[0]
  const info=progress(p.gps)+' · '+(hold.bot?'Bolt':'Pip')+' waiting'+(aboard?'':hold.air&&vehicle.leg.end.roof!=null?' · hospital helipad':' · '+Math.ceil(d(vehicle))+' m')
  if(card.firstChild.textContent!==info)card.firstChild.textContent=info
  exit.hidden=!aboard
  roster.hidden=!!aboard||!!p.room
  go.hidden=!next
  if(!people.open){key=null;return}
  const rows=s.people.filter(o=>o.leader===0||o.leader==null&&!o.fall&&!o.building&&!o.resident?.inside&&d(o)<=12)
  const id=rows.map(o=>o.id+'-'+o.leader).join(',')
  if(key===id)return
  key=id
  const list=people.querySelector('section')
  list.replaceChildren()
  if(!rows.length)list.textContent='No walkers nearby. Recruit one at the NPC station.'
  for(const o of rows){
   const row=document.createElement('div'),button=document.createElement('button')
   const join=o.leader!==0
   row.textContent=citizen(o.id)
   button.textContent=join?'Pick up':'Drop off'
   button.onclick=()=>request('stopWalker',{id:o.id,join})
   row.append(button);list.append(row)
  }
 }
}
