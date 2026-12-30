import seed from './year.json' with {type:'json'}
import saved from './today.json' with {type:'json'}
import {windowFor,rolling} from './functions/lib/history.js'
import {weather} from './functions/lib/weather.js'
import {day} from './functions/api/day.js'
import {loadJson} from './functions/lib/load-json.js'
import fs from 'node:fs'

const step=900000,DAY=86400000
const berlin=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'})
const today=berlin.format(Date.now())
const plus=(date,n)=>new Date(Date.parse(date)+n*DAY).toISOString().slice(0,10)
function midnight(date){
 const utc=Date.parse(date)
 for(const hours of [1,2]){
  const t=utc-hours*3600000
  if(berlin.format(t)===date&&berlin.format(t-1)!==date)return t
 }
 throw Error('Ungültiger Tagesbeginn '+date)
}
function stamp(t){
 // The hour of the local clock distinguishes both occurrences of 02:00 in October.
 const h=Number(clock.format(t)),z=(24+h-new Date(t).getUTCHours())%24
 return new Date(t+z*3600000).toISOString().slice(0,19)+'+0'+z+':00'
}
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',hourCycle:'h23'})
function week(date){
 const monday=plus(date,-((new Date(date).getUTCDay()+6)%7))
 const year=plus(monday,3).slice(0,4)
 const number=1+Math.floor((Date.parse(monday)-Date.parse(year+'-01-01')+3*DAY)/(7*DAY))
 return {start:midnight(monday),id:year+'_'+String(number).padStart(2,'0')}
}
let priceFailure=false
const prices=new Map(),reports=new Map()
async function priceWeek(date){
 const {start}=week(date)
 if(!prices.has(start))prices.set(start,loadJson('https://www.smard.de/app/chart_data/4169/DE/4169_DE_quarterhour_'+start+'.json','SMARD DE-LU',2).then(d=>{
  if(d.series[0]?.[0]!==start)throw Error('SMARD: Wochenbeginn stimmt nicht')
  return new Map(d.series)
 }))
 try{return await prices.get(start)}catch(e){priceFailure=true;throw e}
}
async function report(date){
 const {id,start}=week(date)
 if(!reports.has(id))reports.set(id,(async()=>{
  const rows=await loadJson('https://energy-charts.info/charts/power/data/de/week_'+id+'.json','Energy-Charts Woche '+id,2)
  const h=rows[0],times=h.xAxisValues
  if(times[0]!==start||!times.every((t,i)=>t===start+step*i)||h.y0AxisLabel[0].en!=='Power (MW)')throw Error('Wochenformat '+id)
  const series=(name,axis)=>rows.find(v=>(v.name.en??v.name[0]?.en??v.name)===name&&v.yAxis===axis)?.data
  // Exact names keep forecast series out of the historical record.
  const wind=series('Wind onshore',0),solar=series('Solar',0)
  return {start,wind,solar}
 })())
 return reports.get(id)
}
function validDay(d){
 const first=midnight(today),stop=midnight(plus(today,1))
 return d?.bidding_zone==='DE-LU'&&d.unit==='EUR / MWh'&&d.interval_minutes===15&&
  Date.parse(d.available_from)===first&&d.data.length===(stop-first)/step&&
  d.data.every((r,i)=>Date.parse(r.timestamp)===first+i*step&&Number.isFinite(r.values.day_ahead_price))
}
async function daily(){
 try{
  const map=await priceWeek(today),data=[]
  for(let t=midnight(today);t<midnight(plus(today,1));t+=step)
   data.push({timestamp:stamp(t),values:{day_ahead_price:map.get(t)}})
  const d={...saved,generated_at:stamp(Date.now()),available_from:data[0].timestamp,available_until:data.at(-1).timestamp,data}
  if(!validDay(d))throw Error('SMARD noch unvollständig')
  if(validDay(saved)&&saved.data.every((r,i)=>r.values.day_ahead_price===data[i].values.day_ahead_price))return saved
  return d
 }catch(e){
  console.warn(e.message)
  if(validDay(saved))return saved
  const d=await day(2)
  if(!validDay(d))throw Error('Tagespreise unvollständig')
  return d
 }
}
async function actuals(date){
 const reportData=await report(date)
 const first=midnight(date),stop=midnight(plus(date,1))
 const result=[]
 for(let t=first;t<stop;t+=step){
  const i=(t-reportData.start)/step
  const w=reportData.wind?.[i],s=reportData.solar?.[i]
  if(!Number.isFinite(w)||!Number.isFinite(s))return null
  result.push([w,s])
 }
 return result
}
// If the chart still shows forecasts, request only generation. SMARD supplies prices separately.
async function powerApi(date){
 const until=plus(today,-1)
 const d=await loadJson('https://api.energy-charts.info/v2/public_power?country=de&start='+date+'&end='+until,'Energy-Charts Ist-Werte')
 if(d.country!=='de'||d.unit!=='MW'||d.interval_minutes!==15||!d.license.includes('CC BY 4.0'))throw Error('Format Erzeugung')
 return new Map(d.data.map(r=>[Date.parse(r.timestamp),[r.values.wind_onshore,r.values.solar]]))
}
async function fromWeeks(){
 let backup
 let end=seed.end
 const extra=[]
 while(end<plus(today,-1)){
  const date=plus(end,1)
  try{
   const first=midnight(date)
   let generation=await actuals(date).catch(e=>{console.warn(e.message);return null})
   if(!generation){
    backup??=await powerApi(date)
    generation=[]
    for(let t=first;t<midnight(plus(date,1));t+=step){
     const pair=backup.get(t)
     if(!pair?.every(Number.isFinite))throw Error('Noch keine vollständigen Ist-Werte für '+date)
     generation.push(pair)
    }
   }
   const map=await priceWeek(date)
   const rows=generation.map(([wind,pv],i)=>[map.get(first+step*i),wind,pv])
   if(!rows.every(row=>row.every(Number.isFinite)))throw Error('SMARD-Preislücke '+date)
   extra.push(...rows)
   end=date
  }catch(e){console.warn('Wochenabruf: '+e.message);break}
 }
 if(!extra.length)return seed
 const start=midnight(windowFor(Date.parse(plus(end,1))).start)
 const rows=seed.rows.concat(extra).slice((start-seed.start)/step)
 const year={start,end,rows}
 return {...year,weather:await weather(year,seed,undefined,3)}
}
function check(y){
 const start=midnight(windowFor(Date.parse(plus(y.end,1))).start)
 if(y.start!==start||y.end<seed.end||y.end>=today||start+y.rows.length*step!==midnight(plus(y.end,1))||
   !y.rows.every(r=>r.length===3&&r.every(Number.isFinite))||
   y.weather.length!==16||!y.weather.every(a=>a.length*4===y.rows.length&&a.every(r=>r.length===2&&r.every(Number.isFinite))))
   throw Error('Jahresprüfung fehlgeschlagen')
}
async function history(){
 let y=seed
 try{y=await fromWeeks();check(y)}catch(e){console.warn('Wochenreihen: '+e.message);y=seed}
 if(y.end<plus(today,-1)&&priceFailure){
  try{
   const newer=await rolling(y)
   check(newer)
   if(newer.end>y.end)y=newer
  }catch(e){console.warn('Ergänzung über API: '+e.message)}
 }
 check(y)
 return y
}
console.log('SMARD + Energy-Charts Wochenreihen | bisher bis '+seed.end)
const results=await Promise.allSettled([daily(),history()])
for(const [i,result] of results.entries()){
 const file=i===0?'today.json':'year.json'
 if(result.status==='rejected'){console.error(file,result.reason);process.exitCode=1;continue}
 const d=result.value
 if(d!==saved&&d!==seed)fs.writeFileSync(file,JSON.stringify(d))
 console.log(file,i===0?d.available_from:d.end)
 if(i===1&&d.end<plus(today,-1)){
  console.warn('::warning::Jahresdaten bis '+d.end+'. Fehlende Tage werden beim nächsten Lauf erneut geprüft.')
  if(d.end===seed.end&&d.end<plus(today,-3)){
   console.error("Seit mehr als drei Tagen keine vollständigen Erzeugungsdaten. Quellen prüfen.")
   process.exitCode=1
  }
 }
}

