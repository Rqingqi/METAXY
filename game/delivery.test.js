const assert=require('node:assert/strict')
const {act,view,initial}=require('./server')
const play=require('./preview')
for(const gift of ['星屑灯','云朵抱枕','星砂瓶','星轨八音盒','星星小风铃','一小束花']){
 const first={...initial(),page:'home',tokens:2000}
 const parcel=act(first,{a:'gift',x:gift,v:first.v})
 assert.equal(view(parcel).parcel,gift)
 const received=act(parcel,{a:'received',v:parcel.v})
 assert.equal(view(received).parcel,undefined)
 assert.deepEqual(received.gifts,[gift])
 assert.equal(received.tokens,parcel.tokens)
 assert.throws(()=>act(received,{a:'received',v:received.v}))
}
const kid=play({a:'begin',x:'closet',preview:'closet'})
const dressed=play({a:'wear',x:2,v:kid.v,preview:'closet'})
assert.equal(dressed.look[1],2)
assert.equal(dressed.tokens,kid.tokens)
console.log('PASS six gift deliveries, receipt replay and wardrobe')
