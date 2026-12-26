if(require.main===module&&require('./runtime').relaunch(__filename))return
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {startServer,initial}=require('./server')
const {once}=require('node:events')
async function run(){
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mx-host-'))
 const origin='http://127.0.0.1:3287',request=global.fetch
 let server,cookie='',state,calls=0
 const hosted={service:'deepseek',key:'mock-key-only',model:'test-model',users:'demo_judge'}
 global.fetch=async(url,opts)=>{
  calls++
  assert.equal(url,'https://api.deepseek.com/chat/completions')
  assert.equal(opts.headers.Authorization,'Bearer '+hosted.key)
  return {ok:true,json:async()=>({choices:[{message:{content:'收到'}}]})}
 }
 async function post(a,x){
  const r=await request(origin+'/api',{method:'POST',headers:{cookie,origin,connection:'close','Content-Type':'application/json'},body:JSON.stringify({a,x,v:state?.v})})
  const text=await r.text()
  assert.equal(r.status,200)
  assert.ok(!text.includes(hosted.key))
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  state=JSON.parse(text)
 }
 try{
  const user={user:hosted.users,password:'test-only-pass'}
  server=startServer(3287,null,null,null,undefined,{dir,testMode:true})
  await once(server,'listening')
  await post('register',user)
  await new Promise(r=>server.close(r))
  const db=require('./storage')(dir)
  db.save(user.user,{...initial(),v:1,page:'home',mood:70,power:20000},0,'seed');db.close()
  server=startServer(3287,null,null,null,undefined,{dir,testMode:true,hosted})
  await once(server,'listening')
  await post('login',user)
  assert.equal(state.modelReady,true)
  await post('message','你好')
  assert.equal(state.message.reply,'收到')
  await post('logout')
  await post('register',{...user,user:'ordinary'})
  assert.equal(state.modelReady,false)
  assert.equal(calls,1)
 }finally{global.fetch=request;await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
