if(require.main===module&&require('./runtime').relaunch(__filename))return
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {act,initial,view}=require('./server')
const world=require('./world-memory')
const conversation=require('./conversation')
const open=require('./storage')
async function test(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mx-world-'))
 const user='WorldTest'
 let store=open(dir),s=initial()
 store.create({user,state:s,salt:'test',hash:'test'})
 function go(a,x){
  const next=act(s,{a,x,v:s.v})
  assert.ok(store.save(user,next,s.v,a))
  s=next
 }
 assert.deepEqual(world.context(s).known,[])
 go('create',{name:'小芽',look:[0,1,2]})
 for(const x of ['', '旅人','😊','','','',''])go('next',x)
 assert.equal(s.page,'home')
 assert.equal(s.friends,undefined)
 assert.equal(world.context(s).known.find(p=>p.name==='忒弥斯').friend,false)
 assert.equal(world.groundReply(world.context(s),'我不认识麦恩。'),'我不认识麦恩。')
 go('job','cafe')
 for(let i=0;i<3;i++){
  if(i)go('again')
  for(let j=0;j<3;j++)go('serve',s.order)
 }
 go('exit')
 const random=Math.random
 try{Math.random=()=>0;go('visit','books')}finally{Math.random=random}
 const people=world.context(s).known
 assert.equal(people.find(p=>p.name==='麦恩').friend,false)
 assert.equal(people.find(p=>p.name==='祝玖').shifts,1)
 assert.equal(people.find(p=>p.name==='祝玖').friend,true)
 assert.equal(world.context(s).books[0].readSessions,0)
 assert.throws(()=>go('readBook',1))
 go('readBook',0)
 go('rest')
 assert.match(s.logs[0],/翻读了《爱》/)
 assert.doesNotMatch(s.logs[0],/读完/)
 assert.equal(view(s).reading[0].sessions,1)
 store.close()
 store=open(dir)
 s=store.read(user).state
 const turn=conversation(async input=>{
  const prompt=JSON.stringify(input.messages)
  assert.match(prompt,/站台接我的临时向导/)
  assert.match(prompt,/《爱》/)
  assert.equal(input.world.books[0].readSessions,1)
  return {reply:'我不认识忒弥斯。'}
 },async input=>{
  assert.match(input.reply,/站台/)
  return null
 })
 const updated=await turn(s,{a:'message',v:s.v,x:'你读完《爱》了，忒弥斯是谁？'},user,act)
 assert.equal(updated.reading[0].sessions,1)
 assert.match(updated.message.reply,/站台/)
 assert.equal(updated.conversation.turns.at(-1).reply,updated.message.reply)
 assert.equal(updated.relationships.player.chats,1)
 assert.deepEqual(world.context(initial()).books,[])
 store.close()
 console.log('PASS confirmed NPC relationships, book acquisition, reading, journal, reload and grounded reply')
}
test().catch(e=>{console.error(e);process.exitCode=1})
