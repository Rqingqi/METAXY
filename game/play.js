const towns={market:'小卖部',books:'书店',cafe:'咖啡店',pairs:'社区中心'}
const scenes={market:'Market',books:'Books',cafe:'Cafe',pairs:'Centre'}
const owners={market:'珏月',books:'麦恩',cafe:'祝玖',pairs:'克塞妮娅'}
const rules={market:'依次点相邻商品交换，横竖三个以上消除。',books:'从字母开始逐格点到相同字母，不可交叉。再点末格撤销。',cafe:'按订单选择底料、装饰、调味。',pairs:'每次翻两张，找出六对相同图案。'}
let step=0,place='',trail=[],timer,chatTime=0,question=0,wrong=0,note='',visit='',paused=false
﻿const D='Demo-Art01/',parts=D+'Parts/',statusDir=D+'Guide06/Status/'
const layer=(src,rect=[0,0,480,270],id='')=>'<img class="layer" id="'+id+'" style="'+box(...rect)+'" src="'+src+'">'
const foot=(src,[x,y,h],id)=>'<img id="'+id+'" class="sprite" style="left:'+x/4.8+'%;bottom:'+(270-y)/2.7+'%;height:'+h/2.7+'%" src="'+src+'">'
const control=(label,k,r,content='',action='ui')=>'<button class="hit" title="'+label+'" aria-label="'+label+'" data-action="'+action+'" data-value="'+k+'" style="'+box(...r)+'">'+content+'</button>'
const icons=['contact','friends','map','shop','news','settings','log']
function powerRing(){
 const v=Math.max(0,Math.min(100,Math.round((s.power||0)/2000)))
 return '<i class="kidPower" role="progressbar" aria-label="手机电量" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+v+'" style="--charge:'+v+'%"></i>'
}
function hud(){
 return '<div class="hud">'+powerRing()+control('头像','profile',[8,23,50,46],'<img src="'+fitDir+'Front-Idle.png">')+icons.map((k,i)=>control(['联系','好友','地图','商店','公告','设置','日志'][i],k,[161+44*i,8,36,35],'<img src="'+parts+'UI-'+['P2-1','P2-2','P1-6','P2-8','P2-3','P2-4','P2-7'][i]+'.png">')).join('')+'</div>'
}
function roomArt(omit=''){
 return cues.home.layers.map(src=>layer(src)).join('')+tvSet()+(typeof furnishings==='function'?furnishings(omit):'')+cues.home.gifts.filter(g=>s.gifts?.includes(g.name)&&![s.parcel,...s.parcelQueue||[]].includes(g.name)).map(g=>layer(g.src,g.rect,g.name==='星屑灯'?'starLamp':'')).join('')
}
function splitLines(arr,limit=24){
 if(preferences.large)limit=Math.min(limit,22)
 return arr.flatMap((line,i)=>{
 const [who,...rest]=line.split('：')
 const text=rest.join('：').replaceAll('{kidName}',s.name).replaceAll('{num}',s.user)
 const chunks=[]
 let part=''
 for(const ch of text){
 part+=ch
 if(Array.from(part).length>=limit||part.length>=10&&/[，！。？；]/.test(ch)&&Array.from(text).length>limit){chunks.push({i,who,text:part});part=''}
 }
 if(part)chunks.push({i,who,text:part})
 return chunks
 })
}
function bubble(id,text,x,y,left=8,right=472){
 const unit=preferences.large?13:11
 const el=$(id),width=Math.min(right-left,preferences.large?186:170,Math.max(62,Array.from(text).length*unit+20)),start=Math.max(left,Math.min(right-width,x-width/2))
 el.hidden=false;el.textContent=text
 el.style.cssText='left:'+start/4.8+'%;width:'+width/4.8+'%;bottom:'+(270-y+10)/2.7+'%;--tip:'+(x-start)/width*100+'%'
}
let stopScene=()=>{}
function narrative(hall,preview){
 const h=cues.hall,b=cues.battery
 const lines=splitLines(hall?story.hall:story.battery),guide=splitLines(story.guide,27)
 if(!hall)lines.splice(lines.findIndex(l=>l.i===1),0,{i:2,who:'小崽',text:'哇啊——！你从哪里冒出来的？！'})
 const staged=!hall&&preview!=='battery'&&typeof arrivalPrelude==='function';let intro=staged,cancelIntro
 let i=['hall','battery'].includes(preview)?lines.findIndex(l=>l.i===(hall?5:4)):0,j=preview==='hall'?guide.findIndex(l=>l.i===5):-1,finished=false,wait=0,cloud=false,opened=false
 main.className='opening world lesson'
 main.style.backgroundImage='none'
 main.innerHTML=(hall?layer(h.background):roomArt())+foot(hall?h.cues[0].kid:b.kid,hall?h.kidFootHeight:[215,232,114],'child')+foot(hall?h.cues[0].npc:b.witch,hall?h.npcFootHeight:[333,232,121],'adult')+hud()+'<div class="cloud" id="cloud" hidden>'+h.guideLayers.map(src=>layer(src)).join('')+'</div><div class="bubble" id="say"></div><div class="bubble" id="teach" hidden></div><button id="forward" aria-label="继续"></button>'
 function show(){
 const line=lines[i],g=guide[j],guideOn=hall?!!g:line?.i>=4
 const focus=hall?h.focus[g?.i]:line?.i>=6?'shop':null
 const required=hall&&focus
 $('forward').hidden=!!required
 let tip=$('guideTip')
 if(!tip){main.insertAdjacentHTML('beforeend','<small id="guideTip" class="hint"></small>');tip=$('guideTip')}
 tip.textContent=required?'点亮的「'+guideNames[focus]+'」里还有介绍，点进去看看':hall&&j<0?'':hall&&j>=guide.length?'等待入住完成 · 轻触可加快':!hall&&i===lines.length-1?'点亮的商店可以打开了':'轻触继续'
 main.querySelectorAll('.hud button').forEach(el=>{
 el.classList.toggle('lit',el.dataset.value===focus)
 el.disabled=!(required&&el.dataset.value===focus)
 el.onclick=el.disabled?null:event=>{
 event.stopPropagation()
 if(opened)return
 opened=true
 explain(focus,()=>{while(guide[j+1]?.i===g.i)j++;opened=false;advance()})
 }
 })
 if(cloud!==guideOn){cloud=guideOn;$('cloud').hidden=!cloud}
 $('teach').hidden=!guideOn
 if(guideOn){
 if(staged){$('cloud').style.cssText='position:absolute;inset:0;transform:translateX(52%);pointer-events:none';bubble('teach',line.text,350,115,249,471)}
 else bubble('teach',hall?g.text:line.text,100,115,8,194)
 }
 $('say').hidden=!line||!hall&&guideOn
 if(hall&&line){
 const c=h.cues[line.i]
 $('child').src=c.kid;$('adult').src=c.npc
 const [x,y,height]=c.speaker==='kid'?h.kidFootHeight:h.npcFootHeight
 bubble('say',line.text,x,y-height,202)
 }else if(!hall&&line){
 $('adult').hidden=guideOn
 if(staged){
 $('child').src=D+'Guide03/Frames/A1-'+(line.i===2?4:5)+'.png'
 if(!guideOn)bubble('say',line.text,line.i===2?94:240,line.i===2?156:124)
 }else if(!guideOn)bubble('say',line.text,line.i===2?215:333,line.i===2?118:111)
 if(i===lines.length-1){
 $('forward').hidden=true
 const shop=main.querySelector('[data-value="shop"]')
 shop.disabled=false;shop.dataset.action='next';shop.style.pointerEvents='auto'
 }
 }
 if(hall&&i>=lines.length&&j>=guide.length&&!finished){finished=true;stopScene();if(preview){s.page='battery';scene()}else send('next')}
 }
 function advance(){
 if(intro||busy||finished||opened||hall&&j<0)return
 if(!hall){if(i<lines.length-1)i++}
 else if(j<guide.length)j++
 else {i++;wait=0}
 show()
 }
 $('forward').onclick=advance
 let last=performance.now(),elapsed=0
 const interval=setInterval(()=>{
 const now=performance.now(),dt=Math.min(120,now-last);last=now
 if(document.hidden||preview==='hall'||opened||!hall)return
 elapsed+=dt;wait+=dt
 if(j<0&&elapsed>800){j=0;show()}
 if(lines[i]&&wait>1450+Array.from(lines[i].text).length*125){i++;wait=0;show()}
 },70)
 stopScene=()=>{cancelIntro?.();clearInterval(interval);stopScene=()=>{}}
 if(staged){main.querySelectorAll(".hud button").forEach(el=>el.disabled=true);cancelIntro=arrivalPrelude(()=>{intro=false;show()});return}
 show()
}
function livePortrait(){
 const [hair,body,color,eye=0]=s.look||look
 const part=(type,code)=>'<img class="live'+type+'" src="'+D+'BirthB/Layers/'+type+code+'.png" alt="">'
 return '<div id="largePortrait" style="'+box(50,32,152,204)+'">'+part('Back',''+hair+color)+part('Body',body)+'<div class="liveFace">'+part('Head',''+hair+color)+part('Iris',''+hair+eye)+'</div></div>'
}
function profileArt(){
 return '<div class="profileArt">'+layer(statusDir+'Panel.png')+livePortrait()+control('关闭','',[408,29,25,25],'<img src="'+statusDir+'Close.png">')+
 '<span style="'+box(226,50,105,18)+'">'+esc(s.name)+'</span><span style="'+box(336,50,75,18)+'">'+esc(s.user)+'</span>'+
 ['Energy','Health','Joy'].map((key,i)=>{
 const y=88+i*40,v=[s.energy,s.health,s.mood][i]
 return layer(statusDir+key+'Icon.png',[226,y,20,20])+layer(statusDir+'Track.png',[258,y+12,160,11])+'<span style="'+box(260,y-4,150,16)+'">'+['精力','健康','愉悦'][i]+'　'+v+' / 100</span><img class="layer" src="'+statusDir+key+'Fill.png" style="'+box(260,y+14,156,7)+';clip-path:inset(0 '+(100-v)+'% 0 0)">'
 }).join('')+control('换装','clothes',[280,212,80,23],'<img src="'+statusDir+'Dress.png">')+'</div>'
}
let firstShop=false,workTaught=false
const fitDir=D+'Handoff01/WalkFit/'
const living={
 speed:43.2,initial:[.8,1.5],pause:[2,4],seated:[6,12],
 spots:{rug:[230,234],shelf:[247,192],plant:[408,211],window:[205,205],chair:[159,248],seatFront:[94,257],seat:[94,252],deskFront:[339,239],desk:[339,216],bed:[126,183],sleep:[67,162]},
 routes:{seat:['chair','seatFront'],desk:[[300,236],'deskFront'],plant:[[300,236],[382,236],'plant'],bed:[[205,227],[201,164],'bed']},
 facing:{rug:'Front',shelf:'Back',window:'Left',plant:'Right',seat:'Front',desk:'Back',bed:'Left'},
 weights:{Idle:1,Walk:3,Read:2,Phone:1,Sit:1}
}
const between=([min,max])=>min+Math.random()*(max-min)
const isSeated=a=>['SitDown','Sit','Read','Phone'].includes(a.state)
function newResident(){return {x:230,y:234,state:'Idle',time:0,limit:between(living.initial),direction:'Front',path:[],previous:null}}
let resident=newResident(),shift=0
function pose(a,state,limit=Infinity){
 a.state=state;a.time=0;a.limit=limit
}
function placeResident(a,spot,state,limit){
 ;[a.x,a.y]=living.spots[spot]
 pose(a,state,limit)
}
function routeTo(a,target,activity){
 const path=[]
 if(isSeated(a))placeResident(a,'seatFront','Stand',.28)
 else if(a.state==='Write')placeResident(a,'deskFront','Stand',.28)
 else pose(a,'Walk')
 if(a.x<159&&a.y>=248)path.push('chair')
 if(a.x>382)path.push([382,236])
 if(a.x>300)path.push([300,236])
 if(a.x!==230||a.y!==234)path.push('rug')
 if(target!=='rug'||!path.length)path.push(...(living.routes[target]||[target]))
 a.path=path.map(pt=>typeof pt==='string'?living.spots[pt]:pt)
 a.activity=activity;a.target=target
}
function chooseActivity(a){
 const options=Object.entries(living.weights).filter(([k,w])=>w>0&&k!==a.previous)
 let r=Math.random()*options.reduce((sum,[,w])=>sum+w,0)
 const action=options.find(([,w])=>(r-=w)<0)?.[0]||'Walk'
 a.previous=action
 if(action==='Read'){a.readRecorded=false;const ids=Object.keys(a.library||{}).map(Number);a.readingId=ids[Math.floor(Math.random()*ids.length)]}
 if(action==='Idle')return pose(a,'Idle',between(living.pause))
 if(action==='Walk'){
 const spots=['rug','window','plant','shelf'].filter(k=>Math.abs(living.spots[k][0]-a.x)>12)
 return routeTo(a,spots[Math.floor(Math.random()*spots.length)],'Idle')
 }
 routeTo(a,'seat',action)
}
function advanceResident(a,dt){
 a.time+=dt
 if(a.state==='Walk'){
 const [tx,ty]=a.path[0],dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy)
 const step=Math.min(d,dt*living.speed)
 if(d>0){
 a.direction=Math.abs(dx)>Math.abs(dy)?(dx<0?'Left':'Right'):(dy<0?'Back':'Front')
 a.x+=dx*step/d;a.y+=dy*step/d
 }
 if(step<d)return
 a.x=tx;a.y=ty;a.path.shift()
 if(a.path.length)return
 a.direction=living.facing[a.target]
 if(['seat','desk','bed'].includes(a.target))pose(a,'Arrive',.32)
 else pose(a,'Idle',between(living.pause))
 return
 }
 if(a.time<a.limit)return
 if(a.state==='Stand')return pose(a,'Walk')
 if(a.state==='Arrive'){
 if(a.target==='seat')return placeResident(a,'seat','SitDown',.48)
 if(a.target==='desk')return placeResident(a,'desk','Write')
 return placeResident(a,'sleep','Sleep')
 }
 if(a.state==='SitDown')return pose(a,a.activity,between(living.seated))
 if(isSeated(a)){
 const spots=['rug','window','shelf','plant']
 return routeTo(a,spots[Math.floor(Math.random()*spots.length)],'Idle')
 }
 if(a.state==='Idle')chooseActivity(a)
}
function residentFrame(a){
 if(a.state==='Sleep')return cues.home.sleep
 if(a.state==='Write')return cues.home.write
 if(a.state==='Phone'){
 const frame=a.time>a.limit-.5?7:a.time%3<.22?5:4
 return D+'Guide03/Frames/A1-'+frame+'.png'
 }
 if(isSeated(a)){
 const frame=a.state==='SitDown'?(a.activity==='Read'?'HoldBook':a.activity==='Phone'?'SitDown':'Sit'):a.state!=='Read'?a.state:a.time<.55||a.time>a.limit-.45?'HoldBook':a.time%3.2>2.8?'TurnPage':'Read'
 return D+'Handoff01/HomeFit/'+frame+'Pose.png'
 }
 const phase=a.state==='Walk'?['Idle','A','Idle','B'][Math.floor(a.time/.15)%4]:'Idle'
 return fitDir+a.direction+'-'+phase+'.png'
}
function eveningLamps(){
 const sources=[[172,65,44],[307,65,50],[137,137,41],[341,112,64]]
 if(s.gifts?.includes('星屑灯')&&s.parcel!=='星屑灯'){
 const [x,y,w,h]=cues.home.gifts.find(g=>g.name==='星屑灯').rect
 sources.push([x+w/2,y+h*.42,25])
 }
 return sources.map(([x,y,r],i)=>'<i class="lampPool" style="'+box(x-r,y-r,2*r,2*r)+';--delay:'+i*.13+'s"></i>').join('')
}
function eveningClock(fast){
 return '<div class="townClock"><b id="townTime">'+(fast?'18:00':'21:00')+'</b></div>'
}
function residence(){
 const a=resident
 a.library=s.library
 const sleeping=s.page==='end'||s.page==='journal',writing=s.page==='home'&&tab==='write'
 if(s.page==='journal'&&a.state!=='Write'&&a.state!=='Sleep'&&a.activity!=='Sleep')placeResident(a,'desk','Write')
 const movingTo=action=>['Walk','Stand','Arrive'].includes(a.state)&&a.activity===action
 if(sleeping||writing)phoneMotion=null
 if(sleeping&&a.state!=='Sleep'&&!movingTo('Sleep'))routeTo(a,'bed','Sleep')
 else if(!sleeping&&writing&&a.state!=='Write'&&!movingTo('Write'))routeTo(a,'desk','Write')
 
 let last=performance.now(),id,finished=false
 const dusk=tab==='dusk'&&s.page==='home'
 let elapsed=0
 const frozen=!!tab&&!writing&&!sleeping&&!dusk
 function paint(now){
 const el=$('resident')
 if(!el)return
 const dt=document.hidden?0:Math.min(.08,(now-last)/1000);last=now
 if(dusk){
 elapsed+=dt
 const u=Math.min(1,elapsed/6),t=u*u*(3-2*u),mins=1080+Math.floor(t*180)
 $('townTime').textContent=Math.floor(mins/60)+':'+String(mins%60).padStart(2,'0')
 $('nightWash').style.opacity=t
 $('lampWash').style.opacity=Math.min(1,Math.max(0,(t-.28)*5))
 if(u>=1){tab='write';scene();return}
 }
 if(dt>0&&!main.querySelector('dialog[open]')&&(!frozen&&!phoneMotion||phoneMotion?.walking))advanceResident(a,dt)
 if(a.state==='Write'&&a.time>=7&&writing&&!finished){finished=true;send('finish','accelerated');return}
 if(!dusk&&a.state==='Read'&&a.time>=3&&!a.readRecorded&&Number.isInteger(a.readingId)&&!frozen&&!busy&&!phoneMotion&&dt>0&&!main.querySelector('dialog[open]')){
  a.readRecorded=true
  send('readBook',a.readingId)
 }
 const reaction=phoneAction(dt,a)
 const seated=isSeated(a),src=reaction?seatArt(reaction):readingArt(residentFrame(a),a.readingId)
 if(el.dataset.path!==src){el.src=src;el.dataset.path=src}
 el.style.left=a.x/4.8+'%';el.style.bottom=(270-a.y)/2.7+'%'
 const asleep=a.state==='Sleep'
 
 if(writing&&a.state==='Write')el.style.translate='0 '+(.22*Math.sin(a.time*5)+.10*Math.sin(a.time*13))+'cqw'
 el.style.height=(asleep?40:(seated||a.state==='Write')?96:101)/2.7+'%'
 el.style.opacity=asleep?Math.min(1,a.time/.35):a.state==='Arrive'&&a.target==='bed'?1-a.time/a.limit:1
 $('cover').hidden=!seated&&!asleep
 if(asleep&&a.time>=.35&&$('ending')){
 const endPanel=$('ending')
 if(typeof bedtimeLights==='function')bedtimeLights(endPanel);else endPanel.hidden=false
 if(!endPanel.dataset.waking){
  endPanel.dataset.waking='1'
  const version=s.v
  timer=setTimeout(()=>{
   if(endPanel.isConnected&&s.page==='end'&&s.v===version&&!busy)send('wake')
  },3400)
 }
 }
 if(phoneMotion||!frozen&&!finished&&!(asleep&&a.time>=.35))id=requestAnimationFrame(paint)
 }
 paint(last);stopScene=()=>{cancelAnimationFrame(id);stopScene=()=>{}}
}

