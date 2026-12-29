import {paths,qualified,rankOf,relationship,personName} from './careers.js?v=career6'
import {parcel} from './land.js?v=squadflight1'

export function careerPanel({s,p,grid,summary,tile,group,send,open,station,page}){
 const me=p.profession
 const note=text=>{const d=document.createElement('div');d.textContent=text;grid.append(d)}
 const tab=(name,caption)=>tile('people',name,caption,()=>open(name))
 const go=(name,n)=>()=>open(name,n)
 const entries=Object.entries(me.trades)
 const count=Object.keys(me.links).length
 const shift=n=>n===1?'1 shift':n+' shifts'
 const progress=(v,max)=>{
  const meter=document.createElement('progress')
  meter.max=max;meter.value=Math.min(v,max);meter.ariaLabel='Progress'
  grid.append(meter)
 }
 if(page==null){
  summary.textContent=shift(p.career.shifts)+' · '+entries.filter(([,t])=>t.path).length+' specialties · '+count+' contacts'
  tab('People','Meet residents and catch up')
  tile('jobs','Job board','Find your next shift',station(1))
  if(!entries.length){
   group('Start your first profession')
   note('Finish a paid shift to start training. Try the bakery with Pip or Bolt.')
   tile('house','Buildings','Choose a workplace to build',station(5))
  }
  for(const [name,t] of entries.sort((a,b)=>Number(qualified(b[1])&&!b[1].path)-Number(qualified(a[1])&&!a[1].path)||b[1].points-a[1].points)){
   group(name+' · '+rankOf(t))
   const goal=qualified(t)?15:6
   progress(t.points,goal)
   note(shift(t.shifts)+' · '+t.points+' practice'+(t.commission?' · '+t.commission+' cr commissions':''))
   if(!qualified(t)){note('Choose a specialty after 2 shifts and 6 practice points.');continue}
   if(!t.path)note('Pick a specialty. You can switch between shifts.')
   if(t.points<15||t.shifts<5)note('Reach Lead at 15 practice points and 5 shifts.')
   else note('Lead bonus · Makers produce up to 2 extra items, Brokers earn 2 cr and Coaches teach 3 points.')
   for(const [path,title,description] of paths){
    tile(path==='broker'?'coin':path==='coach'?'people':'tools',title+' · '+name,description,()=>send({type:'lab',op:'specialize',field:name,path}))
    const b=grid.lastChild
    b.setAttribute('aria-pressed',String(t.path===path))
    b.disabled=t.path===path
   }
  }
  group('How to earn practice')
  note('Earn 2 points per paid shift, plus 1 for perfect work, 1 for working with a friend (2 for a close friend) and 2 for working with a Coach (3 with a Lead Coach). Your progress follows you to other employers in the same field.')
  return
 }
 const roster=[...s.bots.map((o,i)=>[i?'bolt':'pip',o]),...s.people.map(o=>['n'+o.id,o])]
 const getScore=([id,o])=>(me.links[id]?.trust||0)*100+(o.resume?.job?10:0)-Math.min(9,Math.hypot(p.x-o.x,p.z-o.z))
 roster.sort((a,b)=>getScore(b)-getScore(a))
 const size=6,first=Math.max(0,Math.min(page,Math.floor((roster.length-1)/size)))*size
 summary.textContent=count+' contacts · '+Object.values(me.links).filter(o=>o.trust>=3).length+' friends · '+roster.length+' in town'
 tab('Careers','View your professions')
 tile('people','Neighborhood','Homes and daily routines',()=>document.getElementById('townTime').click())
 group('Build trust')
 note('Meet within 5 m or work and travel together. Check in once per town day. Friends at 3 trust can share skills. At 8 you become close friends.')
 for(const [id,o] of roster.slice(first,first+size)){
  const a=o.resume,r=o.resident,bond=me.links[id],trust=bond?.trust||0
  const site=s.sites?.find(t=>t.ready&&t.lot+6===r?.shop)
  const business=s.work?.economy?.firms?.[r?.shop]
  const near=!r?.inside&&!o.onFinch&&!o.onTransit&&!(o.ride>=0)&&Math.hypot(p.x-o.x,p.z-o.z)<=5
  const name=personName(id)
  group(name+' · '+relationship(trust)+' '+trust+'/10')
  progress(trust,10)
  const guide=id==='pip'||id==='bolt'
  const job=a?.job?a.job+' · '+a.rank+' · '+shift(a.count)+' · '+a.points+' practice':guide?'Building guide':r?.shop!=null?'New hire':r?'Resident':'Pedestrian'
  note(job+(site?' · '+business?.product?.name+' '+parcel(site.lot).code:'')+(a?.prior?' · '+a.prior+' earlier shifts':''))
  if(bond)note(bond.reason+(guide&&trust>=3?' · Faster teamwork':''))
  if(a?.friend)note(relationship(a.friend[1])+' · '+personName(a.friend[0]))
  const checked=bond?.day===Math.floor(s.minutes/1440)
  if(!checked&&(near||bond)){
   tile('talk',(bond?'Check in with ':'Meet ')+name,trust>=2&&!guide?'Exchange advice':'Get to know each other',()=>send({type:'lab',op:'checkIn',contact:id}))
  }else note(checked?'Checked in today.':'Come closer to introduce yourself.')
  if(site)tile('house','Visit '+parcel(site.lot).code,'Go to the workplace',()=>send({type:'lab',op:'visitSite',lot:site.lot}))
 }
 if(first>0)tile('people','Previous','Earlier contacts',go('People',first/size-1))
 if(first+size<roster.length)tile('people','Next','More people',go('People',first/size+1))
}
