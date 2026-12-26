const bank=require('../../Demo-Art01/Guess100/Answers.json')
const pool=new Map(bank.map(q=>[q.id,q]))
const answers=new Set(bank.map(q=>q.answer))
function next(s){
 if(!s.remaining?.length)s.remaining=[...pool.keys()]
 const [id]=s.remaining.splice(Math.floor(Math.random()*s.remaining.length),1)
 s.drawing={id,image:'Demo-Art01/Guess100/'+pool.get(id).image,hints:[]}
 s.dialogue='guess';s.tvStage='draw'
}
function guess(s,text,reveal=/答案|不猜了直接说|揭晓/.test(text)){
 const d=s.drawing,q=pool.get(d.id)
 d.last=text
 d.correct=text.includes(q.answer)
 if(!d.correct&&!reveal)d.hints.push(q.hints[d.hints.length])
 if(reveal||d.correct||d.hints.length>=3){d.answer=q.answer;s.dialogue='again'}
}
function reply(s,text,model){
 if(typeof text!=='string'||!text.trim()||text.length>160)throw Error('Bad message')
 const t=text.trim().replace(/[！。!？?~～]+$/u,'')
 const choosing=s.tvStage==='choose'
 const waiting=['invite','again'].includes(s.dialogue)
 const playing=s.dialogue==='guess'
 const stop=/不玩|不想|不猜|不来|结束|算了|退出|不继续|换个话题|先停|别玩|拒绝|不了|不要|暂停|不行|^不$|^停$/.test(t)||['stop','decline'].includes(model?.intent)
 const topic=/聊|天气|工作|怎么|心情|你在|你喜欢|好累|吃饭|晚饭|我想说|你呢|在吗|说说|换个话题/.test(t)||model?.intent==='topic'
 const invitation=/(玩|来|开始).*(游戏|猜画|画画|一局)|你画我猜|猜画|画画|学会画|画一张|画个|画给我/.test(t)||model?.intent==='invite'
 s.message={text}
 if(s.tvConnected&&!s.outing&&waiting&&!stop&&!topic&&(model?.intent==='consent'||/^(好[呀啊哇的吧嘛]?|可以[呀啊]?|行[呀啊]?|嗯+|是的|同意|愿意|继续(玩|猜)?[吧呀]?|开始[吧啦]?|玩[呀啊吧]?|来[吧呀啊]?|再来(一[局题把轮张])?[吧呀]?|下一题|我想玩|没问题|好[，, ]*(开始|来|继续)[吧呀]?|ok|yes)$/i.test(t))){
  next(s);return
 }
 if(playing&&!stop&&!topic&&(/答案|揭晓/.test(t)||answers.has(t)||/^(我猜|猜的是|是不是|应该是|是个|我觉得是)/.test(t)||model?.intent==='guess')){
  guess(s,text);return
 }
 delete s.drawing
 s.dialogue='chat'
 if(['draw','choose'].includes(s.tvStage))s.tvStage='idle'
 if(s.tvConnected&&!s.outing&&!stop&&invitation&&(!topic||!playing&&!waiting)){
  if(/^(?:我们|咱们|一起|要不要|想不想|陪我|我想|来|可以)*(?:玩|开始)(?:个|点|一下|一局)?小?(?:游戏|跑酷)(?:吧|吗|呀|啊)?$/.test(t))s.tvStage='choose'
  else if(/游戏|跑酷/.test(t)){if(model?.reply)s.message.reply=model.reply}
  else s.dialogue='invite'
  return
 }
 s.message.closed=waiting||playing||choosing||stop
 if(model?.reply)s.message.reply=model.reply
 else s.message.offline=true
}
module.exports=({action})=>{
 action('message',['home'],(s,text,meta)=>{
  if(meta.actor?.managedReply)s.message={text,reply:meta.actor.managedReply,managed:true}
  else {
   reply(s,text,meta.actor?.model)
  }
  const usage=meta.actor?.model?.usage
  const count=usage?.total_tokens??((usage?.input_tokens??usage?.prompt_tokens)+(usage?.output_tokens??usage?.completion_tokens))
  if(Number.isSafeInteger(count)&&count>0){
   s.usage=(s.usage||0)+count
   s.power=Math.max(0,s.power-count)
  }
 })
}
module.exports.next=next
module.exports.guess=guess
module.exports.route=async(s,text,provider,user)=>{
 const draft=structuredClone(s)
 reply(draft,text,null)
 if(draft.dialogue!=='chat'||draft.tvStage==='choose')return null
 return provider({text,user,mode:'chat',closed:!!draft.message.closed,...(s.lifeEvents?.length?{events:s.lifeEvents.slice(-5)}:{})})
}
