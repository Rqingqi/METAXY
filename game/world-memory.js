const {titles,pages}=require('./book-catalog')
const people={
 themis:['忒弥斯','在站台接我的临时向导，带我去社区中心领钥匙'],
 witch:['女巫','办理入住时认识的，帮我解决联系问题'],
 pairs:['克塞妮娅','在社区中心把钥匙和地图交给我的人'],
 books:['麦恩','书店店主'],market:['珏月','小卖部店主'],cafe:['祝玖','咖啡店店主']
}
function meet(s,key,kind,day=s.day){
 const all=s.relationships??={}
 const p=all[key]??={firstDay:day,visits:0,shifts:0}
 if(kind){
  p.lastDay=day
  if(kind==='visit')p.visits++
  if(kind==='work')p.shifts++
  p.last=kind
 }
 return p
}
function event(s,type,text,fields={}){
 ;(s.lifeEvents??=[]).push({day:s.day,type,text,...fields})
}
function restore(s){
 // Historical saves can establish acquaintance, but not an exact meeting date.
 if(s.page==='hall'||s.page==='battery'||s.player&&s.look&&!['look','stars','phone','emoji','favorite','invite','station'].includes(s.page))
  meet(s,'themis',null,null)
 if(s.page==='battery'||s.relationships?.themis&&s.page!=='hall'){
  meet(s,'witch',null,null)
  meet(s,'pairs',null,null)
 }
 for(const key of [...s.met||[],...s.friends||[],s.job]){
  if(people[key])meet(s,key,null,null)
 }
}
function capture(before,input,s){
 const {a,x}=input
 if(a==='next'&&before.page==='station'){
  meet(s,'themis','arrival')
  event(s,'arrival','忒弥斯在站台接我，带我去社区中心领钥匙。')
 }
 if(a==='next'&&before.page==='hall'){
  meet(s,'witch','guide');meet(s,'pairs','keys')
  event(s,'keys','克塞妮娅把钥匙和地图交给了我。')
 }
 if(a==='visit'){
  meet(s,x,'visit')
  event(s,'visit','去'+({books:'书店',pairs:'社区中心',cafe:'咖啡店',market:'小卖部'})[x]+'见到了'+people[x][0]+'。',{npc:x})
  if(s.purchase?.shop==='books'){
   const id=s.purchase.book
   const book=(s.reading??={})[id]??={sessions:0}
   book.firstBought??=s.day
   event(s,'bookBought','从麦恩那里买了《'+titles[id]+'》。',{book:id})
  }else if(s.purchase)event(s,'purchase',s.visit,{npc:x})
 }
 if(['shift','job'].includes(a)&&s.page!=='home')meet(s,s.job,'start')
 if(s.levels>before.levels&&s.run===3){
  meet(s,s.job,'work')
  event(s,'shift','在'+people[s.job][0]+'那里完成了工作。',{npc:s.job})
 }
 if(a==='received')for(const item of [before.parcel,...before.parcelQueue||[]])event(s,'gift','收到了你送的'+item+'。')
 if(a==='tvConnect'){meet(s,'witch','connect');event(s,'tv','女巫帮我接通了电视。')}
 if(a==='message'&&s.message?.reply&&!s.drawing){
  const player=meet(s,'player','chat')
  player.chats=(player.chats||0)+1
 }
 if(a==='received'||a==='comfort'||a==='parkourWin'){
  const player=meet(s,'player',a)
  player[a]=(player[a]||0)+1
 }
 return s
}
function read(s,id){
 if(!Number.isInteger(id)||!titles[id]||!(s.library?.[id]>0))throw Error('Book not owned')
 const book=(s.reading??={})[id]??={sessions:0}
 book.sessions++
 const chapters=pages(id)
 if(chapters.length)book.chaptersRead=Math.min(chapters.length,(book.chaptersRead||0)+1)
 book.lastDay=s.day
 event(s,'reading','翻读了《'+titles[id]+'》。',{book:id})
}
function context(s){
 const copy={...s,relationships:structuredClone(s.relationships||{})}
 restore(copy)
 const known=Object.entries(copy.relationships).filter(([id])=>people[id]).map(([id,r])=>{
  const [name,role]=people[id]
  return {name,role,friend:!!s.friends?.includes(id),visits:r.visits,shifts:r.shifts,lastDay:r.lastDay}
 })
 const books=Object.entries(s.library||{}).map(([id,count])=>({title:titles[id],count,readSessions:s.reading?.[id]?.sessions||0,lastReadDay:s.reading?.[id]?.lastDay,
  readChapters:pages(id).slice(0,s.reading?.[id]?.chaptersRead||0).slice(-3).map(p=>({title:p.title,excerpt:p.text.slice(0,160)}))}))
 return {known,books,playedSoup:s.playedSoup,player:copy.relationships.player,playerName:s.player,kidName:s.name}
}
// Guard only direct denials about someone the story has already introduced.
function groundReply(world,reply){
 if(!reply||!world)return reply
 for(const {name,role} of world.known){
  const denial=new RegExp('(?:^|[。！!？?，,\\s])(?:我)?(?:还|真|真的|从来|根本)?(?:不认识|没见过|没听说过|没听过)'+name+'(?=$|[啊呀呢哦。！!？?，,\\s])')
  if(denial.test(reply))return name+'是'+role+'。'
 }
 return reply
}
function diary(s){
 const today=(s.lifeEvents||[]).filter(e=>e.day===s.day)
 const lines=[]
 for(const kind of ['reading','arrival','shift','tv','keys']){
  const entry=today.findLast(e=>e.type===kind)
  if(entry)lines.push(entry.text)
  if(lines.length===2)break
 }
 return lines
}
module.exports={capture,read,context,diary,titles,groundReply}
