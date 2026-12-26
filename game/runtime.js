const fs=require('node:fs')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
function supported(){
 const [major,minor]=process.versions.node.split('.').map(Number)
 return major>=24||major===23&&minor>=4||major===22&&minor>=13
}
function resolveNode(){
 if(supported())return process.execPath
 const config=path.join(__dirname,'.node-path.local')
 const exe=process.env.GAME_NODE||(fs.existsSync(config)&&fs.readFileSync(config,'utf8').trim())
 if(!exe||!path.isAbsolute(exe)||!fs.existsSync(exe)||exe===process.execPath)throw Error('Set GAME_NODE to Node 24 or Node 22.13+ with node:sqlite')
 const probe=spawnSync(exe,['-e',"require('node:sqlite')"],{windowsHide:true})
 if(probe.status!==0)throw Error('GAME_NODE needs node:sqlite')
 return exe
}
function launch(args){
 const result=spawnSync(resolveNode(),args,{stdio:'inherit',windowsHide:true})
 if(result.error)throw result.error
 process.exitCode=result.status??1
}
function relaunch(file){
 if(supported())return false
 launch([file,...process.argv.slice(2)])
 return true
}
module.exports={resolveNode,relaunch}
if(require.main===module){
 if(process.argv[2]==='--path')console.log(resolveNode())
 else launch(process.argv.slice(2))
}
