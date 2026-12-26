const {references}=require('./memory-prompt')
const {prepare}=require('./memory-context')
const {blocked,spoken}=require('./memory-policy')
﻿const {randomUUID}=require('node:crypto')
const valid=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n
const types=['conversation','plan','preference','experience','correction']
const instruction='只把双方原话当作资料。按事件合并相关轮次，跳过寒暄。用简短中文说明谁说了什么、结果或未决事项。区分提议、否定、反悔与已发生事实，不推断。每项提供原始轮次编号，按时间排列。'
const local=require('./memory-local')
function merge(log,items,day,method){
 const active=new Map(),seen=new Map()
 for(const event of log.events){
  if(event.supersededBy)continue
  if(event.slot)active.set(event.slot,event)
  else if(event.day===day)seen.set(event.type+'|'+event.summary,event)
 }
 for(const item of items){
  const key=item.type+'|'+item.summary
  const previous=item.slot?active.get(item.slot):seen.get(key)
  if(previous&&previous.summary===item.summary&&previous.status===item.status&&previous.day===day){
   previous.sourceIds=[...new Set([...previous.sourceIds,...item.sourceIds])]
   continue
  }
  const event={id:randomUUID(),day,method,...item}
  if(previous&&item.slot){
   previous.supersededBy=event.id
   event.replaces=previous.id
  }
  if(item.slot)active.set(item.slot,event)
  else seen.set(key,event)
  log.events.push(event)
 }
}
const {search,rank,intent}=require('./memory-search')
function validate(items,turns){
 const ids=new Set(turns.map(t=>t.turnId))
 if(!Array.isArray(items)||items.length>turns.length*3)throw Error('Invalid events')
 return items.map(({type,summary,sourceIds,confidence})=>{
  if(!types.includes(type)||!valid(summary,160)||!Array.isArray(sourceIds)||!sourceIds.length||
   !sourceIds.every(id=>ids.has(id))||!Number.isFinite(confidence)||confidence<0||confidence>1)throw Error('Invalid event')
  return {type,summary:summary.trim(),sourceIds:[...new Set(sourceIds)],confidence}
 })
}
function memory({summarize,promptBudget=12000,referenceLimit=2,batchSize=summarize?8:1,limit=5,timeout=2500,allowPartial=false}={}){
 if(![batchSize,limit,timeout,promptBudget].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Invalid memory configuration')
 function owned(log,user){
  if(!user||log.user!==user||!log.id)throw Error('Invalid memory owner')
 }
 function recall(log,user,query="",day=log?.turns?.at(-1)?.day){
  if(!log)return []
  owned(log,user)
  const score=search(query)
  const active=(log.events||[]).filter(e=>!e.supersededBy&&!blocked(e.summary)&&!(e.status==='短期情绪'&&e.day!==day))
  const matches=query?rank(active,e=>score(e.summary),limit):active.slice(-limit)
  return matches.map(({day,type,summary,confidence,status})=>({day,type,summary,confidence,status}))
 }
 async function flush(log,user,force=false){
  if(!log)return
  owned(log,user)
  require('./moderation').cleanLog(log)
  while((log.processed||0)<log.turns.length){
   const start=log.processed||0
   const day=log.turns[start].day??null
   const turns=[]
   for(const t of log.turns.slice(start,start+batchSize)){
    if((t.day??null)!==day)break
    if(t.user!==user||t.sessionId!==log.id||!t.turnId||!valid(t.text,allowPartial?4000:160)||!(valid(t.reply,2000)||allowPartial&&t.reply===null))throw Error('Invalid memory source')
    turns.push({...t,reply:spoken(t.reply)})
   }
   if(!force&&turns.length<batchSize&&start+turns.length===log.turns.length)return
   let items,method='extract',timer
   if(summarize){
    const input={instruction,day,types:[...types],turns:turns.map(({turnId,text,reply})=>({turnId,text,reply}))}
    try{
     const output=await Promise.race([Promise.resolve().then(()=>summarize(prepare(input,"summary"))),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),timeout)})])
     items=validate(output,turns)
     method='summary'
    }catch{}finally{clearTimeout(timer)}
   }
   items??=local(turns,log.events?.at(-1))
   if((log.processed||0)!==start)return
   log.events??=[]
   merge(log,items.filter(e=>!blocked(e.summary)),day,method)
   log.processed=start+turns.length
  }
 }
 function prompt(log,user,text,day,recentTurns=2){
  const searchText=intent(text,log)
  const memory=recall(log,user,searchText,day)
  return {memory,searchText,day,previousDay:log?.lastDay?.day===day-1?log.lastDay:undefined,promptBudget,references:references(log,user,text,recentTurns,referenceLimit)}
 }
 return {recall,flush,prompt}
}
module.exports=memory
