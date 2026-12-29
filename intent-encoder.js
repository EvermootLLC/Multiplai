// Runs in a dedicated module worker. Browser and index builder use the same
// tokenizer, quantized network and pooling. Model files are relative to the game.
import {env,pipeline} from './amp-local/transformers.min.js'
const root=new URL('./amp-local/',import.meta.url).href
env.allowRemoteModels=false
env.localModelPath=root
env.useBrowserCache=typeof caches!=='undefined'
env.backends.onnx.wasm.wasmPaths=root
env.backends.onnx.wasm.numThreads=1
let model
export async function embed(texts){
 const encoder=await (model??=pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{quantized:true}))
 const tensor=await encoder(texts,{pooling:'mean',normalize:true})
 try{
  if(tensor.data.length!==texts.length*384)throw Error('Unexpected encoder dimensions')
  return new Float32Array(tensor.data)
 }finally{tensor.dispose?.()}
}
