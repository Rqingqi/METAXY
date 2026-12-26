const assert=require('node:assert/strict')
const {initial,act,view}=require('./server')
const conversation=require('./conversation')
async function test(){
 let s={...initial(),page:'home',job:'books',levels:3,tvConnected:true}
 let result,delay=0
 const calls=[]
 const turn=conversation(async x=>{calls.push(x);return {reply:'reply '+x.text}},async x=>{
  assert.equal(x.reply,'reply '+x.text)
  if(delay)await new Promise(r=>setTimeout(r,delay))
  return {user:x.user,sessionId:x.sessionId,turnId:x.turnId,proposalId:x.pending?.id,memories:['candidate'],player:'uncertain',kid:'uncertain',...result}
 },35)
 const send=async(text,intent,action,extra={})=>{
  result={intent,action,...extra}
  s=await turn(s,{a:'message',v:s.v,x:text},'A',act)
  assert.equal(s.message.reply,'reply '+text)
 }
 const yes={player:'yes'},job={...yes,target:'cafe'},both={...job,kid:'yes'}
 await send('提到画画','drawing','ask')
 assert.equal(s.dialogue,'invite');assert.ok(!s.drawing)
 await send('暂时没想好','drawing','start')
 assert.ok(!s.drawing)
 await send('可以','drawing','start',yes)
 assert.ok(s.drawing)
 await send('直接告诉我','answer','reveal',yes)
 assert.equal(s.dialogue,'again')
 await send('不想继续','drawing','start',{player:'no'})
 assert.equal(s.dialogue,'chat')
 await send('画画','drawing','ask')
 await send('可以','drawing','start',yes)
 const raw='  说说你今天的事  '
 await send(raw,'topic','close')
 assert.equal(calls.filter(x=>x.text===raw).length,1)
 assert.equal(s.drawing,undefined)
 await send('换到咖啡店','job','propose',job)
 const id=s.pendingTurn.id
 await send('等待','job','change',job)
 await send('错目标','job','change',{...both,target:'market'})
 await send('错账号','job','change',{...both,user:'B'})
 await send('迟到','job','change',{...both,turnId:'old'})
 await send('越权','job','buy',both)
 assert.equal(s.job,'books')
 await send('反悔','job','change',{...both,player:'no'})
 assert.equal(s.pendingTurn,undefined)
 await send('新提议','job','propose',job)
 await send('旧同意','job','change',{...both,proposalId:id})
 assert.equal(s.job,'books')
 await send('小崽拒绝','job','change',{...job,kid:'no'})
 assert.equal(s.pendingTurn,undefined)
 await send('再提议','job','propose',job)
 delay=70
 await send('超时','job','change',both)
 assert.equal(s.job,'books')
 delay=0
 const old=s.v
 await send('双方同意','job','change',both)
 assert.equal(s.job,'cafe')
 await assert.rejects(turn(s,{a:'message',v:old,x:'replay'},'A',act))
 await assert.rejects(turn(s,{a:'message',v:s.v,x:'cross'},'B',act))
 assert.equal(s.conversation.turns.length,calls.length)
 assert.ok(calls.at(-1).recent.length<=10)
 assert.ok(!JSON.stringify(view(s)).includes('candidate'))
 assert.equal(s.conversation.turns.at(-1).memories[0],'candidate')
 console.log('PASS managed turns, consent, topic, denial, cancellation, job binding, timeout, replay and isolation')
}
test().catch(e=>{console.error(e);process.exitCode=1})
async function race(){
 const base={...initial(),page:'home',job:'books',pendingTurn:{id:'p',kind:'job',job:'books',target:'cafe'}}
 let release,started
 const ready=new Promise(r=>started=r)
 const turn=conversation(async()=>({reply:'ok'}),async x=>{
  if(x.text==='change'){started();await new Promise(r=>release=r)}
  return {...x,intent:x.text==='change'?'job':'cancel',action:x.text==='change'?'change':'close',kid:'yes',player:'yes',memories:[],target:'cafe',proposalId:'p'}
 })
 const go=x=>turn(base,{a:'message',x,v:base.v},'A',act)
 const old=go('change')
 await ready
 await assert.rejects(go('change'))
 const current=await go('cancel')
 release()
 await assert.rejects(old)
 assert.equal(current.job,'books')
 assert.equal(current.pendingTurn,undefined)
 console.log('PASS duplicate in flight and late consent after cancellation')
}
race().catch(e=>{console.error(e);process.exitCode=1})
