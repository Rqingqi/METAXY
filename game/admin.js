if(require.main===module&&require('./runtime').relaunch(__filename))return
const path=require('node:path'),fs=require('node:fs')
function run(dir,cmd='status',user='',file=''){
 const dbFile=path.resolve(dir,'metaxy.sqlite')
 if(!fs.existsSync(dbFile))throw Error('No active database')
 const db=new (require('node:sqlite').DatabaseSync)(dbFile)
 const id=user.toLowerCase()
 try{
  db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON')
  if(cmd==='status')return db.prepare(`SELECT username,json_extract(save,'$.day') AS day,json_extract(save,'$.page') AS page,version,datetime(updated/1000,'unixepoch') updatedUTC FROM players JOIN saves ON owner=id WHERE ?='' OR id=?`).all(id,id)
  if(cmd==='purchases')return db.prepare("SELECT owner,version,day,kind,item,CASE WHEN currency='COIN_CENTS' THEN price/100.0 ELSE price END AS amount,CASE WHEN currency='COIN_CENTS' THEN 'COIN' ELSE currency END AS unit,datetime(created/1000,'unixepoch') orderedUTC,datetime(received/1000,'unixepoch') receivedUTC FROM purchases WHERE ?='' OR owner=? ORDER BY created DESC,version DESC").all(id,id)
  if(cmd==='usage')return db.prepare(`SELECT owner,date(created/1000,'unixepoch') dayUTC,kind,status,count(*) calls,sum(tokens) tokens,count(*)-count(tokens) unknown FROM operations WHERE ?='' OR owner=? GROUP BY 1,2,3,4 ORDER BY 2 DESC`).all(id,id)
  if(!['reset','restore'].includes(cmd)||!/^demo_[a-z0-9_]{1,19}$/.test(id))throw Error('Specify demo_ account')
  const player=db.prepare('SELECT * FROM players WHERE id=?').get(id)
  if(!player)throw Error('Unknown demo')
  if(cmd==='restore'){
   if(!/^metaxy-[0-9T-Z-]+\.sqlite$/.test(file))throw Error('Invalid snapshot')
   const source=path.resolve(dir,'backups',file)
   if(!fs.existsSync(source))throw Error('Missing snapshot')
   db.prepare('ATTACH DATABASE ? AS snap').run(source)
   if(!db.prepare('SELECT 1 FROM snap.players JOIN snap.saves ON id=owner WHERE id=? AND hash=? AND salt=?').get(id,player.hash,player.salt))throw Error('Wrong snapshot')
  }
  const folder=path.resolve(dir,'backups')
  fs.mkdirSync(folder,{recursive:true,mode:0o700})
  const backup=path.join(folder,'metaxy-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite')
  db.prepare('VACUUM main INTO ?').run(backup)
  db.exec('BEGIN IMMEDIATE')
  for(const table of ['saves','ledger','purchases','day_changes','daily_archive','conversations','pending_messages']){
   if(table==='purchases'&&!db.prepare("SELECT 1 FROM main.sqlite_master WHERE name='purchases'").get())continue
   db.prepare('DELETE FROM main.'+table+' WHERE owner=?').run(id)
   if(table==='purchases'&&cmd==='restore'&&!db.prepare("SELECT 1 FROM snap.sqlite_master WHERE name='purchases'").get())continue
   if(cmd==='restore')db.prepare('INSERT INTO main.'+table+' SELECT * FROM snap.'+table+' WHERE owner=?').run(id)
  }
  if(cmd==='reset')db.prepare('INSERT INTO main.saves VALUES(?,0,?,?)').run(id,JSON.stringify(require('./server').initial()),Date.now())
  db.exec('COMMIT')
  return [{id,cmd,backup}]
 }finally{db.close()}
}
module.exports=run
if(require.main===module){
 process.umask(0o077)
 console.table(run(process.env.GAME_DATA||path.join(__dirname,'accounts'),...process.argv.slice(2)))
}
