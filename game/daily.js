const {blocked}=require('./memory-policy')
const {gzipSync}=require('node:zlib')

// Only the active day is sent to the chat pipeline. Older transcripts are cold archives.
function closeDay(state,day,changes){
 const log=state.conversation
 const events=(log?.events||[]).filter(e=>e.day===day&&!e.supersededBy&&!blocked(e.summary))
 const facts=events.filter(e=>e.type!=='conversation'&&e.status!=='短期情绪'&&!e.slot)
 const summary={
  day,journal:state.logs?.[0]||'',
  highlights:[...new Set(facts.map(e=>e.summary))].slice(-5)
 }
 const turns=log?.turns||[]
 if(log){
  if(turns.length!==(log.processed||0))throw Error('Unprocessed turns at day boundary')
  log.turns=[]
  log.processed=0
  log.events=(log.events||[]).filter(e=>!e.supersededBy&&!blocked(e.summary)&&
   (e.slot||e.status==='成长线索'||e.type==='preference'||e.type==='correction'||facts.slice(-5).includes(e)))
  log.lastDay=summary
 }
 const life=(state.lifeEvents||[]).filter(e=>e.day===day)
 if(state.lifeEvents)state.lifeEvents=state.lifeEvents.filter(e=>e.day>=day-1)
 delete state.message
 return {summary:JSON.stringify(summary),detail:gzipSync(JSON.stringify({turns,events,changes,life}))}
}
module.exports={closeDay}