function jobScene(key){
 const j=cues.jobs[key],working=tab==='work',talking=tab==='arrival',tour=tab==='tour'
 main.className='opening world'
 main.style.backgroundImage='none'
 const restPose=key==='books'?j.npc[1]:j.speaker
 main.innerHTML=layer(j.background)+shopWallet()+foot(working?j.kid[0]:cues.battery.kid,[176,232,114],'worker')+foot(restPose,[303,232,121],'boss')+'<div class="bubble" id="say" hidden></div>'
 if(talking||tour){
 const rows=tour?story.visit.slice(...({books:[0,3],cafe:[3,6],pairs:[6,10],market:[0,0]})[key]):story[key]
 const pages=splitLines(rows)
 if(tour&&key==='market')pages.push({who:'珏月',text:'欢迎光临，慢慢挑吧。'})
 if(tour&&key==='pairs'){
 if(s.visit)pages.splice(3,1,{who:'克塞妮娅',text:'过几天镇上有场聚会，你也来玩呀。'},{who:'小崽',text:'好呀，到时候我来找你！'})
 if(s.wantsHome)pages.push({who:'小崽',text:'我先回家啦，回头见！'})
 }
 let i=0
 function show(){
 if(i>=pages.length){$('forward').remove();$('say').hidden=true;clearTimeout(timer);$('boss').src=restPose;if(tour){exploreShop(key,false)}else {tab='work';place=key;send('shift',key)}return}
 const row=pages[i],kid=row.who==='小崽'
 bubble('say',row.text,kid?176:303,kid?118:111)
 if(!kid&&j.npc.length&&i===1){$('boss').src=j.npc[0];timer=setTimeout(()=>{if($('boss'))$('boss').src=restPose},650)}
 }
 main.insertAdjacentHTML('beforeend','<button id="forward" aria-label="继续"></button>')
 $('forward').onclick=()=>{i++;show()};show()
 }else if(working)exploreShop(key,true)
}
// Resolve each seated frame to a single lower-body pose.
const poseCache=new Map()
function seatArt(src){
 if(typeof Image==='undefined'||!/(Sit|HoldBook|Read|TurnPage)Pose\.png$/.test(src))return src
 if(poseCache.has(src))return poseCache.get(src)
 const legs=D+'Guide03/Frames/A1-4.png'
 poseCache.set(src,legs)
 const load=path=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=path})
 Promise.all([load(src),load(legs)]).then(([upper,base])=>{
 const c=document.createElement('canvas'),w=c.width=upper.width,h=c.height=upper.height
 const ctx=c.getContext('2d')
 ctx.imageSmoothingEnabled=false
 const seam=Math.round(.615*h)
 ctx.drawImage(upper,0,0,w,seam,0,0,w,seam)
 if(src.endsWith('/SitPose.png')){
 const y=Math.round(base.height*.615)
 ctx.drawImage(base,0,y,base.width,base.height-y,0,seam,w,h-seam)
 }else{
 // Knees end at source row 278. Preserve the full frame height so all three poses share one seat anchor.
 const bottom=Math.round(h*279/384)
 ctx.drawImage(upper,0,seam,w,bottom-seam,0,seam,w,bottom-seam)

 }
 poseCache.set(src,c.toDataURL())
 }).catch(()=>poseCache.set(src,src))
 return legs
}
if(typeof Image!=='undefined')for(const key of ['Sit','HoldBook','Read','TurnPage'])seatArt(D+'Handoff01/HomeFit/'+key+'Pose.png')
const bookFrames=new Map()
function readingArt(src,id){
 const resolved=seatArt(src)
 if(!Number.isInteger(id)||!/(HoldBook|Read|TurnPage)Pose\.png$/.test(src)||typeof Image==='undefined'||!resolved.startsWith('data:'))return resolved
 const key=src+'#'+id
 if(bookFrames.has(key))return bookFrames.get(key)
 bookFrames.set(key,resolved)
 const sprite=new Image()
 sprite.onload=()=>{
 const canvas=document.createElement('canvas'),w=canvas.width=sprite.naturalWidth,h=canvas.height=sprite.naturalHeight
 const ctx=canvas.getContext('2d')
 ctx.drawImage(sprite,0,0)
 const layer=ctx.getImageData(0,0,w,h),pixels=layer.data
 const ink=bookInfo(id)?.ink
 if(!ink)return
 for(let y=Math.floor(h*.434);y<h*.621;y++)for(let x=Math.floor(w*.305);x<w*.695;x++){
 const i=(y*w+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2]
 if(b-r<19||b-g<22||g<26||b>148)continue
 const light=(b-40)/68
 for(let c=0;c<3;c++)pixels[i+c]=ink[c]*light
 }
 ctx.putImageData(layer,0,0)
 bookFrames.set(key,canvas.toDataURL())
 }
 sprite.src=resolved
 return resolved
}
function primeBook(id){
 for(const pose of ['HoldBook','Read','TurnPage'])readingArt(D+'Handoff01/HomeFit/'+pose+'Pose.png',id)
}
const bookInfo=id=>s.bookCatalog?.find(book=>book.id===Number(id))
const bookCover=id=>{
 const book=bookInfo(id)
 return book?'<img class="mxBook'+book.id+'" alt="" src="'+D+'Books01/'+book.cover+'">':''
}
const paperBag='<svg viewBox="0 0 24 26" shape-rendering="crispEdges" aria-label="咖啡外带袋"><path fill="none" stroke="#391a30" stroke-width="2" d="M7 10V4h2V2h6v2h2v6"/><path fill="#391a30" d="M2 7h20v9h1v9H1v-9h1z"/><path fill="#a24b3b" d="M4 9h16v8h1v6H3v-6h1z"/><path fill="#fbc77b" d="M4 9h13v7h1v6H3v-6h1z"/><path fill="#ffe8aa" d="M4 9h13v2H4z"/><path fill="#a82c52" d="M3 13h15v7H3z"/><path fill="#ffe581" d="M10 13l1 2h3l-2 2 1 3-3-2-3 2 1-3-2-2h3z"/></svg>'
function shelfHit(label,key,rect){
 return '<button class="shelfHit" data-action="ui" data-value="'+key+'" aria-label="'+label+'" style="'+box(...rect)+'"></button>'
}
function showLibrary(shop=false,index=0){
 const ids=(s.bookCatalog||[]).filter(b=>shop?b.onSale:s.library?.[b.id]>0).map(b=>b.id)
 if(!ids.includes(index))index=ids[0]
 const popup=document.createElement('dialog')
 popup.className='bookView'
 const draw=id=>{
 popup.classList.remove('reading')
 const count=s.library?.[id]||0,book=bookInfo(id)
 const readable=!shop&&count&&s.bookBodies?.[id]?.length
 popup.innerHTML='<button class="closeBook" aria-label="关闭">×</button><strong>'+(shop?'书店':esc(s.name)+' 的书架')+'</strong>'+
 (!ids.length?(shop?'<p>暂无在售书籍。</p>':'<p>还没有从书店带回来的书。</p>'):'<div class="bookRow">'+ids.map(i=>'<button aria-label="'+esc(bookInfo(i).title).replaceAll('\"','&quot;')+'" aria-pressed="'+(id===i)+'" data-book="'+i+'">'+bookCover(i)+'</button>').join('')+'</div><h2>《'+esc(book.title)+'》</h2>'+(book.summary||book.author||book.category?'<p>'+esc([book.author,book.category,book.summary].filter(Boolean).join(' · '))+'</p>':'')+'<p>'+(shop?book.price.toFixed(2)+' 金币 · ':'')+(count?'从书店带回 · '+count+' 本'+(s.reading?.[id]?.sessions?' · 翻读 '+s.reading[id].sessions+' 次':' · 未翻读'):'书店藏书')+'</p>'+(readable?'<button class="readBook" type="button">翻开</button>':''))
 popup.querySelector('.closeBook').onclick=()=>popup.close()
 popup.querySelectorAll('[data-book]').forEach(el=>el.onclick=()=>draw(+el.dataset.book))
 popup.querySelector('.readBook')?.addEventListener('click',()=>reader(id))
 }
 const reader=id=>{
  const book=bookInfo(id),pages=s.bookBodies?.[id]||[]
  let page=0
  const paint=()=>{
   const c=pages[page]||{title:'',text:''}
   popup.classList.add('reading')
   popup.innerHTML='<button class="closeBook" aria-label="关闭">×</button><div class="readerHead"><div><strong>《'+esc(book.title)+'》</strong><span>'+esc([book.author,book.category].filter(Boolean).join(' · '))+'</span></div><button class="readerBack" type="button" data-page="back">← 回到书架</button></div><nav class="readerToc" aria-label="目录">'+pages.map((p,i)=>'<button type="button" data-goto="'+i+'" '+(i===page?'aria-current="page"':'')+'>'+esc(p.title||(pages.length===1?'正文':'第'+(i+1)+'章'))+'</button>').join('')+'</nav><div class="readerBody">'+(c.title?'<h3>'+esc(c.title)+'</h3>':'')+'<p>'+esc(c.text)+'</p></div><footer class="readerFoot"><button type="button" data-page="prev" '+(page===0?'disabled':'')+'>‹ 上一章</button><span>'+Math.min(page+1,pages.length)+' / '+pages.length+'</span><button type="button" data-page="next" '+(page>=pages.length-1?'disabled':'')+'>下一章 ›</button></footer>'
   popup.querySelector('.closeBook').onclick=()=>popup.close()
   popup.querySelectorAll('[data-page]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.page
    if(k==='back')return draw(id)
    if(k==='prev'&&page>0)page--
    if(k==='next'&&page<pages.length-1)page++
    paint()
   })
   popup.querySelectorAll('[data-goto]').forEach(el=>el.onclick=()=>{page=Number(el.dataset.goto);paint()})
  }
  paint()
 }
 draw(index);main.append(popup)
 popup.onclose=()=>popup.remove()
 popup.showModal()
}
const goldCoin='<svg class="goldCoin" role="img" aria-label="金币" viewBox="0 0 18 18" shape-rendering="crispEdges"><path fill="#532335" d="M6 0h6v1h2v2h2v2h1v8h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1V5h1V3h2V1h2z"/><path fill="#d6730d" d="M6 1h6v1h2v2h2v9h-2v2h-2v2H6v-2H4v-2H2V5h2V3h2z"/><path fill="#ffda36" d="M6 1h6v1h2v2h1v8h-2v2H5v-2H3V5h1V3h2z"/><path fill="#fff6a5" d="M6 2h6v1H6v2H4v4H3V5h1V3h2z"/><path fill="#ae500f" d="M8 4h2v2h3v2h-2v3h-1v1H8v-1H7V8H5V6h3z"/><path fill="#ffefa0" d="M8 6h2v2H8z"/></svg>'
const marketGoods={Milk:'牛奶',Cookie:'巧克力饼干',Candy:'糖果',Tissue:'纸巾'}
const marketArt=k=>'<img alt="" src="'+D+'Market01/'+k+'.png">'
function shopWallet(){
 return '<div class="kidWallet">'+powerRing()+'<img alt="" src="'+fitDir+'Front-Idle.png"><span>'+esc(s.name)+'　'+goldCoin+' '+Number(s.coins||0).toFixed(2)+'</span></div>'
}
function exploreShop(key,working){
 const j=cues.jobs[key],kid=$('worker'),boss=$('boss')
 const spots={books:[[102,208],[147,211],[112,220]],market:[[146,218],[220,216],[83,216]],cafe:[[192,215],[124,223],[228,219]],pairs:[[167,214],[234,218],[118,225]]}[key]
 const bench=key==='books'?[238,197]:[68,207]
 const seat=key!=='market'
 const workHere=working
 const shelf=key==='books'?shelfHit('左边的书架','libraryShop',[7,40,154,120])+shelfHit('右边的书架','libraryShop',[320,38,149,120]):''
 main.insertAdjacentHTML('beforeend','<div id="shopActions">'+(working?'':shelf)+'</div>'+control('帮忙','start',[158,78,34,34],'<img src="'+parts+'P1-8.png">'))
 const help=main.querySelector('[data-value="start"]')
 if(!help||!kid?.getAttribute)return
 help.id='workHourglass'
 const clockStart=performance.now(),timeLeft=s.shiftLeft??30000
 let settling=false
 if(working)main.insertAdjacentHTML('beforeend','<div id="shiftMeter" role="progressbar" aria-label="工作进度" aria-valuemin="0" aria-valuemax="3" aria-valuenow="'+s.run+'">'+[0,1,2].map(i=>'<i><b style="width:'+(i<s.run?100:0)+'%"></b></i>').join('')+'<strong>'+s.run+'/3</strong></div>')
 const meter=$('shiftMeter'),bar=meter?.querySelectorAll('b')[s.run]
 function workClock(now){
 if(!meter)return
 meter.style.left=x/4.8+'%';meter.style.bottom=(270-y+116)/2.7+'%'
 const left=Math.max(0,timeLeft-(now-clockStart))
 if(bar)bar.style.width=Math.min(100,Math.max(0,100*(1-left/30000)))+'%'
 if(teaching&&now-clockStart>8200){workTaught=true;main.querySelector('.mxLesson')?.remove();help.classList.remove('mxGlow')}
 if(left<=0&&!busy&&!settling&&s.page==='solo'){
 settling=true
 send('autoWork').finally(()=>{if(meter.isConnected)settling=false})
 }
 }
 help.onclick=e=>{
 e.stopPropagation()
 if(busy||help.hidden||!workHere||mode!=='work')return
 workTaught=true;place=key;goUI('start')
 }
 let purchase=tab==='tour'&&s.purchase?.shop===key?s.purchase:null
 let readingId=purchase?.book,item=null,readRecorded=false
 const wallet=main.querySelector('.kidWallet span');if(purchase&&wallet)wallet.lastChild.textContent=' '+(Number(s.coins)+.25).toFixed(2)
 function carry(){
 item?.remove()
 item=document.createElement('button');item.className='carryItem'
 item.setAttribute('aria-label',key==='books'?'看看买的书':key==='cafe'?'咖啡外带袋':s.shopCatalog?.market?.[purchase.product]||marketGoods[purchase.product]||'饼干')
 item.innerHTML=key==='books'?bookCover(purchase.book):key==='cafe'?paperBag:marketArt(purchase.product||'Cookie')
 item.onclick=()=>{if(key==='books')showLibrary(true,purchase.book);else {clearTimeout(timer);bubble('say',key==='cafe'?'咖啡还是热的。':s.shopCatalog?.market?.[purchase.product]||marketGoods[purchase.product]+'。',x,y-110);timer=setTimeout(()=>{if($('say'))$('say').hidden=true},1600)}}
 main.append(item)
 }
 boss.style.left=(key==='market'?409:key==='books'?365:key==='cafe'?302:324)/4.8+'%'
 help.hidden=true
 let x=176,y=232,fromX=x,fromY=y,toX=x,toY=y,elapsed=0,span=0,mode='',index=0,id,last=performance.now(),stamp=0
 const src=(el,path)=>{if(el.getAttribute('src')!==path)el.src=path}
 const hide=()=>{help.hidden=true;help.style.visibility='hidden';$('say').hidden=true}
 function move(next,pos){
 hide();mode=next;fromX=x;fromY=y;[toX,toY]=pos;elapsed=0;span=Math.max(280,Math.hypot(toX-x,toY-y)*(mode==='leaving'?9:15))
 }
 let until=0,handed=false,teaching=false
 const rack={Milk:177,Cookie:247,Candy:248,Tissue:326}
 const plan=key==='market'?[[rack[purchase?.product]||177,216],...(purchase?[]:[[245,212],[326,219]])]:
 key==='books'?[[106,213],bench]:key==='cafe'?[[163,220],...(purchase?[]:[bench])]:[[192,219]]
 function wander(){
 const pos=plan.shift()
 if(pos){move(pos===bench?'seat':'browse',pos);until=span+(pos===bench?4650:1850)}
 else if(purchase&&!handed){
 move('order',[key==='market'?292:key==='books'?248:184,223]);until=span+4900
 }else shopChoice('exit')
 }
 shopChoice=k=>{
 if(k!=='exit'||mode==='leaving')return
 if(working){goUI('map');return}
 $('shopActions').hidden=true;move('leaving',[-44,242])
 }
 if(working){if(!workTaught)$('shopActions').hidden=true;place=key;move('work',spots[0])}else wander()
 function tick(now){
 const dt=document.hidden||main.querySelector('dialog[open]')?0:Math.min(75,now-last);last=now;elapsed+=dt;stamp+=dt
 const q=Math.min(1,elapsed/span),t=elapsed-span
 x=fromX+(toX-fromX)*q;y=fromY+(toY-fromY)*q
 kid.style.left=x/4.8+'%';kid.style.bottom=(270-y)/2.7+'%'
 if(item){
 const down=mode==='seat'&&q===1
 item.hidden=down&&key==='books'
 item.style.left=(x+(down?-54:dirOffset())-13)/4.8+'%'
 item.style.top=(y-(down?25:49)+(q<1?Math.sin(elapsed/106)*2:0))/2.7+'%'
 }
 function dirOffset(){return mode==='order'?30:toX>fromX?30:-30}
 kid.style.height=(mode==='seat'&&q===1?95:110)/2.7+'%'
 const dir=Math.abs(toX-fromX)<12?'Back':toX>fromX?'Right':'Left'
 let frame=fitDir+dir+'-'+['Idle','A','Idle','B'][Math.floor(elapsed/155)%4]+'.png'
 if(q===1){
 if(mode==='leaving'){tab=purchase?'unpackGoods':'';visit='';if(s.outing)return send('returnHome');scene();return}
 const pose=D+'Handoff01/HomeFit/'
 if(mode==='seat'&&key==='books'&&t>=3000&&!readRecorded&&Number.isInteger(readingId)&&!busy){readRecorded=true;send('readBook',readingId)}
 if(mode==='seat'){frame=pose+(key!=='books'?'Sit':t<520?'HoldBook':t%3200>2770?'TurnPage':'Read')+'Pose.png'}
 else if(mode==='work'){
 frame=j.kid[[0,1,2,1][Math.floor(t/420)%4]]
 
 if(t>3200&&workTaught)move('work',spots[++index%spots.length])
 }else{
 frame=fitDir+'Back-Idle.png'
 
 if(mode==='order'){
 frame=fitDir+'Right-Idle.png'
 if(t<1800)bubble('say',key==='cafe'?'请给我一杯咖啡。':key==='books'?'我想买这本。':'麻烦结一下账。',x,y-108)
 else if(t<3400)bubble('say',key==='cafe'?'好呀，稍等一下。':'好，给你。',key==='market'?397:key==='books'?365:302,112)
 else $('say').hidden=true
 if(t>=3750&&!handed){
 handed=true;carry();globalThis.mxSound?.goods(purchase);if(wallet)wallet.lastChild.textContent=' '+Number(s.coins).toFixed(2)
 main.insertAdjacentHTML('beforeend','<span class="spent" style="left:'+x/4.8+'%;top:32%" aria-label="花费0.25金币">'+goldCoin+' −0.25</span>')
 if(key==='books'){
  item.style.left=(x+17)/4.8+'%';item.style.top=(y-49)/2.7+'%'
  item.animate([{translate:'11cqw -1.4cqw',opacity:0},{translate:'9cqw -2.5cqw',opacity:1},{translate:'0 0'}],{duration:540,easing:'ease-out'})
 }else item.animate([{translate:'8cqw -1cqw',opacity:0},{translate:'0 -1cqw',opacity:1},{translate:'0 0'}],540)
 }
 }
 }
 }
 if(!working&&mode!=='leaving'&&elapsed>=until)wander()
 if(working)workClock(now)
 if(mode==='work'&&q===1&&t>450){
 if(!workTaught&&!teaching){teaching=true;help.classList.add('mxGlow');$('shopActions').hidden=true;main.insertAdjacentHTML('beforeend','<div class="mxLesson rightGuide"><div class="cloud">'+cues.hall.guideLayers.map(src=>layer(src)).join('')+'</div><p>'+esc(s.name)+'在工作啦。每做完一关就亮一格，三格全亮就下班。点沙漏可以帮忙，留给她自己做也行哦。</p></div>')}
 help.hidden=false;help.style.visibility='visible'
 help.style.left=(x-20)/4.8+'%';help.style.top=(y-173)/2.7+'%'
 }
 
 src(kid,readingArt(frame,readingId))
 if(j.npc.length){
 const serving=mode==='order'&&q===1&&t>1700&&t<3750
 src(boss,serving?(j.npc[t<3200?1:2]||j.speaker):key==='books'?j.npc[1]:j.speaker)
 }
 id=requestAnimationFrame(tick)
 }
 tick(last)
 stopScene=()=>{cancelAnimationFrame(id);shopChoice=null;stopScene=()=>{}}
}
let shopChoice=null
let reviewShown=false
function homeReviewAvailable(){
 return s.page==='home'&&!s.outing&&s.job&&(s.friends?.includes(s.job)||s.run===3)&&!['tour','work','arrival','homeward','unpackGoods'].includes(tab)
}
function teachReview(){
 tab='';phoneMotion=null
 main.className='opening world house';main.style.backgroundImage='none'
 main.innerHTML=roomArt()+foot(fitDir+'Front-Idle.png',[228,232,101],'resident')+control('work','review',[10,230,53,28],'<strong class="workWord">work</strong>')+'<div class="mxLesson rightGuide"><div class="cloud">'+cues.hall.guideLayers.map(src=>layer(src)).join('')+'</div><p>辛苦啦！想知道'+esc(s.name)+'今天做了些什么？点左下角的 work，就能回顾她完成的工作。</p></div>'
 main.querySelector('[data-value="review"]').classList.add('mxGlow')
}
function showWorkSample(p){
 if(!homeReviewAvailable())return
 const sample={paths:[],points:[[0,14],[3,11],[18,32],[21,35]],board:Array.from({length:36},(_,i)=>(i*3+Math.floor(i/6))%4),cups:0,order:[1,2,0],done:[],cards:[0,null,2,null,null,1,null,3,null,null,null,null],score:0}
 const pane=document.createElement('section')
 pane.className='workSample'
 const stage=s.friends?.includes(p)?3:Math.min(3,s.run||0)
 const steps=[1,2,3].map(i=>'<b class="'+(i<=stage?'passed':i===stage+1?'available':'locked')+'">第 '+i+' 关<br>'+(i<=stage?'已完成':i===stage+1?'可挑战':'待解锁')+'</b>').join('')
 const other=Object.keys(towns).filter(k=>k!==p).map(k=>'<span>'+towns[k]+' · '+(s.friends?.includes(k)?'已完成':'待解锁')+'</span>').join('')
 pane.innerHTML='<div class="sampleCard"><h2>'+({books:'书店连线',market:'货架消消乐',pairs:'翻牌配对',cafe:'调制饮品'})[p]+'　'+stage+' / 3</h2><div class="workSteps">'+steps+'</div><div inert class="board '+p+'">'+boardPage(p,sample)+'</div><p>'+rules[p]+'</p><div class="workOther">'+other+'</div>'+btn('关闭','ui','closeReview')+'</div>'
 main.querySelector('.workSample')?.remove();main.append(pane)
}
function boardPage(p,sample){
 const data=sample||s
 const folder=D+({market:'Market',books:'Books',pairs:'Pairs',cafe:'Cafe'})[p]+'01/'
 let content=layer(folder+(p==='market'?'FreeStage':'Stage')+'.png')
 const icon=k=>'<img src="'+folder+k+'.png">'
 let progress=''
 if(p==='pairs'){
 progress=data.done.length/2+' / 6'
 data.cards.forEach((c,i)=>{
 const rect=[118+i%4*63,47+Math.floor(i/4)*71,54,65]
 const face=c===null?'Cover':'Face'+c
 content+=data.done.includes(i)?layer(folder+face+'.png',rect):control('翻牌',i,rect,icon(face),'flip')
 })
 }else if(p==='cafe'){
 progress=data.cups+' / 3'
 content+=layer(folder+'EmptyCup.png',[61,133,80,80])+'<div id="order">'+data.order.map((v,i)=>recipes[i][v]).join('<br>')+'</div>'
 ;[[0,1,2],[9,3,4,5],[6,7,8]].forEach((row,i)=>row.forEach((v,k)=>{
 content+=control(recipes[i][k],i+':'+k,[228+k*54+(4-row.length)*27,58+i*63,49,56],icon('Item'+v),'ingredient')
 }))
 content+=control('交付饮品','',[50,222,103,24],'交付饮品','serve')
 }else{
 const market=p==='market'
 progress=market?data.score+' / 24':data.paths.length+' / 4'
 if(!market)content+='<svg class="lines" viewBox="0 0 480 270">'+[...data.paths,sample?[0,1,2,8,14]:trail].map(path=>'<polyline points="'+path.map(k=>dots[k].join(',')).join(' ')+'" fill="none" stroke="#a94765" stroke-width="4"/>').join('')+'</svg>'
 for(let i=0;i<36;i++){
 const [x,y]=market?[149+i%6*37,64+Math.floor(i/6)*34]:dots[i]
 const pair=data.points.findIndex(row=>row.includes(i))
 content+=control('格 '+(i+1),'cell'+i,[x-14,y-14,28,28],market?icon(['Milk','Cookie','Tissue','Candy'][data.board[i]]):pair>=0?icon('Book'+pair):'·').replace('class="hit"','class="hit '+(trail.includes(i)?'picked':'')+'"')
 }
 }
 if(sample)return content.slice(content.indexOf('>')+1).replace(/<div id="order">.*?<\/div>/,'').replace(/<button [^>]*data-action="serve".*?<\/button>/,'')
 main.className='opening world board '+p
 main.style.backgroundImage='none'
 main.innerHTML=content+control('她自己来','leave',[10,8,84,27],'<strong class="endWork">她自己来</strong>')+control('设置','pause',[422,8,48,27])+'<b class="progress">'+progress+'</b>'
 if(p==='cafe'){
 main.querySelectorAll('[data-action="ingredient"]').forEach(el=>el.onclick=e=>{
 e.stopPropagation()
 const row=el.dataset.value[0]
 main.querySelectorAll('[data-action="ingredient"]').forEach(item=>{if(item.dataset.value[0]===row)item.classList.toggle('picked',item===el)})
 })
 }
}

