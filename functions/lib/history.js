import {weather} from './weather.js'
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
 for(const [i,p] of prices.data.entries()){
 const time=Date.parse(p.timestamp),g=power.data[i]
 if(time!==Date.parse(g.timestamp)||time!==start+rows.length*900000)throw Error('Zeitlücke')
 const row=[p.values.day_ahead_price,g.values.wind_onshore,g.values.solar]
 if(!row.every(Number.isFinite))throw Error('Fehlender Wert')
 rows.push(row)
 }
 if(start+rows.length*900000!==stop)throw Error('Unvollständiges Jahr')
 return {start,end:window.end,rows}
}
export async function rolling(seed){
 const w=windowFor()
 if(seed.end===w.end)return {...seed,weather:await weather(seed,seed)}
 const start=iso(Math.max(Date.parse(seed.end)+dayMs,Date.parse(w.start)))
 const get=async path=>{
 const response=await fetch('https://api.energy-charts.info/v2/'+path+'&start='+start+'&end='+w.end,{signal:AbortSignal.timeout(85000)})
 if(!response.ok)throw Error('Datenabruf '+response.status)
 return response.json()
 }
 const [p,g]=await Promise.all([get('price?bzn=DE-LU'),get('public_power?country=de')])
 const year=merge(seed,w,p,g)
 return {...year,weather:await weather(year,seed)}
}
