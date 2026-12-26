const assert=require('node:assert/strict')
const {initial,act,view}=require('./server')
let s=initial()
const go=(a,x)=>s=act(structuredClone(s),{a,x,v:s.v})
go('create',{name:'芽',look:[0,1,2]})
for(const x of ['', '旅人','😊','','','',''])go('next',x)
assert.equal(s.page,'home')
assert.equal(s.power,200000)
assert.throws(()=>go('exchange'))
assert.equal(s.coins,4)
go('buy',6)
assert.equal(s.tokens,6000)
assert.equal(s.coins,4)
const old=structuredClone(s)
for(const action of ['exchange','charge']){
 assert.throws(()=>go(action),/Invalid transition/)
 assert.deepEqual(s,old)
}
go('gift','一小束花')
assert.equal(s.coins,4)
go('wear',2)
assert.equal(s.coins,4)
assert.equal(s.tokens,4800)
assert.equal(s.power,200000)
go('job','cafe');go('reset')
assert.equal(s.energy,90)
for(let i=0;i<3;i++){
 for(let j=0;j<3;j++)go('serve',s.order)
 assert.equal(s.page,'result')
 if(i<2)go('again')
}
assert.equal(s.coins,14.8)
assert.equal(s.tokens,4800)
go('exit')
const random=Math.random
try{
 Math.random=()=>0
 go('visit','books')
 assert.equal(s.coins,14.55)
 assert.equal(s.tokens,4800)
}finally{Math.random=random}
assert.equal(s.mood,100)
assert.throws(()=>go('job','pairs'));s.job=null;go('job','pairs')
assert.equal(view(s).deck,undefined)
for(let i=0;i<6;i++){go('flip',s.deck.indexOf(i));go('flip',s.deck.lastIndexOf(i))}
assert.equal(s.levels,4)
go('exit');go('rest')
assert.equal(s.energy,100)
assert.equal(s.power,200000)
assert.match(s.logs[0],/4 关/)
assert.throws(()=>act(s,{a:'rest',v:0}))
console.log('PASS')


