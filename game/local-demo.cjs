const path=require('node:path')
require('./server').startServer(3250,null,null,null,undefined,{
 dir:path.join(__dirname,'local-play-data'),testMode:true
})
