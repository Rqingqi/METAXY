const assert=require('node:assert/strict')
const memory=require('./memory')()
const {prepare,coreMemory}=require('./memory-context')
const {context}=require('./world-memory')
const log={id:'c',user:'tester',turns:[],events:Array.from({length:1000},(_,n)=>({summary:'玩家收集徽章编号'+n,day:1}))}
log.events.push({summary:'玩家喜欢红茶',day:1},{summary:'玩家喜欢咖啡',day:1,supersededBy:'changed'},{summary:'玩家不喜欢咖啡',day:2})
const world=context({page:'home',look:[0,0,0],player:'晓',met:['books','market'],library:{1:1,3:1}})
const state={day:2,events:[{text:'今天和你一起跑酷。',day:2},{text:'去书店见到了麦恩。',day:2}]}
function ask(text,mode='chat'){
 const payload=prepare({text,...memory.prompt(log,log.user,text,2),world,state},mode)
 assert.ok(payload.messages[0].content.startsWith(coreMemory))
 return JSON.stringify(payload.messages)
}
for(const mode of ['chat','manager']){
 const npc=ask('忒弥斯是谁？',mode)
 assert.match(npc,/站台接我的临时向导/)
 assert.doesNotMatch(npc,/珏月|麦恩|绯色天空|徽章|红茶|跑酷/)
 const book=ask('看过《绯色之诗》吗？',mode)
 assert.match(book,/readSessions/)
 assert.doesNotMatch(book,/绯色天空|珏月|麦恩/)
 const drink=ask('我喜欢咖啡吗？',mode)
 assert.match(drink,/玩家不喜欢咖啡/)
 assert.doesNotMatch(drink,/玩家喜欢咖啡|红茶|徽章/)
 const unrelated=ask('火星轨道',mode)
 assert.doesNotMatch(unrelated,/红茶|咖啡|徽章|绯色天空|忒弥斯|麦恩|跑酷/)
}
assert.equal(memory.prompt(log,'tester','徽章',2).memory.length,5)
assert.equal(memory.prompt(log,'tester','火星轨道',2).memory.length,0)
log.turns.push({user:'tester',sessionId:'c',text:'忒弥斯是谁',reply:'接我的临时向导。'})
assert.match(ask('她呢？'),/站台接我的临时向导/)
console.log('PASS 1003 records, zero hits, top five, NPC, book, correction, follow-up and manager')
