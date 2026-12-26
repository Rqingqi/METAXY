module.exports=({action})=>{
function check(x){if(!x)throw Error('操作无效，请检查余额、精力或当前进度')}
 action('recharge',['home'],s=>{
  check(s.coins>=1&&Number.isSafeInteger(s.power)&&s.power>=0&&s.power<200000)
  s.coins=+(s.coins-1).toFixed(2)
  s.power+=200000
 })
 action('buy',['home'],(s,x)=>{check([1,6,30,68].includes(x));s.tokens+=1000*x})
}
