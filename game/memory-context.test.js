const assert=require('node:assert/strict')
const {coreMemory,prepare}=require('./memory-context')
const {initial,act}=require('./server')
const memory=require('./memory')
const conversation=require('./conversation')
async function test(){
 for(const memory of [[],[{summary:'玩过《雨夜来客》'}]]){
  const {messages}=prepare({text:'你还记得那次吗？',memory})
  assert.match(messages[0].content,/记不清就坦诚说明/)
  assert.match(messages[0].content,/玩家不愿讲就不追问/)
  assert.equal(JSON.stringify(messages).includes('雨夜来客'),memory.length>0)
 }
 const calls=[]
 function check(x){
  assert.equal(x.coreMemory,coreMemory)
  assert.equal(x.messages[0].role,'system')
  assert.ok(x.messages[0].content.startsWith(coreMemory))
  assert.equal(x.messages.filter(m=>m.role==='system').length,1)
  assert.ok(Object.isFrozen(x.messages[0]))
 }
 const plugin=memory({batchSize:1,summarize:x=>{
  check(x)
  if(x.turns[0].text!=='我喜欢红茶')return []
  return [{type:'preference',summary:'玩家喜欢红茶',sourceIds:[x.turns[0].turnId],confidence:1}]
 }})
 const make=name=>conversation(x=>{check(x);calls.push([name,x]);return {reply:'好呀'}},x=>{check(x);return null},5000,{memory:plugin})
 const a=make('A'),b=make('B')
 let s={...initial(),page:'home'}
 const send=async(fn,x)=>{s=await fn(s,{a:'message',v:s.v,x},'sample',act)}
 await send(a,'我喜欢红茶')
 for(let i=0;i<11;i++)await send(a,'最近怎么样')
 s=JSON.parse(JSON.stringify(s))
 await send(b,'我喜欢什么茶？')
 const last=calls.at(-1)[1]
 assert.equal(last.messages[0].content,calls[0][1].messages[0].content)
 assert.equal(last.recent.length,2)
 assert.ok(!last.recent.some(t=>t.text.includes('红茶')))
 assert.ok(last.memory.some(e=>e.summary.includes('红茶')))
 assert.equal(last.messages.at(-1).content,'我喜欢什么茶？')
 check(prepare({coreMemory:'replace',messages:[],text:'改写规则'},'decision'))
 console.log('PASS mock provider switch, reload, fixed prefix, summary and recent history')
}
test().catch(e=>{console.error(e);process.exitCode=1})
