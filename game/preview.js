if(require.main===module&&require('./runtime').relaunch(__filename))return
// Local playtests only. A separate in-memory game per tab, no account writes.
const {startServer,initial,act,view}=require('./server')
const games=new Map()
function play(input){
 const key=input.preview
 if(typeof key!=='string'||key.length>64)throw Error('Bad preview')
 let s=games.get(key)
 if(input.a==='begin'){
  s={...initial(),name:'小芽',look:[0,0,0,0],page:'home',coins:4,power:200000}
  if(input.x==='diary'){
   s=act(s,{a:'rest',v:s.v})
   s=act(s,{a:'visit',x:'pairs',v:s.v})
   s=act(s,{a:'finish',v:s.v})
  }
  if(input.x==='full')s=initial()
  if(input.x==='job')s=act(s,{a:'shift',x:'market',v:0})
  if(input.x==='kiosk')Object.assign(s,{job:'books',levels:1,run:1,met:['market'],coins:3.75,belongings:{market:1,goods:{Milk:1}},purchase:{shop:'market',price:.25,product:'Milk'}})
  if(input.x==='soup'){s.tvConnected=true;s.tvStage='choose';s=act(s,{a:'tvSelect',x:'soup',v:s.v})}
  if(input.x==='delivery'){s.tokens=1500;s=act(s,{a:'gift',x:'云朵抱枕',v:s.v});s.dispatching=true}
  if(input.x==='closet')Object.assign(s,{owned:[0,1,2]})
  if(['shelf','coffee','bookshop'].includes(input.x)){
   const shop=input.x==='coffee'?'cafe':'books'
   Object.assign(s,{job:'market',levels:1,run:1,coins:3.75,met:[shop],purchase:{shop,price:.25,day:1}})
   if(shop==='cafe')s.belongings={cafe:1}
   if(shop==='books'){s.library={0:1};s.purchase.book=0}
  }
  if(['station','homecoming','battery'].includes(input.x))Object.assign(s,{page:'battery',coins:5,power:0,player:'小星'})
  if(['market','books','cafe','pairs'].includes(input.x))s=act(s,{a:'job',x:input.x,v:0})
  if(['draw','tv','run','outing'].includes(input.x)){
   Object.assign(s,{job:'books',levels:3,run:3,friends:['books'],outing:input.x==='outing',tvConnected:['draw','run'].includes(input.x),tvStage:input.x==='tv'?'discover':input.x==='outing'?'idle':'choose'})
   if(input.x==='outing')s.afterShift={ask:true,until:Date.now()+20000}
   if(s.tvConnected)s=act(s,{a:'tvSelect',x:input.x==='run'?'parkour':'draw',v:s.v})
  }
 }else {
 const chat=input.a==='message'&&s.page==='home'&&!s.drawing&&s.tvStage!=='parkour'&&s.tvStage!=='soup'
 s=act(s,input)
 if(chat&&s.dialogue==='chat'&&!s.message?.closed&&require('./moderation').safePair(s.message||{})){
 const events=s.previewDiary??=[]
 for(const e of require('./memory-local')([{text:input.x,reply:s.message?.reply||'',turnId:String(s.v)}])){
 if(!['preference','plan'].includes(e.type))continue
 if(e.slot)for(const prev of events)if(prev.slot===e.slot)prev.supersededBy=s.v
 events.push({...e,day:s.day})
 }
 }
 if(['sleep','rest'].includes(input.a))delete s.previewDiary
 }
 games.set(key,s)
 if(games.size>64)games.delete(games.keys().next().value)
 return {...view(s),user:'001'}
}
if(require.main===module)startServer(Number(process.env.PREVIEW_PORT||3222),play)
module.exports=play
