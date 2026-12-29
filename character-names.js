// Stable IDs remain the authority for team, job and save references. Names
// are unique across the local roster, six player slots and both guides.
export const characterNames=[
 'Mira','Finn','Zara','Jax','Nico','Luna','Ezra','Ivy',
 'Oscar','Suki','Bruno','Ada','Felix','Kira','Hugo','Nell',
 'Ravi','Tess','Leo','Ruby','Otis','Freya','Theo','Lola',
 'Jonah','Nina','Marco','Elsa','Toby','Cleo','Remy','Yuna'
]
const guests=['Kai','Nia','Ben','Ola','Kit','Eli','Uma','Gus','Sky','Lou','Eve','Sam']
const drivers=['Ari','Bryn','Cora','Dev','Elle','Farah','Gio','Hazel','Ian','June','Kian','Luis']
export const guestName=seq=>guests[seq%guests.length]
export const driverName=slot=>drivers[slot%drivers.length]
const builders=['Rowan','Cass','Tariq','Anya','Dante','Lena']
export const citizen=id=>characterNames[id]??'Citizen'+(id+1)
export const builderName=id=>builders[id]??'Builder'+(id+1)
const keys=new Map(characterNames.map((n,i)=>[n.toLowerCase(),'walker '+(i+1)]))
keys.set(builders[0].toLowerCase(),'player')
const names=new RegExp('\\b('+[...keys.keys()].join('|')+')\\b','gi')
export const actorAliases=text=>text.replace(names,n=>keys.get(n.toLowerCase()))
export const displayActors=text=>text.replace(/\bwalker (\d+)\b/gi,(m,i)=>characterNames[i-1]??m)
export function rollCall(people){
 const shown=people.slice(0,5).map(o=>citizen(o.id))
 return shown.join(', ')+(people.length>shown.length?' + '+(people.length-shown.length):'')
}
