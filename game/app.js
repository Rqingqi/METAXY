const main=document.querySelector('main'),$=id=>document.getElementById(id)
let s,busy=false,look=[0,0,0,0],tab='',draft=''
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const greet='你好啊，谢谢你给我起了名字，我该怎么称呼你呢？'
const portrait=(l=look)=>'Demo-Art01/BirthB/Export/H'+l[0]+'-B'+l[1]+'-C'+l[2]+'-E'+l[3]+'.png'
const box=(x,y,w,h)=>'left:'+x/4.8+'%;top:'+y/2.7+'%;width:'+w/4.8+'%;height:'+h/2.7+'%'
const pvLook=Object.freeze([0,0,0,0])
function opening(){
 main.className='opening'
 main.style.backgroundImage='none'
 if(s.page==='stars'){
 main.innerHTML='<iframe title="双星" src="/stars.html#h='+look[0]+'&name='+encodeURIComponent(s.name)+'"></iframe>'
 return
 }
 look=[...pvLook]
 main.innerHTML='<img id="model" alt="小崽" style="'+box(55,11,134,228.52)+'" src="'+portrait()+'"><section id="controls"></section>'
 const panel=$('controls')
 panel.className='naming'
 panel.innerHTML='<img class="card" src="Demo-Art01/Naming01/Card.png"><input id="name" style="'+box(253,101,162,25)+'" maxlength="16" placeholder="输入名字"><button id="confirmName" aria-label="就叫这个名字" data-action="create" style="'+box(269,165,132,25)+'"></button>'
 const input=$('name')
 let composing=false
 const sync=()=>$('confirmName').disabled=composing||!input.value.trim()
 input.value=draft;input.oninput=sync
 input.oncompositionstart=()=>{composing=true;sync()}
 input.oncompositionend=()=>{composing=false;sync()}
 sync()
}
window.onmessage=e=>{
 if(e.origin===location.origin&&s?.page==='stars'&&e.source===main.querySelector('iframe')?.contentWindow&&e.data==='phone')send('next')
}

