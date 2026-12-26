const fs=require('node:fs'),path=require('node:path')
function build(rows){
 const titles=Object.create(null),pages=Object.create(null)
 const books=rows.map(b=>{
  if(!Number.isSafeInteger(b.id)||b.id<0||Object.hasOwn(titles,b.id)||
    typeof b.title!=='string'||!b.title.trim()||typeof b.onSale!=='boolean'||
    !Number.isFinite(b.price)||b.price<=0||Number(b.price.toFixed(2))!==b.price||
    !/^[A-Za-z0-9_-]+\.png$/.test(b.cover)||!fs.existsSync(path.join(__dirname,'../Demo-Art01/Books01',b.cover))||
    !Array.isArray(b.ink)||b.ink.length!==3||!b.ink.every(x=>Number.isInteger(x)&&x>=0&&x<=255))
   throw Error('Invalid book or duplicate ID: '+b.id)
  titles[b.id]=b.title
  pages[b.id]=b.body??[]
  if(!Array.isArray(pages[b.id])||pages[b.id].some(p=>typeof p.title!=='string'||typeof p.text!=='string'))throw Error('Invalid chapters '+b.id)
  const {id,title,price,onSale,cover,ink,author,category,summary}=b
  return Object.freeze({id,title,price,onSale,cover,ink:Object.freeze([...ink]),author,category,summary})
 })
 return {
  titles:Object.freeze(titles),
  pages:id=>pages[id]||[],
  owned:library=>Object.fromEntries(books.filter(b=>library?.[b.id]>0).map(b=>[b.id,pages[b.id]])),
  visible:(library={})=>books.filter(b=>b.onSale||library[b.id]>0),
  pick(library={},coins){
   return books.filter(b=>b.onSale&&b.price<=coins)
    .sort((a,b)=>(library[a.id]||0)-(library[b.id]||0))[0]
  }
 }
}
module.exports={build,...build(require('./modules/books.json'))}
