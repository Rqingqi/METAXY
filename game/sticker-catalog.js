const fs=require('node:fs'),path=require('node:path')
function build(rows){
 const ids=new Set(),tokens=new Set()
 const list=rows.map(({id,name,emoji,image,tutorial=false,enabled=true})=>{
  const token=emoji||'[表情:'+id+']'
  if(typeof id!=='string'||!/^[a-z0-9_-]{1,32}$/.test(id)||ids.has(id)||tokens.has(token)||
   typeof name!=='string'||!name.trim()||name.length>24||
   (emoji&&!/^\p{Extended_Pictographic}\uFE0F?$/u.test(emoji))||
   (!emoji&&!image)||typeof enabled!=='boolean'||typeof tutorial!=='boolean')throw Error('Invalid sticker '+id)
  ids.add(id);tokens.add(token)
  const src=image?'Demo-Art01/Stickers/'+image:null
  if(image&&(!/^[\w-]+\.png$/.test(image)||!fs.existsSync(path.join(__dirname,'..',src))))throw Error('Missing sticker '+id)
  return Object.freeze({id,name,token,src,tutorial,enabled})
 })
 if(!list.some(t=>t.enabled&&t.tutorial))throw Error('No tutorial sticker')
 return Object.freeze(list)
}
module.exports={build,list:build(require('./modules/stickers.json'))}