function localModel(){
 if(!s?.user||s.modelReady||typeof sessionStorage?.getItem!=='function')return
 try{return JSON.parse(sessionStorage.getItem('mx.model:'+s.user)||'null')}catch{return null}
}
function modelPrompt(first=false){
 if(s.modelReady||localModel()||preview||!s.user)return false
 const key='mx.asked:'+s.user
 if(first&&sessionStorage.getItem(key))return false
 sessionStorage.setItem(key,'1')
 if(!document.querySelector('.modelPrompt'))modelDialog(first?'接入大模型后，就能和'+s.name+'自由聊天啦。暂不接入会影响聊天体验，剧情仍可继续。':'您还没有设置 API 哦。')
 return true
}
function modelFeedback(){
 const cfg=localModel(),failed=typeof sessionStorage?.getItem==='function'&&sessionStorage.getItem('mx.failed:'+s.user)
 const label=cfg?(cfg.service==='deepseek'?'DeepSeek':'OpenAI')+' · '+cfg.model:''
 return failed?'上次连接失败'+(cfg?'，仍使用 '+label:'，未接入'):cfg?'上次连接成功 · '+label+' · 密钥已保存':'尚未接入'
}
function modelDialog(message){
 const d=document.createElement('dialog')
 d.className='mxConfirm modelPrompt'
 d.innerHTML='<div>✦　API 接入　✦</div><p>'+esc(message)+'</p><form method="dialog"><button value="later">一会再来</button><button type="button" id="configureModel">去设置</button></form>'
 d.onclose=()=>d.remove()
 document.body.append(d);d.showModal()
 d.querySelector('#configureModel').onclick=()=>{
  let cfg=localModel()
  d.innerHTML='<div>✦　API 接入　✦</div><form method="dialog" class="modelFields"><label>服务商<select name="service"><option value="deepseek">DeepSeek</option><option value="openai">OpenAI</option></select></label><label>模型<input required name="model" placeholder="填写模型 ID，不填密钥备注" maxlength="100"></label><label>API Key<input required type="password" autocomplete="off" name="key" maxlength="512"></label><small>密钥只保存在当前标签页，调用时经游戏服务转发。测试会向服务商发送一条短消息，可能产生费用。</small><output></output><section><button type="button">返回</button><button>测试并保存</button></section></form>'
  const f=d.querySelector('form'),status=f.querySelector('output')
  status.setAttribute('aria-live','polite')
  status.textContent=modelFeedback()
  f.oninput=()=>{status.textContent='修改后请重新测试';status.className=''}
  if(cfg){f.elements.service.value=cfg.service;f.elements.model.value=cfg.model}
  else f.elements.model.value='deepseek-flash'
  const keyField=f.elements.key
  function syncKey(){
   const reuse=!!cfg?.key&&f.elements.service.value===cfg.service
   keyField.value=''
   keyField.required=!reuse
   keyField.placeholder=reuse?'••••••••（已保存）':'填写 API Key'
  }
  syncKey()
  f.elements.service.onchange=()=>{
   syncKey()
   const m=f.elements.model
   if(f.elements.service.value==='deepseek'&&!m.value)m.value='deepseek-flash'
   if(f.elements.service.value!=='deepseek'&&m.value==='deepseek-flash')m.value=''
  }
  f.querySelector('button').onclick=()=>d.close()
  f.onsubmit=async e=>{
   e.preventDefault()
   if(!window.isSecureContext||preview){status.textContent='请在本机正式游戏或 HTTPS 页面设置。';return}
   const modelConfig=Object.fromEntries(new FormData(f)),storageKey='mx.model:'+s.user
   modelConfig.key=modelConfig.key.trim()
   if(!modelConfig.key&&cfg?.service===modelConfig.service)modelConfig.key=cfg.key
   if(!modelConfig.key){status.textContent='请填写 API Key';return}
   const resultKey='mx.failed:'+s.user
   const fields=f.querySelectorAll('input,select,button')
   fields.forEach(el=>el.disabled=true)
   status.className='';status.textContent='正在连接…'
   try{
    const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a:'testModel',modelConfig})})
    const result=await r.json()
    if(!result?.connected)throw Error()
    if(!d.open)return
    sessionStorage.setItem(storageKey,JSON.stringify(modelConfig))
    cfg=modelConfig
    syncKey()
    sessionStorage.removeItem(resultKey)
    status.className='connected'
    status.textContent='连接成功，已保存 · '+f.elements.service.selectedOptions[0].text+' · '+modelConfig.model
    f.querySelector('button').textContent='完成'
   }catch{
    if(!d.open)return
    sessionStorage.setItem(resultKey,'1')
    status.textContent='连接失败，请检查密钥、模型名称或网络。'+(localModel()?'原配置仍保留。':'')
   }finally{
    fields.forEach(el=>el.disabled=false)
    const feedback=document.getElementById('modelFeedback')
    if(feedback)feedback.textContent=modelFeedback()
    if(d.open)status.scrollIntoView({block:'nearest'})
   }
  }
 }
 if(!message)d.querySelector('#configureModel').click()
}
async function send(a,x){
 if(playtest){
 if(busy)return
 if(a==='logout'){location.href='/';return}
 busy=true
 try{
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,x,v:s?.v,preview:playtest})})
 if(!r.ok)throw Error('Invalid preview action')
 const result=await r.json()
 if(result?.filtered){if(s?.page==="home"){phoneMotion=null;scene()}gameNotice(result.error);return}
 globalThis.mxSound?.result(a,s,result)
 s=result
 if(a==='readBook')return
 
 if(a==='buy')gameNotice('已到账 '+x*1000+' TOKEN')
 if(a==='begin'&&preview==='station')s.page='station'
 if(s.look)look=[...s.look]
 if(a==='finish'){tab='';activeRow=0}
 render()
 }catch(e){console.error(e);gameNotice('这一步未完成，请检查操作或刷新预览。')}finally{busy=false}
 return
 }
 if(preview){
 if(preview==='closing'&&a==='finish'&&s.page==='home'){
 s.page='journal';s.logs=['今天在书店整理了书架，回家后我们一起玩了游戏。'];tab='';activeRow=0;render()
 }else if(preview==='closing'&&a==='sleep'&&s.page==='journal'){
 s.page='end';tab='';render()
 }else if(preview==='closing'&&a==='logout')location.href='/'
 return
 }
 if(busy)return
 busy=true
 try{
 if(a==='logout'){sessionStorage.removeItem('mx.model:'+s.user);sessionStorage.removeItem('mx.failed:'+s.user)}
 const modelConfig=['message','decision','soupAsk'].includes(a)?localModel():undefined
 const stickerNames=a==='message'?myStickers().map(({id,name})=>({id,name})):undefined
 const r=await fetch('/api',a?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,x,v:s?.v,modelConfig,stickerNames}),
  ...(['soupAsk','soupRole'].includes(a)&&typeof AbortSignal!=='undefined'&&AbortSignal.timeout?{signal:AbortSignal.timeout(25000)}:{})}:{})
 if(!r.ok&&!s){$('error').textContent='请求未完成，请稍后再试';return}
 if(!r.ok){const err=await r.json().catch(()=>null);gameNotice(err?.error||'操作未完成，请检查余额、精力或存档进度');s=await (await fetch('/api')).json()}
 else {
 const data=await r.json()
 if(data?.filtered){if(s?.page==="home"){phoneMotion=null;scene()}gameNotice(data.error);return}
 if(data?.error){$('error').textContent=data.error;return}
 globalThis.mxSound?.result(a,s,data)
 s=data
 if(a==='readBook')return
 
 }
 if(!s){lastPlace='';look=[0,0,0,0];draft='';tab='';return account()}
 if(s.look)look=[...s.look.slice(0,3),s.look[3]??0]
 if(!a&&s.page==='home'){
 const saved=JSON.parse(sessionStorage.getItem('mx:'+s.user)||'null')
 if(saved?.v===s.v){({tab,step,place,visit,question,wrong,chatTime}=saved)}
 }
 if(a==='finish'){tab='';activeRow=0}
 if(a==='buy')gameNotice('已到账 '+x*1000+' TOKEN')
 render()
 }catch(e){console.error(e);gameNotice('请检查本地服务并刷新页面')}finally{busy=false}
}
function btn(label,a='next',x=''){return '<button data-action="'+a+'" data-value="'+x+'">'+label+'</button>'}
function select(items,i){return '<select id="i'+i+'">'+items.map((t,j)=>'<option value="'+j+'">'+t+'</option>').join('')+'</select>'}
const recipes=[['咖啡','牛奶','茶'],['不加','奶盖','珍珠','星星糖'],['糖','蜂蜜','海盐']]
function values(){return [0,1,2].map(i=>Number([...main.querySelectorAll('.picked')].find(el=>el.dataset.value.startsWith(i+':'))?.dataset.value[2]))}
function render(){
 if(s?.user)syncPreferences(s.user)
 syncTownMusic()
 if(s?.page==='phone'&&typeof location!=='undefined')modelPrompt(true)
 if(['look','stars'].includes(s.page))return opening()
 if(['phone','emoji','favorite','invite'].includes(s.page))return tutorial()
 if(s.page==='station')return platform()
 return scene()
}
main.oninput=e=>{
 const control=e.target
 if(!control.dataset.volume)return
 updatePreference(control.dataset.volume,control.valueAsNumber)
 control.nextElementSibling.textContent=control.value
}
main.onclick=async e=>{
 if(e.target.matches?.('[data-dismiss-map]'))return goUI('map')
 const b=e.target.closest('button[data-action]');if(!b||busy)return
 let {action:a,value:x}=b.dataset
 if(a==='stickers')return stickerPicker()
 if(a==='modelSettings')return modelDialog('')
 if(a==='retryMessage'&&modelPrompt())return
 if(a==='preference'){updatePreference(x);return paintScene()}
 if(a==='travel')return travel();
 if(a==='row'){activeRow=Number(x);return paintScene()}
 if(a==='ui')return goUI(x)
 if(a==='logout'&&!await gameAsk('退出当前账号？'))return
 if(a==='retryMessage'&&s.pendingMessage)return send('message',s.pendingMessage.text)
 if(a==='recharge'){
  if(s.coins<1)return gameNotice('金币不足，工作后再来充电吧。')
  if(!await gameAsk('花费 1 金币给手机充一格电？'))return
 }
 if(a==='parkourWin')x=Number(x)
 if(a==='wear')x=Number(x)
 if(a==='gift'&&s.tokens<[300,500,400,800,600,200][goods.indexOf(x)])return gameNotice('TOKEN 不足，去充值页看看吧。')
 if(a==='gift'&&!await gameAsk('确认赠送'+x+'？'))return
 if(a==='wear'&&!(s.owned||[s.look[1]]).includes(x)&&s.tokens<1000)return gameNotice('TOKEN 不足，去充值页看看吧。')
 if(a==='wear'&&!(s.owned||[s.look[1]]).includes(x)&&!await gameAsk('花费 1000 TOKEN 购买并送出'+outfits[x]+'？'))return
 if(a==='wear'&&!(s.owned||[s.look[1]]).includes(x))a='buyOutfit'
 if(a==='next'){if(s.page==='battery'){firstShop=true;workTaught=false;reviewShown=false;workMail='';tripRequest=null}step=0;tab=s.page==='battery'?'shop':''}
 if(a==='logout'){workTaught=false;reviewShown=false;workMail='';tripRequest=null;phoneMotion=null;stopScene();resident=newResident();firstShop=false;sessionStorage.removeItem('mx:'+s.user);question=wrong=chatTime=0;clearTimeout(timer);actor={};step=0;trail=[];paused=false;note='';place=visit=''}
 if(a==='switch'){register=!register;return account()} if(a==='logout')register=false; if(a==='tab'){if(s.page==='look'&&$('name'))draft=$('name').value;tab=x;return render()}
 if(a==='create'||a==='player'){
 const name=$('name').value.trim();if(!name)return $('name').focus()
 if(a==='create')x={name,look:[...pvLook]};else{a='next';x=name}
 }
 if(a==='serve'){x=values();if(x.some((v,i)=>v!==s.order[i])){globalThis.mxSound?.play('miss');return gameNotice('配方与订单不符，请再试一次')}}
 if(a==='buy'&&!await gameAsk('确认充值 '+x+' 元，获得 '+Number(x)*1000+' TOKEN？'))return
 if(a==='buy'||a==='flip')x=Number(x)
 if(a==='rest'&&!await gameAsk('写下日志并进入下一天？'))return
 if(!['buy','gift','wear','buyOutfit','next'].includes(a))tab=''
 send(a,x)
}
let railBytes,chatScroll=0,stationIndex=0
const preview=typeof location==='undefined'?'':new URLSearchParams(location.hash.slice(1)).get('preview')
const fullDemo=typeof location!=='undefined'&&['3224','3225','3226','3227','3228','3229','3230','3231','3232','3233','3234','3235','3236'].includes(location.port)&&!preview
const playtest=fullDemo?crypto.randomUUID():preview&&['3222','3223','3226','3227','3228','3229','3230','3231','3232','3233','3234','3235','3236','3237','3238'].includes(location.port)&&['soup','run','diary','tv','outing','map','walk','job','draw','market','books','cafe','pairs','settings','friends','news','log','shop','clothes','gifts','phoneHome',...(['3226','3227','3228','3229','3230','3231','3232','3233','3234','3235','3236','3237','3238'].includes(location.port)?['delivery','closet','kiosk','shelf','coffee','bookshop']:[]),...(location.port==='3223'?['station','homecoming','battery']:[])].includes(preview)?crypto.randomUUID():null
if(playtest){
 tab=preview==='map'?'map':preview==='draw'?'draw':preview==='outing'?'afterShift':preview==='job'?'work':''
 if(['settings','friends','news','log',...shopKeys].includes(preview))tab=preview
 if(preview==='phoneHome'){firstShop=true;tab='shop'}
 if(preview==='job')place='market'
 if(preview==='closet')tab=''
 if(preview==='kiosk'){visit='market';tab='tour';lastPlace=visit}
 if(preview==='coffee'||preview==='bookshop'){visit=preview==='coffee'?'cafe':'books';tab='tour';lastPlace=visit}
 send('begin',fullDemo?'full':preview)
}else if(preview){
 s={page:preview,user:'001',coins:4,tokens:0,power:200000,levels:0,name:'小芽',look,energy:90,mood:99,health:95,gifts:[],logs:[],run:0,score:0,done:[],cards:Array(12).fill(null),order:[1,3,0],cups:0,paths:[],points:[[0,14],[3,11],[18,32],[21,35]],board:Array.from({length:36},(_,i)=>(i*3+Math.floor(i/6))%4)}
 if(['settings','gifts','clothes','news','friends','log','shop'].includes(preview)){s.page='home';tab=preview}
 if(preview==='home'){tab='profile';placeResident(resident,'seat','Sit',8)} if(preview==='walk')s.page='home';if(preview==='read'){s.page='home';placeResident(resident,'seat','Read',10)} if(preview==='phoneHome'){s.page='home';firstShop=true;tab='shop'}
 if(preview==='homecoming'){s.page='battery';s.power=0}
 if(preview==='closing'){s.page='home';s.job='books';s.levels=3;tab='bye';placeResident(resident,'seat','Phone',8)}
 if(preview==='map'){s.page='home';tab='map'}
 if(preview==='friendCard'){s.page='home';s.friends=['market'];s.job='market';s.run=s.levels=3;tab='friends'}
 if(preview==='job'){s.page='home';place='market';tab='work'}
 render()
}else send()






