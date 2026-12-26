if(require.main===module&&require('./runtime').relaunch(__filename))return
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {startServer}=require('./server')
process.env.GAME_DATA=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'mx-test-'))
const server=startServer(3219)
server.once('listening',async()=>{
 const origin='http://127.0.0.1:3219'
 let cookie='',state={}
 async function post(a,x,code=200){
  const r=await fetch(origin+'/api',{method:'POST',headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify({a,x,v:state?.v})})
  assert.equal(r.status,code)
  cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie
  if(r.ok)state=await r.json()
 }
 try{
 const font=await fetch(origin+'/Demo-Art01/Panels03/fusion-pixel-12px-proportional-zh_hans.ttf.woff2')
 assert.equal(font.headers.get('content-type'),'font/woff2')
 const legacy={user:'LegacyDemo',password:'mock-legacy-only'}
 const oldState={...require('./server').initial(),page:'home',tokens:1100}
 const salt='test-only'
 const hash=require('node:crypto').scryptSync(legacy.password,salt,64).toString('hex')
 const file=require('node:path').join(process.env.GAME_DATA,'user-legacydemo.json')
 const raw=JSON.stringify({user:legacy.user,salt,hash,state:oldState})
 fs.writeFileSync(file,raw)
 await post('login',{...legacy,password:'wrong-password'})
 assert.ok(state.error)
 const inspection=require('./storage')(process.env.GAME_DATA)
 assert.equal(inspection.read(legacy.user).legacy,true)
 await post('register',legacy)
 assert.ok(state.error)
 await post('login',legacy)
 assert.equal(state.tokens,1100)
 assert.equal(inspection.read(legacy.user).legacy,undefined)
 inspection.close()
 await post('gift','一小束花')
 await post('logout')
 await post('login',{...legacy,user:'legacydemo'})
 assert.equal(state.tokens,900)
 assert.deepEqual(state.gifts,['一小束花'])
 assert.equal(fs.readFileSync(file,'utf8'),raw)
 await post('logout')
 const user={user:'testplayer',password:'test-only-123'}
 await post('register',user)
 await post('create',{look:[0,1,2,3],name:'芽'})
 for(const x of ['', '旅人','😊','','','',''])await post('next',x)
 await post('buy',6)
 await post('gift','星屑灯')
 await post('wear',2)
 assert.equal(state.tokens,4700);assert.equal(state.coins,4)
 const saved=state
 await post('exchange',null,400)
 await post('charge',null,400)
 await post('login',user)
 assert.deepEqual(state,saved)
 await post('shift','cafe')
 const store=require('./storage')(process.env.GAME_DATA)
 const shift=store.read(user.user).state
 assert.equal(shift.page,'solo')
 store.save(user.user,{...shift,v:shift.v+1,shiftDue:Date.now()-91000},shift.v,'testClock')
 store.close()
 await post('login',user)
 assert.equal(state.run,3)
 assert.equal(state.energy,70)
 assert.equal(state.coins,14.8)
 const restored=await (await fetch(origin+'/api',{headers:{cookie}})).json()
 assert.deepEqual(restored,state)
 const old=state
 state={...old,v:old.v-1}
 await post('exit',null,409)
 state=old
 await post('exit')
 await post('logout')
 await post('login',user)
 assert.equal(state.page,'home')
 assert.equal(state.coins,14.8)
 console.log('PASS HTTP wallet, persistence and font')
 }finally{server.close()}
})
