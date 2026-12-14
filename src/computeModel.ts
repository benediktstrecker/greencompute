// Scaleway PAR-1, L4 instances, EUR excluding tax, checked 14 Dec 2026.
export const rates=[.79,1.58,3.15,6.30]
export const jobs=['Bilder erzeugen','KI-Modell anpassen','Live-Anwendung']
export const quantities=[
 {label:'Anzahl der Bilder',unit:'Bilder',initial:12000,min:100,max:90000,step:100},
 {label:'Fragen mit Beispielantworten',unit:'Paare',initial:10000,min:100,max:50000,step:100},
 {label:'Gewünschte Verfügbarkeit',unit:'h',initial:10,min:1,max:24,step:1}
]
export function estimate(job:number,quantity:number,group:number){
 if(job===2)return quantity
 const seconds=job===0?quantity*2.4:quantity*512*3/300
 const speed=1+(2**group-1)*(job===0?.9:.6)
 return Math.ceil(seconds/(900*speed))/4
}
export const suggestedDeadline=(hours:number)=>Math.min(168,Math.max(24,Math.ceil(hours*6)))
export const baseline={from:8,to:18,wait:40,quantity:quantities[0].initial,job:0,group:0,hours:8,deadline:48,pause:true,site:1,source:'wind' as 'wind'|'pv',limit:8,discount:20,extra:0,restart:15,kw:1}
export type Job=typeof baseline
export function suggestedDiscount(s:Job){
 const slack=s.deadline-s.hours
 if(s.job===2||slack<1)return 0
 return (slack>=72?20:slack>=24?15:slack>=6?10:5)+(s.pause?5:0)
}
export function normalize(next:Job,keys:string[]){
 const live=next.job===2
 if(live)next.quantity=next.to-next.from
 if(live||!keys.includes('hours'))next.hours=estimate(next.job,next.quantity,next.group)
 if(!keys.includes('kw'))next.kw=[1,1.5,2,3][next.group]
 if(!keys.includes('wait'))next.wait=suggestedDeadline(next.hours)-next.hours
 if(live)next.deadline=next.hours
 else if(!next.pause)next.deadline=next.hours+next.wait
 else if(!keys.includes('deadline'))next.deadline=suggestedDeadline(next.hours)
 next.discount=suggestedDiscount(next)
 return next
}
export function liveCoverage(slots:boolean[],starts:number[],from:number,to:number){
 // Two clock-change days are excluded so that duration and price stay comparable.
 const days=starts.filter((start,i)=>(starts[i+1]??slots.length)-start===96)
 return {attempts:days.length,count:days.filter(start=>slots.slice(start+from*4,start+to*4).every(Boolean)).length}
}
export function evaluate(s:Job,slots:boolean[],starts:number[]){
 const length=s.deadline*4,required=s.hours*4
 const successes:number[]=[]
 let attempts=0,stops=0
 let sample:number[]=[],example=0
 for(const start of starts){
 if(start+length>slots.length)continue
 attempts++
 let completed=0,overhead=0,breaks=0,active=false
 const trace:number[]=[]
 for(let i=0;i<length;i++){
 if(!slots[start+i]){
 overhead=0
 active=false
 if(!s.pause&&completed){trace.fill(0,trace.length-completed);completed=0}
 trace.push(0)
 continue
 }
 if(!active&&s.pause&&completed>0){
 // Resume only when the entire restart and at least one useful slot fit.
 const firstWork=i+s.restart/15
 if(firstWork>=length||!slots.slice(start+i,start+firstWork+1).every(Boolean)){
 trace.push(0)
 continue
 }
 breaks++
 overhead=s.restart/15
 }
 active=true
 if(overhead>0){overhead--;trace.push(2);continue}
 trace.push(1)
 completed++
 if(completed===required){
 successes.push(i+1)
 stops+=breaks
 break
 }
 }
 if(attempts===1||completed===required&&successes.length===1){sample=trace;example=start}
 }
 successes.sort((a,b)=>a-b)
 const count=successes.length
 const ref=rates[s.group]*s.hours
 const flex=ref*(1-s.discount/100)+s.extra
 return {attempts,count,sample,example,median:count?(successes[Math.floor(count/2)]+successes[Math.floor((count-1)/2)])/8:null,stops:count?stops/count:0,ref,flex,saving:ref-flex}
}
