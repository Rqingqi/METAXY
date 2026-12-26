// Pixel scenery uses the same 480 × 270 coordinates as the rest of the room.
const pixelArt=(w,h,paths)=>'<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">'+paths+'</svg>'
const stampArt=(art,x,y,w,h,id='')=>'<div class="parcelArt" id="'+id+'" style="'+box(x,y,w,h)+'">'+art+'</div>'
const wardrobeArt=pixelArt(44,82,`
<path fill="#381329" d="M2 6H7V4H15V2H18V0H26V2H29V4H37V6H42V8H44V13H42V81H35V78H9V81H2V13H0V8H2Z"/>
<path fill="#a14e32" d="M3 8H9V6H16V4H28V6H35V8H42V11H3ZM4 14H40V76H4Z"/>
<path fill="#ea9950" d="M3 8H15V7H29V8H41V9H3ZM4 14H6V74H4ZM38 14H39V74H38ZM4 74H40V75H4Z"/>
<path fill="#52182b" d="M7 14H37V62H7ZM7 63H37V73H7Z"/>
<path fill="#803328" d="M8 15H21V61H8ZM23 15H36V61H23ZM8 64H36V71H8Z"/>
<path fill="#bd6037" d="M10 17H19V58H10ZM25 17H34V58H25ZM9 65H35V70H9Z"/>
<path fill="#873529" d="M11 21H18V57H11ZM26 21H33V57H26Z"/>
<path fill="#aa5031" d="M12 24H16V56H12ZM27 24H31V56H27Z"/>
<path fill="#47152b" d="M16 37H28V43H16ZM17 66H27V70H17Z"/>
<path fill="#ffc136" d="M22 2L24 5L28 6L25 9L26 12L22 10L18 12L19 9L16 6L20 5ZM17 38H20V41H17ZM24 38H27V41H24ZM18 66H26V68H18Z"/>
<path fill="#fff2a6" d="M21 5H23V9H21ZM18 38H20V39H18ZM24 38H26V39H24Z"/>`)
const objectSlots={
 cafe:[288,110,16,20],Milk:[304,112,13,18],
 Cookie:[289,140,13,12],Candy:[304,142,13,10],Tissue:[146,142,15,15]
}
const homeBookSlot=id=>[218+14*(Number(id)%4),107,13,16]
const snackRack=pixelArt(35,40,`
<path fill="#361329" d="M0 0H35V6H34V40H29V35H6V40H1V6H0Z"/>
<path fill="#733029" d="M3 5H32V29H3Z"/>
<path fill="#b95835" d="M2 2H33V5H2ZM3 24H32V28H3ZM3 30H32V34H3Z"/>
<path fill="#f3a359" d="M2 1H33V3H2ZM3 23H32V25H3ZM3 5H5V22H3ZM30 5H32V22H30Z"/>
<path fill="#ffdc71" d="M16 30H19V32H16Z"/>`)
function thingsAtHome(){
 const stored=[]
 for(const id of Object.keys(s.library||{}).filter(id=>s.library[id]>0).slice(-4))
  stored.push(['book-'+id,bookCover(id),homeBookSlot(id)])
 if(s.belongings?.cafe)stored.push(['cafe',paperBag])
 for(const k of Object.keys(marketGoods))if(s.belongings?.goods?.[k])stored.push([k,marketArt(k)])
 return stored
}
function furnishings(omit){
 const stuff=thingsAtHome()
 const rack=stuff.some(([k])=>['Milk','Cookie','Candy','cafe'].includes(k))?stampArt(snackRack,285,129,35,40):''
 return stampArt(wardrobeArt,165,95,36,67)+rack+stuff.filter(([k])=>k!==omit).map(([k,art,slot])=>stampArt(art,...(slot||objectSlots[k]))).join('')
}
function openCloset(){
 const dlg=document.createElement('dialog')
 dlg.className='bookView closetView'
 const owned=s.owned||[s.look[1]]
 dlg.innerHTML='<button class="closeBook" aria-label="关闭">×</button><strong>衣柜</strong><div class="wardrobeList">'+outfits.map((name,i)=>'<button data-dress="'+i+'" aria-pressed="'+(s.look[1]===i)+'" '+(!owned.includes(i)||s.look[1]===i?'disabled':'')+'><img src="'+D+'BirthA/OutfitIcon'+i+'.png" alt=""><b>'+name+'</b><small>'+(s.look[1]===i?'穿着中':owned.includes(i)?'换上':'未拥有')+'</small></button>').join('')+'</div>'
 main.append(dlg);dlg.onclose=()=>dlg.remove()
 dlg.querySelector('.closeBook').onclick=()=>dlg.close()
 dlg.querySelectorAll('[data-dress]').forEach(b=>b.onclick=()=>{if(!b.disabled){dlg.close();send('wear',+b.dataset.dress)}})
 dlg.showModal()
}
function playBeat(seconds,draw,finish){
 let id,last=performance.now(),t=0
 function paint(now){
 if(!document.hidden)t+=Math.min(.08,(now-last)/1000)
 last=now
 draw(t)
 if(t>=seconds){finish();return}
 id=requestAnimationFrame(paint)
 }
 stopScene=()=>{cancelAnimationFrame(id);stopScene=()=>{}}
 paint(last)
}
const ramp=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)))
const ease=x=>x*x*(3-2*x)
function setXY(el,x,y){
 el.style.left=x/4.8+'%';el.style.top=y/2.7+'%'
}
function stroll(el,face,x,y,t,walk){
 const frame=walk?['Idle','A','Idle','B'][Math.floor(t*6.8)%4]:'Idle'
 const src=fitDir+face+'-'+frame+'.png'
 if(el.getAttribute('src')!==src)el.src=src
 el.style.left=x/4.8+'%';el.style.bottom=(270-y)/2.7+'%'
}
function putThingsAway(p){
 const key=p.product||p.shop,slot=key==='books'?homeBookSlot(p.book):objectSlots[key]
 const art=key==='books'?bookCover(p.book):key==='cafe'?paperBag:marketArt(key)
 if(!slot){tab='';return scene()}
 const [dx,dy,w,h]=slot
 const endX=dx<220?202:dx>300?294:222, endY=dx>300?213:194
 main.className='opening world house';main.style.backgroundImage='none'
 main.innerHTML=roomArt(key==='books'?'book-'+p.book:key)+foot(fitDir+'Front-Idle.png',[230,254,101],'carrier')+stampArt(art,235,190,w,h,'carried')
 const actor=$('carrier'),item=$('carried'),duration=Math.hypot(endX-230,endY-254)/62+.55
 let placed=false
 playBeat(duration+1.8,t=>{
 if(!placed&&t>=duration+.96){placed=true;globalThis.mxSound?.goods(p)}
 const q=ramp(t,.32,duration),r=ease(ramp(t,duration+.25,duration+1))
 const x=230+(endX-230)*q,y=254+(endY-254)*q
 stroll(actor,q===1?'Back':endX<230?'Left':'Right',x,y,t,q>0&&q<1)
 const hand=x+(endX<200?-29:19)
 setXY(item,hand+(dx-hand)*r,(y-48)*(1-r)+dy*r-20*Math.sin(Math.PI*r))
 item.style.transform='scale('+(1.35-.35*r)+')'
 },()=>{
 resident=newResident();Object.assign(resident,{x:endX,y:endY,direction:'Back'})
 tab='';scene()
 })
}
const truckArt=pixelArt(104,58,`
<ellipse cx="53" cy="52" rx="49" ry="5" fill="#72253d" opacity=".45"/>
<path fill="#31152c" d="M1 1H66V12H88V15H91L99 31H103V49H1Z"/>
<path fill="#fff2cc" d="M3 5H64V40H3ZM66 15H87L96 32H100V43H66Z"/>
<path fill="#e64a53" d="M3 3H64V8H3ZM3 36H64V45H3ZM66 33H101V45H66Z"/>
<path fill="#9f2747" d="M3 43H100V47H3ZM66 15H87V18H66Z"/>
<path fill="#5c2036" d="M6 10H61V34H6ZM69 19H87L94 32H69Z"/>
<path fill="#148789" d="M8 12H59V32H8ZM71 21H86L91 30H71Z"/>
<path fill="#84e0cc" d="M74 21H81L74 30H71V25ZM83 21H85L78 30H76Z"/>
<path fill="#ffc04c" d="M13 21H23V23H13ZM16 17H25V19H16ZM16 25H25V27H16ZM43 21H53V23H43ZM41 17H50V19H41ZM41 25H50V27H41ZM33 13L36 19L43 20L38 24L39 31L33 27L27 31L28 24L23 20L30 19ZM96 35H101V40H96ZM70 35H76V37H70Z"/>
<path fill="#fff7bc" d="M31 19H35V23H31ZM97 35H101V37H97Z"/>
`+[20,81].map(x=>'<circle cx="'+x+'" cy="48" r="10" fill="#28162f"/><circle cx="'+x+'" cy="48" r="6" fill="#804058"/><circle cx="'+x+'" cy="48" r="4" fill="#ffd26c"/><circle cx="'+x+'" cy="48" r="2" fill="#913747"/>').join(''))
const parcelBody=pixelArt(40,32,'<path fill="#41172d" d="M1 5H39V31H1Z"/><path fill="#bb5d2e" d="M3 7H37V29H3Z"/><path fill="#e79a4b" d="M4 10H34V26H4Z"/><path fill="#ffda6a" d="M5 12H34V14H5Z"/><path fill="#a82045" d="M16 9H24V29H16Z"/><path fill="#ff5770" d="M18 10H21V27H18Z"/><path fill="#fff0bd" d="M26 16H33V21H26Z"/>')
const parcelLid=pixelArt(40,16,'<path fill="#391329" d="M0 6H11V1H17L20 4L23 1H29V6H40V16H0Z"/><path fill="#ffca6c" d="M2 8H38V14H2Z"/><path fill="#d82f51" d="M13 3H16L20 6L24 3H27V6H24V14H16V6H13Z"/><path fill="#ff8891" d="M17 7H21V13H17Z"/>')
function doorstep(){
 return layer('Pixel-Scenes01/Scarlet02/Porch25.png')+'<div class="pinkEntry"><div id="doorPanel"></div></div>'
}
function deliveryScene(name){
 const all=[name,...s.parcelQueue||[]]
 const gifts=[...new Set(all)].map(label=>{
 const idx=outfits.indexOf(label)
 const source=idx<0?cues.home.gifts.find(g=>g.name===label):{src:D+'BirthA/OutfitIcon'+idx+'.png',rect:[169,107,28,35]}
 return {...source,label,idx,count:all.filter(n=>n===label).length}
 })
 const contents=gifts.map(({src,label,count},i)=>stampArt('<img src="'+src+'" alt="'+esc(label)+'">'+(count>1?'<b class="parcelCount">×'+count+'</b>':''),0,0,47,47,'unwrapped'+i)).join('')
 main.className='opening world delivery'
 main.style.backgroundImage='none'
 const boxParts=()=>stampArt(parcelBody,0,0,44,35,'packageBody')+stampArt(parcelLid,0,0,44,18,'packageLid')
 main.innerHTML=doorstep()+stampArt(truckArt,-200,115,164,92,'truck')+foot(fitDir+'Front-Idle.png',[332,166,94],'recipient')+boxParts()+'<div class="parcelFade"></div>'
 let indoor=false
 const dark=()=>main.querySelector('.parcelFade')
 function parcel(x,y,lift=0,held=0){
 y+=held*2.3*Math.sin(performance.now()/370)
 setXY($('packageBody'),x,y)
 setXY($('packageLid'),x-lift*44,y-9-lift*33)
 $('packageLid').style.transform='rotate('+(-lift*42)+'deg)'
 $('packageLid').style.opacity=1-lift
 }
 const soundAt=globalThis.mxSound?.timeline([
  [.55,'motor'],[1.04,'motor'],[1.58,'park'],[1.87,'toot'],
  [2.25+3.13,'box'],[2.25+5.32,'motor'],[2.25+5.84,'motor'],
  [2.25+9.5,'box'],[2.25+9.98,'unwrap'],[2.25+10.38,'reveal'],[2.25+11.55,'glint']
 ])
 let knocks=0
 playBeat(17.65+(gifts.length-1)*.09,clock=>{
 const t=Math.max(0,clock-2.25)
 soundAt?.(clock)
 const due=[2.35,2.59,2.94]
 while(knocks<due.length&&clock>=due[knocks])knockWood(knocks++)
 if(t<7.4){
 const drive=ease(ramp(clock,.1,2.12)),away=ease(ramp(t,5,7.2))
 setXY($('truck'),-187+drive*213-225*away,132+((drive>0&&drive<1)||away>0?Math.round(Math.sin(30*t)):0))
 const open=ease(ramp(t,1.8,2.45))-ease(ramp(t,6.7,7.35))
 $('doorPanel').style.transform='scaleX('+(1-open*.97)+')'
 const out=ramp(t,2.45,4.15),back=ramp(t,5.05,6.94),x=318-62*(out-back),y=177+49*(out-back)
 const kid=$('recipient')
 kid.style.opacity=Math.min(ramp(t,2.3,2.65),1-ramp(t,6.6,7))
 stroll(kid,t<2.94?'Front':t<5.05?'Left':'Right',x,y,t,(out>0&&out<1)||(back>0&&back<1))
 const drop=ease(ramp(t,2.36,3.15)),take=ease(ramp(t,4.16,4.85))
 $('packageBody').style.visibility=$('packageLid').style.visibility=t<2.35||t>6.96?'hidden':'visible'
 parcel((1-take)*(126+72*drop)+take*(x-67+92*ease(ramp(t,4.8,5.3))), (1-take)*(155+33*drop-16*Math.sin(drop*Math.PI))+take*(y-54),0,take*Number(kid.style.opacity))
 $('packageBody').style.opacity=$('packageLid').style.opacity=1-ramp(t,6.6,7)
 dark().style.opacity=ramp(t,6.95,7.4)
 return
 }
 if(!indoor){
 indoor=true
 main.innerHTML=roomArt()+foot(fitDir+'Front-Idle.png',[231,264,101],'recipient')+boxParts()+contents+'<div class="parcelFade"></div>'
 }
 dark().style.opacity=1-ramp(t,7.4,7.87)
 const enter=ramp(t,7.65,8.87),y=266-enter*43
 stroll($('recipient'),enter<1?'Back':'Front',231,y,t,enter>0&&enter<1)
 const set=ease(ramp(t,8.77,9.52)),lift=ease(ramp(t,9.97,10.68)),rise=ease(ramp(t,10.34,11.64))
 parcel(263-54*set,y-54+34*set,lift,1-set)
 gifts.forEach(({rect,idx},i)=>{
 const art=$('unwrapped'+i),cols=Math.min(4,gifts.length),n=Math.min(cols,gifts.length-4*Math.floor(i/4))
 const land=ease(ramp(t,13.1+i*.09,14.9+i*.09)),[gx,gy,gw,gh]=rect
 const px=207+(i%4-(n-1)/2)*58,py=(gifts.length>4?17:51)+Math.floor(i/4)*52
 setXY(art,207+(px-207)*rise+(gx-px)*land,180+(py-180)*rise+(gy-py)*land-17*Math.sin(land*Math.PI))
 art.style.width=(47+(gw-47)*land)/4.8+'%'
 art.style.height=(47+(gh-47)*land)/2.7+'%'
 art.style.opacity=Math.min(1,rise*5)*(idx<0?1:1-ramp(land,.84,1))
 art.style.transform='scale('+(0.4+.6*rise)+') translateY('+Math.sin(t*4)*2*(1-land)+'px)'
 if(art.lastElementChild?.tagName==='B')art.lastElementChild.hidden=land>.15
 })
 if(t>11.55&&t<13.4&&!$('parcelSpark')){
 main.insertAdjacentHTML('beforeend','<div id="parcelSpark" class="parcelSpark">✦　　✧　　　✦</div>')
 }
 if(t>=13.4){$('parcelSpark')?.remove();$('packageBody').style.opacity=1-ramp(t,13.4,14)}
 },()=>{tab=firstShop?'mapGuide':'';resident=newResident();resident.x=231;resident.y=223;send('received')})
}