let actor={}
let lastPlace='',bag=[],lastArt=0,loading=false
const tips={
 hall:'入住时，点亮的图标里藏着女巫要介绍的功能。',
 home:'点左上角的头像，看看她今天还有多少精力。',
 market:'交换相邻商品，横着或竖着凑齐三个就能消除。',
 books:'连起相同的书，记得给其他颜色留条路。',
 cafe:'看看订单，底料、装饰和调味各选一样。',
 pairs:'记住翻过的图案，下一张或许就是它的伙伴。'
}
function drawArt(){
 if(!bag.length){
 bag=[1,2,3,4,5,6,7]
 for(let i=6;i;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
 if(bag[6]===lastArt)[bag[6],bag[0]]=[bag[0],bag[6]]
 }
 return lastArt=bag.pop()
}
function destination(){
 if(s.page==='hall')return 'hall'
 if(towns[s.page])return s.page
 if(s.page==='result'||s.page==='solo')return s.job
 if(s.outing&&s.job&&['afterShift','shiftChat','map','trip'].includes(tab))return s.job
 if(tab==='tour')return visit
 if(tab==='arrival'||tab==='work')return place
 return 'home'
}
function scene(){
 const dest=destination()
 if(loading)return
 if(lastPlace&&lastPlace!==dest&&typeof document.createElement==='function'&&typeof location!=='undefined'){
 stopScene();clearTimeout(timer)
 return crossing(dest,drawArt())
 }
 if(dest==='home'&&lastPlace&&lastPlace!==dest)resident=newResident();lastPlace=dest;paintScene()
}
async function crossing(dest,index){
 loading=true
 const dir=D+'Loading01/',job=cues.jobs[dest],h=cues.hall
 const [hair,outfit,color,eye=0]=s.look??look
 const runner=dir+'H'+hair+'-B'+outfit+'-C'+color+'-E'+eye+'.png'
 const sources=job?[job.background,job.speaker,cues.battery.kid,...job.kid,...job.npc]:dest==='hall'?[h.background,...h.guideLayers,...h.cues.flatMap(c=>[c.kid,c.npc])]:[...cues.home.layers,cues.battery.kid,cues.battery.witch,fitDir+'Front-Idle.png']
 const load=url=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=url})
 const pane=document.createElement('div')
 pane.className='crossing'
 main.inert=true
 document.body.append(pane)
 try{
 const [art]=await Promise.all([load(dir+'CG'+index+'.png'),load(runner)])
 pane.append(art)
 const tip=tab==='tour'?'见过的店主，会在小镇地址簿里露面。':tab==='map'?'完成一段工作后，店主就会加入好友列表。':tips[dest]
 pane.insertAdjacentHTML('beforeend','<div class="hint">'+tip+'</div><div class="rail"><i><b></b></i></div>')
 const track=pane.querySelector('i')
 track.firstChild.style.backgroundImage='url('+runner+')'
 const files=[...new Set(sources)]
 let count=0
 const assets=await Promise.all(files.map(async file=>{
 const img=await load(file)
 track.style.width=100*(++count/files.length)+'%'
 return img
 }))
 await new Promise(resolve=>setTimeout(resolve,1450))
 track.firstChild.style.animation='none'
 if(dest==='home'&&lastPlace&&lastPlace!==dest)resident=newResident();lastPlace=dest;paintScene()
 pane.style.opacity=0
 setTimeout(()=>{pane.remove();main.inert=false;loading=false},170)
 }catch(err){
 console.error(err)
 pane.replaceChildren()
 const retry=document.createElement('button')
 retry.textContent='场景加载失败，点此重试'
 retry.onclick=()=>{pane.remove();crossing(dest,index)}
 pane.append(retry)
 }
}
const guideNames={contact:'联系',friends:'好友列表',news:'公告',settings:'设置',profile:'头像'}
const panelNames={...guideNames,log:'日志',shop:'跨次元商店',gifts:'跨次元商店',clothes:'跨次元商店'}
const shopKeys=['shop','gifts','clothes']
const goods=['星屑灯','云朵抱枕','星砂瓶','星轨八音盒','星星小风铃','一小束花']
const outfits=['棕裙','中性装','潮流女装']
let activeRow=0
const defaultPreferences={master:60,effects:80,music:40,muted:false,large:false}
let preferences={...defaultPreferences},preferenceKey=''
function syncPreferences(user){
 const key='metaxy:settings:'+String(user).toLowerCase()
 if(key===preferenceKey)return
 preferenceKey=key
 preferences={...defaultPreferences}
 try{
 const saved=JSON.parse(localStorage.getItem(key))
 for(const [name,value] of Object.entries(defaultPreferences)){
 if(typeof saved?.[name]===typeof value)preferences[name]=typeof value==='number'?Math.min(100,Math.max(0,saved[name])):saved[name]
 }
 }catch{}
 applyPreferences()
}
function channelVolume(channel){
 return preferences.muted?0:preferences.master/100*(channel==='effects'||channel==='music'?preferences[channel]/100:1)
}
let townMusic
function syncTownMusic(){
 if(typeof Audio==='undefined'||!document.querySelector('meta[name=town-music]'))return
 const active=!document.hidden&&channelVolume('music')>0
 if(!active){townMusic?.pause();return}
 if(!townMusic){
  townMusic=new Audio('town.mp3')
  townMusic.loop=true
 }
 townMusic.volume=channelVolume('music')
 if(townMusic.paused)townMusic.play().catch(()=>{})
}
if(typeof Audio!=='undefined'){
 document.addEventListener('visibilitychange',syncTownMusic)
 for(const event of ['pointerup','touchend','keydown'])document.addEventListener(event,()=>{if(!townMusic||townMusic.paused)syncTownMusic()},{capture:true,passive:true})
}
function applyPreferences(){
 syncTownMusic()
 globalThis.mxSound?.sync()
 document.body.classList.toggle?.('large',preferences.large)
 document.querySelectorAll?.('audio[data-channel],video[data-channel]').forEach(media=>{media.volume=channelVolume(media.dataset.channel)})
}
function updatePreference(key,value){
 if(key==='muted')preferences.muted=!preferences.muted
 else if(key==='large'||key==='standard')preferences.large=key==='large'
 else if(['master','effects','music'].includes(key)&&Number.isFinite(value))preferences[key]=Math.min(100,Math.max(0,value))
 else return
 applyPreferences()
 try{localStorage.setItem(preferenceKey,JSON.stringify(preferences))}catch{}
}
function settingOptions(row){
 const option=(key,label,selected,highlight=selected)=>'<button data-action="preference" data-value="'+key+'" aria-pressed="'+selected+'" class="'+(highlight?'selected':'sand')+'">'+label+'</button>'
 const sound=[['master','游戏音量'],['effects','音效'],['music','轻音乐']].map(([key,label])=>row(label,'<input type="range" aria-label="'+label+'" data-volume="'+key+'" min="0" max="100" value="'+preferences[key]+'"><output>'+preferences[key]+'</output>')).join('')+
 row('静音',option('muted',preferences.muted?'已静音':'声音开启',preferences.muted,!preferences.muted))
 const display=row('文字大小',option('standard','标准',!preferences.large)+option('large','大字',preferences.large))+'<p class="typeSample">你看！还有一封给我的信。</p>'
 return [['声音',sound],['显示',display]]
}
function menu(key,index=0,tour=false){
 const shop=shopKeys.includes(key),name=esc(s.name),owned=s.owned||[s.look[1]]
 const tabs=shopKeys.map((k,i)=>'<button class="'+(k===key?'selected':'sand')+'" data-action="ui" data-value="'+k+'">'+['充值 TOKEN','礼物','衣服'][i]+'</button>').join('')
 const row=(title,value)=>'<div class="setting"><span>'+title+'</span>'+value+'</div>'
 const art=file=>'<img class="townPhoto" src="Pixel-Scenes01/Scarlet02/'+file+'.png">'
 const api=s.modelReady?'<p>由游戏服务提供模型。</p>':row('大模型',btn('设置 API','modelSettings'))+'<p id="modelFeedback">'+esc(modelFeedback())+'</p>'
 const rows={
 settings:[...settingOptions(row),['API 接入',api],['账号',row('登录状态','已登录')+row('当前账号',esc(s.user))+(tour?'':btn('退出登录','logout'))]],
 news:[['入住通知',art('Centre')+'<p>'+name+(tour?' 正在社区中心办理入住。':' 已在社区中心办理入住。')+'</p>'],['欢迎来到metaxy','<p>欢迎来到metaxy！</p>']],
 friends:[['呆瓜','<p>暂无互动</p><p>串门互动 / AI 社区 · 敬请期待</p>']],
 contact:[['消息','<p>'+name+'　'+greet+'</p><p>你　'+esc(s.player||'')+'</p>']],
 log:s.logs?.length?s.logs.map((t,i)=>{
  const stamp=/社区中心/.test(t)?'hall':/书店|看书|读书/.test(t)?'book':/画画|你画我猜/.test(t)?'brush':/跑酷/.test(t)?'run':'star'
  return ['第 '+(s.logs.length-i)+' 天','<div class="journalSheet" data-stamp="'+stamp+'">'+esc(t.replace(/^第 \d+ 天 · /,'')).replaceAll('\n','<br>')+'</div>']
 }):[['日志','还没有分享的日志。']]
 }
 const icon=id=>'<img src="'+parts+id+'.png" alt="">'
 const headIcon={settings:'P2-4',news:'P2-3',friends:'P2-2',log:'P2-7',contact:'P2-1'}[key]||'P2-8'
 const sideIcon={settings:['P2-3','P2-7','P2-4','P2-2'],news:['P2-3','P1-3'],contact:['P2-1','P1-6']}[key]
 const shopTitle={shop:'充值 TOKEN',gifts:'礼物',clothes:'衣服'}
 let content='',left=''
 if(shop){
 const products={
 shop:[1,6,30,68].map(v=>[(v*1000).toLocaleString('en-US')+' TOKEN',v+' 元','buy',v,parts+'P1-1.png']),
 gifts:goods.map((g,i)=>[g,(s.shopCatalog?.gifts?.[g]??'—')+' TOKEN','gift',g,cues.home.gifts.find(item=>item.name===g).src]),
 clothes:outfits.map((g,i)=>[g,owned.includes(i)?'已拥有':'1000 TOKEN','wear',i,D+'BirthA/OutfitIcon'+i+'.png']).filter(item=>item[3]!==s.look[1])
 }[key]
 index=Math.min(index,products.length-1)
 const [label,price,action,value,pic]=products[index]
 left='<img class="product" src="'+pic+'"><p>'+label+'</p><p class="price">'+price+'</p>'
 const waiting=[s.parcel,...s.parcelQueue||[]].filter(Boolean)
 const packed=key==='clothes'&&waiting.includes(label)
 if(waiting.length)left+='<p class="packed">待送 '+waiting.length+' 件 · 退出后送达</p>'
 const locked=key==='gifts'&&(s.sent||0)>=10
 const caption=key==='shop'?'充值　'+price:key==='gifts'?'赠送　'+price:owned.includes(value)?'穿上':'购买　'+price
 content='<nav>'+tabs+'</nav><div class="products">'+products.map(([title,,,,src],i)=>'<button class="'+(index===i?'picked':'')+'" data-action="row" data-value="'+i+'"><img alt="" src="'+src+'">'+title+'</button>').join('')+'</div>'+
 '<div class="pay">'+(packed?'<button disabled>已装箱</button>':locked?'<button disabled>今日已达上限</button>':btn(caption,action,value))+'</div>'
 }else{
 if(key==='friends'&&!tour){
 const seen=new Set(s.friends??(s.run===3?[s.job]:[]))
 for(const k of ['market','books','cafe','pairs'])if(seen.has(k)){
 const file={market:'JueYue',books:'MaiEn',cafe:'ZhuJiu',pairs:'Xenia'}[k]
 const intro={market:'她照看着货架上的饮料、零食和日用品。',books:'她把小说、图鉴和旧杂志分门别类地摆好。',cafe:'她在柜台后调饮品，忙起来也不忘招呼客人。',pairs:'她替新来的小崽办入住，也保管着小屋的钥匙。'}
 rows.friends.push([owners[k],'<img class="hero" src="'+cues.jobs[k].speaker+'">'+row('地点',towns[k])+row('身份',k==='pairs'?'接待员':'店主')+'<p>'+intro[k]+'</p>','<img src="'+D+'Panels01/'+file+'Face.png">'])
 }
 if(!index&&rows.friends.length>1)index=1
 }
 const list=rows[key]
 index=Math.min(index,list.length-1)
 left=list.map(([label,,face],i)=>'<button '+(key==='friends'&&!i?'disabled ':'')+'class="'+(i===index?'selected':'')+'" data-action="row" data-value="'+i+'">'+(face||(['contact','news'].includes(key)?'':icon(sideIcon?.[i]||headIcon)))+label+'</button>').join('')
 content='<h2>'+list[index][0]+'</h2><hr>'+list[index][1]
 }
 const back=tour?'<button class="return">‹　返回</button>':btn('‹　返回','ui','')
 return '<div class="pixelMenu '+key+'"><header>'+back+(['contact','news'].includes(key)?'':icon(headIcon))+'<b>'+(shop?'':tour?'社区中心　/　':'小屋　/　')+panelNames[key]+'</b>'+(shop?'<span class="shopFace"><img src="'+fitDir+'Front-Idle.png">'+esc(s.name)+'　'+goldCoin+' '+Number(s.coins).toFixed(2)+'</span><span>'+Number(s.tokens).toLocaleString('en-US')+' TOKEN</span>':'')+'<em>metaxy</em></header><div class="wood"><aside><h1>'+(shopTitle[key]||panelNames[key])+'</h1>'+left+'</aside><section>'+content+'</section></div></div>'
}

