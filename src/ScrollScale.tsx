import {useEffect,useState} from 'react'
export function ScrollScale(){
 const [percent,set]=useState(-1)
 useEffect(()=>{
 const measure=()=>{
 const max=document.documentElement.scrollHeight-innerHeight
 set(max<2?-1:Math.min(100,Math.max(0,Math.round(scrollY/max*100))))
 }
 const observer=new ResizeObserver(measure)
 observer.observe(document.body)
 window.addEventListener('scroll',measure,{passive:true})
 window.addEventListener('resize',measure)
 measure()
 return ()=>{observer.disconnect();window.removeEventListener('scroll',measure);window.removeEventListener('resize',measure)}
 },[])
 return percent<0?null:<div className="ruler" role="progressbar" aria-label="Scrollposition der Seite" aria-valuenow={percent}>
 {Array.from({length:51},(_,i)=><i key={i} className={2*i<=percent?'passed':''}/>)}
 <span style={{top:'clamp(16px, '+percent+'%, calc(100% - 16px))'}}>{percent}%</span></div>
}
