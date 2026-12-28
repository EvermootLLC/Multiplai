import {library as source} from './evermoot-data.js?v=squadflight1'
const home=(base,key,name)=>({...source.find(b=>b.id==='House/'+base),id:'House/'+key,name})
export const library=[...source,home('commoner','terrace','Brick townhouse'),
 home('merchant','flats','Garden apartments'),home('cottage','villa','Courtyard villa')]
