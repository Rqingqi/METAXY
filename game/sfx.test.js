const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const fx=require('./sfx')
for(const name of fx.names){
 const wave=fx.render(name)
 assert.ok(wave.length<fx.rate*.6)
 assert.ok(Math.max(...wave.map(Math.abs))<.85)
 assert.ok(Math.max(...wave)>.05)
 assert.ok(Math.abs(wave.at(-1))<.001)
}
const listeners={},calls=[]
let gain,volume=.48
class AudioContext{
 currentTime=1
 createGain(){return {connect(){},gain:{setTargetAtTime(v){gain=v}}}}
 createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}}
 createBufferSource(){return {connect(){},start:t=>calls.push(t)}}
}
const context={window:{AudioContext},channelVolume:key=>{assert.equal(key,'effects');return volume},document:{addEventListener:(k,f)=>listeners[k]=f}}
vm.runInNewContext(fs.readFileSync('sfx.js','utf8'),context)
listeners.pointerdown()
const api=context.window.mxSound
api.result('swap',{score:0},{score:3})
api.result('flip',{done:[]},{done:[1,2]})
api.result('serve',{page:'cafe'},{page:'result'})
api.result('line',{},{})
assert.deepEqual(calls,[1,1,1,1.19,1])
volume=0;api.sync();api.play('jump')
assert.equal(gain,0)
assert.equal(calls.length,5)
volume=.25;api.sync();api.play('jump')
assert.equal(gain,.25)
assert.equal(calls.length,6)
context.document.hidden=true;listeners.visibilitychange();assert.equal(gain,0)
context.document.hidden=false
const beat=api.timeline([[.5,'motor'],[1.5,'park'],[2,'toot']])
beat(.1);beat(.5);beat(.51);beat(2.1);beat(3)
assert.equal(calls.length,9)
for(const p of [{shop:'books'},{shop:'market',product:'Candy'},{shop:'cafe'},{product:'Cookie'},{product:'Milk'},{product:'Tissue'}])api.goods(p)
assert.equal(calls.length,15)
