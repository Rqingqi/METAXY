const assert=require('node:assert/strict')
const {build,list}=require('./sticker-catalog')
const {initial,view,act}=require('./server')
const s={...initial(),page:'emoji'}
const first=list.find(t=>t.enabled&&t.tutorial)
assert.ok(view(s).stickers.includes(first))
assert.equal(act(s,{v:0,a:'next',x:first.token}).emoji,first.token)
assert.throws(()=>act(s,{v:0,a:'next',x:'[表情:unknown]'}))
const row={id:'test',name:'测试',emoji:'😊',tutorial:true}
assert.throws(()=>build([row,row]))
assert.throws(()=>build([row,{id:'bad',name:'测试',image:'../file.png'}]))
assert.throws(()=>build([{...row,enabled:false}]))
