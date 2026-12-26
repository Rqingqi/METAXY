if(require.main===module&&require('./runtime').relaunch(__filename))return
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {act,initial,startServer}=require('./server')
const before={...initial(),page:'result',job:'books',run:3,outing:true,friends:['books']}
const go=(s,a,x)=>act(s,{v:s.v,a,x})
const random=Math.random
try{
 Math.random=()=>0
 const q=go(before,'exit')
 assert(q.afterShift.ask)
 const late={...q,afterShift:{...q.afterShift,until:Date.now()-1}}
 assert.throws(()=>go(late,'afterReply','在'))
 assert(go(late,'returnHome').message.away)
 const answered=go(q,'afterReply','在呀')
 answered.afterShift.until=1
 const ready=go(answered,'afterReply','去书店看看')
 assert.equal(ready.afterShift.dest,'books')
 const rolls=[.9,.9,.9,.74,.8]
 Math.random=()=>rolls.shift()
 const visit=go(ready,'visit','books')
 assert.equal(visit.library[0],1)
 assert.equal(visit.coins,4.75)
 assert.equal(visit.job,'books')
 assert.equal(rolls.length,0)
 Math.random=()=>.99
 assert(!go(before,'exit').afterShift.ask)
}finally{Math.random=random}
async function run(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mx-evening-'))
 const server=startServer(3269,null,null,null,undefined,{dir,testMode:true})
 const origin='http://127.0.0.1:3269'
 let cookie='',s={}
 const user={user:'EveningTest',password:'test-fixture'}
 async function post(a,x){
  const res=await fetch(origin+'/api',{method:'POST',headers:{cookie,origin,connection:'close','Content-Type':'application/json'},body:JSON.stringify({a,x,v:s?.v})})
  assert.equal(res.status,200,a)
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
  s=await res.json()
 }
 try{
  await post('register',user)
  await post('create',{look:[0,0,0,0],name:'初'})
  for(const x of ['', '旅人','😊','','','',''])await post('next',x)
  await post('message','我喜欢红茶')
  await post('logout')
  await post('login',user)
  await post('finish')
  assert.match(s.logs[0],/红茶/)
  await post('sleep')
  await post('logout')
  await post('login',user)
  assert.equal(s.page,'end')
  await post('wake')
  assert.equal(s.page,'home')
  assert.equal(s.day,2)
  assert.equal(s.energy,100)
  assert.equal(s.logs.length,1)
  const oldV=s.v-1
  const stale=await fetch(origin+'/api',{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify({a:'wake',v:oldV})})
  assert.equal(stale.status,409)
  await post('finish')
  await post('sleep')
  await post('wake')
  assert.equal(s.day,3)
  assert.equal(s.logs.length,2)
  await post('shift','books')
  assert.equal(s.page,'solo')
  console.log('PASS wake after reconnect, stale wake, day 3 and next shift')
  assert.match(s.logs[1],/红茶/)
 }finally{
  await new Promise(resolve=>server.close(resolve))
  fs.rmSync(dir,{force:true,recursive:true})
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})

