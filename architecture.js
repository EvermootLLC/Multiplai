// Outside dimensions in metres. Each parcel is 44 × 40, with roads at the edges.
// Keep the street wall and door fixed while the elevation grows into the lot.
// The upper ward starts beyond the rotors and the outer pad lights.
export function hospitalWing(w,d){
 const front=9.65,back=d-.95
 return {w:Math.min(w*.72,w-7),d:back-front,center:(back+front)/2}
}
export function architecture(b,compact=false){
 const [width,depth]=b.size
 const w=compact?width:Math.min(36,Math.round(width*1.38+2))
 const d=compact?Math.min(26,depth):Math.min(26,Math.round(depth*1.27+2))
 const {name,family}=b
 const shape=(kind,h)=>({kind,w,d,h})
 if(b.id==='House/flats')return shape('house',15)
 if(name==='Hospital')return shape('hospital',24)
 if(family==='Medical')return name==="Healer's hut"?shape('healer',9):shape('clinic',name==='Infirmary'?15:12)
 if(/bakery/i.test(name))return shape('bakery',11)
 if(/smith|Smelter|Glassblower/.test(name))return shape('forge',14)
 if(/Windmill/.test(name))return shape('mill',19)
 if(/Jail|Prison|Dungeon|Work Camp/.test(name))return shape('prison',13)
 if(/Observatory/.test(name))return shape('observatory',18)
 if(/Library|Academy|University/.test(name))return shape('college',name==='University'?19:15)
 if(/Arena|Colosseum|Amphitheater|Stadium|Grounds|Range|Racetrack|Fighting Pit/.test(name))return shape('arena',14)
 if(/Tea House|Social Club|Banquet Hall/.test(name))return shape('inn',12)
 if(/Mine|Quarry/.test(name))return shape('mine',16)
 if(/Architect|Scholar/.test(name))return shape('office',14)
 switch(family){
  case 'House':return shape('house',name==='Cottage'?8:name==='Noble estate'?14:11)
  case 'School':return shape('school',15)
  case 'Office':return shape('office',width>18?18:12)
  case 'Church':return shape('church',name.includes('cathedral')?26:width>16?21:15)
  case 'Castle':return shape('castle',22)
  case 'Tavern':return shape('inn',12)
  case 'Farm':return shape('barn',13)
  case 'Market':return shape('market',width<10?6:width>19?12:9)
  case 'Military':return shape('fort',name==='Watchtower'?20:15)
  case 'Civic':return shape('civic',16)
  case 'Entertainment':return shape('theater',14)
  case 'Infrastructure':return shape('water',15)
  case 'Food Production':return shape('provisions',11)
  case 'Artisan':return shape('artisan',10)
  case 'Burial & Memorial':return shape('memorial',13)
  case 'Construction & Building':return shape('yard',17)
  case 'Research & Discovery':return shape('lab',15)
  case 'Sanitation & Waste':return shape('treatment',13)
  case 'Resource Processing':return shape('factory',13)
  case 'Resource Gathering':return shape('lodge',10)
  case 'Stockpile':return shape('warehouse',10)
  default:return shape('workshop',10)
 }
}
