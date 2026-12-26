const path=require('node:path'),crypto=require('node:crypto')
const {initial}=require('./server')
const dir=path.join(__dirname,'accounts')
const db=require('./storage')(dir)
try{
 const user='demo_judge01',password=crypto.randomBytes(18).toString('base64url')
 const salt=crypto.randomBytes(32).toString('hex')
 const hash=crypto.scryptSync(password,salt,64).toString('hex')
 if(!db.create({user,salt,hash,state:initial()}))throw Error('Account already exists. No changes made.')
 console.log('Local test account:',user,'\nLocal password:',password)
}finally{db.close()}
