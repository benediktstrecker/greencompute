let cache, pending, retry=0
export async function day(){
 const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(Date.now())
 if(cache?.available_from.startsWith(date))return cache
 if(pending)return pending
 if(Date.now()<retry)throw Error('Pause')
 retry=Date.now()+900000
 pending=(async()=>{
 const response=await fetch('https://api.energy-charts.info/v2/price?bzn=DE-LU&start='+date+'&end='+date,{signal:AbortSignal.timeout(60000)})
 if(!response.ok)throw Error('Quelle nicht erreichbar')
 const d=await response.json()
 if(!d.available_from.startsWith(date)||d.bidding_zone!=='DE-LU'||d.unit!=='EUR / MWh'||d.interval_minutes!==15||!d.license.includes('CC BY 4.0')||!d.license.includes('SMARD')||!d.data.every(r=>Number.isFinite(r.values.day_ahead_price)))throw Error('Ungültige Daten')
 cache=d
 return d
 })()
 try{return await pending}finally{pending=null}
}
export async function onRequestGet(){
 try{return Response.json(await day(),{headers:{'Cache-Control':'public, max-age=300'}})}
 catch{return new Response(null,{status:503})}
}
