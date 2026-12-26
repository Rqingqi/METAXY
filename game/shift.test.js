const assert=require('node:assert/strict')
const {initial,act,view}=require('./server')
const real=Date.now
let now=900000
Date.now=()=>now
try{
 for(const key of ['books','market','cafe','pairs']){
  let s={...initial(),page:'home'}
  const go=(a,x)=>s=act(s,{a,x,v:s.v})
  go('shift',key)
  assert.equal(s.page,'solo')
  assert.equal(view(s).shiftLeft,30000)
  assert.throws(()=>go('exit'))
  assert.throws(()=>go('autoWork'))
  now+=30000
  go('autoWork')
  assert.deepEqual([s.run,s.energy,s.outing],[1,80,false])
  now+=60000
  go('autoWork')
  assert.deepEqual([s.run,s.energy,s.coins,s.mood,s.page,s.outing],[3,70,15.8,100,'result',true])
  assert.deepEqual(s.friends,[key])
  assert.throws(()=>go('autoWork'))
  assert.throws(()=>go('again'))
  go('exit')
  go('returnHome')
  assert.equal(s.tvStage,'discover')
  assert(view(s).canAccelerate)
  go('finish','accelerated');go('sleep');go('wake')
  assert.equal(s.day,2)
  assert.equal(s.job,key)
  assert.equal(view(s).morningShift,true)
  assert.equal(view(s).canAccelerate,false)
  assert.throws(()=>go('finish','accelerated'))
  go('shift',s.job)
  assert.equal(view(s).morningShift,false)
  go('assist')
  assert.equal(s.page,key)
 }
 let s={...initial(),page:'home'}
 const go=(a,x)=>s=act(s,{a,x,v:s.v})
 go('shift','cafe')
 now+=10000;go('assist')
 go('serve',s.order)
 now+=12000;go('delegate')
 assert.equal(view(s).shiftLeft,20000)
 go('assist')
 assert.equal(s.cups,1)
 assert.equal(s.energy,90)
 go('serve',s.order);go('serve',s.order)
 assert.equal(s.run,1)
 go('exit')
 assert.equal(s.page,'solo')
 now+=60000;go('autoWork')
 assert.deepEqual([s.run,s.started,s.completed,s.coins,s.energy],[3,3,3,15.8,70])
 console.log('PASS automatic work, help, handoff, single settlement and three-stage finish')
}finally{Date.now=real}
