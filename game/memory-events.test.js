const assert=require('node:assert/strict')
const create=require('./memory')
async function test(){
 const plugin=create({allowPartial:true,limit:20})
 const log={id:'sample',user:'test',turns:[]}
 async function say(text,reply=null,day=1){
  log.turns.push({user:log.user,sessionId:log.id,turnId:String(log.turns.length+1),text,reply,day})
  await plugin.flush(log,log.user)
 }
 for(const text of [
 '是的，但是我们的AI模型是下下来的离线训练过的。',
 '没有显卡。哦，不是在服务器里训练，是在我本地电脑训练的，我本地有显卡。',
 '哦，有一个问题，我们就是 AI 的那个先暂时把那个缺口留出来，因为我们还没有考虑好最终适用哪个方案，所以先等一下。',
 '第一点，收藏消息是收藏的用户的消息！！！！，第二点，入住邀请函是发给小崽的，小崽只是拍给我们看',
 '而且我们的地图不是做成地图本了吗以及好友界面不是这么用的。。。。。。。。',
 '帮我，我需要写一个插件，用于记忆，把会话记录做成事件概括'
 ])await say(text)
 const current=()=>plugin.recall(log,log.user)
 console.log(current().map(e=>e.status+' '+e.summary).join('\n'))
 assert.ok(current().some(e=>e.status==='暂缓'))
 assert.ok(current().some(e=>e.summary.includes('地图本')))
 await say('叫我小麦','好的')
 await say('以后叫我小鱼','记住啦',2)
 await say('我喜欢咖啡','好的',2)
 await say('我不喜欢咖啡','收到',2)
 await say('我明天去书店','好呀',2)
 await say('还是不去了','好',2)
 await say('我喜欢咖啡吗？','不知道',2)
 const events=current()
 assert.equal(events.at(-1).status,'未确认')
 await say('AI恢复接入','好',2)
 assert.ok(!current().some(e=>e.status==='暂缓'))
 assert.ok(!events.some(e=>e.summary.includes('小麦')||e.summary==='玩家喜欢咖啡'||e.status==='已约定'))
 assert.ok(events.some(e=>e.status==='已取消'))
 assert.equal(log.events.filter(e=>e.supersededBy).length,4)
 assert.equal(create({limit:1}).recall(log,'test','怎么称呼我小鱼')[0].summary,'玩家希望被称为小鱼')
 assert.equal(log.turns[6].text,'叫我小麦')
}
test().catch(e=>{console.error(e);process.exitCode=1})
