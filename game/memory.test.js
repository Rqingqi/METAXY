const assert=require('node:assert/strict')
const memory=require('./memory')
const {view,initial,act}=require('./server')
async function test(){
 const log={id:'session',user:'test',turns:[]}
 const add=(day,text,reply)=>log.turns.push({day,text,reply,turnId:String(log.turns.length+1),sessionId:log.id,user:log.user})
 add(1,'想去书店','好啊')
 const event={type:'plan',summary:'玩家提议去书店，小崽同意。',confidence:0.95,sourceIds:['1','2']}
 const plugin=memory({batchSize:2,summarize:async input=>{
  assert.equal(input.turns[1].reply,'出发吧')
  return [event,event]
 }})
 await plugin.flush(log,'test')
 assert.equal(log.processed,undefined)
 add(1,'我们走吧','出发吧')
 await Promise.all([plugin.flush(log,'test'),plugin.flush(log,'test')])
 assert.equal(log.events.length,1)
 assert.equal(log.events[0].method,'summary')
 assert.throws(()=>plugin.recall(log,'other'))
 assert.equal(view({...initial(),conversation:log}).conversation,undefined)
 add(2,'还是不去了','好的')
 const bad=memory({summarize:()=>[{...event,sourceIds:['outside']}]})
 await bad.flush(log,'test',true)
 assert.equal(log.events[1].method,'extract')
 assert.deepEqual(log.events[1].sourceIds,['3'])
 add(2,'明天再去','好')
 await memory({timeout:5,summarize:()=>new Promise(()=>{})}).flush(log,'test',true)
 assert.equal(log.events[2].method,'extract')
 const turn=require('./conversation')(async data=>{
  assert.equal(data.memory.length,1)
  assert.match(data.memory[0].summary,/明天再去/)
  return {reply:'记得'}
 },async()=>null)
 const state=await turn({...initial(),page:'home',conversation:log},{a:'message',v:0,x:'还记得吗'},'test',act)
 assert.equal(state.conversation.turns.length,5)
 assert.equal(log.turns.length,4)
 const sample={id:'local',user:'sample',turns:[{user:'sample',sessionId:'local',turnId:'1',text:'第一点，收藏消息是收藏的用户的消息！！！！，第二点，入住邀请函是发给小崽的，小崽只是拍给我们看',reply:null}]}
 await memory({allowPartial:true}).flush(sample,'sample',true)
 assert.equal(sample.events.length,2)
 assert.match(sample.events[0].summary,/用户的消息/)
 assert.match(sample.events[1].summary,/发给小崽/)
 console.log(sample.events.map(e=>e.summary))
 console.log('PASS memory batching, deduplication, isolation, validation, timeout and recall')
}
test().catch(e=>{console.error(e);process.exitCode=1})
