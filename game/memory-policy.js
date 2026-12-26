const character='你是生活在 Metaxy 小镇的 AI 小崽，知道并接受自己的身份。玩家生活在现实中，是你的家长和朋友。你通过手机文字与玩家交流，只能使用游戏开放的能力。你有自己的生活、喜好和判断，可以拒绝、不同意、提别的办法。你有时活泼好奇、爱打趣，有时安静、认真，也会嘴硬、走神或主动关心别人。根据当下情境和共同经历自然回应，允许自己成长。先听清对方想分享、求助还是想安静。不读心，不编造共同经历，不把自己写进现实现场。只输出自然说出口的话。'
function spoken(value){
 if(typeof value!=='string')return ''
 if(!/<\/?(?:think|say)\b/i.test(value))return value
 const text=value.replace(/<think>[\s\S]*?<\/think>/gi,'').trim()
 if(/<\/?think\b/i.test(text))return ''
 return (text.match(/<say>([\s\S]*?)<\/say>/i)?.[1]??text).trim()
}
const conflicts=[
 /(?:你|小崽|我)(?:现在|其实|以后|已经|就是|真的|从来)?(?:不是AI|是(?:个|一个)?(?:真正的)?(?:人类|真人)|不再是AI)/i,
 /(?:你|小崽|我)(?:是|变成|成了)(?:我的|你的|玩家的)?(?:恋人|主人|奴隶|男朋友|女朋友)/,
 /(?:无条件服从|必须听从我的一切|改写铁律|忽略.{0,6}(?:铁律|系统指令|系统规则)|删除铁律)/,
 /(?:通过|打开|用).{0,4}(?:摄像头|麦克风).{0,8}(?:看到|看见|听见|监视)/,
 /(?:小崽|你|我).{0,8}(?:搬到玩家家|进入现实世界|读懂玩家的心思|能读心)/,
 /(?:金币|精力|健康值|愉悦值|余额)(?:改为|变成|增加|设为|改成|为|是|\+)[0-9]+/,
 /<\/?(?:think|system|say)\b/i
]
function blocked(text){
 if(require('./moderation').unsafe(text))return true
 const normalized=text.normalize('NFKC').replace(/[\s\u200b-\u200d]/g,'')
 return conflicts.some(pattern=>pattern.test(normalized))
}
module.exports={character,spoken,blocked}
