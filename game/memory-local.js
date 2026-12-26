const {blocked,spoken}=require('./memory-policy')
﻿const clean=s=>s.trim().replace(/^(?:(?:但是|而且|嗯|哦|呃|是的|对|有一个问题|我们就是|那个|就是|以及)[，,\s]*)+/u,'').replace(/[，,。！!\s]+$/u,'')
function short(s,max=130){
 return s.length<=max?s:s.slice(0,max-22)+'…'+s.slice(-21)
}
function split(text){
 return text.split(/(?:^|[，,。；！!\s]+)第[一二三四五六七八九十0-9]+点[，,:：、]?|[；;\n]+/u).flatMap(p=>p.split(/(?<=了吗)[，,]?以及|(?<=[。！])(?=我|我们|其实|还是)/u)).map(clean).filter(Boolean)
}
// A slot identifies one revisable claim. Separate attributes keep independent histories.
function classify(p,reply,last){
 const fact=(slot,summary,status='记录',type='experience')=>({slot,summary,status,type})
 let m
 if(blocked(p))return
 if(/做了?个?梦|梦里|梦见|梦到/.test(p))return fact(null,'玩家描述梦境「'+short(p)+'」','梦境')
 if(/(?:朋友|同事|家人|同学|家长|老师|别人)(?:告诉我|说|觉得)/.test(p))
  return fact(null,'玩家转述「'+short(p)+'」','转述')
 if(/(?:是不是|觉得自己).{0,6}(?:没用|没价值|很差|糟糕)/.test(p))
  return fact(null,'玩家当时对自己感到怀疑','短期情绪')
 if(/(?:今天|现在|这会儿|暂时).{0,4}(?:不想说话|想安静|不想聊天)/.test(p))
  return fact(null,'玩家当时希望安静一会儿','短期情绪')
 if(/^(?:如果|假如|要是|假设)/.test(p))return fact(null,'玩家提出假设「'+short(p)+'」','假设','conversation')
 if(/(?:想|打算|准备)带你(?:去|到|出)/.test(p))
  return fact(null,'玩家表达愿望「'+short(p)+'」','愿望','plan')
 if(/要不要|在考虑|还在犹豫/.test(p))return fact(null,'玩家在考虑「'+short(p)+'」','未决定','plan')
 if(/(?:今天|昨天|昨晚|今晚|刚|最近|中午|刚才|早上|路上|同事|我做的)/.test(p)&&!/[?？]|是不是|也许|可能|不确定|(?:想|准备|打算|一起|还是|改)?去[^，。]{1,12}$/.test(p)&&!p.endsWith('不去了'))
  return fact(null,'玩家自述「'+short(p)+'」','自述')

 if(/^(你好|谢谢|哈哈+|好的?|收到|再见|继续|去看|没事|ok)$/i.test(p))return
 if((/(?:吗|么|[?？])$/.test(p)&&!p.includes('不是做成'))||/^(?:你猜|听说)$/.test(p)||/(?:是不是|可能|假如|如果|不确定|要不要|也许)/.test(p))
  return fact(null,'玩家提到「'+short(p)+'」','未确认','conversation')
 if((m=p.match(/^(?:我)?(?:现在|其实|还是)?(?:不再|不|很|最)?(?:喜欢|爱喝|爱吃)([^，。？?]{1,24})$/))){
  const negative=/不(?:再)?(?:喜欢|爱喝|爱吃)/.test(p)
  return fact('like/'+m[1],'玩家'+(negative?'不':'')+'喜欢'+m[1],negative?'否定':'确认','preference')
 }
 if((m=p.match(/^(?:请|以后|你可以|还是|改成|别叫我[^，,]+[，,]\s*)*(?:叫我|称呼我)([^，。？！?]{1,16})$/)))
  return fact('name','玩家希望被称为'+m[1],'确认','preference')
 if(!/取消|不去/.test(p)&&(m=p.match(/^(?:我|我们|咱们)?(今天|明天|下次)?(?:想|打算|准备|一起|还是|改)?去([^，。？！?]{1,18}?)(?:吧|好吗|怎么样)?$/))){
  const agreed=/^(好[的啊呀]?|行|可以|走吧|出发吧)(?:[！!，,。]|$)/.test(reply)
  return fact('outing','玩家提议'+(m[1]||'')+'去'+m[2]+(agreed?'，小崽同意':''),agreed?'已约定':'提议','plan')
 }
 if(last?.slot==='outing'&&last.status!=='已取消'&&/^(?:我|我们)?(?:还是|先|今天)?(?:不去了|算了|取消吧|改天吧)$/.test(p))
  return fact('outing',last.summary.split('，')[0].replace('玩家提议','玩家取消了')+'的计划','已取消','correction')
 if((m=p.match(/^(.{1,20}?)(?:改成|改为|换成|换为|调整为|改回)([^，。]{1,50})$/)))
  return fact('setting/'+m[1],m[1]+'改为'+m[2],'已修改','correction')
 if((m=p.match(/^(.{1,18}?)(?:现在|已经)?(?:恢复|重新开始|继续进行)(.+)$/)))return fact('decision/'+m[1].trim(),short(p),'恢复','plan')
 if((m=p.match(/^(.{1,18}?)(?:先)?(?:暂时|暂缓|先不|推迟)(.+)$/))&&!/不要|别|不必/.test(m[1])){
  const subject=m[1].replace(/(?:那个|这个|先|的)+$/g,'').trim()
  if(subject)return fact('decision/'+subject,subject+'暂缓，'+short(m[2].replace(/[，,]?所以先等一下$/,'')),'暂缓','plan')
 }
 if(!/发给|不是/.test(p)&&(m=p.match(/^(?:我们)?(?:的)?(.{1,18}?)是(?:下下来的|下载的)?(.+?)的$/)))return fact('property/'+m[1],short(m[1]+'是'+m[2]+'的'),'记录')
 if((m=p.match(/^(?:目前|暂时|先)?(不展示|不显示|隐藏|不开放|展示|显示|开放)(.{1,20})$/)))return fact('visible/'+m[2],m[1]+m[2],'确认','preference')
 if((m=p.match(/^(.*?消息)是(.+?的消息)$/)))return fact('target/'+m[1],short(m[1]+'的对象为'+m[2].replace(/^(.+?)的/,(all,x)=>m[1].startsWith(x)?'':all)),'确认','correction')
 if((m=p.match(/^(.{1,20})是发给([^，,]+?)的[，,](.+)/)))return fact('recipient/'+m[1],short(m[1]+'发给'+m[2]+'，'+m[3]),'确认','correction')
 if((m=p.match(/^(?:我们)?(?:的)?([^，,。]{1,12})不是做成(.{1,12})了吗/)))return fact('setting/'+m[1].replace(/^的/,''),m[1].replace(/^的/,'')+'采用'+m[2]+'，需核对','待确认','correction')
 if((m=p.match(/^(?:帮我[，,]\s*)?我(?:想要|需要|希望)(.+)$/)))return fact(null,'玩家希望'+short(m[1]),'提议','plan')
 if((m=p.match(/^(.{1,20})不是这么用的$/)))return fact(null,m[1]+'用法有误，具体用法待确认','待确认','correction')
 if((m=p.match(/^(.+?)[，,]?(?:哦[，,])?不是(.+?)[，,]是(.+)$/)))return fact(null,short((/[。！]$/.test(m[1])?'':m[1]+'，')+m[3]+'（非'+m[2]+'）'),'已修正','correction')
 return fact(null,'玩家说「'+short(p)+'」','原话','conversation')
}
function extract(turns,previous){
 const result=[]
 for(const t of turns){
  const points=split(t.text)
  const reply=spoken(t.reply)
  for(const part of points){
   const item=classify(part,points.length===1&&!blocked(reply)?reply:'',previous)
   if(!item)continue
   previous={...item,sourceIds:[t.turnId],confidence:item.slot?0.7:0.5}
   result.push(previous)
  }
  const growth=reply.match(/(?:^|[。！])我(?:以前|原来|过去)([^。？！]{1,48})[，,](?:但|不过|可)?(?:我)?(?:最近|现在|后来)([^。？！]{1,48})(?:[。！]|$)/)
  if(growth&&!blocked(reply)&&!blocked(t.text)&&!/假如|如果|开玩笑|可能/.test(reply)){
   result.push({summary:'小崽自述变化「'+growth[0].replace(/^[。！]/,'')+'」',type:'experience',status:'成长线索',sourceIds:[t.turnId],confidence:0.5})
  }else if(reply&&!blocked(reply)&&!blocked(t.text)&&/(?:你最近|你这几天|你今天|你平时).*(?:忙|做|干|喜欢)/.test(t.text)){
   const statement=reply.split(/(?:你呢|你那边|你今天|你最近)/)[0].trim()
   if(statement&&!/[?？]/.test(statement))result.push({summary:'小崽自述「'+short(statement)+'」',type:'conversation',status:'小崽自述',confidence:0.5,sourceIds:[t.turnId]})
  }
 }
 return result
}
module.exports=extract
