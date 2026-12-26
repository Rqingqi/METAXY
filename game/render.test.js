const vm=require('node:vm'),fs=require('node:fs')
const el={classList:{toggle(){}},querySelectorAll(){return []},querySelector(){return el},style:{},dataset:{},append(){},insertAdjacentHTML(){}}
const context=vm.createContext({window:{},performance,clearInterval,cancelAnimationFrame(){},Image:class{decode(){return Promise.resolve()}},sessionStorage:{setItem(){}},document:{body:{classList:{contains(){return false}}},querySelector:()=>el,createElement:()=>el,getElementById:()=>el},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},fetch:()=>new Promise(()=>{}),console})
for(const f of ['auth','storydata','play','app'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),context)
vm.runInContext(`
s={user:'test',name:'test',look:[0,0,0],cards:Array(12).fill(null),done:[],order:[0,0,0],board:Array(36).fill(0),points:[],paths:[],logs:['x'],job:'market',levels:1}
for(const p of ['look','stars','phone','emoji','favorite','invite','station','hall','battery','market','cafe','books','pairs','result','journal','end']){
 s.page=p;render()
}
s.page='home';place='market';visit='cafe'
for(tab of ['','contact','arrival','work','learn','chat','draw','hold','bye','write','map','tour','profile','friends','news','settings','shop','gifts','clothes','exchange'])render()
`,context)
console.log('PASS render branches')



vm.runInContext(`
s={name:'小芽',player:'阿岚',emoji:'😊',page:'favorite'}
tab='';render()
if(!main.innerHTML.includes('阿岚')||!main.innerHTML.includes(greet)||!main.innerHTML.includes('😊')||main.innerHTML.includes('收藏夹'))throw Error('favorite')
tab='';s.page='invite';render()
if(!main.innerHTML.includes('小芽 · 发来一张照片')||$('letter').textContent!=='亲爱的小芽，')throw Error('photo')
`,context)
console.log('PASS chat history and kid photo')

context.assert=require('node:assert/strict')
context.localStorage=new Map()
context.localStorage.getItem=context.localStorage.get
context.localStorage.setItem=context.localStorage.set
vm.runInContext(`
s={name:'小芽',look:[0,0,0,0],user:'fixture',page:'home',logs:[],met:['market'],job:'books',run:2,levels:2}
syncPreferences(s.user)
assert.equal(preferences.master,60)
updatePreference('music',25)
updatePreference('large')
assert.equal(channelVolume('music'),.15)
updatePreference('muted')
assert.equal(channelVolume('effects'),0)
syncPreferences('different')
assert.equal(preferences.large,false)
syncPreferences('fixture')
assert.equal(preferences.large,true)
assert.equal(preferences.music,25)
assert.ok(preferences.muted)
assert.match(menu('settings'),/游戏音量.*音效.*轻音乐.*静音/)
assert.match(menu('friends'),/disabled .*呆瓜/)
assert.doesNotMatch(menu('friends'),/珏月|麦恩|克塞妮娅/)
assert.match(townMap(),/小镇地址簿.*小屋.*社区中心.*小卖部.*书店.*咖啡店/)
assert.doesNotMatch(townMap(),/data-value="pointbook"|返回地图/)
visit='books'
assert.match(townMap(),/data-dismiss-map.*前往/)
assert.doesNotMatch(townMap(),/欢迎来工作|回顾工作|发消息提议/)
s.run=3;s.levels=3;s.friends=['books']
assert.match(menu('friends'),/麦恩.*书店.*店主/)
assert.doesNotMatch(menu('friends'),/珏月|克塞妮娅/)
assert.doesNotMatch(menu('friends',0,true),/麦恩/)
const emptyRoom=roomArt()
s.gifts=['一小束花']
s.parcel='一小束花'
assert.equal(roomArt(),emptyRoom)
delete s.parcel
assert.match(roomArt(),/Gift5\.png/)
s.gifts=['星屑灯']
assert.match(roomArt(),/starLamp/)
assert.doesNotMatch(menu('shop'),/模拟充值/)
`,context)
console.log('PASS settings persistence, map book and earned friend cards')


