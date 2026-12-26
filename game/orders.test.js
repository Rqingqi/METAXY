if(require.main===module&&require('./runtime').relaunch(__filename))return
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {act,initial}=require('./server'),admin=require('./admin'),open=require('./storage')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mx-order-'))
let db=open(dir)
try{
 const user='demo_test'
 let state={...initial(),page:'home',job:'books',look:[0,1,2],tokens:2000}
 db.create({user,state,salt:'test',hash:'test'})
 function go(a,x){
  const next=act(state,{a,x,v:state.v})
  assert.ok(db.save(user,next,state.v,a))
  assert.equal(db.save(user,next,state.v,a),false)
  state=next
 }
 go('gift','星屑灯');go('gift','星屑灯');go('buyOutfit',2)
 const query=()=>admin(dir,'purchases',user)
 assert.deepEqual(query().map(r=>r.item),['潮流女装','星屑灯','星屑灯'])
 assert.ok(query().every(r=>!r.receivedUTC))
 go('dispatch');go('received')
 const rand=Math.random
 try{Math.random=()=>0;for(const shop of ['market','books','cafe'])go('visit',shop)}finally{Math.random=rand}
 db.close();db=open(dir)
 assert.equal(db.read(user).state.tokens,400)
 assert.deepEqual(query().map(r=>r.amount),[.25,.25,.25,1000,300,300])
 assert.ok(query().every(r=>r.receivedUTC))
 assert.equal(admin(dir,'purchases','other').length,0)
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true})}
