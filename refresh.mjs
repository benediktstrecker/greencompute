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
const prices=new Map(),reports=new Map()
async function priceWeek(date){
 const {start}=week(date)
 if(!prices.has(start))prices.set(start,loadJson('https://www.smard.de/app/chart_data/4169/DE/4169_DE_quarterhour_'+start+'.json','SMARD DE-LU',2).then(d=>{
  if(d.series[0]?.[0]!==start)throw Error('SMARD: Wochenbeginn stimmt nicht')
  return new Map(d.series)
 }))
 return prices.get(start)
}
async function report(date){
 const {id,start}=week(date)
 if(!reports.has(id))reports.set(id,(async()=>{
  const rows=await loadJson('https://energy-charts.info/charts/power/data/de/week_'+id+'.json','Energy-Charts Woche '+id,2)
  const h=rows[0],times=h.xAxisValues
  if(times[0]!==start||!times.every((t,i)=>t===start+step*i)||h.y0AxisLabel[0].en!=='Power (MW)')throw Error('Wochenformat '+id)
  const series=(name,axis)=>rows.find(v=>(v.name.en??v.name[0]?.en??v.name)===name&&v.yAxis===axis)?.data
  // Never confuse a forecast with a measured series.
  const wind=series('Wind onshore',0),solar=series('Solar',0)
  return {start,wind,solar,windForecast:series('Wind onshore forecast',0),solarForecast:series('Solar forecast',0)}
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
function seriesForDay(report,date,allowForecast){
 const result=[]
 let provisional=false
 const stop=midnight(plus(date,1))
 for(let t=midnight(date);t<stop;t+=step){
  const i=(t-report.start)/step
  let w=report.wind?.[i],s=report.solar?.[i]
  if(allowForecast&&(!Number.isFinite(w)||!Number.isFinite(s))){
   provisional=true
   if(!Number.isFinite(w))w=report.windForecast?.[i]
   if(!Number.isFinite(s))s=report.solarForecast?.[i]
  }
  if(!Number.isFinite(w)||!Number.isFinite(s))return null
  result.push([w,s])
 }
 return {result,provisional}
}
async function fromWeeks(){
 const end=plus(today,-1)
 const start=midnight(windowFor(Date.parse(today)).start)
 const stop=midnight(today)
 if(start<seed.start||seed.end>end)throw Error('Zeitfenster liegt vor dem gespeicherten Stand')
 const rows=seed.rows.slice((start-seed.start)/step)
 const pending=new Set((seed.provisionalDays??[]).filter(date=>midnight(date)>=start))
 // Revisit previously provisional dates independently, even on the second run of a day.
 for(const date of pending){
  const data=await report(date).catch(e=>{console.warn(e.message);return null})
  if(!data)continue
  const actual=seriesForDay(data,date,false)
  if(!actual)continue
  const offset=(midnight(date)-start)/step
  actual.result.forEach(([w,s],i)=>{rows[offset+i]=[rows[offset+i][0],w,s]})
  pending.delete(date)
  console.log('Ist-Werte übernommen:',date)
 }
 const year={start,end,rows,provisionalDays:[...pending]}
 // The weather grid is hourly and independent of the national comparison.
 const weatherInput={start,rows:{length:(stop-start)/step}}
 const days=async()=>{
  for(let date=plus(seed.end,1);date<=end;date=plus(date,1)){
   const first=midnight(date)
   if(first!==start+rows.length*step)throw Error('Zeitlücke vor '+date)
   const [map,data]=await Promise.all([priceWeek(date),report(date)])
   const generation=seriesForDay(data,date,true)
   if(!generation)throw Error('Deutschlandprofil unvollständig '+date)
   if(generation.provisional)year.provisionalDays.push(date)
   for(const [i,[w,s]] of generation.result.entries()){
    const price=map.get(first+i*step)
    if(!Number.isFinite(price))throw Error('SMARD-Preislücke '+date+' Intervall '+i)
    rows.push([price,w,s])
   }
  }
 }
 const [profiles]=await Promise.all([weather(weatherInput,seed,undefined,3),days()])
 return {...year,weather:profiles}
}
function check(y){
 const start=midnight(windowFor(Date.parse(plus(y.end,1))).start)
 if(y.start!==start||y.end<seed.end||y.end>=today||start+y.rows.length*step!==midnight(plus(y.end,1))||
   !y.rows.every(r=>r.length===3&&r.every(Number.isFinite))||
   y.weather.length!==16||!y.weather.every(a=>a.length*4===y.rows.length&&a.every(r=>r.length===2&&r.every(Number.isFinite))))
   throw Error('Jahresprüfung fehlgeschlagen')
}
async function history(){
 let y
 try{
  y=await fromWeeks()
  check(y)
 }catch(e){
  console.warn('Wochenreihen: '+e.message)
  if(seed.end>=plus(today,-1))throw e
  y={...await rolling(seed),provisionalDays:(seed.provisionalDays??[]).filter(d=>midnight(d)>=midnight(windowFor().start))}
  check(y)
 }
 if(y.end!==plus(today,-1))throw Error('Zeitreihe endet zu früh: '+y.end)
 console.log('Geprüft:',y.rows.length,'Viertelstunden,',y.weather.length,'Standorte. Vorläufiges Deutschlandprofil:',y.provisionalDays.join(', ')||'keine Tage')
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
}

