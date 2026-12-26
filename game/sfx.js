// Short, non-musical one-shots. Each layer: start ms, duration ms, Hz from/to,
// amplitude, texture (soft pulse / filtered noise / sine), decay.
const mxSound=(()=>{
 const cues={
  motor:[[0,440,128,186,.14,'pulse',.7],[95,380,380,570,.12,'air'],[215,305,187,117,.14,'pulse',.8]],
  park:[[0,185,206,92,.23,'pulse'],[45,205,2300,320,.29,'air'],[158,67,380,156,.17]],
  toot:[[0,110,525,505,.18,'pulse',.6],[0,110,662,640,.12],[131,144,529,508,.18,'pulse',.75],[131,144,668,638,.12]],
  box:[[0,133,149,66,.44],[0,72,740,270,.34,'air'],[14,105,244,162,.17,'pulse'],[94,80,163,98,.14]],
  unwrap:[[0,145,900,4200,.38,'air',.8],[58,93,3500,590,.26,'air'],[127,148,1200,4700,.42,'air',1.1],[206,84,410,185,.24,'pulse'],[238,115,2700,550,.36,'air']],
  reveal:[[0,210,375,1140,.28,'pulse',1.1],[35,215,860,3600,.17,'air'],[152,357,1340,1344,.25],[173,373,2010,2004,.13]],
  glint:[[0,284,1703,1695,.17],[58,290,2550,2540,.1],[125,271,2160,2166,.12]],
  book:[[0,115,620,3250,.39,'air',.9],[78,100,2840,610,.39,'air'],[133,133,205,101,.37],[136,60,510,275,.17,'pulse']],
  candy:[[0,49,4350,1100,.44,'air'],[35,71,2300,5800,.4,'air'],[69,94,780,1480,.28],[128,138,1030,1840,.23]],
  coffee:[[0,195,1300,480,.25,'air'],[12,115,240,470,.23],[87,115,345,575,.2],[143,91,260,113,.3],[148,260,1430,1415,.19],[149,155,3240,3215,.08]],
  milk:[[0,130,207,383,.26],[78,127,305,210,.25],[145,102,179,90,.31]],
  cookie:[[0,45,2400,850,.41,'air'],[37,69,1220,3300,.34,'air'],[85,62,540,295,.21,'pulse'],[95,91,1470,410,.24,'air']],
  tissue:[[0,188,710,3100,.32,'air',.85],[125,144,2220,590,.3,'air']],

  tap:[[0,39,820,430,.28,'pulse'],[4,23,2200,800,.12,'air']],
  select:[[0,55,510,830,.31,'pulse']],
  jump:[[0,150,290,940,.32,'pulse',1.1],[0,60,1600,430,.13,'air']],
  land:[[0,82,195,78,.46],[1,54,1500,310,.28,'air']],
  star:[[0,140,1160,1410,.32],[12,186,2310,2420,.13]],
  plate:[[0,74,330,144,.38,'pulse'],[18,51,1800,600,.23,'air']],
  gate:[[0,175,410,1560,.23,'air',1],[36,172,520,860,.24,'pulse']],
  fall:[[0,304,520,96,.31,'pulse',1.1],[24,214,1800,200,.14,'air']],
  win:[[0,124,425,980,.28,'pulse'],[75,372,1090,1100,.31],[76,290,1645,1650,.17],[88,226,2200,2195,.09]],
  swap:[[0,88,680,1330,.19,'air'],[14,50,430,315,.21]],
  pop:[[0,72,450,940,.38],[44,90,680,1250,.29],[90,82,560,1030,.24]],
  trace:[[0,37,680,620,.21,'pulse'],[0,26,3300,1100,.12,'air']],
  link:[[0,65,390,700,.28,'pulse'],[34,148,960,985,.23]],
  flip:[[0,62,900,3800,.33,'air',1.1],[32,44,320,165,.29,'pulse']],
  match:[[0,140,850,864,.29],[23,172,1280,1290,.22]],
  pour:[[0,105,1900,700,.18,'air'],[8,83,350,625,.33],[47,70,520,950,.24]],
  serve:[[0,78,270,140,.31],[0,60,1400,390,.17,'air'],[27,245,1234,1230,.26],[27,156,2710,2700,.08]],
  miss:[[0,110,310,198,.27,'pulse'],[70,116,203,138,.18,'pulse']]
 }
 const rate=24000
 function render(name){
  const layers=cues[name],out=new Float32Array(Math.max(...layers.map(([start,len])=>(start+len)*24)))
  let seed=1234
  for(const [start,len,from,to,gain,kind,decay=2.6] of layers){
   let phase=0,noise=0
   for(let i=0;i<len*24;i++){
    const x=i/(len*24),hz=from*Math.pow(to/from,x)
    phase+=2*Math.PI*hz/rate
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    noise+=(seed/2147483648-1-noise)*(1-Math.exp(-2*Math.PI*hz/rate))
    const wave=kind==='air'?noise:kind==='pulse'?Math.tanh(1.7*Math.sin(phase)):Math.sin(phase)
    out[start*24+i]+=wave*gain*Math.min(1,i/45)*Math.pow(1-x,decay)
   }
  }
  return out
 }
 let ctx,bus
 const buffers=new Map(),last=new Map()
 function sync(){
  if(bus)bus.gain.setTargetAtTime(document.hidden?0:channelVolume('effects'),ctx.currentTime,.006)
 }
 function unlock(){
  try{
   if(!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    ctx=new Audio()
    bus=ctx.createGain()
    bus.gain.value=channelVolume('effects')
    bus.connect(ctx.destination)
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
  }catch{ /* Silent fallback in restricted WebViews. */ }
 }
 function play(name,delay=0){
  if(!bus||!cues[name]||document.hidden||!channelVolume('effects'))return
  const now=ctx.currentTime
  if(now-(last.get(name)??-1)<.032)return
  last.set(name,now)
  try{
   if(!buffers.has(name)){
    const samples=render(name),buf=ctx.createBuffer(1,samples.length,rate)
    buf.getChannelData(0).set(samples)
    buffers.set(name,buf)
   }
   const src=ctx.createBufferSource()
   src.buffer=buffers.get(name)
   src.connect(bus)
   src.start(now+delay)
  }catch{}
 }
 function goods(p){
  const name={books:'book',cafe:'coffee',Candy:'candy',Milk:'milk',Cookie:'cookie',Tissue:'tissue'}[p.product||p.shop]
  play(name||'select')
 }
 // Advance with the animation clock so hiding the tab also pauses the cues.
 function timeline(events){
  let i=0
  return time=>{
   while(i<events.length&&events[i][0]<=time)play(events[i++][1])
  }
 }
 function result(action,before,after){
  if(!before||!after)return
  const won=after.page==='result'&&before.page!=='result'
  if(action==='swap')play(won||after.score>before.score?'pop':'miss')
  if(action==='line')play('link')
  if(action==='serve')play('serve')
  if(action==='flip'){
   if(won||after.done?.length>before.done?.length)play('match')
   else if(after.open?.length===2)play('miss',.07)
  }
  if(won)play('win',.19)
 }
 if(typeof document!=='undefined'&&document.addEventListener){
  for(const event of ['pointerdown','touchend','keydown'])document.addEventListener(event,unlock,{capture:true,passive:true})
  document.addEventListener('visibilitychange',sync)
  document.addEventListener('change',e=>{
   if(['master','effects'].includes(e.target.dataset?.volume))play('tap')
  })
  document.addEventListener('click',e=>{
   const b=e.target.closest?.('button,[role="button"],[data-action]')
   if(!b||b.disabled||b.closest('.runKeys'))return
   unlock()
   const {action,value}=b.dataset
   if(value?.startsWith('cell')||action==='serve'||value==='muted')return
   play(action==='ingredient'?'pour':action==='flip'?'flip':'tap')
  },true)
 }
 return {play,sync,result,goods,timeline,render,rate,names:Object.keys(cues)}
})()
if(typeof window!=='undefined')window.mxSound=mxSound
if(typeof module!=='undefined'&&module.exports)module.exports=mxSound
