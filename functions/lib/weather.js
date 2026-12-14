import locations from '../../sites.json' with {type:'json'}
const sites=locations.map(([,lat,lon])=>[lat,lon])
const iso=t=>new Date(t).toISOString().slice(0,10)
export async function weather(year,previous,source){
 const n=year.rows.length/4
 const prior=previous?.weather
 const skip=prior?(year.start-previous.start)/3600000:0
 const profiles=sites.map((_,i)=>skip>=0?prior?.[i]?.slice(skip,skip+n)??[]:[])
 for(const len of new Set(profiles.map(p=>p.length))){
 if(len===n)continue
 const from=year.start+len*3600000
 const indices=profiles.flatMap((p,i)=>p.length===len?[i]:[])
 const batch=indices.map(i=>sites[i])
 let data=source?.length===sites.length?indices.map(i=>source[i]):source
 if(!source){
 const params=new URLSearchParams({latitude:batch.map(a=>a[0]).join(','),longitude:batch.map(a=>a[1]).join(','),start_date:iso(from),end_date:iso(year.start+n*3600000),hourly:'wind_speed_100m,global_tilted_irradiance',tilt:'30',azimuth:'0',wind_speed_unit:'ms',timeformat:'unixtime'})
 const res=await fetch('https://historical-forecast-api.open-meteo.com/v1/forecast?'+params,{signal:AbortSignal.timeout(85000)})
 if(!res.ok)throw Error('Open-Meteo '+res.status)
 const response=await res.json()
 data=Array.isArray(response)?response:[response]
 }
 for(const [idx,[lat,lon]] of batch.entries()){
 const i=indices[idx]
 const {latitude,longitude,hourly:h,hourly_units:u}=data[idx]
 if(Math.abs(latitude-lat)>.25||Math.abs(longitude-lon)>.25||u.wind_speed_100m!=='m/s'||u.global_tilted_irradiance!=='W/m²')throw Error('Wetterdaten prüfen')
 const start=h.time.indexOf(from/1000)
 for(let j=start;profiles[i].length<n;j++){
 // Wind zum Stundenanfang, Einstrahlung als Mittel der vorangegangenen Stunde am Stundenende
 const v=h.wind_speed_100m[j],g=h.global_tilted_irradiance[j+1]
 if(h.time[j]!==year.start/1000+3600*profiles[i].length||h.time[j+1]!==h.time[j]+3600||!Number.isFinite(v)||!Number.isFinite(g))throw Error('Wetterdaten unvollständig')
 profiles[i].push([v,g])
 }
 }
 }
 return profiles
}
