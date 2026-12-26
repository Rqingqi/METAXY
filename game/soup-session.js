const fs=require('node:fs'),path=require('node:path')
function bundled(){
 const file=path.join(__dirname,'soup.json')
 return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[]
}
function remember(s){
 const q=s.soup
 if(!q?.id||q.recorded||q.empty)return
 q.recorded=true
 const entry={title:q.title,role:q.role||'主持人',date:s.day,played:true}
 ;(s.playedSoup??=[]).push(entry)
}
function request(q,text){
 const host=q.role==='主持人'
 const data={surface:q.prompt,first:q.first,history:q.history.map(({question,reply})=>({question,reply})),text}
 if(host)data.truth=q.solution
 return {mode:'soup',messages:[
  {role:'system',content:host?'你主持海龟汤。根据汤底判断玩家提问，只回复是、否、无关或答对了。':'你是猜题者。只根据汤面和本局回答提出一个能用是或否回答的问题，不知道汤底。'},
  {role:'user',content:JSON.stringify(data)}
 ]}
}
function question(q){
 const questions=['这件事和另一个人有关吗？','是有人故意这样做的吗？','这样做是为了帮助别人吗？','故事里有人误会了什么吗？','这跟时间有关吗？','关键在于物品的用途吗？']
 return questions[q.history.length]||'我还没猜出来，能再给我一点提示吗？'
}
module.exports={bundled,remember,request,question}
