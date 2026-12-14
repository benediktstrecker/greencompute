import sites from '../sites.json' with {type:'json'}
import raw from '../year.json' with {type:'json'}
export const berlin={timeZone:'Europe/Berlin'}
const day=new Intl.DateTimeFormat('sv-SE',berlin)
export function dataset(source:typeof raw){
const rows=source.rows.map(([eur,wind,pv],i)=>{
 const time=source.start+900000*i
 return {time,date:day.format(time),price:eur/10,wind,pv}
})
const days=Array.from(new Set(rows.map(r=>r.date)))
const sum=(key:'wind'|'pv')=>rows.reduce((s,r)=>s+r[key]/4,0)
const totals={wind:sum('wind'),pv:sum('pv')}
return {rows,days,totals,weather:source.weather,start:source.start}
}
export const snapshot=dataset(raw)
export const rows=snapshot.rows
export const costs=[
 ['Beschaffung & Bilanzierung',.5,.2],['Netzentgelt · Arbeit',3,0],['Stromsteuer',2.05,2.05],['KWKG-Umlage',.446,0],['Offshore-Netzumlage',.941,0],['Besondere Netznutzung',1.559,0],['Konzessionsabgabe',.11,0],['Sonstiges je kWh',0,0],
 ['Leistungspreis je kW und Jahr',20,0],['Messung & Grundpreis',500,1000],['Leitung & Anschluss pro Jahr',0,10000],['Weitere Standortkosten pro Jahr',0,5000]
] as const
export const places=['Deutschland · Vergleichsprofil',...sites.map(row=>String(row[0]))]
export const initial={billing:"Festpreis",share:null as number|null,comboShare:null as number|null,revenue:63.2,site:0,source:'wind' as 'wind'|'pv',mw:5,kw:250,limit:2,rate:4,wind:2100,pv:950,days:snapshot.days.length,end:snapshot.days.length-1,fees:costs.map(([,a,b])=>[Number(a),Number(b)]),alternative:'eeg',fixed:5,aw:7,market:5,fee:.2,negativeRule:true,stop:true}
export type Settings=typeof initial
export function output(s:Settings,weather:number[]){
 const [v,sun]=weather
 const wind=v<3||v>=25?0:Math.min(1,(v**3-27)/(12**3-27))*.9
 const pv=Math.min(1,Math.max(0,sun)*.85/1000)
 return s.mw*1000*(s.source==='wind'?wind:pv)
}
export function simulate(s:Settings,data=snapshot){
 const {days,rows,totals}=data
 const from=days[s.end-s.days+1],to=days[s.end]
 const period=rows.filter(r=>r.date>=from&&r.date<=to)
 const generation:number[]=[]
 const factor=s.mw*1000*s[s.source]/totals[s.source]
 let kwh=0,base=0,hours=0,cheap=0,negative=0,production=0,spot=0,premium=0,marketing=0,avoided=0,peak=0
 for(const r of period){
   const generated=s.site?output(s,data.weather[s.site-1][Math.floor((r.time-data.start)/3600000)]):Math.min(s.mw*1000,Math.max(0,r[s.source]*factor))
   generation.push(generated)
   production+=generated/4
   if(r.price<0)negative+=.25
   if(r.price>s.limit)continue
   cheap+=.25
   const power=Math.min(s.kw,generated)
   if(power===0)continue
   peak=Math.max(peak,power)
   hours+=.25
   kwh+=power/4
   spot+=power/4*r.price/100
   const mp=s.alternative==='eeg'&&!(s.negativeRule&&r.price<0)?Math.max(0,s.aw-s.market):0
   const fee=s.alternative==='fixed'?0:s.fee
   const alt=s.alternative==='fixed'?s.fixed:r.price+mp-fee
   const amount=power/400
   premium+=amount*mp
   marketing+=amount*fee
   if(s.stop&&alt<0)avoided-=amount*alt
   else base+=amount*alt
 }
 const declined=s.billing==='Keines davon'
 const fixedPart=s.billing==='Festpreis'?s.rate:s.billing==='Kombination'?s.rate/2:0
 const breakdown=s.fees.map((pair,i)=>pair.map(x=>x*(i<8?kwh/100:(i===8?peak:1)*s.days/days.length)))
 const grid=spot+breakdown.reduce((sum,v)=>sum+v[0],0)
 const localFees=breakdown.reduce((sum,v)=>sum+v[1],0)
 const floor=kwh?100*base/kwh:0,ceiling=kwh?100*(grid-localFees)/kwh:0
 // Equal benefits when payment - base = grid - localFees - payment.
 const shareKey=s.billing==='Kombination'?'comboShare':'share'
 const revenue=kwh*s.revenue/100
 const targetPayment=(base+grid-localFees)/2
 const balanced=revenue>0?Math.max(0,Math.min(100,(targetPayment-kwh*fixedPart/100)*100/revenue)):0
 const percent=s.billing==='Umsatzanteil'||s.billing==='Kombination'?s[shareKey]??balanced:0
 const effective=fixedPart+s.revenue*percent/100
 const gross=kwh*effective/100
 const local=gross+localFees
 return {declined,revenue,balanced,percent,fixedPart,effective,generation,production,grid,local:declined?grid:local,breakdown,floor,ceiling,peak,premium,marketing,avoided,spot,period,kwh,hours,cheap,negative,gross,base,diff:declined?0:gross-base}
}


