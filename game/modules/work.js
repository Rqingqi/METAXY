const games=['market','books','cafe','pairs']
const pick=n=>Math.floor(Math.random()*n)
const order=()=>[pick(3),pick(4),pick(3)]
function check(ok){if(!ok)throw Error('Invalid move')}
function adjacent(a,b){return Math.abs(a-b)===6||Math.abs(a-b)===1&&Math.floor(a/6)===Math.floor(b/6)}
function matches(board){
 const hit=new Set()
 for(let i=0;i<36;i++)for(const d of [1,6]){
 if((d===1?i%6<4:i<24)&&board[i]===board[i+d]&&board[i]===board[i+2*d])
 for(const k of [i,i+d,i+2*d])hit.add(k)
 }
 return hit
}
function swap(b,i,j){[b[i],b[j]]=[b[j],b[i]]}
function playable(b){
 for(let i=0;i<36;i++)for(const j of [i+1,i+6])if(j<36&&adjacent(i,j)){
 swap(b,i,j);const ok=matches(b).size;swap(b,i,j);if(ok)return true
 }
 return false
}
function shelf(){
 const b=[]
 do{for(let i=0;i<36;i++){
 do{b[i]=pick(4)}while(i%6>=2&&b[i]===b[i-1]&&b[i]===b[i-2]||i>=12&&b[i]===b[i-6]&&b[i]===b[i-12])
 }}while(!playable(b))
 return b
}
function start(s,game){
 check(games.includes(game))
 delete s.workRefusal
 if(s.energy<10||s.mood<=50||s.moodLocked){
  s.page='home';delete s.onShift
  if(s.energy<10&&s.tvConnected){s.outing=false;require('./tv').clear(s);s.tvStage='choose'}
  s.workRefusal=s.energy<10?'我今天没什么力气了……我们来玩游戏吧？':'我有点累，想休息一下。'
  return
 }
 if(s.job!==game||s.run===3)s.run=0
 require('./tv').clear(s)
 s.started=(s.started||0)+1
 if(s.mood===51)s.moodLocked=true
 s.energy-=10;s.mood--;s.page=s.job=game
 const deck=Array.from({length:12},(_,i)=>i%6)
 for(let i=11;i;i--)swap(deck,i,pick(i+1))
 const layouts=[
 [[0,14],[3,11],[18,32],[21,35]],
 [[0,8],[3,17],[12,32],[21,29]],
 [[0,20],[3,11],[24,32],[15,35]],
 [[0,8],[3,23],[12,26],[27,35]],
 [[0,14],[3,23],[18,32],[27,35]],
 [[0,20],[3,17],[24,32],[21,35]]
 ]
 const points=layouts[(s.levels||0)%layouts.length]
 for(const pair of points)if(pick(2))for(let i=0;i<2;i++)pair[i]+=2-2*(pair[i]%3)
 s.seed={deck,points,orders:[order(),order(),order()],board:shelf(),paths:[],score:0,cups:0,open:[],done:[]}
 Object.assign(s,structuredClone(s.seed));s.order=s.orders[0]
}
const shiftMs=30000
function solo(s,now=Date.now()){
 check(games.includes(s.page)&&s.page===s.job&&s.run<3)
 s.page='solo'
 s.shiftDue=now+(s.shiftRemaining??shiftMs)
 delete s.shiftRemaining
}
function catchUp(s){
 const now=Date.now()
 while(s.page==='solo'&&now>=s.shiftDue){
  const due=s.shiftDue
  win(s)
  if(s.run===3)break
  start(s,s.job)
  if(s.page==='home')break
  solo(s,due)
 }
}
function delegate(s){
 check(s.run<3)
 if(s.page==='result')start(s,s.job)
 if(s.page!=='home')solo(s)
}
function win(s){
 delete s.shiftDue;delete s.shiftRemaining
 s.reward=s.mood>=80?3.6:3;s.coins=+(s.coins+s.reward).toFixed(2)
 s.levels++;s.run++;s.page='result'
 s.completed=(s.completed||0)+1
 if(s.run===3){s.lastShiftDay=s.day;s.outing=true;s.mood=Math.min(100,s.mood+3);s.friends=[...new Set([...(s.friends||[]),s.job])]}
}
module.exports=({action})=>{
 action('shift',['home'],(s,x)=>{
  check((!s.job||s.job===x)&&!s.outing)
  start(s,x)
  if(s.page!=='home'){s.onShift=true;solo(s)}
 })
 action('autoWork',['solo'],s=>{check(Date.now()>=s.shiftDue);catchUp(s)})
 action('assist',['solo'],s=>{
  catchUp(s)
  if(s.page==='solo'){
   s.shiftRemaining=Math.max(1,s.shiftDue-Date.now());delete s.shiftDue
   s.page=s.job
  }
 })
 action('delegate',['result',...games],s=>{s.onShift=true;delegate(s)})
 action('job',['home'],(s,x)=>{check(!s.job||x===s.job);start(s,x)})
 action('again',['result'],s=>{check(s.run<3);start(s,s.job)})
 action('exit',['result',...games],s=>{if(s.onShift&&s.run<3)return delegate(s);delete s.onShift;s.page='home';if(s.outing&&s.run===3){const ask=Math.random()<.85;s.afterShift={ask,until:Date.now()+(ask?20000:1600)}}})
 action('reset',games,s=>{check(s.seed);Object.assign(s,structuredClone(s.seed));s.order=s.orders[0]})
 action('serve',['cafe'],(s,x)=>{
 check(JSON.stringify(x)===JSON.stringify(s.order))
 if(++s.cups===3)win(s);else s.order=s.orders[s.cups]
 })
 action('flip',['pairs'],(s,x)=>{
 if(s.open.length===2)s.open=[]
 check(Number.isInteger(x)&&x>=0&&x<12&&!s.done.includes(x)&&!s.open.includes(x))
 s.open.push(x)
 if(s.open.length===2&&s.deck[x]===s.deck[s.open[0]]){s.done.push(...s.open);s.open=[]}
 if(s.done.length===12)win(s)
 })
 action('line',['books'],(s,path)=>{
 check(Array.isArray(path)&&path.length>=2&&new Set(path).size===path.length)
 check(s.points.some(pair=>pair.includes(path[0])&&pair.includes(path.at(-1))))
 path.forEach((i,k)=>check(Number.isInteger(i)&&i>=0&&i<36&&(!k||adjacent(i,path[k-1]))&&!s.paths.flat().includes(i)&&(!k||k===path.length-1||!s.points.flat().includes(i))))
 s.paths.push(path);if(s.paths.length===4)win(s)
 })
 action('swap',['market'],(s,[i,j])=>{
 check([i,j].every(k=>Number.isInteger(k)&&k>=0&&k<36)&&adjacent(i,j))
 const b=s.board;swap(b,i,j)
 let hit=matches(b)
 if(!hit.size)return swap(b,i,j)
 while(hit.size){
 s.score+=hit.size
 for(let c=0;c<6;c++){
 const left=b.filter((_,k)=>k%6===c&&!hit.has(k))
 for(let k=30+c;k>=0;k-=6)b[k]=left.pop()??pick(4)
 }
 hit=matches(b)
 }
 if(s.score>=24)win(s);else if(!playable(b))s.board=shelf()
 })
}
module.exports.matches=matches