function explain(key,done){
 const dialog=document.createElement('div')
 dialog.className='explain'
 const instruction=story.guide[cues.hall.focus.indexOf(key)].split('：').slice(1).join('：').replaceAll('{kidName}',s.name)
 function show(index){
 if(key==='contact'){
 dialog.classList.add('contactGuide')
 dialog.innerHTML='<div class="device"><div class="screen"><header><button aria-label="关闭" data-value="">×</button></header><div id="messages">'+arrivalMessages()+'</div><footer><input placeholder="发消息" readonly></footer></div></div><div class="guideNote">'+esc(instruction)+'</div>'
 restoreLetter(dialog)
 requestAnimationFrame(()=>scrollChat(dialog.querySelector('#messages')))
 return
 }
 dialog.innerHTML=key==='profile'?profileArt():menu(key,index,true)
 if(key==='profile')dialog.querySelector('[data-value="clothes"]').disabled=true
 dialog.insertAdjacentHTML('beforeend','<div class="guideNote">'+esc(instruction)+'</div><button class="understood">继续导览 ›</button>')
 }
 dialog.onclick=e=>{
 e.stopPropagation()
 const el=e.target.closest('button')
 if(!el)return
 if(el.dataset.action==='row')return show(Number(el.dataset.value))
 if(el.dataset.action==='modelSettings')return modelDialog('')
 if(el.dataset.action==='preference'){updatePreference(el.dataset.value);return show(el.dataset.value==='muted'?0:1)}
 if(el.matches('.return,.understood,[aria-label="关闭"]')){dialog.remove();done()}
 }
 show(0);main.append(dialog)
}

