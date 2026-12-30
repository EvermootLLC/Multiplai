import {embed} from './intent-encoder.js?v=local1'
import {decode,indexVectors,rank} from './intent-match.js?v=freight1'

let index
async function load(){
 const [list,data]=await Promise.all(['intent-v1.json','intent-v1.bin'].map(async file=>{
  const r=await fetch(new URL(file+new URL(import.meta.url).search,import.meta.url))
  if(!r.ok)throw Error('Missing local command index')
  return file.endsWith('json')?r.json():r.arrayBuffer()
 }))
 return indexVectors(list,new Int8Array(data))
}
let current
self.onmessage=async({data:{id,text}})=>{
 current=id
 try{
  const ctx=decode(text)
  if(!ctx)return self.postMessage({id,options:[]})
  const [bank,vector]=await Promise.all([index??=load(),embed([ctx.line])])
  if(id===current)self.postMessage({id,...rank(ctx,vector,bank)})
 }catch{
  if(id===current)self.postMessage({id,unavailable:true})
 }
}
