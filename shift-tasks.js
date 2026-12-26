// Each shift fills one outside order. Its supplies and finished goods are
// separate from the storefront units purchased by local shoppers.
export function ticket(f){
 const n=f.ticketNo=(f.ticketNo||0)+1
 return {type:f.type,n,stage:0,wait:0}
}
const flour=['White','Rye','Wholemeal'],fruit=['Apples','Pears','Oranges']
const drinks=['Tea','Coffee','Cocoa'],food=['Toast','Soup','Sandwich']
export function instruction(task){
 const {type,n,stage}=task,i=n%3,k=(Math.floor(n/3)+1)%3
 const shelf=['Shelf A','Shelf B','Shelf C'],tables=['Table 1','Table 2','Table 3']
 let title,steps
 if(type===0){
  title=flour[i]+' bread · '+[180,200,220][k]+'°C'
  steps=[
   ['Choose flour',flour,i],['Make dough',['Knead dough','Slice loaf','Pack bread'],0],
   ['Set oven and bake',['180°C','200°C','220°C'],k,3],
   ['Finish the order',['Bag warm loaf','Return to oven','Add flour'],0]]
 }else if(type===1){
  title=fruit[i]+' → '+shelf[k]+' · '+fruit[(i+1)%3]+' → '+shelf[(k+1)%3]
  steps=[['Pick first crate',fruit,i],['Stock '+fruit[i],shelf,k],
   ['Pick second crate',fruit,(i+1)%3],['Stock '+fruit[(i+1)%3],shelf,(k+1)%3]]
 }else{
  title=tables[i]+' · '+food[k]+' + '+drinks[(i+k)%3]
  steps=[['Prepare meal',food,k],['Pour drink',drinks,(i+k)%3],
    ['Finish tray',['Plate and garnish','Clear table','Discard order'],0],['Serve guest',tables,i]]
 }
 const [prompt,options,answer,delay=0]=steps[stage]
 return {title,prompt,options,answer,delay}
}
export function perform(f,task,choice){
 if(!task||task.wait>0||task.stage>=4)return false
 const step=instruction(task)
 if(choice!==step.answer)return false
 task.wait=step.delay
 task.stage++
 if(task.stage===4){
  const output=f.output??={loaves:0,crates:0,meals:0}
  if(task.type===0)output.loaves++
  else if(task.type===1)output.crates+=2
  else output.meals++
  f.lastOrder=step.title
 }
 return true
}