let shiftTimeout,shiftRead=false
function shiftPhone(b,field){
 const q=s.afterShift||{ask:false,until:Date.now()+1600}
 const late=!q.answered&&Date.now()>=q.until
 const phone=tab==='shiftChat'||late
 if(!q.ask)bubble('say','今天就先回家吧！',176,118)
 else if(tab!=='map'){
 main.insertAdjacentHTML('beforeend','<div class="hud">'+[0,2].map(i=>control(i?'地图':'联系',i?'map':'contact',[161+44*i,8,36,35],'<img src="'+parts+(i?'UI-P1-6':'UI-P2-1')+'.png">')).join('')+'</div>')
 if(!shiftRead&&!q.answered)mailDot()
 if(phone){
 const rows='<p>在吗？我下班啦！</p><p>还想去哪儿逛逛？</p>'+(late?'<p>好吧，看来你不在，那我先回家啦。</p>':q.answered?'<p class="mine">'+esc(q.text)+'</p><p>'+esc(q.reply)+'</p>':'')
 main.insertAdjacentHTML('beforeend','<div class="device"><div class="screen"><header>'+b('×','')+'</header><div id="messages">'+rows+'</div><footer>'+(late?'':q.dest?b('出发','depart'):field('发消息'))+'</footer></div></div>')
 $('messages').scrollTop=$('messages').scrollHeight
 }
 }
 if(q.answered)return
 const timeout=()=>{
 if(!s.outing||s.afterShift?.answered||!['afterShift','shiftChat','map'].includes(tab))return
 if(busy){shiftTimeout=setTimeout(timeout,150);return}
 if(q.ask&&(!late||tab==='map')){visit='';tab='shiftChat';scene();return}
 tab='homeward';visit='';send('returnHome')
 }
 shiftTimeout=setTimeout(timeout,late&&q.ask?2300:Math.max(0,q.until-Date.now()))
}
function paintScene(){
 clearTimeout(shiftTimeout)
 if(tab==='exchange')tab='shop'
 if(!preview&&s.page==='home')sessionStorage.setItem('mx:'+s.user,JSON.stringify({v:s.v,tab,step,place,visit,question,wrong,chatTime}))
 clearTimeout(timer)
 const morning=s.page==='home'&&resident.state==='Sleep'
 if(morning){
  resident=newResident();tab='';activeRow=0;step=0
  workMail='';phoneMotion=null;tripRequest=null;visit=''
 }
 const p=s.page,n=esc(s.name),game=towns[p],work=tab==='work',room=['home','end','journal','battery'].includes(p)
 const loc=game?p:work||tab==='arrival'?place:tab==='tour'?visit:''
 const b=(label,value)=>btn(label,'ui',value)
 const buttons=items=>items.map(([k,l])=>b(l,k)).join('')
 const field=label=>'<form id="talk"><input id="text" maxlength="160" required placeholder="'+label+'"><button>发送</button></form>'
 const fmt=t=>t.replaceAll('{kidName}',n).replaceAll('{num}',esc(s.user)).replace('{玩家建议的地方}',towns[place])
 let title=n,body='',footer='',bg=loc&&['books','cafe','market'].includes(loc)?'Pixel-Scenes01/'+scenes[loc]:''
 const next=(arr,last='next')=>fmt(arr[step])+'<p>'+(step<arr.length-1?b('继续','step'):last==='next'?btn('继续'):b('继续',last))+'</p>'
 const later=(ms,fn)=>{timer=setTimeout(fn,ms)}
 const nav=[['contact','联系'],['friends','好友列表'],['news','公告'],['settings','设置'],['profile','头像'],['map','地图'],['shop','商店']]
 stopScene()
 if(p==='solo'){tab='work';place=s.job;return jobScene(s.job)}
 if(p==='hall'||p==='battery')return narrative(p==='hall',preview)
 if(game&&!paused){main.querySelector('.pauseLayer')?.remove?.();return boardPage(p)}
 if(p==='home'&&typeof deliveryScene==='function'){
 if(s.parcel&&s.dispatching)return deliveryScene(s.parcel)
 if(s.parcel&&!shopKeys.includes(tab))tab='gifts'
 if(s.tvStage==='soup'&&!s.outing)return soupPanel()
 if(tab==='mapGuide'){firstShop=false;tab='';paintScene();mapLesson();return}
 if(tab==='unpackGoods'&&s.purchase)return putThingsAway(s.purchase)
 }
 if(p==='home'){
 if(s.tvStage==='discover'&&!reviewShown&&s.job&&!s.outing&&destination()==='home'){tab='';if(homeReviewAvailable())return teachReview()}
 if((s.tvStage==='discover'||s.tvStage==='choose')&&atHomeForTV())return tvStory()
 if(s.tvStage==='parkour'&&atHomeForTV())return playRun()
 if(s.workRefusal&&!tab&&s.tvStage!=='parkour'){main.className='opening world house';main.innerHTML=roomArt()+foot(fitDir+'Front-Idle.png',[230,234,101],'resident')+'<div id="say" class="bubble"></div><div class="tvTray">'+btn('休息','rest')+'</div>';bubble('say',s.workRefusal,230,133);return}
 if(s.tvStage==='draw'&&atHomeForTV()&&!['bye','write'].includes(tab))tab='draw'
 if(s.tvStage==='idle'&&tab==='draw')tab='chat'
 if(s.outing&&s.job&&(!tab||tab==='homeward'||tab==='trip'&&!tripRequest)){tab='afterShift';visit=''}
 if(s.outing&&s.job&&['afterShift','shiftChat','map','trip'].includes(tab)){
 jobScene(s.job)
 if(tab==='afterShift'||tab==='shiftChat'){
 shiftPhone(b,field)
 }else{
 if(tab==='map')shiftPhone(b,field)
 main.insertAdjacentHTML('beforeend',tab==='map'?townMap():tripPanel(b))
 const req=tripRequest
 if(tab==='trip'&&!req.ready)later(1250,()=>{if(tab==='trip'&&tripRequest===req){req.ready=true;scene()}})
 }
 return
 }
 if(tab==='unpackGoods'){tab='';if(s.outing){timer=setTimeout(()=>send('returnHome'),450)}}
 }
 if(p==='home'&&tab==='homeward'){
 main.className='opening world house'
 main.style.backgroundImage='none'
 main.innerHTML=roomArt()+foot(fitDir+'Back-Idle.png',[230,234,101],'resident')+layer(cues.home.chairCover,undefined,'cover')+'<div id="say" class="bubble" hidden></div>'
 routeTo(resident,'seat','Read')
 let last=performance.now(),t=0,id
 const walk=now=>{
 const dt=document.hidden?0:Math.min(.08,(now-last)/1000);last=now
 if(!isSeated(resident))advanceResident(resident,dt)
 const kid=$('resident'),path=seatArt(residentFrame(resident))
 if(kid.getAttribute('src')!==path)kid.src=path
 kid.style.left=resident.x/4.8+'%';kid.style.bottom=(270-resident.y)/2.7+'%';kid.style.height=(isSeated(resident)?96:101)/2.7+'%'
 
 $('cover').hidden=!isSeated(resident)
 if(isSeated(resident)){
 t+=dt
 if(t>.35&&$('say').hidden)bubble('say','到家啦，坐一会儿。',94,154)
 if(t>2.2){tab='';scene();return}
 }
 id=requestAnimationFrame(walk)
 }
 id=requestAnimationFrame(walk);stopScene=()=>{cancelAnimationFrame(id);stopScene=()=>{}};return
 }
 if(p==='home'&&['arrival','work','tour'].includes(tab))return jobScene(loc)
 if(game){
 title=towns[p]
 body=(paused==='rules'?rules[p]+'<hr>':'')+b('继续','resume')+b('规则说明','rules')+b('重置本关','reset')+b('她自己来','leave')
 }else if(p==='result'){
 title=s.run===3?owners[s.job]+' · '+n+'已经完成她的工作量了。':'完成第 '+s.run+' 关'
 body=goldCoin+' +'+s.reward+'<p>'+(s.run<3&&s.energy>=10?btn('下一关','again'):'')+b(s.run===3?'下班':'她自己来','leave')+'</p>'
 }else if(p==='journal'){
 title='日志';body=''
 }else if(p==='end'){title='第 '+s.day+' 天';body=''}
 else if(p==='home'){
 title=towns[loc]||n
 if(!tab)body=buttons(nav)+'<hr>'+b(s.levels?'打开手机':'看看地图','contact')+(homeReviewAvailable()?b('work','review'):'')
 else if(tab==='contact'&&!s.job)body=story.map.slice(0,4).map(t=>'<p>'+fmt(t.split('：').at(-1))+'</p>').join('')+b('打开地址簿','map')+field('输入你建议的地点')
 else if(tab==='accepted')body=esc(note)+b('出发','arrival')
 else if(work)body='女巫：看小崽正在进行工作，您可以点击小崽头上的沙漏图标去帮小崽更快结束她的工作哦~'
 else if(['contact','chat','draw','hold'].includes(tab))body=''
 else if(tab==='bye'){body='那好吧！再见啦！';if(isSeated(resident))phoneMotion={start:performance.now(),farewell:true}
 later(2850,()=>{if(tab==='bye')goUI('')})}
 else if(tab==='write')body=''
 else if(tab==='map')body=''
 else if(tab==='profile')body='<img class="q" src="'+portrait()+'">编号 '+esc(s.user)+'<p>精力 '+s.energy+'　健康 '+s.health+'　愉悦 '+s.mood+'</p>'+b('换装','clothes')
 if(tab&&!['write','bye','arrival','draw','hold'].includes(tab))footer=b(s.outing?'返回':'返回小屋','')
 }
 const overlay='<article><h2>'+title+'</h2>'+body+'<footer>'+footer+'</footer></article>'
 if(game&&paused){
 const old=main.querySelector('.pauseLayer')
 if(old?.remove)old.remove()
 if(!main.querySelector('.boardBase')){
 const base=document.createElement('div');base.className='boardBase'
 while(main.firstChild)base.append(main.firstChild)
 base.inert=true;main.append(base)
 }
 main.insertAdjacentHTML('beforeend',overlay.replace('<article>','<article class="pauseLayer" role="dialog" aria-modal="true">'))
 main.querySelector('.pauseLayer button')?.focus?.()
 return
 }
 if(p==='result'){
 tab=''
 main.className='opening world workResult'
 main.style.backgroundImage='none'
 main.innerHTML=overlay
 return
 }
 main.className='opening world house'
 main.style.backgroundImage='none'
 let panel=tab==='profile'?profileArt():tab==='dusk'||tab==='write'||!tab&&p==='home'?'':overlay
 if(p==='home'&&['friends','news','settings','log',...shopKeys].includes(tab))panel=menu(tab,activeRow)
 if(p==='home'&&tab==='map')panel=townMap()
 if(tab==='trip'&&tripRequest)panel=tripPanel(b)
 if(p==='home'&&['chat','draw','hold','contact'].includes(tab)&&s.job){
 panel=drawingPhone(field,b)
 }else if(['contact','accepted','bye'].includes(tab)){
 const index=body.indexOf('<form')
 const feed=(tab==='contact'&&s.player?arrivalMessages():'')+(index<0?body:body.slice(0,index))
 panel='<div class="device"><div class="screen"><header style="background:transparent">'+b('×','')+'</header><div id="messages">'+(feed.startsWith('<p>')?feed:'<p>'+feed+'</p>')+'</div>'+(index<0?'':'<footer>'+body.slice(index)+'</footer>')+'</div></div>'
 }
 const journalGuide=p==='journal'&&tab!=='log'
 if(journalGuide){
 panel=hud()
 later(10000,()=>{if(s.page==='journal'&&tab!=='log'&&!busy){tab='';send('sleep')}})
 }else if(p==='journal')panel=menu('log',activeRow)
 if(p==='end')panel='<div class="ending" id="ending" hidden>✦　'+btn('迎接第 '+s.day+' 天','wake')+'</div>'
 main.innerHTML=roomArt()+foot(fitDir+'Front-Idle.png',[230,234,101],'resident')+layer(p==='end'||p==='journal'?cues.home.sleepCover:cues.home.chairCover,undefined,'cover')+
 (p==='home'&&!tab?(s.tvConnected?shelfHit('电视','television',[141,174,51,48]):'')+shelfHit('衣柜','wardrobe',[165,95,36,67])+shelfHit('查看书架','library',[210,64,72,104])+hud()+'<span class="ownGold">'+goldCoin+' '+Number(s.coins).toFixed(2)+'</span>'+(homeReviewAvailable()?control('work','review',[10,230,53,28],'<strong class="workWord">work</strong>'):''):'')+panel
 if(s.morningShift&&!tab){
  const version=s.v
  const depart=async()=>{
   if(!s?.morningShift||s.v!==version||tab||s.page!=='home')return
   if(busy||document.hidden||document.querySelector('dialog[open]'))return later(750,depart)
   workTaught=true;place=s.job
   await send('shift',place)
   if(s?.morningShift&&s.v===version&&!tab)later(5000,depart)
  }
  later(5000,depart)
 }
 if(morning)main.animate?.([{opacity:.15},{opacity:1}],{duration:900,easing:'ease-out'})
 if(p==='home'&&!tab&&!s.outing&&s.tvStage!=='draw'&&s.canAccelerate)main.insertAdjacentHTML('beforeend','<button class="fastEvening" data-action="ui" data-value="dusk"><b>▶▶</b> 时间加速</button>')
 if(p==='journal'||p==='end'||tab==='write'||tab==='dusk'){
 const shade='<div id="nightWash" style="opacity:'+(tab==='dusk'?0:1)+'"></div><div id="lampWash" style="opacity:'+(tab==='dusk'?0:1)+'">'+eveningLamps()+'</div>'
 $('cover').insertAdjacentHTML('afterend',shade)
 if(p!=='end'&&tab!=='log')main.insertAdjacentHTML('beforeend',eveningClock(tab==='dusk'))
 }
 if(s.logUnread&&tab!=='log')main.querySelector('.hud [data-value="log"]')?.insertAdjacentHTML('beforeend','<b class="logUnread">'+Number(s.logUnread)+'</b>')
 if((workMail==='unread'||s.message?.away&&workMail!=='readAway')&&!tab)mailDot()
 if(tab==='trip'&&tripRequest&&!tripRequest.ready){
 const waiting=tripRequest
 later(1250,()=>{if(tab==='trip'&&waiting===tripRequest){waiting.ready=true;scene()}})
 }
 if(journalGuide){
 main.querySelectorAll('.hud button').forEach(el=>{
 el.disabled=el.dataset.value!=='log'
 
 })
 }
 residence()
 if($('messages')&&s.player&&['contact','chat'].includes(tab))restoreLetter(main)
 if($('messages')&&(tab!=='draw'||s.drawing?.last))scrollChat($('messages'))
}
function goUI(k){
 if(k==='contact'&&!s.outing&&typeof location!=='undefined')modelPrompt(true)
 if(!k&&s.page==='journal'&&tab==='log'){tab='';return scene()}
 if(k==='dusk'){if(busy||tab||s.page!=='home'||s.outing||!s.canAccelerate)return;phoneMotion=null;tab='dusk';return scene()}
 if(k==='log'&&s.logUnread&&['home','journal'].includes(s.page)){tab='log';activeRow=0;return send('readLogs')}
 
 if(s.outing&&s.afterShift?.ask&&k==='contact'){shiftRead=true;tab='shiftChat';return scene()}
 if(s.outing&&tab==='shiftChat'&&!k){tab='afterShift';return scene()}
 if(s.outing&&tab==='shiftChat'&&k==='depart'&&s.afterShift?.dest){tripRequest={ready:true,key:s.afterShift.dest};tab='trip'}
 if(!k&&s.outing&&['map','trip'].includes(tab)){tripRequest=null;visit='';tab='afterShift';return scene()}
 if(!k&&s.tvStage==='draw'){clearTimeout(timer);chatTime=Date.now();tab='chat';phoneMotion=null;return send('tvExit')}
 if(k==='television')return atHomeForTV()&&s.tvConnected&&send('tvOpen')
 if(['askDraw','askRun','askSoup'].includes(k))return inviteToDraw(k==='askRun',k==='askSoup')
 if(k==='cancelGameInvite'){clearTimeout(timer);tab='';return send('tvSelect','later')}
 if(k==='wardrobe')return openCloset()
 if(k==='libraryShop')return showLibrary(true)
 if(k==='library')return showLibrary()
 if(k.startsWith('shopAct'))return shopChoice?.(k.slice(7))
 activeRow=0
 if(!k&&shopKeys.includes(tab)&&s.parcel)return send('dispatch')
 if(!k&&firstShop&&shopKeys.includes(tab)){firstShop=false;k='mapGuide';visit=''}
 if(k==='mapGuide'){tab='';scene();mapLesson();return}
 if(k==='map')visit=''
 if(k==='step'){step++;return scene()}
 step=0
 if(k==='start'){tab='';return s.page==='solo'?send('assist'):send('job',place)}
 if(k==='review')return showWorkSample(s.job)
 if(k==='closeReview'){
 main.querySelector('.workSample')?.remove()
 if(!reviewShown&&s.tvStage==='discover'){reviewShown=true;main.querySelector('.mxLesson')?.remove();timer=setTimeout(()=>scene(),650)}
 return
 }
 if(k==='tour'&&s.outing&&s.afterShift?.ask){tab='shiftChat';shiftRead=true;return send('afterReply',visit==='home'?'回家吧':'去'+towns[visit]+'逛逛吧')}
 if(k==='tour')return proposeTrip(visit)
 if(k==='depart'){
 if(tab!=='trip'||!tripRequest?.ready)return
 const r=tripRequest;tripRequest=null;visit=r.key;phoneMotion=null
 if(visit==='home'){tab=s.outing?'homeward':'';visit='';return s.outing?send('returnHome'):scene()}
 if(r.work&&!s.job){place=visit;tab='arrival';return scene()}

 tab='tour';return send('visit',visit)
 }
 if(k.startsWith('point')){visit=k.slice(5);k='map'}
 if(k==='resume'){
 paused=false
 const base=main.querySelector('.boardBase')
 if(base){main.querySelector('.pauseLayer')?.remove();base.replaceWith(...base.childNodes);return}
 return scene()
 }
 if(k==='pause'||k==='rules'){paused=k;return scene()}
 if(k==='reset')return gameAsk('重置本关？本关进度会清空，不额外扣精力。').then(ok=>{if(ok){paused=false;trail=[];tab='';send('reset')}})
 if(k==='leave'&&(towns[s.page]||s.page==='result'&&s.run<3)){paused=false;trail=[];workTaught=true;tab='work';return send('delegate')}
 if(k==='leave'&&(s.page==='result'||towns[s.page])&&typeof main.animate==='function'){
 const completed=s.page==='result'
 const lines=!completed?['我先收拾一下，准备回家啦。','好，剩下的交给我。']:{books:['最后一本也放回去了。','谢谢你，下次来挑本喜欢的书吧。'],market:['这排货架也整理好啦。','辛苦了，路上慢点。'],cafe:['最后一杯，刚刚好！','今天多亏有你。'],pairs:['这些都配好对了。','好，我来收尾。去歇歇吧。']}[s.job]
 stopScene();tab='';jobScene(s.job)
 main.insertAdjacentHTML('beforeend','<button id="forward" aria-label="继续"></button>')
 const next=$('forward');let i=0
 function beat(){
 next.disabled=true
 if(i===2){
 paused=false;trail=[];shiftRead=false;tab='afterShift';visit='';send('exit')
 return
 }
 bubble('say',lines[i],i?303:176,i?111:118)
 $('say').animate([{opacity:0,transform:'translateY(.8cqw)'},{opacity:1,transform:'none'}],300)
 i++;timer=setTimeout(()=>next.disabled=false,520)
 }
 next.onclick=beat;beat();return
 }
 if(k==='reset'||k==='leave'){
 paused=false;trail=[];tab=''
 return send(k==='leave'?'exit':'reset')
 }
 if(k.startsWith('cell')){
 const i=Number(k.slice(4)),last=trail.at(-1)
 if(s.page==='books'){
 if(s.paths.flat().includes(i))return
 if(!trail.length&&!s.points.flat().includes(i))return
 if(trail.includes(i)&&i!==last&&i!==trail.at(-2))return
 if(trail.length&&i!==trail[0]&&s.points.flat().includes(i)&&!s.points.some(pair=>pair.includes(i)&&pair.includes(trail[0])))return
 }
 if(s.page==='books'&&trail.at(-2)===i){trail.pop();return scene()}else if(i===last)trail.pop()
 else if(last===undefined||Math.abs(last-i)===6||Math.abs(last-i)===1&&Math.floor(i/6)===Math.floor(last/6))trail.push(i)
 else trail=[]
 if(trail.at(-1)===i)globalThis.mxSound?.play(s.page==='books'?'trace':'select')
 if(trail.length>=2&&(s.page==='market'||s.points.flat().includes(i)&&i===trail.at(-1))){
 if(s.page==='books'&&!s.points.some(pair=>pair.includes(trail[0])&&pair.includes(i))){trail=[];return scene()}
 if(s.page==='market')globalThis.mxSound?.play('swap')
 const x=trail;trail=[];return send(s.page==='market'?'swap':'line',x)
 }
 return scene()
 }
 if(k==='contact'){workMail=s.message?.away?'readAway':'read';note='';if(!chatTime)chatTime=Date.now();if(s.levels&&!s.outing&&!s.chatDue&&!preview){tab='contact';return send('openChat')}}
 tab=k;scene()
}
function talk(e){
 e.preventDefault()
 const original=$('text').value,t=original.trim()
 if(!t||busy||phoneMotion?.pending)return
 chatTime=Date.now()
 if(s.outing&&tab==='shiftChat'){
 if(!s.afterShift?.answered&&Date.now()>=s.afterShift?.until)return scene()
 return send('afterReply',t)
 }
 if(tab==='contact'&&!s.job){
 place=Object.keys(towns).find(k=>t.includes(towns[k])||t.includes(owners[k]))
 if(!place)return gameNotice('可以建议小卖部、咖啡店、社区中心或书店。')
 return proposeTrip(place,t)
 }
 if(s.tvConnected&&!s.outing&&s.energy<10&&/去工作|去上班|去打工/.test(t)&&!/不去|不要/.test(t)){tab='';return send('job',s.job)}
 if(/^(再见|拜拜|回头见|bye)[！。!]*$/i.test(t)&&s.levels)return goUI('bye')
 if(s.power===0&&s.tvStage!=='draw')return gameNotice('手机没电了，先充一格电吧。')
 const localGame=s.tvStage==='draw'||['invite','again','guess'].includes(s.dialogue)||s.tvConnected&&/(玩|来|开始).*(游戏|猜画|画画|一局)|你画我猜|猜画|画画|学会画|画一张|画个|画给我/.test(t)
 if(!localGame&&modelPrompt())return
 tab=s.tvStage==='draw'?'draw':'chat'
 phoneMotion={elapsed:0,walking:!isSeated(resident)}
 if(phoneMotion.walking)routeTo(resident,'seat','Sit')
 const target=Object.keys(towns).find(k=>t.includes(towns[k]))
 const proposal=target&&target!==s.job&&!/不换|不要|别去|不去|不想|算了/.test(t)&&/(换|改去|转去|改到).*(工作|上班|打工|岗位|去|到)/.test(t)
 phoneMotion.pending={action:proposal?'propose':'message',text:original}
 scene()
}
setInterval(()=>{if(!busy&&s?.page==='home'&&s.levels&&['contact','chat'].includes(tab)&&Date.now()>=(s.chatDue||chatTime+7200000))goUI('bye')},10000)








