const assert=require('node:assert/strict')
const fs=require('node:fs')
const {initial,act,view}=require('./server')
const bank=require('../Demo-Art01/Guess100/Answers.json')
let s={...initial(),page:'home'}
function doAction(a,x){s=act(s,{v:s.v,a,x});return view(s)}
assert.throws(()=>doAction('draw'))
s.levels=1
assert.equal(doAction('message','我们玩点游戏吧').dialogue,'chat')
s.tvConnected=true
assert.equal(doAction('message','我们玩点游戏吧').tvStage,'choose')
assert.equal(doAction('message','不玩了').dialogue,'chat')
doAction('message','你画我猜')
doAction('message','好呀')
assert.equal(doAction('message','  今天过得怎么样  ').message.text,'  今天过得怎么样  ')
assert.equal(s.drawing,undefined)
s.remaining=[]
doAction('message','猜画')
const ids=new Set()
for(let i=0;i<bank.length;i++){
 assert.ok(['again','invite'].includes(s.dialogue))
 const d=doAction('message','继续').drawing
 const item=bank.find(q=>q.id===d.id)
 assert.ok(fs.existsSync('../'+d.image))
 assert.equal(d.answer,undefined)
 assert.equal(view(s).remaining,undefined)
 ids.add(d.id)
 if(i%3===0){
 for(let j=1;j<=3;j++){
 const response=doAction('message','我猜没想到').drawing
 assert.deepEqual(response.hints,item.hints.slice(0,j))
 if(j<3)assert.equal(response.answer,undefined)
 }
 }else doAction('message',i%3===1?'我要答案':'我猜'+item.answer)
 assert.equal(s.drawing.answer,item.answer)
 assert.equal(s.energy,100)
}
assert.equal(ids.size,bank.length)
console.log('PASS',ids.size,'drawings, answers, hints, unlock, energy')
async function checkHandoff(){
 const route=require('./modules/guess').route
 const calls=[]
 const provider=async payload=>{calls.push(payload);return {reply:'本地测试'}}
 let state={...initial(),page:'home',levels:3,tvConnected:true}
 for(const text of ['你学会画画啦？','好呀','我猜一只兔子','直接揭晓答案','再来一局']){
  const model=await route(state,text,provider,'test')
  state=act(state,{a:'message',x:text,v:state.v},{model})
 }
 assert.equal(state.dialogue,'guess')
 assert.equal(calls.length,0)
 const text='  我们聊聊今天吃了什么吧  '
 const model=await route(state,text,provider,'test')
 state=act(state,{a:'message',x:text,v:state.v},{model})
 assert.deepEqual(calls,[{text,mode:'chat',closed:true,user:'test'}])
 assert.equal(state.drawing,undefined)
 assert.equal(state.dialogue,'chat')
 assert.equal(state.message.reply,'本地测试')
 console.log('PASS single original-text handoff to mock provider')
}
checkHandoff().catch(e=>{console.error(e);process.exitCode=1})
