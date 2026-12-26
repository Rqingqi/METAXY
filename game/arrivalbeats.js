// Room choreography. No progression or account writes here.
function arrivalPrelude(done) {
 const kid=$('child'), witch=$('adult'), next=$('forward'), bar=main.querySelector('.hud')
 const seated=D+'Handoff01/HomeFit/', phone=D+'Guide03/Frames/A1-'
 const sit=seated+'SitPose.png', frame=n=>phone+n+'.png'
 const cover=document.createElement('img')
 cover.src=cues.home.chairCover
 cover.style.cssText='position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none'
 kid.after(cover)
 const low=document.createElement('div')
 low.setAttribute('aria-label','手机没电')
 low.style.cssText='position:absolute;left:16.2%;bottom:44%;width:6.8%;height:6.2%;background:#fff1c8;border:.38cqw solid #37142e;box-shadow:0 .34cqw #60233b;pointer-events:none'
 low.innerHTML='<i style="position:absolute;left:8%;top:13%;bottom:13%;width:13%;background:#ef3251"></i><i style="position:absolute;left:100%;top:23%;height:54%;width:19%;background:#37142e"></i>'
 main.append(low)
 for(const el of [low,cover,witch,bar,$('say'),$('teach')])el.hidden=true
 const still=face=>fitDir+face+'-Idle.png'
 const steps=['Idle','A','Idle','B'].map(f=>fitDir+'Left-'+f+'.png')
 for(const src of new Set([sit,still('Front'),still('Back'),...steps,...[4,5,6,7].map(frame)])){
   const img=new Image();img.src=src
 }
 function place(el,src,x,y,h){
   if(el.getAttribute('src')!==src)el.src=src
   el.style.left=x/4.8+'%';el.style.bottom=(270-y)/2.7+'%';el.style.height=h/2.7+'%'
 }
 const seat=src=>place(kid,seatArt(src),94,252,96)
 place(kid,still('Back'),230,234,101)
 place(witch,cues.battery.witch,240,234,110)
 let last=performance.now(),t=0,id,stopped=false,phase=0
 function paint(now){
   if(stopped||!kid.isConnected)return
   if(!document.hidden)t+=Math.min(80,now-last)
   last=now
   if(t<1300)place(kid,still(t<650?'Back':'Left'),230,234,101)
   else if(t<4250){
     const p=(t-1300)/2950
     place(kid,steps[Math.floor((t-1300)/155)%4],230-136*p,234+23*p,101)
   }else if(t<4600)place(kid,still('Front'),94,257,101)
   else {
     cover.hidden=false
     seat(t<5450?sit:t<5740?frame(7):t<6060?frame(6):t<6520?frame(4):frame(5))
     if(t>=6740&&phase===0){
       phase++;low.hidden=false
       low.animate([{opacity:0,transform:'translateY(30%)'},{opacity:1,transform:'none'}],{duration:210})
     }
     if(t>=7540&&phase===1){
       phase++;low.hidden=true;bubble('say','……没电了。',94,156)
     }
     if(t>=8870&&phase===2){
       phase++;witch.hidden=false
       witch.animate([{opacity:0,transform:'translate(-50%,8%)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:540})
     }
     if(t>=9650){
       low.remove();bar.hidden=false
       placeResident(resident,'seat','Sit',6)
       done();return
     }
   }
   id=requestAnimationFrame(paint)
 }
 id=requestAnimationFrame(paint)
 return ()=>{stopped=true;cancelAnimationFrame(id);low.remove()}
}
function bedtimeLights(el){
 if(el.dataset.night)return
 el.dataset.night='1'
 const tint=document.createElement('div')
 tint.style.cssText='position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 30% 55%,#4c254f22,#1c194c88 48%,#120d38ad)'
 el.before(tint)
 tint.animate([{opacity:0},{opacity:1}],{duration:1650,fill:'both'})
 el.hidden=false
 el.animate([{opacity:0},{opacity:1}],{delay:1700,duration:500,fill:'both'})
}
