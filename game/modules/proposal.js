const locations={market:'小卖部',books:'书店',cafe:'咖啡店',pairs:'社区中心'}
function proposal(s,text){
 if(!s.job||typeof text!=='string'||/不换|不要|别去|不去|不想|算了/.test(text))return
 const targets=Object.keys(locations).filter(k=>text.includes(locations[k]))
 if(targets.length!==1||targets[0]===s.job||!/(换|改去|转去|改到).*(工作|上班|打工|岗位|去|到)/.test(text))return
 return {id:s.v+1,target:targets[0],text}
}
module.exports=({action})=>{
 action('propose',['home'],(s,text)=>{
  const p=proposal(s,text)
  if(!p)throw Error('Invalid proposal')
  s.proposal=p
 })
 action('decision',['home'],(s,id,meta)=>{
  const p=s.proposal,m=meta.actor?.model
  if(!p||p.id!==id||!m||m.id!==p.id||m.target!==p.target)throw Error('No matching response')
  if(m.accept===true){s.job=p.target;s.run=0}
  delete s.proposal
 })
}
module.exports.proposal=proposal
