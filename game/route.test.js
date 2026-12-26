const {initial,act,view}=require('./server')
const assert=require('node:assert/strict')
const {matches}=require('./modules/work')
let s
function go(a,x){s=act(s,{a,x,v:s.v})}
for(const job of ['market','books','cafe','pairs']){
 s={...initial(),page:'home',name:'芽',look:[0,0,0]}
 go('job',job)
 for(let round=0;round<3;round++){
 if(round)go('again')
 const old=view(s);go('reset');assert.deepEqual(view(s),{...old,v:s.v})
 if(job==='market'){
 while(s.page===job){
 let move
 for(let i=0;i<36;i++)for(let j of [i+1,i+6]){
 if(j>=36||j===i+1&&i%6===5)continue
 const b=s.board.slice();[b[i],b[j]]=[b[j],b[i]]
 if(matches(b).size)move=[i,j]
 }
 assert.ok(move);go('swap',move)
 }
 }else if(job==='books'){
 assert.throws(()=>go('line',[0,14]))
 for(const [a,b] of s.points){
 const d=Math.sign(b%6-a%6)
 const path=[a,a+d,a+2*d]
 while(path.at(-1)!==b)path.push(path.at(-1)+6)
 go('line',path)
 }
 }else if(job==='pairs'){
 for(let i=0;i<6;i++){go('flip',s.deck.indexOf(i));go('flip',s.deck.lastIndexOf(i))}
 }else for(let i=0;i<3;i++)go('serve',s.order)
 assert.equal(s.page,'result')
 assert.deepEqual(s.friends||[],round===2?[job]:[])
 }
 go('exit');go('buy',6)
 for(let i=0;i<10;i++)go('gift','一小束花')
 assert.throws(()=>go('gift','一小束花'))
 assert.equal(s.gifts.length,1)
 go('wear',2);go('finish');go('sleep')
 assert.equal(s.page,'end');assert.equal(s.sent,0)
 console.log(job,'PASS')
}
