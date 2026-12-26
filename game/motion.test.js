const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const el={style:{},dataset:{}}
const ctx=vm.createContext({assert,performance,requestAnimationFrame(){},cancelAnimationFrame(){},setInterval(){},exists:p=>fs.existsSync('../'+p)})
for(const file of ['storydata.js','play.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx)
ctx.el=el;ctx.document={hidden:false}
vm.runInContext(`
let seed=42
Math.random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
const seen=new Set(),poses=new Set()
for(let i=0;i<36000;i++){
 const a=resident,x=a.x,y=a.y
 advanceResident(a,.05)
 assert.ok(Math.hypot(a.x-x,a.y-y)<=2.161||((a.state==="Stand"||a.state==="SitDown")&&x===94&&a.x===94&&Math.abs(y-a.y)===5))
 if(isSeated(a))assert.deepEqual([a.x,a.y],[94,252])
 seen.add(a.state)
 poses.add(residentFrame(a))
}
for(const k of ['Sit','SitDown','Idle','Read','Walk','Phone'])assert.ok(seen.has(k))
for(const path of poses)assert.ok(exists(path),path)
let s={page:'home'},$=()=>el
tab='settings'
const old=JSON.stringify(resident)
residence()
assert.equal(JSON.stringify(resident),old)
tab='write';residence()
for(let i=0;i<400;i++)advanceResident(resident,.05)
assert.equal(resident.state,'Write')
assert.deepEqual([resident.x,resident.y],[339,216])
for(const frame of ['HoldBookPose','TurnPagePose','ReadPose','SitDownPose','SitPose','A1-7'])assert.ok([...poses].some(p=>p.endsWith(frame+'.png')),frame)
s.page='end';tab='';residence()
for(let i=0;i<300;i++)advanceResident(resident,.05)
assert.equal(resident.state,'Sleep')
assert.deepEqual([resident.x,resident.y],[67,162])
`,ctx)
console.log('PASS 30 simulated minutes, position, pause, write and frame assets')

