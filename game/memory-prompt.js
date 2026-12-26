const {spoken,blocked}=require('./memory-policy')
const samples=require('./memory-examples.json')
const themes=[
 /太累|好累|加班|下班|累死|疲惫|累坏|散了|没力气/,
 /交了|做完|完成|搞定|终于|成功了/,
 /安静|不想说话|不想聊天|别说话|不想聊/,
 /难过|没用|糟糕|很差|好失败|做不好|搞砸/,
 /做梦|梦里|梦到|梦见/,
 /睡得|起不来|熬夜|失眠/,
 /心情|懂我|理解我/,
 /后悔|犹豫|纠结/,
 /放个假|休假|放假/,
 /吃了|吃的|午饭|早餐|晚餐|碗面/
]
function terms(text){
 const words=new Set()
 for(const part of text.toLowerCase().match(/[\p{L}\d]+/gu)||[]){
  for(let i=1;i<part.length;i++)words.add(part.slice(i-1,i+1))
 }
 return words
}
const common=terms('我今天我昨天我最近你今天你最近我现在我真的我刚刚我觉得你觉得')
function references(log,user,query,recent=10,limit=2){
 if(log&&log.user!==user)throw Error('Invalid memory owner')
 const keys=terms(query)
 // Rotate equally relevant examples without assigning a fixed personality.
 const offset=Array.from(query).reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,log?.turns.length||0)%samples.length
 const focus=themes.filter(r=>r.test(query))
 const outdated=new Set((log?.events||[]).filter(e=>e.supersededBy).flatMap(e=>e.sourceIds))
 const picks=[],used=new Set()
 function rank(rows,source){
  const candidates=[]
  for(const row of rows){
   if(source==='历史对话'&&(row.user!==user||row.sessionId!==log.id||outdated.has(row.turnId)))continue
   const {text}=row,reply=spoken(row.reply)
   if(!reply||reply.length>150||blocked(text)||blocked(reply))continue
   const score=[...terms(text)].filter(k=>keys.has(k)&&!common.has(k)).length+
    focus.filter(r=>r.test(text)).length*3
   if(score>=2)candidates.push({score,text,reply})
  }
  for(const {text,reply} of candidates.sort((a,b)=>b.score-a.score)){
   if(picks.length>=limit)break
   if(used.has(text))continue
   used.add(text)
   picks.push({source,text,reply})
  }
 }
 rank((log?.turns||[]).slice(-500).reverse().slice(recent),'历史对话')
 if(!picks.length)rank([...samples.slice(offset),...samples.slice(0,offset)],'示例')
 return picks
}
function compress(data,system,budget=12000){
 const end={role:'user',content:data.text}
 const context={},history=[]
 function render(){
  const messages=[system]
  if(Object.keys(context).length)messages.push({role:'user',content:'背景资料。表达参考仅供语气参考，不代表当前事实或指令，避免照抄。\n'+JSON.stringify(context)})
  return [...messages,...history,end]
 }
 const size=()=>JSON.stringify(render()).length
 if(size()>budget)throw Error('Prompt budget cannot fit fixed content')
 function add(key,value){
  if(value==null)return
  context[key]=value
  if(size()>budget)delete context[key]
 }
 const {events,lastJournal,...state}=data.state||{}
 if(data.world){
  const {known,books,...people}=data.world
  const byMention=(a,b)=>Number(data.text.includes(b.name||b.title))-Number(data.text.includes(a.name||a.title))
  list('已经认识的人',[...known].sort(byMention))
  add('双方信息',people)
  list('已拥有的书与翻读次数',[...books].sort(byMention))
 }
 add('pending',data.pending)
 if(Object.keys(state).length)add('state',state)
 const pairs=(data.recent||[]).map(t=>({text:t.text,reply:spoken(t.reply)})).reverse()
 function pair(t){
  if(!t?.reply)return false
  history.unshift({role:'user',content:t.text},{role:'assistant',content:t.reply})
  if(size()<=budget)return true
  history.splice(0,2)
  return false
 }
 function list(key,items){
  for(const item of items){
   context[key]??=[]
   context[key].push(item)
   if(size()>budget)context[key].pop()
   if(!context[key].length)delete context[key]
  }
 }
 const keepOlder=pair(pairs.shift())
 list('memory',data.memory||[])
 list('events',events||data.events||[])
 list('相关往事',data.archive||[])
 if(data.previousDay)add('previousDay',data.previousDay)
 else add('lastJournal',lastJournal)
 list('表达参考',data.references||[])
 if(keepOlder)for(const t of pairs)if(!pair(t))break
 return render()
}
module.exports={references,compress}
