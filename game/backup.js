if(require.main===module&&require('./runtime').relaunch(__filename))return
const path=require('node:path')
const fs=require('node:fs')
const dir=path.resolve(process.env.GAME_DATA||path.join(__dirname,'accounts'))
if(!fs.existsSync(path.join(dir,'metaxy.sqlite')))throw Error('No active SQLite database')
const folder=path.join(dir,'backups')
fs.mkdirSync(folder,{recursive:true,mode:0o700})
const target=path.join(folder,'metaxy-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite')
const store=require('./storage')(dir)
try{
 store.backup(target)
 console.log(target)
}finally{store.close()}
