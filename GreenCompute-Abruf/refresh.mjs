import seed from './year.json' with {type:'json'}
import {rolling} from './functions/lib/history.js'
import fs from 'node:fs'
import {day} from './functions/api/day.js'
// Re-fetch the most recent complete day on the second run, too.
const cutoff=Date.parse(seed.end)
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'})
let length=seed.rows.length
while(length>0&&date.format(seed.start+(length-1)*900000)===seed.end)length--
const previous={start:seed.start,end:new Date(cutoff-86400000).toISOString().slice(0,10),rows:seed.rows.slice(0,length),weather:seed.weather.map(v=>v.slice(0,length/4))}
const results=await Promise.allSettled([rolling(previous,4),day(4)])
for(const [i,result] of results.entries()){
 if(result.status==='rejected'){console.error(i===0?'Jahresdaten bleiben unverändert.':'Tagespreise bleiben unverändert.',result.reason);process.exitCode=1;continue}
 const d=result.value
 if(i===0&&d.end<seed.end){console.warn('Vorhandene Jahresdaten bleiben erhalten.');continue}
 if(i===1&&(![92,96,100].includes(d.data.length)||!d.data.every((r,j)=>Date.parse(r.timestamp)===Date.parse(d.available_from)+900000*j))){process.exitCode=1;continue}
 fs.writeFileSync(i===0?'year.json':'today.json',JSON.stringify(d))
 console.log(d.end??d.available_from)
}
