// All roads are flush with the walkable ground. Lines use world x,z pairs.
export function onRoad(roads,x,z){
 return roads?.some(({line:[a,b,c,d]})=>{
  const u=c-a,v=d-b
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  return (x-a-u*t)**2+(z-b-v*t)**2<.81
 })
}

const finishes={
 tudor:[0x9e8875,0xd3b794],contemporary:[0x435159,0xf3e7bb],
 orbital:[0x3d4860,0x66eee9],roman:[0xc6a077,0x8b5f46],
 elven:[0x889373,0xffdc98],pirate:[0x8b5e42,0xd59658]
}
export function roadView(group,box,batch){
 const drawn=new Map()
 return roads=>{
  for(const g of drawn.values())g.visible=false
  for(const {line,style} of roads){
   const key=style+line.join()
   if(drawn.has(key)){drawn.get(key).visible=true;continue}
   const [a,b,c,d]=line,g=group(),length=Math.hypot(c-a,d-b)
   g.position.set((a+c)/2,0,(b+d)/2)
   g.rotation.y=-Math.atan2(d-b,c-a)
   const [surface,edge]=finishes[style]
   box(g,surface,0,.017,0,length+.55,.032,1.8)
   const modern=style==='contemporary'||style==='orbital'
   const spacing=modern?1.2:style==='pirate'?.31:.66
   for(let x=-length/2+spacing*.5;x<length/2;x+=spacing){
    box(g,edge,x,.036,0,modern?.62:.034,.005,modern?.055:1.49)
   }
   for(const side of [-1,1])box(g,edge,0,.042,.82*side,length,.009,.09)
   batch(g);drawn.set(key,g)
  }
 }
}