const townPlaces={
 home:['小屋',[52,35,95,91],'这就是我的家！'],
 pairs:['社区中心',[163,5,154,111],'镇上的活动都在这里举办。','Xenia'],
 books:['书店',[341,34,109,92],'窗边有一排软垫。挑本小说、图鉴或旧杂志，坐下来慢慢读吧。','MaiEn'],
 market:['小卖部',[64,140,122,89],'货架上有牛奶、饼干和糖果。','JueYue'],
 cafe:['咖啡店',[292,140,137,89],'从门口就能闻到咖啡香。','ZhuJiu']
}
function townMap(){
 const b=(text,k)=>btn(text,'ui',k)
 const known=k=>k==='home'||k==='pairs'||s.job===k||s.met?.includes(k)||s.friends?.includes(k)
 const face=k=>'<span class="townFace '+(k==='home'?'kid':known(k)?'':'unknown')+'"><img src="'+(k==='home'?fitDir+'Front-Idle.png':known(k)?D+'Panels01/'+townPlaces[k][3]+'Face.png':cues.jobs[k].speaker)+'"></span>'
 const entry=k=>b(face(k)+'<span>'+townPlaces[k][0]+'<small>'+(known(k)?esc(owners[k]||s.name):'尚未结识')+'</small></span>','point'+k)
 const point=townPlaces[visit]
 let content=layer('Pixel-Scenes01/Scarlet02/TownMap.png')
 content+='<div class="townShade"'+(point?' inert':'')+'><div class="townBook"><section><strong>小镇地址簿</strong>'+entry('home')+entry('pairs')+'</section><section>'+entry('market')+entry('books')+entry('cafe')+'</section></div>'+b(s.outing?'返回':'返回小屋','')+'</div>'
 if(point){
 const action=b('前往','tour')
 content+='<div class="townShade" data-dismiss-map><section class="locationCard" role="dialog" aria-modal="true">'+face(visit)+'<strong>'+point[0]+'</strong><small>'+(visit==='home'?esc(s.name)+' 在这里':(known(visit)?owners[visit]:'尚未结识'))+'</small><p>'+point[2]+'</p>'+action+'</section></div>'
 }
 return '<div class="townMap">'+content+'</div>'
}
let phoneMotion=null
function phoneAction(dt,a){
 if(!phoneMotion)return null
 if(phoneMotion.walking){
 if(!isSeated(a))return null
 phoneMotion.walking=false
 }
 if(!isSeated(a)){phoneMotion=null;return null}
 const elapsed=phoneMotion.elapsed=(phoneMotion.elapsed||0)+dt
 if(elapsed>=1.7&&phoneMotion.initiated&&workMail==='sending'){workMail='unread';mailDot()}
 if(elapsed>=2.6&&phoneMotion.pending&&!busy){
 const {action,text}=phoneMotion.pending
 delete phoneMotion.pending
 send(action,text)
 }
 const sequence=phoneMotion.farewell?[[1.05,5],[1.65,4],[2,6],[2.35,7],[3,'Sit']]:[[.3,'HoldBook'],[.65,'Sit'],[.95,7],[1.25,6],[1.9,4],[2.6,5],[3.2,4],[3.55,6],[3.95,7],[4.25,'Sit']]
 const frame=sequence.find(([until])=>elapsed<until)?.[1]
 if(!frame&&!phoneMotion.pending){phoneMotion=null;return null}
 if(!frame)return D+'Guide03/Frames/A1-4.png'
 return typeof frame==='number'?D+'Guide03/Frames/A1-'+frame+'.png':D+'Handoff01/HomeFit/'+frame+'Pose.png'
}
function myStickers(){
 try{return JSON.parse(localStorage.getItem('mx.sticker.'+s.user)||'[]').filter(t=>/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(t.src)&&/^u_[a-f0-9]{10}$/.test(t.id)&&t.token==='[表情:'+t.id+']')}catch{return []}
}
function stickerArt(item){
 return item.src?'<img class="mxSticker" src="'+item.src+'" alt="'+esc(item.name).replaceAll('"','&quot;')+'">':esc(item.token)
}
function stickerText(text){
 return esc(text).replace(/\[表情:([a-z0-9_-]{1,32})\]/g,(token,id)=>{
  const item=s.stickers?.find(t=>t.token===token)||myStickers().find(t=>t.token===token)
  return item?stickerArt(item):token
 })
}
function stickerPicker(){
 const input=$('text')
 if(!input)return
 const dialog=document.createElement('dialog')
 dialog.className='mxStickerPicker'
 dialog.innerHTML='<button type="button" aria-label="关闭">×</button><strong>表情包</strong><section></section><form hidden><input type="file" accept="image/png,image/jpeg,image/webp" aria-label="选择图片"><input maxlength="8" required placeholder="给表情起名" aria-label="表情名称"><button>添加</button><small>图片仅保存在本机，聊天时模型可按名称选用。</small></form><output></output>'
 dialog.querySelector('button').onclick=()=>dialog.close()
 for(const item of [...s.stickers.filter(t=>t.enabled),...myStickers()]){
  const button=document.createElement('button')
  button.type='button'
  button.title=item.name
  button.setAttribute('aria-label',item.name)
  button.innerHTML=stickerArt(item)
  button.onclick=()=>{
   if(input.value.length-input.selectionEnd+input.selectionStart+item.token.length>input.maxLength)return gameNotice('消息太长了，请先删减文字。')
   input.setRangeText(item.token,input.selectionStart,input.selectionEnd,'end')
   dialog.close()
  }
  dialog.querySelector('section').append(button)
 }
 const add=document.createElement('button'),form=dialog.querySelector('form'),msg=dialog.querySelector('output')
 add.type='button';add.textContent='＋';add.setAttribute('aria-label','添加表情')
 dialog.querySelector('section').append(add)
 add.onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)form.scrollIntoView({block:'nearest'})}
 form.onsubmit=async e=>{
  e.preventDefault()
  const file=form.elements[0].files[0],name=form.elements[1].value.trim(),user=s.user
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>4194304)return msg.textContent='请选择 4 MB 以内的 PNG、JPG 或 WebP。'
  if(!/^[\p{L}\p{N}]{1,8}$/u.test(name))return msg.textContent='请用 1 至 8 个汉字、字母或数字命名。'
  const list=myStickers()
  if(list.length>=16)return msg.textContent='本机自定义表情已达 16 个。'
  try{
   const pic=await createImageBitmap(file),canvas=document.createElement('canvas')
   const scale=Math.min(1,144/Math.max(pic.width,pic.height))
   canvas.width=Math.max(1,Math.round(pic.width*scale));canvas.height=Math.max(1,Math.round(pic.height*scale))
   canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height);pic.close()
   if(!dialog.open||s.user!==user)return
   const id='u_'+crypto.randomUUID().replaceAll('-','').slice(0,10)
   list.push({id,name,src:canvas.toDataURL(),token:'[表情:'+id+']'})
   localStorage.setItem('mx.sticker.'+user,JSON.stringify(list))
   dialog.close();stickerPicker()
  }catch{msg.textContent='图片读取失败或本机空间不足。'}
 }
 dialog.onclose=()=>{dialog.remove();if(!document.querySelector('.mxStickerPicker'))input.focus()}
 document.body.append(dialog)
 dialog.showModal()
}

function drawingPhone(field,b){
 const d=s.drawing,m=s.message,mode=s.dialogue
 const line=(text,mine=false)=>'<p'+(mine?' class="mine"':'')+'>'+stickerText(text)+'</p>'
 let feed=s.player&&mode!=='guess'&&mode!=='again'?arrivalMessages():''
 if(m?.text)feed+=line(m.text,true)
 if(m?.closed)feed+=line('我把游戏关啦，画纸也收起来了。')+line('要聊天吗？')
 if(m?.reply)feed+=line(m.reply)
 
 if(s.proposal)feed+=line(s.proposal.text,true)+'<center>换工提议已记录，等待回复。当前岗位不变。</center>'
 if(!m?.managed&&mode==='invite')feed+=line(m?'要玩一局「你画我猜」吗？':'想看看我刚画的东西吗？一起玩「你画我猜」吧！')
 if(d&&['guess','again'].includes(mode)){
 if(!d.last)feed+=line('我来画，你来猜！我画好一张，你猜猜看是什么词。猜错了我会给提示，三次后揭晓。也可以直接问答案。')
 feed+='<img class="sketch" src="'+d.image+'" alt="小崽的画">'+d.hints.map(h=>line(h)).join('')
 if(d.answer)feed+=line((d.correct?'猜对啦！':'答案是')+d.answer+'！'+'下一题来啦！')
 }
 
 const pending=phoneMotion?.pending
 if(pending)feed+=line(pending.text,true)
 else if(s.pendingMessage&&s.tvStage!=='draw')feed+=line(s.pendingMessage.text,true)+'<small>这条消息还没有收到回复。</small>'+btn('重发','retryMessage')
 if(!pending&&s.power<200000&&s.tvStage!=='draw')feed+='<center>'+btn('充一格电 · 1 金币','recharge')+'</center>'
 return '<div class="device skillPhone"><div class="screen drawing"><header style="background:transparent">'+b('×','')+'</header><div id="messages">'+feed+'</div><footer>'+(pending?'<small>等她回消息…</small>':(mode==='guess'||!s.stickers?.length?'':'<button type="button" data-action="stickers" aria-label="表情包">☺</button>')+field(mode==='guess'?'猜猜看':'发消息'))+'</footer></div></div>'
}

