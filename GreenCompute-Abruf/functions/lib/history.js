import {weather} from './weather.js'
import {loadJson} from './load-json.js'
const dayMs=86400000
const iso=ms=>new Date(ms).toISOString().slice(0,10)
export function windowFor(now=Date.now()){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now)
 const start=new Date(today)
 start.setUTCFullYear(start.getUTCFullYear()-1)
 if(start.getUTCDate()!==Number(today.slice(-2)))start.setUTCDate(0)
 return {start:iso(start),end:iso(Date.parse(today)-dayMs)}
}
function midnight(day){
 const noon=Date.parse(day)+43200000
 // Offset at midnight can differ from noon on DST change days.
 const prior=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',hourCycle:'h23'}).format(noon-57600000))-20
 return Date.parse(day)-prior*3600000
}
export function merge(seed,window,prices,power){
 const start=midnight(window.start),stop=midnight(iso(Date.parse(window.end)+dayMs))
 const rows=seed.rows.slice(Math.max(0,(start-seed.start)/900000))
 if(prices.bidding_zone!=='DE-LU'||prices.unit!=='EUR / MWh'||power.unit!=='MW'||power.country!=='de'||!prices.license.includes('SMARD'))throw Error('Quelle')
 for(const d of [prices,power])if(!d.license.includes('CC BY 4.0')||d.interval_minutes!==15)throw Error('Format')
 const generation=new Map(power.data.map(g=>[Date.parse(g.timestamp),g.values]))
 for(const p of prices.data){
 const time=Date.parse(p.timestamp),values=generation.get(time)
 if(!values||time!==start+rows.length*900000)throw Error('Zeitlücke bei '+p.timestamp)
 const row=[p.values.day_ahead_price,values.wind_onshore,values.solar]
 if(!row.every(Number.isFinite))throw Error('Fehlender Wert')
 rows.push(row)
 }
 if(start+rows.length*900000!==stop)throw Error('Unvollständiges Jahr')
 return {start,end:window.end,rows}
}
export function completeWindow(w,prices,power){
 // Only tolerate a delayed tail. Gaps within the retained period still fail in merge.
 const last=midnight(iso(Date.parse(w.end)+dayMs))-900000
 const lag=[prices,power].some(feed=>!feed.data.length||Date.parse(feed.data.at(-1).timestamp)<last)
 if(!lag)return w
 const previous=windowFor(Date.parse(w.end))
 return previous
}
export async function rolling(seed,attempts=1){
 let w=windowFor()
 if(seed.end===w.end)return {...seed,weather:await weather(seed,seed,undefined,attempts)}
 const start=iso(Math.max(Date.parse(seed.end)+dayMs,Date.parse(w.start)))
 const get=(path,label)=>loadJson('https://api.energy-charts.info/v2/'+path+'&start='+start+'&end='+w.end,
  'Energy-Charts '+label+' '+start+' bis '+w.end,attempts)
 const [p,g]=await Promise.all([get('price?bzn=DE-LU','Preise'),get('public_power?country=de','Erzeugung')])
 const available=completeWindow(w,p,g)
 if(available.end!==w.end){
 console.warn('Erzeugung oder Preise für '+w.end+' noch unvollständig. Prüfe Daten bis '+available.end)
 if(available.end===seed.end){
 if(seed.start!==midnight(available.start))throw Error('Kein vollständiges Vorjahr verfügbar')
 return seed
 }
 if(midnight(available.start)<seed.start)throw Error('Letzter vollständiger Tag fehlt')
 const stop=midnight(w.end)
 for(const feed of [p,g])feed.data=feed.data.filter(r=>Date.parse(r.timestamp)<stop)
 w=available
 }
 const year=merge(seed,w,p,g)
 return {...year,weather:await weather(year,seed,undefined,attempts)}
}
