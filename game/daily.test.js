if(require.main===module&&require('./runtime').relaunch(__filename))return
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {once}=require('node:events')
const {startServer}=require('./server')
const open=require('./storage')
const {DatabaseSync}=require('node:sqlite')
const {gunzipSync}=require('node:zlib')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mx-daily-'))
const origin='http://127.0.0.1:3258'
const user={user:'DayTest',password:'local-fixture'}
let server,cookie='',state={},lastPrompt
async function start(){
 server=startServer(3258,null,async input=>{
  if(input.text==='在吗')throw Error('disconnected')
  lastPrompt=input.messages
  return {reply:'收到'+input.text}
 },null,undefined,{testMode:true,dir})
 await once(server,'listening')
}
async function post(a,x,status=200){
 const r=await fetch(origin+'/api',{method:'POST',headers:{cookie,origin,connection:'close','Content-Type':'application/json'},body:JSON.stringify({a,x,v:state?.v})})
 assert.equal(r.status,status)
 if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 if(r.ok)state=await r.json()
}
async function run(){
 await start()
 await post('register',user)
 assert.match(cookie,/^mx_ds=/)
 await post('create',{look:[0,1,2,0],name:'初'})
 for(const x of ['', '旅人','😊','','','',''])await post('next',x)
 await post('message','我喜欢红茶')
 await post('message','我今天看了一本书')
 const completed=state.message
 await post('message','在吗',503)
 await new Promise(r=>server.close(r))
 await start()
 await post('login',user)
 assert.deepEqual(state.message,completed)
 assert.equal(state.pendingMessage.text,'在吗')
 const store=open(dir)
 const log=()=>store.read(user.user).state.conversation
 assert.equal(log().turns.length,2)
 await post('message','我想去书店')
 assert.equal(state.pendingMessage,undefined)
 assert.equal(log().turns.length,3)
 await post('rest')
 assert.equal(state.day,2)
 assert.equal(state.message,undefined)
 assert.equal(log().turns.length,0)
 assert.ok(log().lastDay.highlights.some(x=>x.includes('看了一本书')))
 const db=new DatabaseSync(path.join(dir,'metaxy.sqlite'))
 const rows=db.prepare('SELECT * FROM daily_archive').all()
 assert.equal(rows.length,1)
 const archived=JSON.parse(gunzipSync(rows[0].detail))
 assert.equal(archived.turns.length,3)
 assert.equal(archived.changes.filter(c=>c.action==='message').length,3)
 assert.equal(db.prepare('SELECT COUNT(*) n FROM day_changes').get().n,0)
 await post('message','我喜欢什么茶？')
 assert.match(JSON.stringify(lastPrompt),/红茶/)
 assert.doesNotMatch(JSON.stringify(lastPrompt),/收到我今天/)
 assert.equal(log().turns.length,1)
 await post('finish')
 await post('sleep')
 assert.equal(db.prepare('SELECT COUNT(*) n FROM daily_archive').get().n,2)
 assert.ok(store.history(user.user,'前天看了什么书',3).some(e=>e.text.includes('看了一本书')))
 assert.deepEqual(store.history('Different','前天看了什么书',3),[])
 assert.deepEqual(store.history(user.user,'火星轨道',3),[])
 store.close()
 db.close()
 console.log('PASS interrupted reply, persisted latest pair, daily summaries, cold archives and next-day recall')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server?.close())
