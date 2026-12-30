// Only scheduled refreshes opt into long retries. Interactive requests stay fast.
export async function loadJson(url,label,attempts=1,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 for(let i=0;i<attempts;i++){
  let response
  try{
   response=await fetch(url,{signal:AbortSignal.timeout(attempts===1?85000:50000)})
   if(!response.ok){
    await response.body?.cancel()
    throw Error('HTTP '+response.status)
   }
   return await response.json()
  }catch(error){
   const status=response?.status
   const temporary=!response||response.ok||status===408||status===429||status>=500
   const hint=response?.headers.get('Retry-After')
   const delay=hint ? (Number.isFinite(+hint)?+hint:Math.ceil((Date.parse(hint)-Date.now())/1000)) : 0
   const seconds=Math.max([10,30,60][i]??60,delay||0)
   const message=label+' ('+(i+1)+'/'+attempts+'): '+error.message
   if(!temporary||i+1>=attempts||seconds>60)throw Error(message)
   console.warn(message+' – neuer Versuch in '+seconds+' s')
   await wait(seconds*1000)
  }
 }
}
