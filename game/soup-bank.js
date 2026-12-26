const fs=require('node:fs'),path=require('node:path')
const valid=x=>typeof x==='string'&&x.trim()
function load(){
 const file=process.env.METAXY_SOUP_DB||path.join(__dirname,'soup.sqlite')
 const json=process.env.METAXY_SOUP_JSON||path.join(__dirname,'soup.json')
 let rows=[]
 if(fs.existsSync(file)){
  const db=new (require('node:sqlite').DatabaseSync)(file,{readOnly:true})
  try{rows=db.prepare('SELECT id,title,prompt,solution,hints,answers FROM soup WHERE enabled=1').all()}
  finally{db.close()}
 }else if(fs.existsSync(json))rows=JSON.parse(fs.readFileSync(json,'utf8').replace(/^\uFEFF/,''))
 else if(!process.env.METAXY_SOUP_DB&&!process.env.METAXY_SOUP_JSON)rows=require('./soup-session').bundled()
 const parse=(v,d)=>typeof v==='string'?JSON.parse(v):v??d
 const ids=new Set()
 return rows.filter(r=>r.enabled!==0&&r.enabled!==false).map(r=>{
  const id=String(r.id??''),hints=parse(r.hints,[]),answers=parse(r.answers,{})
  if(![id,r.title,r.prompt,r.solution].every(valid)||ids.has(id)||!Array.isArray(hints)||!hints.every(valid)||
   !answers||typeof answers!=='object'||Array.isArray(answers)||Object.entries(answers).some(([k,v])=>!valid(k)||!['是','否','无关','答对了'].includes(v)))throw Error('Invalid soup row '+id)
  ids.add(id)
  return {id,title:r.title,prompt:r.prompt,solution:r.solution,hints,answers}
 })
}
function start(s,role='主持人'){
 let rows
 try{rows=load()}catch(e){console.warn('Soup bank:',e.message);s.soup={error:true};return}
 if(!rows.length){s.soup={empty:true};return}
 const pool=rows.length>1?rows.filter(r=>r.id!==s.soup?.id):rows
 s.soup={...pool[Math.floor(Math.random()*pool.length)],role,history:[],hint:0,revealed:false}
 if(role==='玩家')s.soup.first=require('./soup-session').question(s.soup)
}
function view(q){
 if(q?.choose)return {choose:true,history:[]}
 if(!q||q.empty)return {empty:true}
 if(q.error)return {error:true}
 const {id,title,prompt,history,hint,revealed}=q
 return {id,title,prompt,role:q.role,first:q.first,suggestions:q.role==='主持人'&&!q.revealed?Object.keys(q.answers).filter(k=>q.answers[k]!=='答对了').slice(0,2):[],history,hint,hasHint:q.role!=='玩家'&&hint<q.hints.length,revealed,...(revealed||q.role==='玩家'?{solution:q.solution}:{})}
}
const clean=t=>t.normalize('NFKC').replace(/[\s，。？！、?!,.]/gu,'').toLowerCase()
function turn(s,a,x,actor){
 if(s.tvStage!=='soup'||s.outing||!s.tvConnected)throw Error('No soup session')
 if(a==='soupRole'&&s.soup?.choose){
  const role=String(x).trim().replace(/^(?:我想|我要|我来|我)?(?:当|做)?/,'').replace(/[！。!]+$/,'')
  if(!['玩家','主持人'].includes(role))throw Error('Choose role')
  return start(s,role==='玩家'?'主持人':'玩家')
 }
 if(a==='soupNext'){
  if(!s.soup?.revealed&&!s.soup?.empty&&!s.soup?.error)throw Error('Round unfinished')
  s.soup={choose:true};return
 }
 const q=s.soup
 if(!q?.id||q.revealed)throw Error('No active puzzle')
 if(a==='soupReveal'){require('./soup-session').remember(s);q.revealed=true;return}
 if(a==='soupHint'){
  if(q.hint>=q.hints.length)throw Error('No hint')
  q.history.push({reply:q.hints[q.hint++]})
 }else{
  if(!valid(x)||x.length>160||!clean(x)||require('./moderation').hit(x))throw Error('Invalid question')
  if(q.role==='玩家'){
   const question=actor?.soupReply||require('./soup-session').question({history:[...q.history,{}]})
   q.history.push({question:x,reply:question});q.history=q.history.slice(-50);return
  }
  const reply=actor?.soupReply||Object.entries(q.answers).find(([key])=>clean(key)===clean(x))?.[1]||'换个问法试试？'
  q.history.push({question:x,reply})
  if(reply==='答对了'){
   q.revealed=true
   require('./soup-session').remember(s)
  }
 }
 q.history=q.history.slice(-50)
}
module.exports={start,turn,load,view}
