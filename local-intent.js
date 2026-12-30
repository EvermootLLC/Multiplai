import {decode} from './intent-match.js?v=freight1'
import {phraseBook} from './phrase-book.js?v=freight1'

// Client-only helper. It cannot submit action IDs, change a world snapshot or
// enter the host protocol. Chosen phrases go back through normal order parsing.
export function localIntent(reply,forward,save=()=>{}){
 const book=phraseBook(save)
 let seq=0,worker,pending,timer,loading,unload,ready=false
 const progress=document.createElement('button')
 progress.id='localInference';progress.type='button';progress.hidden=true
 progress.setAttribute('aria-live','polite')
 progress.onclick=cancel
 document.body.append(progress)
 function clear(){
  clearTimeout(timer);clearTimeout(loading)
  progress.hidden=true
  pending=null
 }
 function cancel(){
  seq++
  if(pending&&!ready)dispose()
  clear()
 }
 function dispose(){
  clearTimeout(unload)
  worker?.terminate();worker=null;ready=false
 }
 function failed(){
  const request=pending
  clear();dispose()
  if(!request)return
  const {fallback}=request
  reply(fallback?.question?{...fallback,question:'Local model unavailable. '+fallback.question}:'Local model unavailable. Use the command library or try again.')
 }
 function result(data){
  if(!pending||pending.localMiss!==data.id)return
  if(data.unavailable)return failed()
  const {text,fallback}=pending
  clear();ready=true
  const {options,auto}=data
  if(!options?.length){reply(fallback);return}
  if(document.hidden||document.querySelector('dialog[open]'))return
  if(auto){
   reply('Local match · '+options[0])
   forward(options[0])
  }else{
   const id=seq
   reply({question:options.length>1?'Which command did you mean?':'Use this command?',localMatch:true,original:text,options,
    remember(order){
     if(id===seq&&options.includes(order))book.learn(text,order)
    }})
  }
 }
 function resolve(request){
  if(request.localMiss!==seq)return
  if(!decode(request.text)){reply(request.fallback);return}
  const known=book.match(request.text)
  if(known){
   if(document.hidden||document.querySelector('dialog[open]'))return
   seq++
   reply('Remembered · '+known)
   forward(known)
   return
  }
  pending=request
  loading=setTimeout(()=>{
   progress.textContent=ready?'Matching locally · Cancel':'Loading local model · ~33 MB on first use · Cancel'
   progress.hidden=false
  },180)
  timer=setTimeout(failed,60000)
  clearTimeout(unload);unload=setTimeout(dispose,300000)
  try{
   if(!worker){
    const w=worker=new Worker(new URL('intent-worker.js?v=freight1',import.meta.url),{type:'module',name:'Tiny Town local commands'})
    w.onmessage=e=>{if(w===worker)result(e.data)}
    w.onerror=e=>{e.preventDefault();if(w===worker)failed()}
    w.onmessageerror=()=>{if(w===worker)failed()}
   }
   worker.postMessage({id:seq,text:request.text})
  }catch{failed()}
 }
 function tag(m){
  if(m.type==='controls'||m.type==='save')return m
  cancel()
  return m.type==='order'&&!m.interpreted?{...m,guess:seq}:m
 }
 return {tag,resolve,cancel,book,close(){cancel();dispose()}}
}
