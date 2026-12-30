import seed from './year.json' with {type:'json'}
import {rolling,windowFor} from './functions/lib/history.js'
import fs from 'node:fs'
import {day} from './functions/api/day.js'
// Re-fetch the most recent complete day on the second run, too.
const cutoff=Date.parse(seed.end)
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'})
let length=seed.rows.length
while(length>0&&date.format(seed.start+(length-1)*900000)===seed.end)length--
const previous={start:seed.start,end:new Date(cutoff-86400000).toISOString().slice(0,10),rows:seed.rows.slice(0,length),weather:seed.weather.map(v=>v.slice(0,length/4))}
// Catch up from the first missing day. Only recheck the last day when already current.
const base=seed.end===windowFor().end?previous:seed
const today=date.format(Date.now())
function completeDay(d){
 const t=Date.parse(d.available_from)
 return d.bidding_zone==='DE-LU'&&d.unit==='EUR / MWh'&&d.interval_minutes===15&&
  d.available_from.startsWith(today+'T00:00:00')&&[92,96,100].includes(d.data.length)&&
  d.data.every((r,j)=>Date.parse(r.timestamp)===t+900000*j&&date.format(t+900000*j)===today&&Number.isFinite(r.values.day_ahead_price))&&
  date.format(t+900000*d.data.length)!==today
}
console.log('Aktualisierung mit bis zu vier Versuchen. Letzter vollständiger Tag: '+seed.end)
const results=await Promise.allSettled([rolling(base,4),day(4)])
for(const [i,result] of results.entries()){
 if(i===1&&result.status==='rejected'&&completeDay(JSON.parse(fs.readFileSync('today.json','utf8')))){
  console.warn('Tagesabruf fehlgeschlagen. Vollständige Preise für '+today+' liegen bereits vor.')
  continue
 }
 if(result.status==='rejected'){console.error(i===0?'Jahresdaten bleiben unverändert.':'Tagespreise bleiben unverändert.',result.reason);process.exitCode=1;continue}
 const d=result.value
 if(i===0&&d.end<seed.end){console.warn('Vorhandene Jahresdaten bleiben erhalten.');continue}
 if(i===1&&!completeDay(d)){console.error('Unvollständige Tagespreise für '+today);process.exitCode=1;continue}
 fs.writeFileSync(i===0?'year.json':'today.json',JSON.stringify(d))
 console.log(d.end??d.available_from)
}