function atHomeForTV(){
 return s.page==='home'&&!s.outing&&!s.parcel&&destination()==='home'&&!['homeward','unpackGoods','trip','map','arrival','work','tour'].includes(tab)
}
function inviteToDraw(run=false,soup=false){
 if(!atHomeForTV()||s.tvStage!=='choose'||tab==='requestGame')return
 tab='requestGame'
 main.querySelector('.tvTray')?.remove();$('say').hidden=true
 main.insertAdjacentHTML('beforeend','<div class="device"><div class="screen"><header>'+btn('×','ui','cancelGameInvite')+'</header><div id="messages"><p class="mine">一起玩'+(soup?'海龟汤':run?'双人跑酷':'你画我猜')+'吧！</p></div><footer><small>对方正在输入…</small></footer></div></div>')
 timer=setTimeout(()=>{
 if(!atHomeForTV()||tab!=='requestGame')return
 $('messages').insertAdjacentHTML('beforeend',soup?'<p>好呀！</p>':run?'<p>好呀，等我一起跳！</p>':'<p>好呀！等我画一下。</p>')
 timer=setTimeout(()=>{if(atHomeForTV()&&tab==='requestGame')send('tvSelect',soup?'soup':run?'parkour':'draw')},1200)
 },1050)
}
function tvSet(){
 return '<div id="littleTV" class="'+(s.tvConnected?'litTV':'')+'"><i>✦</i><em></em></div>'
}
function tvStory(){
 const picking=s.tvStage==='choose'
 tab='';phoneMotion=null
 main.className='opening world house';main.style.backgroundImage='none'
 main.innerHTML=roomArt()+foot(fitDir+'Left-Idle.png',[237,226,93],'viewer')+'<div class="bubble" id="say"></div>'
 if(picking){
 if(s.workRefusal)bubble('say',s.workRefusal,237,131);else $('say').hidden=true
 main.insertAdjacentHTML('beforeend','<div class="tvTray tvList"><div>游戏列表'+btn('×','tvSelect','later')+'</div><article>'+btn('<img alt="" src="'+parts+'P2-7.png">你画我猜<b>›</b>','ui','askDraw')+btn('<img alt="" src="'+fitDir+'Right-A.png">双人跑酷<b>›</b>','ui','askRun')+btn('<img alt="" src="'+parts+'P2-3.png">海龟汤<b>›</b>','ui','askSoup')+'</article></div>')
 return
 }
 main.insertAdjacentHTML('beforeend',foot(cues.battery.witch,[315,226,109],'tvGuest')+'<button id="forward" aria-label="继续"></button><small class="hint">轻触继续</small>')
 const lines=['咦？有电视？……看看。','咦，电视里有你画我猜！','女巫说，联系不上的时候可以找她……','女巫女巫，你有没有办法，让我和'+(s.player||'我的朋友')+'一起玩这个？','你来啦！就是这台电视。','把手机放在电视旁边，我来把线接上。','好啦，接上了。以后掉线就来找我。','以后点这台电视，就能和'+s.name+'一起玩游戏啦！']
 let i=0
 function show(){
 if(i===lines.length)return send('tvConnect')
 const guide=i>=5
 $('tvGuest').hidden=i<4
 if(i===4)$('tvGuest').animate([{opacity:0,translate:'0 2cqw'},{opacity:1,translate:'0 0'}],400)
 if(i===7){$('tvGuest').src='Pixel-Walk01/Frames/Witch/Front-Idle.png';$('tvGuest').style.height='46%';$('viewer').src=fitDir+'Front-Idle.png'}
 if(i===1)$('littleTV').classList.add('searchTV');if(i===6)$('littleTV').className='litTV'
 if(i===3){$('viewer').src=D+'Guide03/Frames/A1-4.png';$('viewer').style.left='19%';$('viewer').style.bottom='6.67%';main.insertAdjacentHTML('beforeend',layer(cues.home.chairCover,undefined,'cover'))}
 if(i===4){$('cover').remove();$('viewer').src=fitDir+'Right-Idle.png';$('viewer').style.left='49%';$('viewer').style.bottom='16%'}
 if(i===5)$('littleTV').insertAdjacentHTML('beforeend','<b></b>')
 bubble('say',lines[i],guide?315:i===3?91:236,guide?118:129)
 i++
 }
 $('forward').onclick=show;show()
}
function soupPanel(){
 const q=s.soup||{empty:true}
 main.className='opening world house';main.style.backgroundImage='none'
 const empty=q.error||q.empty
 const line=t=>'<p>'+esc(t)+'</p>'
 const rows=empty?'':q.history.map(r=>(r.question?'<p class="mine">'+esc(r.question)+'</p>':'')+line(r.reply)).join('')
 const story=q.choose?line('你想当主持人，还是当玩家？'):empty?line(q.error?'题库暂时读不到。':'还没有收到谜题。'):'<h3>'+esc(q.title)+'</h3>'+line(q.prompt)+(q.solution?'<h4>汤底</h4>'+line(q.solution):'')
 const actions=q.choose?'':empty?btn('重新读取','soupNext'):q.revealed?btn('下一题','soupNext'):(q.hasHint?btn('提示','soupHint'):'')+btn('揭晓汤底','soupReveal')
 main.innerHTML=roomArt()+'<div class="soupBox"><div class="soupHead"><strong>海龟汤</strong>'+btn('×','tvExit')+'</div><div class="soupPage"><div class="soupPaper">'+story+'</div><div class="soupChat"><div id="soupFeed">'+(empty?'':(q.choose?'':line(q.first||'我来出题，你来问。'))+rows)+'</div>'+(!empty&&!q.revealed?'<form id="soupForm"><input maxlength="160" placeholder="'+(q.choose?'主持人 / 玩家':q.first?'回答小崽的问题':'问一个能用是或否回答的问题')+'" required><button>发送</button></form>':'')+'</div></div><div class="soupBar">'+actions+'</div></div>'
 const f=$('soupForm')
 if(f){
 const input=f.elements[0],submit=f.querySelector('button'),feed=$('soupFeed')
 const status=document.createElement('output')
 status.setAttribute('aria-live','polite')
 status.style.cssText='display:block;color:#fff1cd;font-size:1.4cqw'
 f.before(status)
 async function submitSoup(t){
  if(!f.isConnected)return
  if(busy){status.textContent='上一条还在处理中…';return}
  if(!t){status.textContent='请先输入内容';return}
  const exit=/^结束游戏[！。!]*$/.test(t)
  if(!exit&&q.choose&&!/^(?:我想|我要|我来|我)?(?:当|做)?(?:玩家|主持人)[！。!]*$/.test(t)){
   status.textContent='请回复「主持人」或「玩家」';return
  }
  const bubble=document.createElement('p')
  bubble.className='mine'
  bubble.textContent=t
  feed.append(bubble)
  const controls=[...f.closest('.soupBox').querySelectorAll('button,input')].filter(el=>!el.disabled)
  controls.forEach(el=>el.disabled=true)
  input.value=''
  submit.textContent='发送中…'
  status.textContent=exit?'正在结束游戏…':q.choose?'正在抽题…':'小崽正在想…'
  feed.scrollTop=feed.scrollHeight
  const waiting=setTimeout(()=>{status.textContent='还在等待回复，请稍候…'},6000)
  try{await send(exit?'tvExit':q.choose?'soupRole':'soupAsk',t)}
  finally{
   clearTimeout(waiting)
   if(f.isConnected){
    controls.forEach(el=>el.disabled=false)
    bubble.remove()
    input.value=t
    submit.textContent='发送'
    status.textContent='未确认送达，请检查连接后再试。'
    input.focus()
   }
  }
 }
 input.enterKeyHint='send'
 submit.onpointerdown=e=>{if(document.activeElement===input)e.preventDefault()}
 f.onsubmit=e=>{e.preventDefault();e.stopPropagation();submitSoup(input.value.trim())}
 for(const hint of q.suggestions||[]){
  const suggestion=document.createElement('button')
  suggestion.textContent=hint
  suggestion.onclick=()=>submitSoup(hint)
  $('soupFeed').append(suggestion)
 }
 if(!globalThis.matchMedia?.('(any-pointer:coarse)')?.matches)input.focus({preventScroll:true})
 }
 $('soupFeed').scrollTop=$('soupFeed').scrollHeight
}
function playRun(){
 tab='';phoneMotion=null
 main.className='opening world runTown';main.style.backgroundImage='none'
 const roads=[
 ['绯色云街',[4],'b92e62 fb5c70 ff996b ffdc90'],
 ['星轨遗迹',[5,10],'522963 ac3d75 ff7769 ffc57a'],
 ['糖霜屋顶',[3,8],'bf4072 f9769a ffa987 ffeeb0',[210,185,157,132,165,193,164,138,160,183,150,128]],
 ['晚霞邮路',[4,9],'882966 e34b63 ff8848 ffe59b',[210,174,146,175,202,171,140,110,143,168,135,163,194]],
 ['月光钟楼',[3,7,12],'402454 923e83 ed6e94 ffc8a3',[210,178,144,173,141,115,149,184,152,119,149,181,151,119,145]],
 ['星灯归途',[4,9,14],'302454 793070 e05880 ffac84',[210,180,152,121,151,185,152,121,150,184,153,124,159,190,162,130,160,190]]
 ]
 const level=s.parkourLevel||0,finished=level>=roads.length
 const [title,gates,skyColors,heights]=roads[Math.min(level,roads.length-1)]
 let cursor=0
 main.innerHTML='<div class="runPhone"><div class="runGlass"><canvas width="480" height="270" id="skyRoad"></canvas>'+foot(fitDir+'Right-Idle.png',[34,210,37],'runner')+'<div class="runTop"><span id="runName"></span><span id="countStars"></span>'+btn('退出','tvExit')+'</div><div id="roadTip"></div><div class="runKeys"><button id="goL">◀</button><button id="goR">▶</button><button id="hop">跳跃</button></div></div></div>'
 const c=$('skyRoad').getContext('2d',{alpha:false}),kid=$('runner'),held=new Set()
 const tiles=heights?heights.map((y,i)=>{
 const w=i===0||i===heights.length-1?218:gates.includes(i)?202:[108,132,101,124][(level+i)%4]
 const x=cursor
 cursor+=w+[39,46,51,43][(2*level+i)%4]
 return [x,y,w]
 }):level===1?[[0,210,192],[236,182,98],[380,155,104],[539,186,120],[710,148,102],[866,183,196],[1120,144,86],[1255,118,96],[1400,160,85],[1540,186,100],[1695,154,154],[1870,185,222]]:
 [[0,210,228],[265,184,146],[451,151,138],[632,187,140],[811,166,201],[1055,143,130],[1224,176,130],[1394,146,143],[1580,182,204]]
 const lastTile=tiles.at(-1),end=lastTile[0]+136

 let gate=gates[0],plate=tiles[gate][0]+40,lift=0,thanks=0
 const stars=tiles.flatMap(([a,y,w],i)=>[[a+w*.48,y-23],...(i?[[a-19,y-44]]:[])])
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
 const gold='#ffcf45',ink='#451c42',cream='#fff5cb'
 function star(x,y,r){
 const rows=['0001000','0011100','1111111','0111110','0011100','0110110']
 rows.forEach((row,j)=>[...row].forEach((b,i)=>{if(b==='1')rect(x+(i-3)*r,y+(j-3)*r,r,r,j<2?cream:gold)}))
 }
 function sky(){
 const g=c.createLinearGradient(0,0,0,238)
 skyColors.split(' ').forEach((v,i)=>g.addColorStop(i/3,'#'+v))
 c.fillStyle=g;c.fillRect(0,0,480,270)
 for(let i=-32;i<=32;i+=2){const w=Math.round(Math.sqrt(1024-i*i));rect(354-w,81+i,w*2,2,'#ffedac')}
 for(let i=0;i<23;i++)star((i*133+5000-cam*.06)%500,16+i*31%98,1)
 for(let i=0;i<10;i++){
 const x=(i*163-cam*.2-time*3+3900)%650-110,y=45+i*37%95
 ;[[0,0,86],[15,-5,61],[29,-10,38],[38,-15,18],[-11,8,45]].forEach(([a,b,w])=>rect(x+a,y+b,w,5,'#ffd4a0'))
 }
 for(let l=0;l<2;l++)for(let i=0;i<14;i++){
 const x=i*44-Math.floor(cam*(.22+l*.14))%44-44,n=i+Math.floor(cam*(.22+l*.14)/44),y=135+l*49+Math.round(21*Math.sin(n*17+l))
 const wall=l?'#873653':'#cf5363',roof=l?'#62274f':'#ac4164'
 rect(x,y,43,150,wall)
 for(let b=0;b<9;b++)rect(x-2+b*2,y-b*2,47-4*b,2,roof)
 if(n%4===0){rect(x+21,y-36,2,20,roof);star(x+21,y-36,1)}
 for(let j=0;j<3;j++)for(let k=0;k<3;k++)rect(x+6+j*12,y+7+k*18,5,9,(n+j+k)%3?'#ffa263':roof)
 }
 }
 let facing=1,stride=0
 const dino=[
 '          #######   ',
 '         #mmmmmmm#  ',
 '       ##mlmmmmmmm# ',
 '       #gmmlm##mmm# ',
 '        #mmml##mmm# ',
 '       ##mmmmpmm### ',
 '       #gmmm####    ',
 '        #mmmlwww##  ',
 '    ####rrrrrrrr#   ',
 '   #rrr#rgggr###    ',
 '    ##mmlwwwm###    ',
 '#  ##mmmlwww#mm#    ',
 '#m##mmmmlwww####    ',
 '#mmmmmmlwww#        ',
 ' #mmmtmlww#         ',
 '  ##ttmmm#          ',
 '    #####           ']
 const palette={'#':'#291936',m:'#41d6b4',t:'#177f86',l:'#aaffdb',g:'#ffcb46',r:'#ef3656',w:'#fff3bb',p:'#ff8390'}
 function drawDino(){
 const airborne=p.on<0,phase=airborne?1:Math.floor(stride/8)%4
 const legs=[['    #t# #m#','    #t###m##','    ### ####'],['   #tt#  #m##','   ####  ####',''],['    #t# #m#','    #t###m##','    ### ####'],['     #t###m#','     #tt####','     ####']][phase]
 c.save();c.translate(Math.round(p.x-cam),Math.round(p.y));c.scale(facing,1)
 const bob=phase%2&&!airborne?1:0
 dino.concat(legs).forEach((row,j)=>{for(let i=0;i<row.length;i++)if(palette[row[i]])rect((i-9)*2,(j-20+bob)*2,2,2,palette[row[i]])})
 c.restore()
 }
 let time=0,cam=0,checkpoint=0,open=false,pressed=false,won=false,buffer=0,id,last=performance.now(),acc=0,score=0
 function actor(x){return {x,y:210,v:0,on:0,grace:0}}
 const p=actor(73),a=actor(29)
 function move(o,dx,jump){
 if(o.on>=0)o.grace=6
 else o.grace--
 if(jump&&o.grace>0){o.v=-305;o.grace=0;if(o===p){buffer=0;globalThis.mxSound?.play('jump')}}
 const old=o.y,airborne=o.on<0
 o.x=Math.max(10,Math.min(end+18,o.x+dx))
 o.v+=12;o.y+=o.v/60;o.on=-1
 tiles.forEach(([x,y,w],i)=>{if(o.x>=x-3&&o.x<=x+w+3&&old<=y&&o.y>=y&&o.v>=0){o.on=i;o.v=0;o.y=y}})
 if(o===p&&airborne&&o.on>=0)globalThis.mxSound?.play('land')
 }
 function step(){
 time+=1/60
 const dir=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'))
 const oldX=p.x
 move(p,dir*2.38,buffer-->0)
 if(!open)p.x=Math.min(p.x,plate+40)
 const wasPressed=pressed
 pressed=!open&&p.on===gate&&Math.abs(p.x-plate)<=18
 if(pressed&&!wasPressed)globalThis.mxSound?.play('plate')
 lift=Math.max(0,Math.min(1,lift+((pressed||open) ? .05 : -.07)))
 if(!open&&a.on===gate&&a.x>plate+34)lift=1
 if(pressed)facing=1
 if(p.x!==oldX){facing=Math.sign(p.x-oldX);stride+=Math.abs(p.x-oldX)}else stride=0
 const target=pressed?plate+94:p.x>=end-10?end-24:p.x-30
 const t=tiles[a.on],edge=t&&t[0]+t[2]
 const leap=t&&a.on<tiles.length-1&&a.x>=edge-22&&p.x>=edge-3
 let dx=a.v!==0?2.12:target-a.x>2?2.12:0
 if(t&&!leap&&a.x>=edge-19)dx=0
 if(a.x>p.x+130&&!a.v&&open)dx=0
 if(!open&&a.on===gate){
 if(!pressed&&a.x>plate+30)dx=-Math.min(2.12,a.x-plate-30)
 else if(lift<.99&&a.x<=plate+32)dx=Math.min(dx,plate+32-a.x)
 }
 move(a,dx,leap)
 if(pressed&&a.on===gate&&a.x>=plate+90){
 globalThis.mxSound?.play('gate');checkpoint=gate;thanks=time+1.8
 const next=gates[gates.indexOf(gate)+1]
 if(next){gate=next;plate=tiles[next][0]+40;lift=0;pressed=false}
 else open=true
 }
 if(p.y>285||a.y>285||p.x<a.x-330){
 globalThis.mxSound?.play('fall')
 const [x,y]=tiles[checkpoint]
 Object.assign(p,actor(x+52),{y,on:checkpoint});Object.assign(a,actor(x+17),{y,on:checkpoint})
 }
 stars.forEach(st=>{if(!st[2]&&Math.hypot(st[0]-p.x,st[1]-p.y+13)<21){st[2]=1;score++;globalThis.mxSound?.play('star')}})
 cam+=.12*(Math.max(0,Math.min(end-340,Math.min(a.x,p.x)-106))-cam)
 if(p.x>=end-10&&a.x>=end-28&&a.on===tiles.length-1&&p.on===a.on)won=true
 }
 function draw(){
 sky()
 for(const [i,[start,y,w]] of tiles.entries()){
 const x=start-cam
 if(x>480||x+w<0)continue
 rect(x,y,w,270-y,ink);rect(x+3,y+5,w-6,270-y,level===1?'#482e59':'#76314c')
 for(let j=0;j<5;j++)for(let k=0;k<w-24;k+=25){
 rect(x+4+k+(j%2)*5,y+13+j*16,17,12,level===1?'#624068':'#984253')
 rect(x+4+k+(j%2)*5,y+13+j*16,17,2,level===1?'#82527e':'#c55d57')
 }
 rect(x+1,y+2,w-2,8,'#df7353');rect(x+2,y+1,w-4,4,'#ffe998')
 for(let j=7;j<w-8;j+=16)rect(x+j,y+6,5,4,gold)
 if(i%3===1&&i!==gate){rect(x+15,y-36,3,36,ink);rect(x+10,y-42,13,14,ink);rect(x+12,y-40,9,10,cream);rect(x+14,y-45,5,3,gold)}
 }
 for(const index of gates){
 const gx=tiles[index][0]+40-cam,gy=tiles[index][1],latched=checkpoint>=index||finished
 const h=latched?0:Math.round(62*(1-(index===gate?lift:0)))
 const lit=latched||index===gate&&pressed
 rect(gx-20,gy-6,40,7,ink);rect(gx-18,gy-5,36,4,lit?'#51f7cd':gold)
 rect(gx+78,gy-6,28,7,ink);rect(gx+80,gy-5,24,4,latched?'#51f7cd':'#ff557d')
 rect(gx+48,gy-69,20,7,ink);rect(gx+50,gy-67,16,3,lit?'#51f7cd':gold)
 star(gx+57,gy-76,2)
 if(h){rect(gx+51,gy-62,14,h,ink);rect(gx+53,gy-62,10,h,'#ae2854')
 for(let j=0;j<h-3;j+=8)rect(gx+53,gy-62+j,10,3,'#ff9362')}
 }
 rect(end-cam,lastTile[1]-80,4,80,ink);rect(end-cam+4,lastTile[1]-76,38,20,'#1c7878');star(end-cam+18,lastTile[1]-66,2)
 stars.forEach(([x,y,got],i)=>{if(!got)star(x-cam,y+2*Math.sin(time*3+i),1)})
 drawDino()
 kid.style.left=Math.round(a.x-cam)/4.8+'%';kid.style.bottom=(270-Math.round(a.y))/2.7+'%'
 const path=fitDir+'Right-'+(a.on<0?'A':(pressed&&a.on===gate||p.x-a.x>32)?['A','Idle','B','Idle'][Math.floor(time*10)%4]:'Idle')+'.png'
 if(kid.getAttribute('src')!==path)kid.src=path
 const countStarsText='★ '+score+' / '+stars.length
 if($('countStars').textContent!==countStarsText)$('countStars').textContent=countStarsText
 const roadTipText=won?'我们一起到啦！':time<thanks?'门开好啦，快过来！':!open&&p.x>plate-144?pressed?'别松开哦，我去踩另一边！':'请站在金色踏板上等我！':time<5?'← → 移动　空格跳跃　带上我一起走吧！':''
 if($('roadTip').textContent!==roadTipText)$('roadTip').textContent=roadTipText
 }
 $('runName').textContent=String(level+1).padStart(2,'0')+' / '+roads.length+'　'+title
 if(finished){
 cam=end-340;p.x=end;a.x=end-30;p.y=a.y=lastTile[1];won=true;draw()
 $('runName').textContent=title;$('countStars').hidden=true
 main.querySelector('.runKeys').remove()
 main.querySelector('.runGlass').insertAdjacentHTML('beforeend','<div class="tvTray">六关都通过啦！'+btn('回小屋','tvExit')+'</div>');return
 }
 function press(code){if(code==='Space'&&!held.has(code))buffer=8;held.add(code)}
 function key(e){if(!['ArrowLeft','ArrowRight','Space'].includes(e.code))return;e.preventDefault();if(e.type==='keyup')held.delete(e.code);else if(!e.repeat)press(e.code)}
 const clear=()=>{held.clear();buffer=0}
 for(const [el,code] of [['goL','ArrowLeft'],['goR','ArrowRight'],['hop','Space']]){
 const b=$(el);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(code)};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>held.delete(code)
 }
 window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',clear)
 stopScene=()=>{cancelAnimationFrame(id);clearTimeout(timer);window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',clear);stopScene=()=>{}}
 function frame(now){
 acc+=document.hidden?0:Math.min(.1,(now-last)/1000);last=now
 while(acc>=1/60&&!won){step();acc-=1/60}
 draw()
 if(won){globalThis.mxSound?.play('win');timer=setTimeout(()=>send('parkourWin',level+1),800);return}
 id=requestAnimationFrame(frame)
 }
 frame(last)
}
let workMail='',tripRequest=null
function mapLesson(){
 if(s.job||workMail)return
 workMail='sending'
 phoneMotion={elapsed:0,walking:!isSeated(resident),initiated:true}
 if(phoneMotion.walking)routeTo(resident,'seat','Sit')
}
function mailDot(){
 const b=main.querySelector('.hud [data-value="contact"]')
 if(b){b.classList.add('newMail');b.setAttribute('aria-label','联系，有新消息')}
}
function proposeTrip(key,text){
 if(key!=='home'&&!Object.hasOwn(towns,key))return
 const home=key==='home',work=!s.job&&!home
 const name=home?'小屋':towns[key]
 workMail='read'
 tripRequest={key,work,ready:false,question:text||(home?'我们回小屋吧？':work?'去'+name+'工作怎么样？':'要不要去'+name+'逛逛？')}
 tab='trip';scene()
}
function tripPanel(b){
 const r=tripRequest
 const feed=(!s.job?story.map.slice(0,4).map(t=>'<p>'+esc(t.split('：').at(-1))+'</p>').join(''):'')+'<p class="mine">'+esc(r.question)+'</p>'
 const answer=r.key==='home'?'好呀，回家！':r.work?'嗯，我觉得'+towns[r.key]+'挺不错的！':'好呀，去'+towns[r.key]+'看看！'
 return '<div class="device"><div class="screen"><header>'+b('×','')+'</header><div id="messages">'+feed+(r.ready?'<p>'+esc(answer)+'</p>':'')+'</div><footer>'+(r.ready?b('出发','depart'):'<small>对方正在输入…</small>')+'</footer></div></div>'
}

