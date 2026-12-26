const {next}=require('./guess')
function check(ok){if(!ok)throw Error('Invalid TV action')}
function clear(s){
 delete s.soup
 delete s.drawing
 if(s.pendingTurn?.kind==='drawing')delete s.pendingTurn
 delete s.workRefusal
 s.dialogue='chat'
 s.tvStage='idle'
}
function play(s,game){
 clear(s)
 if(game!=='later')s.tvStage=game
 if(game==='soup')s.soup={choose:true}
 if(game==='draw')next(s)
 if(game==='parkour')s.parkourLevel=0
}
module.exports=({action})=>{
 const home=['home']
 action('returnHome',home,s=>{
  if(s.afterShift?.ask&&!s.afterShift.answered&&Date.now()>=s.afterShift.until){
   s.message={reply:'好吧，看来你不在，那我先回家啦。',away:true}
  }
  delete s.afterShift
  s.outing=false;s.wantsHome=false;s.visit=''
  if(!s.tvConnected&&s.friends?.length)s.tvStage='discover'
 })
 action('tvConnect',home,s=>{
  check(s.tvStage==='discover'&&!s.tvConnected)
  s.tvConnected=true;s.tvStage='choose'
 })
 action('tvOpen',home,s=>{
  check(s.tvConnected&&!s.outing&&s.tvStage==='idle')
  s.tvStage='choose'
 })
 action('tvSelect',home,(s,x)=>{
  check(!s.outing&&!s.parcel&&s.tvConnected&&s.tvStage==='choose'&&['later','draw','parkour','soup'].includes(x))
  play(s,x)
  if(x==='draw')s.message={text:'一起玩你画我猜吧！',reply:'好呀！等我画一下。'}
 })
 for(const a of ['soupAsk','soupHint','soupReveal','soupNext','soupRole'])action(a,home,(s,x,meta)=>require('../soup-bank').turn(s,a,x,meta.actor))
 action('guessNext',home,s=>{
  check(!s.outing&&s.tvConnected&&s.dialogue==='again'&&s.drawing?.answer)
  play(s,'draw')
 })
 action('tvExit',home,s=>{check(s.tvConnected);if(s.tvStage==='soup')require('../soup-session').remember(s);if(s.tvStage==='draw')s.message={closed:true};clear(s)})
 action('parkourWin',home,(s,x)=>{
  check(s.tvConnected&&s.tvStage==='parkour'&&Number.isInteger(x)&&x>=1&&x<=6&&x===s.parkourLevel+1)
  s.parkourLevel=x
  ;(s.lifeEvents??=[]).push({day:s.day,type:'parkour',level:x,text:'今天和你一起通关了！'})
 })
}
module.exports.play=play
module.exports.clear=clear
