const assert=require('node:assert/strict')
const {act,initial}=require('./server')
let s={...initial(),page:'home',job:'books',run:3,levels:3,coins:3}
function go(a,x,model){s=act(s,{a,x,v:s.v},{model})}
for(const key of ['books','cafe']){
 go('visit',key)
 assert.deepEqual([s.job,s.coins,s.run,s.energy],['books',3,3,100])
}
assert.throws(()=>go('propose','咖啡店'))
go('propose','去咖啡店换工作吧')
const id=s.proposal.id
assert.throws(()=>go('decision',id))
assert.throws(()=>go('decision',id,{id,target:'market',accept:true}))
assert.equal(s.job,'books')
go('decision',id,{id,target:'cafe',accept:true})
assert.equal(s.job,'cafe')
assert.throws(()=>go('decision',id,{id,target:'cafe',accept:true}))
console.log('PASS visit, proposal, matching and replay')
