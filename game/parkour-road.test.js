const src=require('fs').readFileSync('play.js','utf8').split('function playRun(){')[1]
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)))
for(let i=0;i<6;i++){
const s={parkourLevel:i},held=new Set()
let facing=1,stride=0
eval(part(' const roads='," main.innerHTML")+part(' const tiles=', ' const rect=')+part(' let time=0,cam=', ' function draw(){')+`
for(let n=0;n<3600&&!won;n++){
 held.clear()
 if(!open&&p.on===gate&&p.x>plate+2)held.add('ArrowLeft')
 else if(!open&&p.on===gate&&Math.abs(p.x-plate)<2)held.clear()
 else held.add('ArrowRight')
 if(p.on>=0&&p.on<tiles.length-1&&tiles[p.on][0]+tiles[p.on][2]-p.x<17)buffer=6
 step()
}
console.log(title,won,time.toFixed(2),checkpoint,p.x,a.x)
if(!won)process.exitCode=1`)
}
