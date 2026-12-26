const catalog=require('../book-catalog')
const {gifts,market}=require('./shop.json')
function check(ok){if(!ok)throw Error('Invalid')}
module.exports=({action})=>{
 action('gift',['home'],(s,x)=>{
 check(!s.dispatching&&Object.hasOwn(gifts,x)&&s.tokens>=gifts[x]&&(s.sent||0)<10)
 s.tokens-=gifts[x];s.sent=(s.sent||0)+1;s.mood=Math.min(100,s.mood+5)
 if(s.parcel)(s.parcelQueue??=[]).push(x)
 else s.parcel=x
 ;(s.dailyGifts??=[]).push(x)
 s.gifts=[...new Set([...(s.gifts||[]),x])]
 })
 const clothes=['棕裙','中性装','潮流女装']
 action('buyOutfit',['home'],(s,x)=>{
 check(!s.dispatching&&![s.parcel,...s.parcelQueue||[]].includes(clothes[x])&&[0,1,2].includes(x)&&s.tokens>=1000&&!(s.owned||[s.look[1]]).includes(x))
 s.tokens-=1000;if(s.parcel)(s.parcelQueue??=[]).push(clothes[x]);else s.parcel=clothes[x]
 ;(s.dailyGifts??=[]).push(clothes[x])
 })
 action('dispatch',['home'],s=>{check(s.parcel&&!s.dispatching);s.dispatching=true})
 action('received',['home'],s=>{
 check(!!s.parcel)
 for(const item of [s.parcel,...s.parcelQueue||[]]){
 const i=clothes.indexOf(item)
 if(i>=0){s.owned=[...new Set([...(s.owned||[s.look[1]]),i])];s.look[1]=i}
 }
 delete s.parcel;delete s.parcelQueue;delete s.dispatching
 })
 action('wear',['home'],(s,x)=>{
 check(!s.dispatching&&![s.parcel,...s.parcelQueue||[]].includes(clothes[x])&&[0,1,2].includes(x));s.owned??=[s.look[1]]
 if(!s.owned.includes(x)){check(s.tokens>=1000);s.tokens-=1000;s.owned.push(x)}
 s.look[1]=x
 })
 action('afterReply',['home'],(s,x)=>{
 const q=s.afterShift
 check(s.outing&&q?.ask&&typeof x==='string'&&x.trim()&&x.length<=160&&!require('../moderation').hit(x))
 check(q.answered||Date.now()<q.until)
 q.answered=true;q.text=x.trim()
 const places={books:/书店|麦恩/,pairs:/社区中心|社区|克塞妮娅/,market:/小卖部|商店|珏月/,cafe:/咖啡|祝玖/}
 q.dest=/回家|回去|小屋|不去|不逛|别去|休息/.test(x)?'home':Object.keys(places).find(k=>places[k].test(x))||''
 q.reply=q.dest?(q.dest==='home'?'好呀，回家！':'好呀，去'+({books:'书店',market:'小卖部',pairs:'社区中心',cafe:'咖啡店'})[q.dest]+'看看！'):'那我们去哪儿呀？'
 s.message={text:q.text,reply:q.reply}
 })
 action('visit',['home'],(s,x)=>{
 check(['books','market','cafe','pairs'].includes(x))
 delete s.purchase
 s.wantsHome=false
 
 ;(s.dayPlaces??=[]).push(x)
 s.met=[...new Set([...(s.met||[]),x])]
 delete s.afterShift
 if(!s.job){s.visit='';return}
 s.visit=x==='pairs'?'社区即将举办 party。':''
 const chosen=x==='books'?catalog.pick(s.library,s.coins):null
 const price=chosen?.price??.25
 if(x==='books'&&!chosen)return
 if(x!=='pairs'&&s.coins>3&&[1,2,3,4].some(()=>Math.random()<.75)){
 s.coins=+(s.coins-price).toFixed(2)
 s.purchase={shop:x,price,day:s.day}
 ;(s.dayItems??=[]).push(x)
 if(x==='cafe'||x==='market'){s.belongings??={};s.belongings[x]=(s.belongings[x]||0)+1}
 if(x==='market'){
 const choices=Object.keys(market)
 const product=choices[Math.floor(Math.random()*choices.length)]
 s.purchase.product=product
 s.belongings.goods??={}
 s.belongings.goods[product]=(s.belongings.goods[product]||0)+1
 }
 if(x==='books'){
 const library=s.library??={}
 const id=chosen.id
 library[id]=(library[id]||0)+1
 s.purchase.book=id
 }
 s.visit='花了 '+price.toFixed(2)+' 金币买了'+({books:'一本书',market:'一包零食',cafe:'一杯咖啡'})[x]
 }
 s.wantsHome=Math.random()<.5
 if(s.wantsHome&&x!=='pairs')s.visit+=' 想回家了。'
 })

 action('readBook',['home'],(s,x)=>{require('../world-memory').read(s,x)})
 action('openChat',['home'],s=>{check(s.levels&&!s.outing)})
 action('comfort',['home'],s=>{s.mood=Math.min(100,s.mood+5)})
 action('rest',['home'],s=>{journal(s);rest(s);s.page='home'})
 action('readLogs',['home','journal'],s=>{s.logUnread=0})
 action('finish',['home'],(s,x)=>{if(x==='accelerated')check(!s.outing&&(s.lastShiftDay===s.day));journal(s);s.page='journal'})
 action('sleep',['journal'],s=>{rest(s);s.page='end'})
 // Sleep has already settled the day. Waking only resumes the room.
 action('wake',['end'],s=>{s.page='home'})
}
function sharedMemory(s){
 const log=s.conversation
 const events=log?.user&&log.id?require('../memory')({limit:64}).recall(log,log.user,'',s.day):s.previewDiary||[]
 for(const e of events.slice().reverse()){
 if(e.day!==s.day||e.supersededBy||require('../memory-policy').blocked(e.summary)||require('../moderation').hit(e.summary))continue
 if(e.type==='preference'&&['确认','否定'].includes(e.status)){
 const match=/^玩家(不?喜欢[^。！？「」\n]{1,24})$/.exec(e.summary)
 if(match)return '今天听你说，你'+match[1]+'。我记住啦。'
 }
 if(e.type==='plan'&&e.status==='已约定'){
 const match=/^玩家提议(.*去(?:书店|咖啡店|社区中心|小卖部))，小崽同意$/.exec(e.summary)
 if(match)return '我们说好要'+match[1]+'。'
 }
 }
}
function journal(s){
 const games=(s.lifeEvents||[]).filter(e=>e.day===s.day&&e.type==='parkour')
 const gifts=[...new Set(s.dailyGifts||[])]
 const now=new Date(),period=now.getFullYear()*2+Math.floor(now.getMonth()/6)
 s.logUnread=(s.logPeriod===period?s.logUnread||0:0)+1;s.logPeriod=period
 const places={books:'书店',market:'小卖部',cafe:'咖啡店',pairs:'社区中心'}
 const errands={books:'从书店带回了一本书。',market:'买了点东西带回小屋。',cafe:'还给自己点了一杯咖啡。'}
 const lines=[]
 const memoryLine=sharedMemory(s)
 if(memoryLine)lines.push(memoryLine)
 if(s.started)lines.push('今天在'+(places[s.job]||'镇上')+'忙了 '+s.started+' 关。')
 if(s.dayPlaces?.length)lines.push('今天还去了'+[...new Set(s.dayPlaces)].map(x=>places[x]).join('、')+'。')
 for(const x of new Set(s.dayItems))lines.push(errands[x])
 if(gifts.length)lines.push('收到你送的'+gifts.join('、')+'啦。谢谢你！')
 if(games.length){
  const farthest=Math.max(...games.map(e=>e.level||1))
  const destination=['绯色云街','星轨遗迹','糖霜屋顶','晚霞邮路','月光钟楼','星灯归途'][farthest-1]
  lines.push('今天和你一起通关了！'+(farthest>1?'从绯色云街一路跑到了'+destination+'。':'我们一起跑过了绯色云街。'))
 }
 lines.push(...require('../world-memory').diary(s).filter(t=>!s.started||!t.endsWith('完成了工作。')))
 if(!lines.length)lines.push('今天没什么大事。把这页留给平平常常的一天。')
 s.logs.unshift('第 '+s.day+' 天 · '+lines.join('\n'))
 require('./tv').clear(s)
 delete s.pendingTurn
 delete s.proposal
}
function rest(s){
 s.health=Math.min(100,Math.max(0,s.health-((s.usage||0)>200000?5:0))+5)
 s.energy=s.health<30?40:100
 if(s.moodLocked||s.mood<=50)s.mood=80
 s.day++;s.run=0;s.sent=0;s.usage=0;s.started=0;s.completed=0;s.dailyGifts=[];s.dayPlaces=[];s.dayItems=[]
 s.moodLocked=false;s.outing=false;s.wantsHome=false
 delete s.workRefusal
}
