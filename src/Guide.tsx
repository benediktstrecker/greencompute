import {useEffect,useLayoutEffect,useState,useRef,type ReactNode} from 'react'

export function useGuide(){
 const firstPosition=useRef<number|null>(null)
 const [visited,visit]=useState(1)
 const [chapter,jump]=useState(0)
 const [opened,open]=useState<number[]>([])
 const [sequence,focus]=useState(0)
 const [mobile,expand]=useState(false)
 function navigate(n:number,reset=false){
 if(chapter===0&&n===1)firstPosition.current=document.querySelector('.chapterPreview')?.getBoundingClientRect().top??null
 visit(old=>reset?1:Math.max(old,n))
 jump(n)
 open(old=>reset?[1]:n&&!old.includes(n)?[...old,n]:old)
 focus(x=>x+1)
 expand(false)
 }
 function toggle(n:number){
 if(opened.includes(n))open(old=>old.filter(i=>i!==n))
 else navigate(n)
 }
 useLayoutEffect(()=>{
 if(chapter===0){if(sequence)window.scrollTo({top:0});return}
 const el=document.getElementById('lid'+chapter)
 el?.focus({preventScroll:true})
 if(firstPosition.current!==null){
 const oldTop=firstPosition.current
 firstPosition.current=null
 el?.scrollIntoView({block:'start',behavior:'instant'})
 const list=el?.closest('.ladder')
 if(list&&!matchMedia('(prefers-reduced-motion: reduce)').matches)list.animate([{transform:'translateY('+Math.max(0,oldTop-list.getBoundingClientRect().top)+'px)',opacity:.45},{transform:'translateY(0)',opacity:1}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'})
 return
 }
 el?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 },[sequence,chapter])
 return {visited,chapter,opened,navigate,toggle,mobile,expand}
}
type Guide=ReturnType<typeof useGuide>
export function Sheet({guide,title,children}:{guide:Guide,title:string,children:ReactNode}){
 const {mobile,expand}=guide
 useEffect(()=>{
 if(!mobile)return
 const media=matchMedia('(max-width:900px)')
 const close=()=>expand(false)
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape')close()}
 media.addEventListener('change',close)
 window.addEventListener('keydown',key)
 return ()=>{media.removeEventListener('change',close);window.removeEventListener('keydown',key)}
 },[mobile,expand])
 return <>{mobile&&<div className="shade" onClick={()=>expand(false)}/>}
 <aside className={'running'+(mobile?' expanded':'')} aria-label="Zusammenfassung">
 <button className="mobileToggle" aria-expanded={mobile} aria-controls="summaryData" onClick={()=>expand(!mobile)}>
 <span>{mobile?'Dein Beispiel':title}</span><b>{mobile?'Einklappen ﹀':'Details ︿'}</b></button>
 <div id="summaryData" className="runningBody">{children}</div></aside></>
}
export function Walk({guide,n,home,chapters,compute=false}:{guide:Guide,n:number,home:string,chapters:string[],compute?:boolean}){
 const last=n===chapters.length-1
 const route=compute?'energie':'ki'
 return <div className="walk"><button onClick={()=>guide.navigate(n-1)}>← Zurück</button>
 {last?<div className="finish"><a href={home}>Zur Startseite</a>
 <a className="cta" href={location.protocol==='file:'?'?seite='+route:'/'+route}>{compute?'Perspektive Energie erkunden':'Perspektive KI-Rechenleistung erkunden'} →</a></div>
 :<button className="cta next" onClick={()=>guide.navigate(n+1)}>Weiter · {chapters[n+1]} →</button>}</div>
}
export function ChapterPreview({chapters}:{chapters:string[]}){
 return <div className="chapterPreview">
 {chapters.slice(1).map((label,i)=><section className="part" key={label}>
 <button className="lid" disabled><b>0{i+1}</b>{label}<i aria-hidden="true">+</i></button></section>)}
 </div>
}
