const assert=require('node:assert/strict'),vm=require('node:vm')
const src=require('node:fs').readFileSync('play.js','utf8')
const fn=src.slice(src.indexOf('function soupPanel()'),src.indexOf('\n}',src.indexOf('function soupPanel()'))+2)
async function test(choose,hint,exit){
 const input={value:choose?'玩家':exit?'结束游戏':'提问',focus(){}},submit={},nodes=[],calls=[]
 const f={isConnected:true,elements:[input],before(el){this.status=el},closest(){return {querySelectorAll:()=>[input,submit]}},querySelector:()=>submit}
 const feed={append:el=>nodes.push(el)}
 const ctx={main:{style:{}},s:{soup:{choose,history:[],suggestions:hint?['提示问题']:[]}},roomArt:()=>'',btn:()=>'',esc:String,$:id=>id==='soupForm'?f:feed,document:{createElement:()=>({style:{},setAttribute(){},remove(){}})},setTimeout,clearTimeout,busy:false,send:(a,t)=>{ctx.busy=true;calls.push([a,t]);return Promise.resolve()}}
 vm.runInNewContext(fn+';soupPanel()',ctx)
 const click=()=>hint?nodes[0].onclick():f.onsubmit({preventDefault(){},stopPropagation(){}})
 click();click()
 assert.equal(calls.length,1)
 assert.equal(calls[0][0],choose?'soupRole':exit?'tvExit':'soupAsk')
 assert.equal(submit.disabled,true)
 assert.equal(nodes.at(-1).textContent,calls[0][1])
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(input.value,calls[0][1])
 assert.equal(submit.disabled,false)
}
Promise.all([test(true),test(false),test(false,true),test(false,false,true)]).then(()=>console.log('PASS role, question, suggestion, exit, pending state, duplicate and retry'))
