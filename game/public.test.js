if(require.main===module&&require('./runtime').relaunch(__filename))return
const assert=require('node:assert/strict')
const fs=require('node:fs'), http=require('node:http')
const origin='https://metaxy.bond'
process.env.GAME_ORIGIN=origin
process.env.METAXY_LOCAL_PROXY='1'
process.env.GAME_DATA=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'mx-public-'))
const server=require('./server').startServer(3229)
function request(a,ip,source=origin){
 return new Promise((resolve,reject)=>{
 const req=http.request({host:'127.0.0.1',port:3229,path:'/api',method:'POST',headers:{
 Host:'metaxy.bond',origin:source,'content-type':'application/json','x-real-ip':ip}},res=>{
 let raw=''
 res.on('data',d=>raw+=d)
 res.on('end',()=>resolve({code:res.statusCode,cookie:res.headers['set-cookie']?.[0],raw}))
 })
 req.on('error',reject)
 req.end(JSON.stringify({a,x:{user:'demoFresh',password:'test-only-123'}}))
 })
}
server.once('listening',async()=>{
 try{
 assert.equal((await request('register','192.0.2.1','https://example.org')).code,400)
 const one=await request('register','192.0.2.1')
 assert.match(one.cookie,/; Secure/)
 assert.equal(JSON.parse(one.raw).user,'demoFresh')
 const two=await request('login','192.0.2.2')
 assert.equal(JSON.parse(two.raw).user,'demoFresh')
 assert.notEqual(one.cookie,two.cookie)
 console.log('PASS public origin, secure cookie, registration and independent login')
 }finally{server.close()}
})
