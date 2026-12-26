const assert=require('node:assert/strict'),{initial,act}=require('./server')
let s={...initial(),page:'home',mood:100,tvConnected:true,tvStage:'idle'}
const random=Math.random
try{
 Math.random=()=>0
 for(const x of ['今天怎么样','我昨天玩了一款游戏','好呀','我在吃饭','我喜欢跑酷']){
  s=act(s,{v:s.v,a:'message',x})
  assert.equal(s.tvStage,'idle')
 }
}finally{Math.random=random}
console.log('PASS chat stays idle at maximum mood and forced random zero')
