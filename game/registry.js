const fs=require('node:fs')
const path=require('node:path')
function registry(){
 const actions=new Map(), policies=[], observers=[], services=new Map()
 function add(map,key,value){
  if(typeof key!=='string'||!key||map.has(key))throw Error('Invalid or duplicate registration: '+key)
  map.set(key,value)
 }
 function action(key,pages,run){
  if(!Array.isArray(pages)||!pages.length||typeof run!=='function')throw Error('Invalid action')
  add(actions,key,{pages:new Set(pages),run})
 }
 function act(state,{a,x,v},actor=null){
  const entry=actions.get(a)
  if(!entry?.pages.has(state.page)||state.v!==v)throw Error('Invalid transition')
  const meta=Object.freeze({action:a,actor,page:state.page,version:v})
  for(const allow of policies)if(allow(meta,structuredClone(state),structuredClone(x))!==true)throw Error('Denied')
  const draft=structuredClone(state)
  if(entry.run(draft,structuredClone(x),meta)!==undefined)throw Error('Expected synchronous mutation')
  draft.v=v+1
  return draft
 }
 function committed(action,actor,version){
  for(const fn of observers){
   try{Promise.resolve(fn(Object.freeze({action,actor,version}))).catch(()=>console.warn('Observer failed'))}
   catch{console.warn('Observer failed')}
  }
 }
 const api=Object.freeze({action,policy:fn=>policies.push(fn),observe:fn=>observers.push(fn),
  provide:(key,value)=>add(services,key,value),service:key=>services.get(key)})
 return {api,act,committed}
}
function load(dir){
 const r=registry()
 for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort())require(path.resolve(dir,file))(r.api)
 return r
}
module.exports={registry,load}
