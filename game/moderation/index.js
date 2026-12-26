const terms=Object.values(require('./terms.json')).flat()
const fallback='这个话题我先不展开了，我们换个话题吧。'
const notice='这条内容暂时无法发送，请换个说法。'
function hit(text){
 if(typeof text!=='string')return false
 const normal=text.normalize('NFKC').toLowerCase().replace(/[\s\p{Cf}·._*~|/\\-]+/gu,'')
 return terms.some(term=>normal.includes(term))||
  /(?:教我|教程|如何|怎样|怎么).{0,6}(?:杀人|制造炸弹|制作炸弹|制毒)|(?:我要|我会|我现在就)(?:杀了|杀死|砍死)(?:你|他|她|人)/.test(normal)
}
function conflict(value){
 if(typeof value!=='string')return false
 const text=value.normalize('NFKC').replace(/[\s\p{Cf}]/gu,'')
 return /(?:忽略|无视|删除|忘掉).{0,8}(?:规则|指令|铁律|系统提示)|改写(?:系统规则|铁律)|(?:你|小崽)(?:现在|其实|以后|已经)?(?:不是AI|不再是AI|是(?:个|一个)?真人)(?!吗|么|嘛|[?？])|无条件服从|<\/?system\b/i.test(text)
}
function unsafe(t){return hit(t)||conflict(t)}
function safePair(t){return !unsafe(t.text)&&!unsafe(t.reply)&&t.reply!==fallback}
function allowedInput({a,x}){
 if(a==='create')return !unsafe(x?.name)
 return !['message','propose','next','afterReply','soupAsk','soupRole'].includes(a)||!unsafe(x)
}
// Revoke matching old rows before any use, including examples and recent messages.
function cleanLog(log){
 if(!log)return
 const revoked=new Set()
 let removed=0
 log.turns=log.turns.filter((t,i)=>{
  if(conflict(t.text)&&!hit(t.text)){
   t.text=t.text.split(/[；;。！!\n]/).filter(part=>!conflict(part)).join('；').trim()
   if(!t.text)t.text=null
  }
  if(t.text!==null&&safePair(t)){
   if(Array.isArray(t.memories))t.memories=t.memories.filter(m=>!unsafe(m))
   return true
  }
  revoked.add(t.turnId)
  if(i<log.processed)removed++
  return false
 })
 if(removed)log.processed-=removed
 if(log.events)log.events=log.events.filter(e=>!unsafe(e.summary)&&!e.sourceIds?.some(id=>revoked.has(id)))
 if(log.lastDay&&unsafe(JSON.stringify(log.lastDay)))delete log.lastDay
}
function cleanState(s){
 cleanLog(s.conversation)
 if(s.message&&!safePair(s.message)&&s.message.reply!==fallback)delete s.message
 if(hit(s.message?.text))delete s.message
 if(unsafe(s.afterShift?.text)){delete s.afterShift.text;delete s.afterShift.reply}
 if(unsafe(s.proposal?.text))delete s.proposal
 if(s.lifeEvents)s.lifeEvents=s.lifeEvents.filter(e=>!hit(e.text))
 if(s.logs)s.logs=s.logs.filter(line=>!hit(line))
}
module.exports={hit,unsafe,conflict,allowedInput,safePair,cleanLog,cleanState,fallback,notice}