function arrivalMessages(invite=true,accepted=true){
 const mine=s.player?'<p class="mine">'+esc(s.player)+'</p>':''
 const history='<p>'+greet+'</p>'+mine+
   
   (s.emoji?'<p class="mine">'+stickerText(s.emoji)+'</p>':'')
 const photo=invite?'<div class="incomingPhoto"><small>'+esc(s.name)+' · 发来一张照片</small><div id="letter"><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" viewBox="0 0 216 220" width="864" height="880" ><g transform="translate(-132 -24)"><g transform="translate(132 24)"><rect x="3" y="0" width="210" height="222" fill="#361833"/><rect x="0" y="3" width="216" height="216" fill="#361833"/><rect x="2" y="4" width="212" height="212" fill="#fff0cd"/><rect x="4" y="2" width="208" height="216" fill="#fff0cd"/><rect x="5" y="2" width="206" height="1" fill="#ffdc89"/></g><g transform="translate(240 72)"><image image-rendering="optimizeSpeed" x="-24" y="-33" width="48" height="33" xlink:href="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAWCAYAAAChWZ5EAAAB90lEQVR4nL1WCbGDMBREQAUgIAIiIAIQgIAIQAACEBABERABEYAABEQAAhDAzPuzD8IPFFpKj87slCHHbvYdJMvmn8oEyQ3UDJn872E7pp7MB7I9YlNVl9G8MC/lzFLF49D9BCsnQFzkkppS0xBaGvsvkvcdc4CrFOpfQF1qnoCB0LqvCQjeMQeea63vBYTWk7eWXNMwPkUc9/PWLAfcFQC0zpKt6ykkffdeSGB5PzmLPTtnlzFw7gqYnHDUaM0LvbnuRDdbDuA5HXsoIAILjdZkq3r1Hqda13U+ubWx3aLsDvY+JQBOeGN4E86JvuUQYb6XaoHNJVVFyXPHIfDcaPtRUp8SEBPT1TVVqmRyLqGboEEpGoqC0QpJRSaowrOzPBfkbRLzywIiYvcyQtFYlky6RX37b8XbkFwW0IeWbcS/uglqhKRxPvW+gJz64KnzlvrOvy+gS5qHhID8mYCppaOK3IMKOlcFulqVIQRUN7FLnjqwJ/4lAbAOmYwETG2MFYA1W3K806pYJd7A4fN8iG04DjshYo34IYv3uiBKrZSKmlysUAg1rbk7bVi6IH/snjngjHn+HZgbUXrxwEkfrYHwqU8cCgicOIhbqvRTwJ5wAZ11JUDG2M1fwUel8y5ibuGrCM7Fgc/ciMLp8fTuuLob/grppfQP7NnU4vuFTIEAAAAASUVORK5CYII="/></g><text x="240" y="99" font-family="Microsoft YaHei" font-weight="700" font-size="19" text-anchor="middle" fill="#ae284d">Invitation</text><text x="240" y="130" font-family="Microsoft YaHei" font-weight="700" font-size="10" text-anchor="middle" fill="#361833"></text><text x="240" y="154" font-family="Microsoft YaHei" font-weight="700" font-size="10" text-anchor="middle" fill="#361833">我们邀请您到 metaxy 小镇入住。</text><text x="240" y="173" font-family="Microsoft YaHei" font-weight="700" font-size="10" text-anchor="middle" fill="#361833">请带上这封信，到社区中心领取钥匙。</text><text x="240" y="218" font-family="Microsoft YaHei" font-weight="700" font-size="10" text-anchor="middle" fill="#14656b">小镇社区中心</text></g></svg><strong></strong></div></div>':''
 return history+(invite?"<p>\u5feb\u770b\uff01\u4fe1\u5c01\u4e0a\u5199\u7740\u6211\u7684\u540d\u5b57\uff01</p>"+photo:"")+(accepted?'<p class="mine">\u597d\uff0c\u6211\u4eec\u53bb\u770b\u770b</p>':"")
}
let chatResize
function scrollChat(list){
 if(!list)return
 chatResize?.disconnect()
 let pinned=true
 const snap=()=>{if(pinned&&list.isConnected)list.scrollTop=list.scrollHeight}
 list.scrollTop=list.scrollHeight
 if(typeof ResizeObserver!=='undefined'){
  list.addEventListener('scroll',()=>{pinned=list.scrollHeight-list.clientHeight-list.scrollTop<5})
  chatResize=new ResizeObserver(snap)
  chatResize.observe(list)
  for(const child of list.children)chatResize.observe(child)
 }
 requestAnimationFrame(snap)
 document.fonts?.ready.then(snap)
}
function restoreLetter(root){
 const letter=root.querySelector('#letter')
 if(!letter)return
 const label=letter.querySelector('strong')
 label.textContent='亲爱的'+s.name+'，'
 label.style.fontSize=Math.min(6,74/(s.name.length+4))+'cqw'
 letter.tabIndex=0
 letter.setAttribute('role','button')
 letter.setAttribute('aria-label','放大入住邀请函')
 letter.onclick=e=>{
  e.stopPropagation()
  const dialog=document.createElement('dialog'),copy=letter.cloneNode(true)
  dialog.className='mxLetterPreview'
  copy.removeAttribute('id');copy.removeAttribute('role')
  dialog.append(copy)
  dialog.onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog);dialog.showModal()
 }
 letter.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();letter.click()}}
}
function tutorial(){
 const p=s.page,invite=p==='invite'
 main.className='opening handset'
 main.style.backgroundImage='url(Demo-Art01/BirthA/Sky.png)'
 const reply=p==='phone'?'<input id="name" placeholder="输入称呼" maxlength="16">'+btn('发送','player'):p==='emoji'?(s.stickers||[]).filter(t=>t.enabled&&t.tutorial).map(t=>btn(stickerArt(t),'next',t.token)).join(''):invite?btn('好，我们去看看','travel'):btn('查看新消息','next')
 const content=arrivalMessages(invite,false)
 main.innerHTML='<div class="device"><div class="screen"><header>' +esc(s.name)+'</header><div id="messages">'+content+'</div><footer>'+reply+'</footer></div></div>'
 const list=$('messages')
 if(invite){
 prefetchRail()
 const letter=$('letter'),label=letter.querySelector('strong')
 label.textContent='亲爱的'+s.name+'，'
 label.style.fontSize=Math.min(6,74/(s.name.length+4))+'cqw'
 letter.onclick=()=>letter.classList.toggle('zoom')
 scrollChat(list)
 
 }else {list.scrollTop=list.scrollHeight;list.onscroll=()=>chatScroll=list.scrollTop}
}

