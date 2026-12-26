const {prepare}=require('./memory-context')
const {character,spoken}=require('./memory-policy')
﻿const {randomUUID}=require('node:crypto')
const {next,guess}=require('./modules/guess')
const jobs=['market','books','pairs','cafe']
const choices=['yes','no','uncertain']
const validText=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n
async function limited(fn,data,ms,mode="chat"){
 let timer
 try{return await Promise.race([Promise.resolve().then(()=>fn(prepare(data,mode))),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),ms)})])}
 finally{clearTimeout(timer)}
}
function reduce(s,d,t){
 const p=s.pendingTurn
 if(!d||['user','sessionId','turnId'].some(k=>d[k]!==t[k])||!choices.includes(d.player)||!choices.includes(d.kid))return
 if(!Array.isArray(d.memories)||d.memories.length>8||!d.memories.every(x=>validText(x,300)))return
 if((d.proposalId??null)!==(p?.id??null))return
 const key=d.intent+'/'+d.action
 const cancel=()=>{delete s.pendingTurn;delete s.drawing;s.dialogue='chat';if(['choose','draw'].includes(s.tvStage))s.tvStage='idle'}
 const ask=(kind,target)=>{s.pendingTurn={id:randomUUID(),kind,target,source:t.turnId,job:s.job}}
 switch(key){
 case 'topic/close':case 'cancel/close':
  cancel();break
 case 'chat/none':
  if(!p&&s.tvConnected&&!s.outing&&s.tvStage==='idle'&&s.mood>=80&&Math.random()<1/3)s.tvStage='choose'
  break
 case 'game/offer':
  if(p||!s.tvConnected||s.outing||s.tvStage!=='idle'||d.player==='no')return
  s.tvStage='choose';break
 case 'drawing/ask':
  if(!s.tvConnected||s.outing||p||s.dialogue==='guess'||d.player==='no'||d.kid==='no')return
  ask('drawing');s.dialogue='invite';break
 case 'drawing/start':
  if(!s.tvConnected||s.outing||p?.kind!=='drawing'||!['invite','again'].includes(s.dialogue))return
  if(d.player==='no'||d.kid==='no'){cancel();break}
  if(d.player!=='yes')return
  delete s.pendingTurn;next(s);break
 case 'answer/guess':case 'answer/reveal':
  if(!s.drawing||s.dialogue!=='guess'||d.player!=='yes')return
  guess(s,t.text,d.action==='reveal')
  if(s.drawing.answer)ask('drawing')
  break
 case 'job/propose':
  if(p||!s.job||!jobs.includes(d.target)||s.job===d.target||d.player!=='yes'||d.kid==='no')return
  cancel();ask('job',d.target);break
 case 'job/change':
  if(p?.kind!=='job'||p.job!==s.job||p.target!==d.target||!jobs.includes(d.target))return
  if(d.player==='no'||d.kid==='no'){cancel();break}
  if(d.player!=='yes'||d.kid!=='yes')return
  s.job=p.target;s.run=0;cancel();break
 default:return
 }
 t.memories=d.memories.filter(m=>!require('./moderation').unsafe(m))
}
function conversation(provider,manager,timeout=5000,{recentTurns=2,eventLimit=60,memory=require("./memory")()}={}){
 const running=new Map()
 return async function turn(state,input,user,act){
  const safety=require('./moderation')
  if(!safety.allowedInput(input))throw Error('Filtered content')
  if(!user||state.page!=='home'||state.v!==input.v||!['message','propose'].includes(input.a)||!validText(input.x,160))throw Error('Invalid turn')
  if(state.conversation&&state.conversation.user!==user)throw Error('Invalid owner')
  const previous=running.get(user)
  if(previous?.v===input.v&&previous.x===input.x)throw Error('Duplicate turn')
  const ticket={v:input.v,x:input.x}
  running.set(user,ticket)
  try{
   const draft=structuredClone(state)
   safety.cleanState(draft)
   const log=draft.conversation??={user,id:randomUUID(),turns:[]}
   const t={user,sessionId:log.id,turnId:randomUUID(),day:draft.day,text:input.x}
   if(!draft.pendingTurn&&['invite','again'].includes(draft.dialogue))draft.pendingTurn={id:randomUUID(),kind:'drawing',source:'unlock'}
   const {day,page,job,levels,dialogue,energy,mood}=draft
   const context={...t,mode:'chat',character,world:require('./world-memory').context(draft),...memory.prompt(log,user,input.x,day,recentTurns),recent:log.turns.slice(-recentTurns).map(({turnId,text,reply})=>({turnId,text,reply:spoken(reply)})),state:{tvConnected:!!draft.tvConnected,tvStage:draft.tvStage,events:draft.lifeEvents?.slice(-eventLimit),lastJournal:draft.logs?.[0],day,page,job,levels,dialogue,energy,mood},pending:draft.pendingTurn??null}
   const response=await limited(provider,context,timeout)
   if(running.get(user)!==ticket)throw Error('Superseded turn')
   if(!validText(spoken(response?.reply),2000))throw Error('Invalid reply')
   t.reply=require('./world-memory').groundReply(context.world,spoken(response.reply))
   if(safety.unsafe(t.reply))return act(draft,{...input,a:'message'},{user,managedReply:safety.fallback,model:{usage:response.usage}})
   let decision
   try{decision=await limited(manager,{...context,reply:t.reply},timeout,"manager")}catch{}
   if(running.get(user)!==ticket)throw Error('Superseded turn')
   const updated=act(draft,{...input,a:'message'},{user,managedReply:t.reply,model:{usage:response.usage}})
   reduce(updated,decision,t)
   updated.conversation.turns.push(t)
   await memory.flush(updated.conversation,user)
   if(running.get(user)!==ticket)throw Error("Superseded turn")
   return updated
  }finally{if(running.get(user)===ticket)running.delete(user)}
 }
}
module.exports=conversation
