if(require.main===module&&require('./runtime').relaunch(__filename))return
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {once}=require('node:events')
const {startServer,initial,act}=require('./server')
const {DatabaseSync}=require('node:sqlite')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mx-readiness-'))
const open=require('./storage')
const origin='http://127.0.0.1:3274'
let calls=0,cookie='',s,soupRequest
const server=startServer(3274,null,async input=>{
 calls++
 if(input.mode==='soup'){soupRequest=input;return {reply:'是'}}
 if(input.text==='等待超时')return new Promise(()=>{})
 return {reply:'好',usage:{total_tokens:200000}}
},null,undefined,{dir,testMode:true,timeout:100,sweepMs:150})
async function post(a,x,status=200){
 const r=await fetch(origin+'/api',{method:'POST',headers:{cookie,origin,connection:'close','Content-Type':'application/json'},body:JSON.stringify({a,x,v:s?.v})})
 assert.equal(r.status,status,a)
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 if(r.ok)s=await r.json()
}
async function run(){
 await once(server,'listening')
 assert.ok((await (await fetch(origin+'/healthz')).json()).ok)
 const user={user:'fixture',password:'test-pass-123'}
 await post('register',user)
 const store=open(dir)
 const seed={...initial(),v:1,levels:3,mood:70,page:'home',tvConnected:true,power:200000}
 store.save(user.user,seed,0,'seed')
 await post('login',user)
 await post('message','测试电量')
 assert.equal(s.power,0)
 await post('message','没电了',409)
 assert.equal(calls,1)
 await post('recharge')
 assert.deepEqual([s.coins,s.power],[4,200000])
 await post('recharge',null,400)
 await post('message','等待超时',503)
 assert.equal(store.pending(user.user).text,'等待超时')
 await post('message','重试')
 assert.equal(store.pending(user.user),undefined)
 await post('tvOpen')
 await post('tvSelect','soup')
 assert.ok(s.soup.choose)
 await post('soupRole','主持人')
 const solution=s.soup.solution
 assert.ok(solution)
 assert.equal(store.read(user.user).state.soup,undefined)
 await post('soupAsk','本局独有的标记')
 assert.ok(soupRequest)
 assert.ok(!JSON.stringify(soupRequest).includes(solution))
 const db=new DatabaseSync(path.join(dir,'metaxy.sqlite'))
 assert.doesNotMatch(db.prepare('SELECT save FROM saves').get().save,/本局独有的标记|solution|keypoints/)
 await post('tvExit')
 const now=store.read(user.user).state
 assert.equal(now.playedSoup.length,1)
 assert.ok(!JSON.stringify(now).includes(solution))
 assert.ok(now.chatDue>Date.now()+7190000)
 store.save(user.user,{...now,v:now.v+1,chatDue:1},now.v,'clock')
 await new Promise(r=>setTimeout(r,600))
 const ended=store.read(user.user).state
 assert.equal(ended.page,'journal')
 assert.equal(ended.logs.length,1)
 await post('login',user)
 assert.equal(s.logs.length,1)
 db.close();store.close()
 console.log('PASS power, recharge, timeout, soup isolation, idle journal and health endpoint')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