function prefetchRail(){
 if(typeof location==='undefined')return
 if(!document.querySelector('link[data-platform]')){
 const preload=document.createElement('link')
 preload.rel='preload';preload.as='image';preload.href='Pixel-Scenes01/Scarlet02/Platform.png';preload.dataset.platform='true'
 document.head.append(preload)
 }
 railBytes??=fetch('Demo-Art01/Handoff01/ArrivalHD.png').then(r=>{if(!r.ok)throw Error();return r.blob()}).catch(()=>null)
}
async function travel(){
 if(busy)return
 busy=true
 clearTimeout(timer)
 prefetchRail()
 const blob=await railBytes
 main.className='opening journey';main.style.backgroundImage='none';main.innerHTML=''
 await new Promise(r=>setTimeout(r,160))
 const train=document.createElement('img')
 const url=blob&&URL.createObjectURL(blob)
 const fallback='Demo-Art01/Handoff01/Arrival.png'
 train.onerror=()=>{
 if(train.src===url){URL.revokeObjectURL(url);train.src=fallback;return}
 busy=false;railBytes=null;tutorial()
 }
 train.onload=()=>{
 if(!train.isConnected)return
 timer=setTimeout(()=>{
 if(url)URL.revokeObjectURL(url)
 railBytes=null;busy=false
 if(train.isConnected){tab='';stationIndex=0;send('next')}
 },4400)
 }
 main.append(train);train.src=url||fallback
}
function platform(){
 clearTimeout(timer);lastPlace='station'
 main.className='opening platform'
 main.style.backgroundImage='url(Pixel-Scenes01/Scarlet02/Platform.png)'
 const lines=splitLines(story.station,26)
 main.innerHTML='<img class="person" style="left:32.9167%;height:44.815%" src="Demo-Art01/Guide06/Frames/Side06-1.png"><img class="person" id="guide" style="left:62.5%;height:47.407%" src="Demo-Art01/Guide06/Frames/Side06-7.png"><button id="advance" aria-label="加快对白"><span id="speech"></span></button><small class="hint">对话自动播放 · 轻触可加快</small>'
 const speech=$('speech'),guide=$('guide')
 let elapsed=0,total=0,last=performance.now(),done=false
 function update(skip=false){
 if(done)return
 const line=lines[stationIndex],chars=Array.from(line.text),kid=line.who==='小崽'
 const duration=chars.length*65
 if(skip&&elapsed<duration)elapsed=duration
 else if(skip||elapsed>=duration+1200+chars.length*55){
 elapsed=0
 if(++stationIndex<lines.length)return update()
 done=true;clearInterval(timer);stationIndex=0;step=0
 if(preview){s.page='hall';return scene()}
 return send('next')
 }
 const width=Math.min(236,Math.max(65,chars.length*14+22))
 speech.style.cssText='left:'+((kid?158:300)-width/2)/4.8+'%;width:'+width/4.8+'%;bottom:'+(kid?170:177)/2.7+'%'
 speech.textContent=chars.slice(0,1+Math.floor(elapsed/65)).join('')
 }
 update()
 timer=setInterval(()=>{
 const now=performance.now(),dt=Math.min(100,now-last);last=now
 if(document.hidden||done)return
 elapsed+=dt;total+=dt
 const frame=[7,8,9,8][Math.floor(total/180)]||7
 if(guide.dataset.frame!==String(frame)){guide.dataset.frame=String(frame);guide.src='Demo-Art01/Guide06/Frames/Side06-'+frame+'.png'}
 update()
 },40)
 $('advance').onclick=()=>update(true)
}


function gameAsk(text,notice=false){
 return new Promise(resolve=>{
 const d=document.createElement('dialog')
 d.className='mxConfirm'
 d.innerHTML='<div>✦　metaxy　✦</div><p>'+esc(text)+'</p><form method="dialog">'+(notice?'':'<button value="no">取消</button>')+'<button value="yes">'+(notice?'知道了':'确认')+'</button></form>'
 const finish=ok=>{d.remove();resolve(ok)}
 d.querySelector('form').onsubmit=e=>{e.preventDefault();d.close();finish(e.submitter.value==='yes')}
 d.oncancel=()=>finish(false)
 document.body.append(d);d.showModal()
 })
}
function gameNotice(text){return gameAsk(text,true)}