let doorAudio
function enableDoorSound(){
 if(typeof AudioContext==='undefined')return
 doorAudio??=new AudioContext()
 if(doorAudio.state==='suspended')doorAudio.resume().catch(()=>{})
}
if(typeof window!=='undefined'){
 window.addEventListener('pointerdown',enableDoorSound,{capture:true})
 window.addEventListener('keydown',enableDoorSound,{capture:true})
}
function knockWood(index){
 if(!channelVolume('effects'))return
 enableDoorSound()
 const ctx=doorAudio
 if(!ctx||ctx.state!=='running')return
 const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.3),ctx.sampleRate)
 const samples=buffer.getChannelData(0)
 let prev=0
 for(let i=0;i<samples.length;i++){
 const t=i/ctx.sampleRate,f=t*Math.PI*2*[1,.957,1.03][index]
 prev=.74*prev+.26*(2*Math.random()-1)
 samples[i]=Math.min(1,t*1800)*(.48*Math.sin(154*f)*Math.exp(-27*t)+.28*Math.sin(361*f)*Math.exp(-42*t)+.14*Math.sin(689*f)*Math.exp(-51*t)+prev*1.18*Math.exp(-115*t))
 }
 const src=ctx.createBufferSource(),gain=ctx.createGain()
 gain.gain.value=channelVolume('effects')*[.86,.68,.8][index]
 src.buffer=buffer;src.connect(gain);gain.connect(ctx.destination);src.start()
}
