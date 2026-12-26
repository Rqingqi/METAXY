const {blocked,spoken}=require('./memory-policy')
const segmenter=new Intl.Segmenter('zh',{granularity:'word'})
const fillers=new Set('今天 昨天 前天 明天 最近 以前 之前 上次 现在 当时 那天 怎么 什么 还是 觉得 记得 记住 还记 不记 那个 这个 这些 那些 你们 我们 自己 真的 一个 一下 一起 然后 后来 玩家 小崽 知道 不知道 可以 有没有 怎么样 为什么 哪里 时候 事情 聊聊 说说 看看 告诉 刚才 提到 喜欢 偏好 认识 说过 记不记得 记起来 讲过 事情 发生'.split(' '))
const topics=[
 ['茶',/红茶|绿茶|乌龙茶|喝茶|什么茶|哪种茶|茶叶|热茶/],
 ['称呼',/名字|称呼|称为|叫我|我叫|叫什么/],
 ['阅读',/看书|读书|翻读|阅读|买书|藏书|书架|本书|哪些书|什么书/],
 ['工作',/打工|上班|工作|下班/],
 ['礼物',/送给|送的|礼物|收到|送了/],
 ['跑酷',/跑酷|通关|终点/]
]
function terms(value){
 const words=new Set()
 const text=value.normalize('NFKC').toLowerCase()
 let previous=''
 for(const {segment,isWordLike} of segmenter.segment(text)){
  if(isWordLike&&segment.length===1&&/^[\p{Script=Han}]$/u.test(segment)&&!/[我你他她它的是否了呢呀吗这那在有和也不就都很想要]/.test(segment)){
   if(previous)words.add(previous+segment)
   previous=segment
   continue
  }
  previous=''
  if(!isWordLike||fillers.has(segment)||segment.length<2)continue
  words.add(segment)
 }
 for(const [,name] of text.matchAll(/《([^》]+)》/g))words.add(name)
 return words
}
function search(query){
 const words=terms(query)
 const focus=topics.filter(([,rx])=>rx.test(query))
 const preference=/喜欢什么|喜欢哪|爱吃什么|爱喝什么|有什么偏好/.test(query)
 function score(value){
  const text=value.normalize('NFKC').toLowerCase()
  let n=0
  for(const w of words)if(text.includes(w))n+=w.length+1
  for(const [,rx] of focus)if(rx.test(text))n+=2
  if(!words.size&&!focus.length&&preference&&/喜欢|偏好|爱喝|爱吃/.test(text))n+=1
  if(focus.length&&preference&&!focus.some(([,rx])=>rx.test(text)))return 0
  return n
 }
 return score
}
function rank(rows,score,limit){
 return rows.map((row,i)=>({row,i,n:score(row)})).filter(x=>x.n>0)
  .sort((a,b)=>b.n-a.n||b.i-a.i).slice(0,limit).map(x=>x.row)
}
function intent(text,log){
 if(!/^(?:那|这|她|他|它|后来|然后|还有呢|接着|继续|为什么|还记得吗|再说说)/.test(text)||text.length>16)return text
 const last=log?.turns?.at(-1)
 return last?text+' '+last.text+' '+spoken(last.reply).slice(0,100):text
}
function narrow(data){
 const {world,text,state}=data
 const query=data.searchText||text
 const score=search(query)
 const date=/第\s*\d+\s*天/.test(query)?Number(query.match(/第\s*(\d+)/)[1]):/昨天|昨日/.test(query)?(state?.day??data.day)-1:/前天/.test(query)?(state?.day??data.day)-2:null
 const broad=date!=null&&/发生|干了|做了|怎么样|什么事|日记|日志/.test(query)
 if(world){
  const {known,books,player,playedSoup,...names}=world
  const mentioned=known.filter(p=>query.includes(p.name))
  const allBooks=/看书|读书|翻读|阅读|买书|藏书|书架|本书|哪些书|什么书/.test(query)
  const namedBooks=books.filter(b=>b.title.length===1?query.includes('《'+b.title+'》')||allBooks&&query.includes(b.title):query.includes(b.title))
  data.world={...names,
   known:mentioned.length?mentioned:rank(known,p=>score(p.role)+Number(/认识谁|认识哪些|认识的人|有哪些朋友|好友列表/.test(query)),5),
   books:namedBooks.length?namedBooks:rank(books,b=>score(b.title)+Number(allBooks),5)}
  if(playedSoup?.length){
   const played=rank(playedSoup,e=>query.includes(e.title)?10:Number(/海龟汤|汤底|猜过什么/.test(query)),3)
   if(played.length)data.world.playedSoup=played
  }
  if(/我们俩|咱俩|关系|一起玩|送给你|礼物/.test(query))data.world.player=player
 }
 const events=state?.events||data.events||[]
 const found=rank(events,e=>date!=null&&e.day!==date?0:score(e.text||'')+Number(broad),3)
 if(state){state.events=found;delete state.lastJournal}
 if(data.events)data.events=found
 if(data.archive?.length){
  const used=new Set([...found.map(e=>e.text),...(data.memory||[]).map(e=>e.summary)])
  data.archive=data.archive.filter(e=>!used.has(e.text))
 }
 if(data.previousDay){
  const {day,journal,highlights}=data.previousDay
  const lines=(journal||'').split(/\n|(?<=。)/).concat(highlights||[]).filter(t=>!data.memory?.some(e=>e.summary===t)&&!found.some(e=>e.text===t))
  const hits=rank([...new Set(lines)].filter(t=>t&&!blocked(t)),t=>score(t)+Number(broad),3)
  if(hits.length&&(date==null||day===date))data.previousDay={day,highlights:hits}
  else delete data.previousDay
 }
 delete data.searchText
 return data
}
module.exports={search,rank,intent,narrow}
