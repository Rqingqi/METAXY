module.exports=({action})=>{
function check(x){if(!x)throw Error('操作无效，请检查余额、精力或当前进度')}
 const name=t=>{check(typeof t==='string'&&t.trim()&&t.length<=16);return t.trim()}
 const seq=['stars','phone','emoji','favorite','invite','station','hall','battery']
 action('create',['look'],(s,x)=>{
 check(Array.isArray(x.look)&&[3,4].includes(x.look.length)&&x.look.every((v,i)=>Number.isInteger(v)&&v>=0&&v<(i===3?7:3)))
 s.look=[...x.look.slice(0,3),x.look[3]??0];s.name=name(x.name);s.page='stars'
 })
 action('next',seq,(s,x)=>{
 const p=s.page
 if(p==='phone')s.player=name(x)
 if(p==='emoji'){check(require('../sticker-catalog').list.some(t=>t.enabled&&t.tutorial&&t.token===x));s.emoji=x}
 if(p==='battery'){s.coins--;s.power+=200000;s.page='home'}
 else if(p==='emoji')s.page='invite'
 else s.page=seq[seq.indexOf(p)+1]
 })
}
