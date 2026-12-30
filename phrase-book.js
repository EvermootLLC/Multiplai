import {decode} from './intent-match.js?v=freight1'

// The embedding input substitutes names. Never use that lossy text as a key.
// Keep targets, counts, word order and questions distinct.
const key=text=>text.toLowerCase().trim().replace(/[,\s]+/g,' ').replace(/[.!]+$/,'').trim()
const valid=text=>typeof text==='string'&&text.length<=180&&!!text.trim()
export function phraseBook(save){
 const entries=new Map()
 const list=()=>Array.from(entries.values()).reverse()
 function put(original,order){
  if(!valid(original)||!valid(order)||!decode(original)||key(original)===key(order))return false
  const k=key(original)
  entries.delete(k)
  entries.set(k,{original,order})
  if(entries.size>100)entries.delete(entries.keys().next().value)
  return true
 }
 return {
  list,
  restore(rows){
   entries.clear()
   if(Array.isArray(rows))for(const row of rows.slice(0,100).reverse())put(row?.original,row?.order)
  },
  match(text){
   if(!valid(text))return
   const row=entries.get(key(text))
   if(row&&decode(text))return row.order
  },
  learn(original,order){if(put(original,order))save(list())},
  forget(original){if(entries.delete(key(original)))save(list())}
 }
}

export function phraseControls(book,field,quick){
 if(!book)return
 const make=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el}
 const hint=make('div'),panel=make('details')
 hint.id='phraseHint';hint.hidden=true;hint.setAttribute('aria-live','polite')
 field.closest('form').after(hint)
 panel.id='phraseBook'
 function preview(){
  const order=book.match(field.value)
  hint.hidden=!order
  hint.textContent=order?'Remembered · '+order:''
 }
 function render(){
  const entries=book.list()
  panel.replaceChildren(make('summary','Remembered phrases · '+entries.length))
  panel.hidden=!entries.length
  if(!entries.length)return
  panel.append(make('p','Saved in this world. Forget a meaning to choose again next time.'))
  for(const {original,order} of entries){
   const row=make('div'),reuse=make('button',original),forget=make('button','Forget')
   reuse.append(make('small','→ '+order))
   reuse.onclick=()=>{field.value=original;preview();field.focus()}
   forget.setAttribute('aria-label','Forget '+original)
   forget.onclick=()=>{book.forget(original);render();preview()}
   row.append(reuse,forget);panel.append(row)
  }
 }
 field.addEventListener('input',preview)
 return {
  show(){
   panel.open=false;preview();render()
   quick.querySelector('.chooseBot')?.after(panel)
  },
  preview
 }
}
