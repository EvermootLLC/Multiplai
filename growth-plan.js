// Count actual sites, including player builds. A demolition makes room
// for a replacement and never advances the neighborhood plan.
export const districts=['Town center','Mill quarter','Foundry quarter']
export function districtCounts(sites){
 const counts=districts.map(()=>0)
 let unassigned=0
 for(const {district} of sites){
  if(Number.isInteger(district)&&district>0&&district<=counts.length&&counts[district-1]<8)counts[district-1]++
  else unassigned++
 }
 for(let i=0;i<counts.length&&unassigned;i++){
  const fill=Math.min(unassigned,8-counts[i])
  counts[i]+=fill
  unassigned-=fill
 }
 return counts
}
export function districtNumber(s){
 const i=districtCounts(s.sites).findIndex(n=>n<8)
 return i<0?districts.length:i+1
}
export const services=[
 ['Farm/windmill','Build a windmill','Milling brings farm jobs and local supplies.'],
 ['Workshop/carpenter','Open a carpentry shop','A carpenter can employ the next household.'],
 ['Tavern/fox','Open the Crooked Fox','A tavern gives the neighborhood a meeting place and two jobs.'],
 ['Artisan/potter','Start a pottery studio','Potters add craft jobs to the mill quarter.'],
 ['Workshop/blacksmith','Open a smithy','Metalworking anchors a new group of trades.'],
 ['Workshop/tailor','Open a tailor shop','A tailor brings clothing work to the neighborhood.'],
 ['Office/clerk','Build a clerk’s office','A growing town needs clerks.'],
 ['Farm/farmhouse','Build a farmhouse','A farm brings another source of local produce.']
]
