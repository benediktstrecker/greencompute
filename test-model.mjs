import assert from 'node:assert/strict'
import {windowFor,merge,completeWindow} from './functions/lib/history.js'
import {initial,simulate,snapshot} from './src/model.ts'
assert.deepEqual(windowFor(Date.parse('2026-12-14')), {start:'2025-12-14',end:'2026-12-13'})
assert.deepEqual(windowFor(Date.parse('2028-02-29')), {start:'2027-02-28',end:'2028-02-28'})
assert([365,366].includes(snapshot.days.length))
assert.equal(snapshot.weather.length,16)
for(const profile of snapshot.weather){
 assert.equal(profile.length*4,snapshot.rows.length)
 assert(profile.every(r=>r.length===2&&r.every(Number.isFinite)))
}
for(const source of ['wind','pv'])for(const site of snapshot.weather.map((_,i)=>i+1)){
 const result=simulate({...initial,source,site,limit:8})
 assert(result.production>0&&result.kwh<=result.production)
}
const seed={start:Date.parse('2026-12-13T23:00Z'),rows:[[1,2,3]]}
const data=Array.from({length:95},(_,i)=>({timestamp:new Date(seed.start+(i+1)*900000).toISOString(),values:{day_ahead_price:1,wind_onshore:2,solar:3}}))
const p={data,interval_minutes:15,unit:'EUR / MWh',license:'CC BY 4.0 SMARD',bidding_zone:'DE-LU'}
const g={...p,unit:'MW',country:'de'}
const period={start:'2026-12-14',end:'2026-12-14'}
assert.equal(merge(seed,period,p,g).rows.length,96)
assert.throws(()=>merge(seed,period,{...p,data:data.slice(1)},g))
const target=windowFor(Date.parse('2026-12-15'))
const delayed={...g,data:data.slice(0,-7)}
assert.deepEqual(completeWindow(target,p,delayed),windowFor(Date.parse('2026-12-14')))
assert.deepEqual(completeWindow(target,p,g),target)
assert.throws(()=>merge(seed,period,p,delayed),/Zeitlücke/)
assert.throws(()=>merge(seed,period,p,{...g,data:data.filter((_,i)=>i!==42)}),/Zeitlücke/)
const bare=simulate({...initial,alternative:'spot',fee:0,stop:false,fees:initial.fees.map(()=>[0,0])})
assert(Math.abs(bare.diff+bare.grid-bare.local)<1e-6)
const a=simulate(initial),b=simulate({...initial,limit:8,rate:5.5})
assert(Math.abs(a.diff+a.grid-a.local-(a.ceiling-a.floor)*a.kwh/100)<1e-5)
assert(b.kwh>=a.kwh)
assert.equal(simulate({...initial,aw:3}).premium,0)
assert(simulate({...initial,negativeRule:false}).premium>a.premium)
console.log('OK')
const same={...initial,limit:8,rate:5.5,share:10,comboShare:5}
for(const [billing,price] of [['Festpreis',5.5],['Umsatzanteil',6.32],['Kombination',5.91],['Keines davon',0]]){
 const x=simulate({...same,billing})
 assert(Math.abs(x.gross-price*x.kwh/100)<1e-6)
 if(x.declined){assert.equal(x.diff,0);assert.equal(x.local,x.grid)}
 else assert(Math.abs(x.diff+x.grid-x.local-(b.diff+b.grid-b.local))<1e-6)
}
for(const billing of ['Umsatzanteil','Kombination']){
 const key=billing==='Kombination'?'comboShare':'share'
 const s={...initial,limit:8,rate:5.5,billing}
 const r=simulate(s)
 assert(Math.abs(r.diff-(r.grid-r.local))<1e-6)
 const higher=simulate({...s,[key]:r.percent+1})
 assert(Math.abs(higher.diff-r.diff-r.revenue/100)<1e-6)
 assert(Math.abs(higher.local-r.local-r.revenue/100)<1e-6)
 assert.equal(simulate({...s,[key]:7,revenue:80}).percent,7)
 assert.equal(simulate({...s,revenue:0}).percent,0)
 assert.equal(simulate({...s,revenue:1}).percent,100)
 assert.equal(simulate({...s,mw:0}).percent,0)
}
assert.equal(simulate({...initial,billing:'Kombination',limit:8,rate:24}).percent,0)
console.log('Vergütung und Aufteilung OK')
