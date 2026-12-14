import {useMemo,useState} from 'react'
import {berlin,type simulate} from './model'
export type Scale='Jahr'|'Monat'|'Tag'
const format=(v:number)=>v.toLocaleString('de-DE',{maximumFractionDigits:3})
const time=(t:number,zone=false)=>new Date(t).toLocaleTimeString('de-DE',{...berlin,hour:'2-digit',minute:'2-digit',timeZoneName:zone?'short':undefined})
const short=(day:string)=>day.slice(5).split('-').reverse().join('.')+'.'
export function Timeline({r,scale,limit,local=false}:{r:ReturnType<typeof simulate>,scale:Scale,limit?:number,local?:boolean}){
 const power=limit===undefined
 const unit=power?'kW':'ct/kWh'
 const step=scale==='Monat'?12:power&&local?4:1
 const series=useMemo(()=>{
 const list=[]
 for(let i=0;i<r.period.length;){
 const row=r.period[i]
 let end=i+1
 if(scale==='Jahr'){
 while(end<r.period.length&&r.period[end].date===row.date)end++
 }else end=Math.min(i+step,r.period.length)
 const values=power?r.generation.slice(i,end):r.period.slice(i,end).map(v=>v.price)
 list.push({...row,min:Math.min(...values),max:Math.max(...values),avg:values.reduce((a,b)=>a+b,0)/values.length})
 i=end
 }
 return list
 },[r,scale,power,step])
 const [cursor,move]=useState<number|null>(null)
 const point=cursor===null?null:series[cursor]
 const high=Math.max(1,limit??0,...series.map(p=>p.max))
 const low=Math.min(0,limit??0,...series.map(p=>p.min))
 const ideal=(high-low)/4
 const base=10**Math.floor(Math.log10(ideal))
 const spacing=base*([1,2,2.5,5,10].find(v=>v*base>=ideal)??10)
 const max=Math.ceil(high/spacing)*spacing,min=Math.floor(low/spacing)*spacing
 const ticks=Array.from({length:Math.round((max-min)/spacing)+1},(_,i)=>min+i*spacing)
 const y=(v:number)=>100*(max-v)/(max-min)
 const x=(i:number)=>100*i/(series.length-1)
 const path=series.map((p,i)=>x(i)+','+y(p.avg)).join(' ')
 const info=scale==='Jahr'?'Tagesmittel und Spanne':scale==='Monat'?'3-Stunden-Mittel und Spanne':step===4?'Stundenwerte':'Viertelstundenwerte'
 const label=point?short(point.date)+(scale==='Jahr'?'':' '+time(point.time,true))+' · '+(point.min===point.max?format(point.avg):'Ø '+format(point.avg)+' ('+format(point.min)+' – '+format(point.max)+')')+' '+unit:info+' · '+unit
 return <div className="graph">
 <div className="axisTitle">{power?'Elektrische Leistung (kW)':'Börsenstrompreis (ct/kWh)'}</div>
 <div className="plot" role="slider" aria-label={power?'Geschätzte Leistung':'Börsenpreis'} tabIndex={0} aria-valuemin={0} aria-valuemax={series.length-1} aria-valuenow={cursor??0} aria-valuetext={label}
 onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(Math.max(0,Math.min(series.length-1,(cursor??-1)+(e.key==='ArrowRight'?1:-1))))}}}
 onPointerMove={e=>{const box=e.currentTarget.getBoundingClientRect();move(Math.max(0,Math.min(series.length-1,Math.round((e.clientX-box.left)/box.width*(series.length-1)))))}}
 onPointerLeave={e=>{if(e.pointerType==='mouse')move(null)}} onBlur={()=>move(null)}>
 {ticks.map(v=><small key={v} style={{top:y(v)+'%'}}>{format(v)}</small>)}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 {power?<polygon points={'0,100 '+path+' 100,100'} fill="var(--green)" opacity=".15"/>:<rect y={y(limit)} width="100" height={100-y(limit)} fill="var(--green)" opacity=".10"/>}
 {ticks.map(v=><path key={v} d={'M0 '+y(v)+'h100'} stroke="var(--muted)" opacity=".32"/>)}
 <path d="M0 0V100H100" fill="none" stroke="var(--muted)" opacity=".65"/>
 {min<0&&<path d={'M0 '+y(0)+'h100'} stroke="var(--muted)"/>}
 {series.map((p,i)=><path key={i} d={'M'+x(i)+' '+y(p.max)+'V'+y(p.min)} stroke="var(--green)" opacity=".42" strokeWidth="1.5"/>)}
 <polyline points={path} stroke="var(--green)" fill="none" strokeWidth="1.8" strokeLinejoin="round"/>
 {!power&&<path d={'M0 '+y(limit)+'h100'} stroke="var(--text)" strokeWidth="1.5" strokeDasharray="5 4"/>}
 {point&&<path d={'M'+x(cursor!)+' 0v100'} stroke="var(--text)"/>}
 </svg></div>
 <div className="axis">{[0,.25,.5,.75,1].map(f=>{const p=series[Math.round(f*(series.length-1))];return <small key={f}>{scale==='Tag'?time(p.time):short(p.date)}</small>})}</div>
 <div className="readout">{label}</div></div>
}
