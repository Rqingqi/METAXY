const fs=require('node:fs')
const path=require('node:path')
function openStore(dir){
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const rounds=new Map()
 const filename=path.join(dir,'metaxy.sqlite')
 const Database=require('node:sqlite').DatabaseSync
 const db=new Database(filename)
 db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;')
 if(db.prepare('PRAGMA user_version').get().user_version>2){
  db.close()
  throw Error('Database version is newer than this server')
 }
 db.exec(`BEGIN IMMEDIATE;
 CREATE TABLE IF NOT EXISTS players(
  id TEXT PRIMARY KEY,username TEXT NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,
  version INTEGER NOT NULL,save TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS operations(owner TEXT,created INTEGER,kind TEXT,status TEXT,tokens INTEGER);
 CREATE INDEX IF NOT EXISTS operations_owner ON operations(owner,created);
 CREATE TABLE IF NOT EXISTS conversations(
  owner TEXT PRIMARY KEY REFERENCES players(id),data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS ledger(
  owner TEXT REFERENCES players(id),version INTEGER,action TEXT NOT NULL,
  coins_delta INTEGER NOT NULL,tokens_delta INTEGER NOT NULL,created INTEGER NOT NULL,
  PRIMARY KEY(owner,version));
 CREATE TABLE IF NOT EXISTS purchases(
  owner TEXT NOT NULL REFERENCES players(id),version INTEGER NOT NULL,day INTEGER NOT NULL,
  kind TEXT NOT NULL,item TEXT NOT NULL,price INTEGER NOT NULL,currency TEXT NOT NULL,
  created INTEGER NOT NULL,received INTEGER,PRIMARY KEY(owner,version));
 CREATE TABLE IF NOT EXISTS day_changes(
  owner TEXT REFERENCES players(id),day INTEGER,version INTEGER,action TEXT,created INTEGER,changes TEXT,
  PRIMARY KEY(owner,version));
 CREATE TABLE IF NOT EXISTS daily_archive(
  owner TEXT REFERENCES players(id),day INTEGER,summary TEXT NOT NULL,detail BLOB NOT NULL,
  PRIMARY KEY(owner,day));
 CREATE TABLE IF NOT EXISTS pending_messages(
  owner TEXT PRIMARY KEY REFERENCES players(id),ticket TEXT NOT NULL,text TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS saves(
  owner TEXT PRIMARY KEY REFERENCES players(id),version INTEGER NOT NULL,save TEXT NOT NULL,updated INTEGER NOT NULL);
 `)
 try{
  if(db.prepare('PRAGMA user_version').get().user_version<2){
   db.exec(`INSERT INTO saves SELECT id,version,save,updated FROM players;
    ALTER TABLE players DROP COLUMN version;
    ALTER TABLE players DROP COLUMN save;
    ALTER TABLE players DROP COLUMN updated;
    PRAGMA user_version=2;`)
  }
  db.exec('COMMIT')
 }catch(error){db.exec('ROLLBACK');db.close();throw error}
 function transaction(fn){
  db.exec('BEGIN IMMEDIATE')
  try{const value=fn();db.exec('COMMIT');return value}
  catch(error){db.exec('ROLLBACK');throw error}
 }
 function idFor(user){
  if(typeof user!=='string'||!/^[a-zA-Z0-9_]{3,24}$/.test(user))throw Error('Invalid account')
  return user.toLowerCase()
 }
 const legacy=id=>path.join(dir,'user-'+id+'.json')
 const select=db.prepare('SELECT username AS user,salt,hash,version,save FROM players JOIN saves ON saves.owner=players.id WHERE id=?')
 const chat=db.prepare('SELECT data FROM conversations WHERE owner=?')
 const writeChat=db.prepare('INSERT INTO conversations VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data')
 const add=db.prepare('INSERT INTO players(id,username,salt,hash) VALUES(?,?,?,?)')
 const addSave=db.prepare('INSERT INTO saves VALUES(?,?,?,?)')
 const update=db.prepare('UPDATE saves SET version=?,save=?,updated=? WHERE owner=? AND version=?')
 const audit=db.prepare('INSERT INTO ledger VALUES(?,?,?,?,?,?)')
 function encode(state,user){
  const {conversation,soup,...save}=state
  if(!Number.isSafeInteger(save.v)||save.v<0||typeof save.page!=='string'||!Number.isFinite(save.coins)||!Number.isSafeInteger(save.tokens))throw Error('Invalid save')
  if(conversation&&(conversation.user!==user||!Array.isArray(conversation.turns)||conversation.turns.some(t=>t.user!==user||t.sessionId!==conversation.id)))throw Error('Invalid conversation owner')
  return JSON.stringify(save)
 }
 function read(user){
  const id=idFor(user),row=select.get(id)
  if(!row){
   if(!fs.existsSync(legacy(id)))return null
   const old=JSON.parse(fs.readFileSync(legacy(id),'utf8').replace(/^\uFEFF/,''))
   if(idFor(old.user)!==id)throw Error('Invalid legacy account')
   require('./moderation').cleanState(old.state)
   encode(old.state,old.user)
   return {...old,legacy:true}
  }
  const state=JSON.parse(row.save)
  if(state.tvStage==='soup'){
   const round=rounds.get(id)
   if(round?.version===state.v)state.soup=structuredClone(round.data)
   else state.tvStage='idle'
  }
  if(state.v!==row.version)throw Error('Save version mismatch')
  const log=chat.get(id)
  if(log)state.conversation=JSON.parse(log.data)
  require('./moderation').cleanState(state)
  return {user:row.user,salt:row.salt,hash:row.hash,state}
 }
 function create(record,importLegacy=false){
  const {user,salt,hash,state}=record,id=idFor(user)
  return transaction(()=>{
   if(select.get(id)||(!importLegacy&&fs.existsSync(legacy(id))))return false
   add.run(id,user,salt,hash)
   addSave.run(id,state.v,encode(state,user),Date.now())
   if(state.conversation)writeChat.run(id,JSON.stringify(state.conversation))
   return true
  })
 }
 const draft=db.prepare('SELECT ticket,text,created FROM pending_messages WHERE owner=?')
 function beginMessage(user,version,text){
  const id=idFor(user)
  if(require('./moderation').unsafe(text)||typeof text!=='string'||!text.trim()||text.length>160)throw Error('Invalid message')
  return transaction(()=>{
   if(select.get(id)?.version!==version)throw Error('Stale message')
   const ticket=require('node:crypto').randomUUID()
   db.prepare('INSERT OR REPLACE INTO pending_messages VALUES(?,?,?,?)').run(id,ticket,text,Date.now())
   return ticket
  })
 }
 function pending(user){
  const row=draft.get(idFor(user))
  if(row&&!require('./moderation').unsafe(row.text))return {text:row.text,created:row.created}
 }
 function save(user,state,expected,action,ticket){
  const id=idFor(user)
  if(state.v!==expected+1)return false
  const saved=transaction(()=>{
   const row=select.get(id)
   if(!row||row.version!==expected||row.user!==user)return false
   const before=JSON.parse(row.save)
   if(ticket&&draft.get(id)?.ticket!==ticket)return false
   const fields=['page','job','levels','run','energy','mood','health','coins','tokens','power','usage','parcel','parcelQueue','dispatching','tvStage','outing','friends','gifts','owned','look','purchase','library','belongings','reading','relationships']
   const changes={}
   for(const key of fields)if(JSON.stringify(before[key])!==JSON.stringify(state[key]))changes[key]=state[key]??null
   db.prepare('INSERT INTO day_changes VALUES(?,?,?,?,?,?)').run(id,before.day,state.v,action,Date.now(),JSON.stringify(changes))
   if(state.day!==before.day){
    if(state.day!==before.day+1||!['sleep','rest'].includes(action))throw Error('Invalid day boundary')
    const changes=db.prepare('SELECT version,action,created,changes FROM day_changes WHERE owner=? AND day=? ORDER BY version').all(id,before.day)
    const archive=require('./daily').closeDay(state,before.day,changes)
    db.prepare('DELETE FROM day_changes WHERE owner=? AND day=?').run(id,before.day)
    db.prepare('INSERT INTO daily_archive VALUES(?,?,?,?)').run(id,before.day,archive.summary,archive.detail)
   }
   if(ticket||state.day!==before.day)db.prepare('DELETE FROM pending_messages WHERE owner=?').run(id)
   if(!update.run(state.v,encode(state,user),Date.now(),id,expected).changes)return false
   if(state.conversation){
    const data=JSON.stringify(state.conversation)
    if(chat.get(id)?.data!==data)writeChat.run(id,data)
   }
   const coins=Math.round((state.coins-before.coins)*100),tokens=state.tokens-before.tokens
   const now=Date.now()
   if(coins||tokens)audit.run(id,state.v,action,coins,tokens,now)
   const ordered=action==='gift'||action==='buyOutfit'
   const purchase=action==='visit'&&coins<0?state.purchase:null
   if(ordered||purchase||(action==='wear'&&tokens<0)){
    const item=ordered?(state.parcelQueue?.at(-1)??state.parcel):
     !purchase?['棕裙','中性装','潮流女装'][state.look[1]]:
     purchase.shop==='books'?require('./book-catalog').titles[purchase.book]:
     purchase.shop==='market'?require('./modules/shop.json').market[purchase.product]:'咖啡'
    db.prepare('INSERT INTO purchases VALUES(?,?,?,?,?,?,?,?,?)').run(
     id,state.v,before.day,purchase?.shop||action,item,purchase?-coins:-tokens,
     purchase?'COIN_CENTS':'TOKEN',now,ordered?null:now)
   }
   if(action==='received')db.prepare('UPDATE purchases SET received=? WHERE owner=? AND received IS NULL').run(now,id)
   return true
  })
  if(saved){
   if(state.tvStage==='soup'&&state.soup)rounds.set(id,{version:state.v,data:state.soup.revealed?{id:state.soup.id,empty:true,revealed:true}:structuredClone(state.soup)})
   else rounds.delete(id)
  }
  return saved
 }
 // Search only compact daily summaries, never decompress transcripts for a model.
 const summaries=db.prepare('SELECT day,summary FROM daily_archive WHERE owner=? AND day<? ORDER BY day DESC')
 function history(user,text,day,hasYesterday=false){
  const score=require('./memory-search').search(text)
  const target=/昨天|昨日/.test(text)?day-1:/前天/.test(text)?day-2:/第\s*\d+\s*天/.test(text)?Number(text.match(/第\s*(\d+)/)[1]):null
  const best=[]
  for(const row of summaries.iterate(idFor(user),hasYesterday?day-1:day)){
   if(target!==null&&row.day!==target)continue
   const {journal,highlights}=JSON.parse(row.summary)
   for(const line of [...(highlights||[]),...(journal||'').split(/\n|(?<=。)/)]){
    const value=line.replace(/^第 \d+ 天 · /,'')
    if(!value||best.some(e=>e.text===value))continue
    const n=score(value)||Number(target!==null&&/做了|日记|日志|发生|干了/.test(text))
    if(!n||require('./memory-policy').blocked(value))continue
    best.push({day:row.day,text:value,n})
    best.sort((a,b)=>b.n-a.n||b.day-a.day)
    if(best.length>2)best.pop()
   }
  }
  return best.map(({day,text})=>({day,text}))
 }
 function due(now){
  return db.prepare("SELECT username FROM players JOIN saves ON owner=id WHERE json_extract(save,'$.page')='home' AND json_extract(save,'$.chatDue')<=? AND NOT EXISTS(SELECT 1 FROM pending_messages WHERE owner=players.id)").all(now)
 }
 function backup(destination){
  if(fs.existsSync(destination))throw Error('Backup already exists')
  db.prepare('VACUUM INTO ?').run(path.resolve(destination))
 }
 function report(user,kind,status,usage){
  const total=usage?.total_tokens??((usage?.input_tokens??usage?.prompt_tokens)+(usage?.output_tokens??usage?.completion_tokens))
  db.prepare('INSERT INTO operations VALUES(?,?,?,?,?)').run(idFor(user),Date.now(),kind,status,Number.isSafeInteger(total)&&total>=0?total:null)
 }
 return {report,read,create,save,backup,beginMessage,pending,history,due,forgetRound:user=>rounds.delete(idFor(user)),health:()=>db.prepare('SELECT 1 FROM saves LIMIT 1').get(),close:()=>db.close()}
}
module.exports=openStore
