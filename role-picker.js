// The same role key goes through the normal simulation parser for taps and voice.
const badges={
 legionary:['#f29267','M5 18V9a7 7 0 0 1 14 0v9l-4 3v-9H9v9zM5 9h14M8 4l-2-2m6 0v4m4-2 2-2M12 11v5'],
 vietnam:['#bedd8c','M3 14l1-5a8 8 0 0 1 16 0l1 5M2 14h20M5 15l4 5h6l4-5M4 10h16M10 6h4'],
 marine:['#8cd4ff','M4 8l3-5h10l3 5v10l-5 3H9l-5-3zM4 8h16l-3 5H7zM9 21v-5h6v5M2 10v6m20-6v6'],
 hunter:['#e5c289','M5 3c2 6 11 3 14 9-3 6-12 3-14 9M5 3v18M2 12h20l-3-3m3 3-3 3'],
 ranger:['#8de9c8','M2 9l10-6 10 6-2 10-8 2-8-2zM4 10l8 2 8-2M6 13l6 3 6-3M12 16v4']
}
export function rolePicker({button,node,content,prefix,person,loadouts,tell}){
 const box=node('div',null,'roleRows')
 for(const [style,[color,path]] of Object.entries(badges)){
  const kit=loadouts[style]
  const row=node('div',null,'roleRow')
  const pick=button('',()=>tell(prefix+'be a '+kit.label),'rolePick')
  pick.style.setProperty('--accent',color)
  pick.setAttribute('aria-label','Equip '+kit.label)
  pick.setAttribute('aria-pressed',String(person?.kit?.style===style&&person.kit.weapon===kit.weapon))
  pick.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
  const info=node('span',kit.label)
  const gear=style==='legionary'?'Gladius + shield':kit.weapon[0].toUpperCase()+kit.weapon.slice(1)
  info.append(node('small',gear))
  pick.append(info)
  const spawn=button('+ Spawn',()=>tell('Spawn a '+kit.label),'roleSpawn')
  spawn.setAttribute('aria-label','Spawn '+kit.label)
  row.append(pick,spawn);box.append(row)
 }
 content.append(box)
}
