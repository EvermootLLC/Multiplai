// Legacy lots 0/1 remain in place. Plot 8 (lot 2) represents commuters.
export const width=264,depth=240
export const rails=[-1,1].flatMap(s=>[['rail',s*(width/2-.5),0,.6,depth,3],['rail',0,s*(depth/2-.5),width,.6,3]])
export const parcels=[]
for(const row of [4,5,2,6,1])for(const col of [3,2,4,1,5,0]){
 const n=parcels.length
 parcels.push({lot:n<2?n:n+1,x:44*(col-2.5),z:11+40*(row-4),code:'ABCDEF'[col]+row,row,col})
}
export const parcel=(lot,sites)=> {
 if(!Number.isSafeInteger(lot)||lot<=30)return parcels.find(o=>o.lot===lot)
 const p=sites?.find(t=>t.lot===lot)?.placement
 if(sites&&!p)return
 return {lot,code:'U'+(lot-30),x:p?.door.x,z:p?.door.z,door:p?.door}
}
export const byMap=[...parcels].sort((a,b)=>a.row-b.row||a.col-b.col)
export const limitX=plan=>plan.lab?width/2-1:43
export const limitZ=plan=>plan.lab?depth/2-1:39
