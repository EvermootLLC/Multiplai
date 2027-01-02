// One support item per deployment. Its effects run on simulation ticks.
export const kits={
 vietnam:[
  ['medical','Field kit','Restore 45 HP to yourself.'],
  ['signal','Flare','Mark a visible patrol member for both guides to engage for 6s.']
 ],
 western:[
  ['tonic','Tonic','Recover 40 HP, even while carrying the payroll.'],
  ['loader','Speedloader','Fill the six-shooter instantly without using Quickdraw.']
 ],
 marine:[
  ['cap','Capacitor','Reset Shield after it expires, skipping the cooldown.'],
  ['emp','Jammer','Stop raiders within 18 m from firing for 4s.']
 ]
}
export function support(m,notice){
 const choices=kits[m.id],p=m.p
 m.item=choices[0];m.spent=false
 m.choose=i=>{
  if(m.ticks||m.spent||!choices[i]||!Number.isInteger(i))return false
  m.item=choices[i];return true
 }
 m.useItem=()=>{
  if(m.spent||m.result||p.fall||p.armorUnit)return false
  const [key,label]=m.item,health=p.hp??100
  let result
  if(key==='medical'||key==='tonic'){
   if(health>=100)return notice('Already at full health')
   p.hp=Math.min(100,health+(key==='medical'?45:40))
   result='Recovered '+Math.round(p.hp-health)+' HP'
  }else if(key==='signal'){
   const target=m.focus()
   if(!target)return notice('Find a visible target before using the flare')
   m.marked=target;m.until=m.ticks+360
   result='Pip and Bolt focusing on the marked target'
  }else if(key==='loader'){
   if(m.s.crate.holder===0||!m.arm&&m.gear!=='Revolver')return notice('Requires the revolver in hand')
   if(m.ammo===m.mag)return notice('Cylinder already full')
   m.reload=0;m.ammo=m.mag
   result=m.arm?'Magazine full':'Six rounds ready'
  }else if(key==='cap'){
   if(m.active)return notice('Wait for Shield to expire')
   if(!m.recover)return notice('Shield is already ready')
   m.recover=0
   result='Shield recharged · Activate Shield'
  }else{
   const targets=m.foes.filter(o=>!o.down&&!o.fall&&Math.hypot(o.x-p.x,o.z-p.z)<=18)
   if(!targets.length)return notice('No raiders within 18 m')
   m.jammed=new Set(targets);m.until=m.ticks+240
   result=targets.length+(targets.length===1?' raider offline':' raiders offline')+' · 4s'
  }
  m.spent=true;notice(label+' · '+result);return true
 }
}
