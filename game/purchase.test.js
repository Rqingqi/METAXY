const assert=require('node:assert/strict')
const {initial,act,view}=require('./server')
let state={...initial(),page:'home',job:'pairs',coins:10}
const visit=x=>state=act(state,{a:'visit',x,v:state.v})
const random=Math.random
try{
 Math.random=()=>.99
 visit('books')
 assert.equal(state.library,undefined)
 Math.random=()=>.1
 for(let i=0;i<5;i++)visit('books')
 assert.deepEqual(view(state).library,{0:2,1:1,2:1,3:1})
 assert.equal(state.coins,8.75)
 visit('cafe')
 assert.equal(view(state).purchase.shop,'cafe')
 assert.deepEqual(view(state).belongings,{cafe:1})
 assert.equal(state.coins,8.5)
 visit('market')
 assert.equal(state.coins,8.25)
 assert.equal(state.purchase.product,'Milk')
 assert.throws(()=>act(state,{a:'snack',x:'Candy',v:state.v}))
  assert.equal(view(state).purchase.shop,'market')
 Math.random=()=>.99
 visit('cafe')
 assert.equal(view(state).purchase,undefined)
 assert.deepEqual(view(JSON.parse(JSON.stringify(state))).belongings,{cafe:1,market:1,goods:{Milk:1}})
 assert.equal(view(initial()).belongings,undefined)
 assert.equal(view(state).library[0],2)
 assert.equal(view(initial()).library,undefined)
 console.log('PASS purchased items, collection, cost and no stale bag')
}finally{Math.random=random}