// A palette and clothing pass shared by scene sprites. Keep the existing motion frame's skin, hair and held props.
if(typeof document!=='undefined'&&document.addEventListener&&typeof Image!=='undefined'){
 const wardrobeCache=new Map()
 const actorSelector='img#resident,img#child,img#worker,img#viewer,img#recipient,img#carrier,img.person:not(#guide),.kidWallet img,.hud [data-value="profile"] img,.townFace.kid img,.shopFace img'
 function dressFrame(im,variant){
 const w=im.naturalWidth,h=im.naturalHeight
 if(!w||!h||w>h*1.2)return
 const sheet=document.createElement('canvas')
 sheet.width=w;sheet.height=h
 const cx=sheet.getContext('2d',{willReadFrequently:true})
 cx.drawImage(im,0,0)
 const layer=cx.getImageData(0,0,w,h),p=layer.data
 const sitting=im.src.startsWith('data:')||/A1-|HomeFit/.test(im.src)
 const sport=variant===1
 const back=/Back-/.test(im.src)
 const front=/Front-/.test(im.src)
 const legGuides=[]
 if(sport&&!sitting){
 // Follow each frame's shin centre so a stride never binds both trouser legs together.
 for(let y=Math.floor(.72*h);y<.86*h;y++){
 const line=[]
 for(let x=0;x<w;x++){
 const i=(y*w+x)*4,skin=p[i]>180&&p[i+1]>93&&p[i]>p[i+2]+16&&p[i+2]>p[i+1]*.73&&p[i+3]>150
 if(skin)line.push(x)
 }
 if(line.length>w*.052)legGuides.push([y,line])
 }
 }
 const coat=sport?[[124,41,29],[219,78,19],[255,140,23]]:[[16,58,101],[12,142,181],[31,215,223]]
 const skirt=sport?[[56,18,66],[99,34,109],[145,53,134]]:[[57,22,78],[92,37,122],[131,57,155]]
 const trim=sport?[255,202,44]:[255,50,138]
 const white=[255,238,240]
 function put(i,c){p[i]=c[0];p[i+1]=c[1];p[i+2]=c[2]}
 for(let y=Math.floor(.37*h);y<h;y++){
 const v=y/h
 for(let x=0;x<w;x++){
 const i=(y*w+x)*4
 if(p[i+3]<140)continue
 const r=p[i],g=p[i+1],b=p[i+2],u=x/w
 const brown=r>65&&r<222&&r>g*1.39&&r>b*1.25&&g>=35&&g>b*.74
 const cuff=r>155&&b>175&&g>118&&b>=g&&r-g<47
 const skin=r>189&&g>93&&r>b+18&&b>g*.77
 if(brown&&v>.4&&v<.76){
 if(v<(sitting?.555:.545)){
 const strap=front&&Math.abs(u-(.53-(v-.44)*1.45))<.023
 put(i,strap?[70,24,83]:v>.505&&v<.524?white:coat[r>144?2:r>96?1:0])
 }else{
 const accent=sport?(v>.65&&v<.663&&Math.abs(u-.5)>.052):(v>.677&&v<.693)
 put(i,accent?(sport?trim:white):!sport&&u<.427&&!back?trim:skirt[r>144?2:r>96?1:0])
 }
 }else if(!back&&cuff&&v>.484&&v<.65&&(Math.abs(u-.5)>.071||!sitting&&!front)){
 const band=sport?(v>.516&&v<.533||v>.572&&v<.591):(v>.548&&v<.566)
 put(i,band?(sport?white:trim):v>.61?[62,22,69]:coat[g>211?2:g>166?1:0])
 }else if(sport&&!sitting&&v>.69&&v<.86&&(skin||r>124&&r>g*1.21&&r>b*1.04&&b>g*.8&&g>68)){
 put(i,v>.822&&v<.839?trim:skirt[g>185?2:1])
 }else if(sport&&sitting&&skin&&v>.63&&v<.713&&Math.abs(u-.5)<.18){
 put(i,skirt[g>186?2:1])
 }else if(v>.90&&brown)put(i,skirt[1])
 }
 }
 if(sport&&!sitting&&legGuides.length>5){
 const [,row]=legGuides[0],mid=(row[0]+row.at(-1))/2
 
 const edge=[44,15,53],hi=[173,65,155],gold=[255,202,50]
 for(let y=Math.floor(h*.56);y<.87*h;y++){
 const v=y/h
 const line=legGuides.find(g=>g[0]>=y)?.[1]
 const lower=line&&v>.736
 const l=lower?line[0]-h*.017:mid-h*.111
 const r=lower?line.at(-1)+h*.017:mid+h*.111
 const split=lower?(l+r)/2:mid
 for(let x=0;x<w;x++){
 const i=(y*w+x)*4
 if(!p[i+3])continue
 const isPants=skirt.some(col=>col.every((c,j)=>p[i+j]===c))||p[i]===255&&p[i+1]===202&&p[i+2]===44
 if(!isPants)continue
 if((x<l||x>r)&&v<.747){
 if(y>h*.67&&p[i+3]&&(!p[i-1]||!p[i+7]))p[i+3]=0
 else put(i,edge)
 continue
 }
 const side=Math.min(x-l,r-x)
 const gap=Math.abs(x-split)
 if(gap<h*.011&&v>.64)put(i,edge)
 else if(gap<h*.021&&v>.645)put(i,skirt[0])
 else if(v>.688&&v<.711&&gap>h*.04||v>.817&&v<.837)put(i,gold)
 else if(v>.653&&v<.735&&gap>h*.046)put(i,v<.665?edge:hi)
 else if(v>.603)put(i,side<h*.013?skirt[0]:gap>h*.032?skirt[2]:skirt[1])
 }
 }
 }
 cx.putImageData(layer,0,0)
 return sheet.toDataURL()
 }
 function applyWardrobe(im){
 if(!im.matches?.(actorSelector))return
 const variant=s?.look?.[1]
 if(!variant){im.style.removeProperty('content');return}
 const key=variant+'|'+im.getAttribute('src')
 if(!wardrobeCache.has(key)){
 if(wardrobeCache.size>155)wardrobeCache.clear()
 wardrobeCache.set(key,dressFrame(im,variant))
 }
 const skin=wardrobeCache.get(key)
 im.style.content=skin?'url("'+skin+'")':''
 }
 document.addEventListener('load',e=>{if(e.target instanceof Image)applyWardrobe(e.target)},true)
}
