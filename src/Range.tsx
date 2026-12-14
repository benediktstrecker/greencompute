import {useRef,useState,type InputHTMLAttributes} from 'react'

// Keep the preview local so a drag never re-renders the calculator.
function useDrag(value:number,commit:(n:number)=>void){
 const [draft,preview]=useState<number>()
 const pointer=useRef<number|null>(null)
 const touch=useRef<{x:number,y:number,axis:'pending'|'scroll'|'drag'}|null>(null)
 const pending=useRef<number|undefined>(undefined)
 function finish(){
  const next=pending.current
  pointer.current=null
  touch.current=null
  pending.current=undefined
  preview(undefined)
  if(next!==undefined&&next!==value)commit(next)
 }
 const input:InputHTMLAttributes<HTMLInputElement>={
  type:'range',value:draft??value,
  onPointerDown(e){
   if(!e.isPrimary||e.button!==0)return
   pointer.current=e.pointerId
   if(e.pointerType==='touch'){
    // Suppress native track jumps. CSS pan-y still lets the browser scroll.
    e.preventDefault()
    touch.current={x:e.clientX,y:e.clientY,axis:'pending'}
   }
   e.currentTarget.setPointerCapture(e.pointerId)
  },
  onPointerMove(e){
   const gesture=touch.current
   if(!gesture||pointer.current!==e.pointerId)return
   const dx=Math.abs(e.clientX-gesture.x),dy=Math.abs(e.clientY-gesture.y)
   if(gesture.axis==='pending'){
    if(dy>=7&&dy*1.5>=dx)gesture.axis='scroll'
    else if(dx>=10&&dx>dy*1.5)gesture.axis='drag'
   }
   if(gesture.axis!=='drag')return
   const el=e.currentTarget
   const box=el.getBoundingClientRect()
   const radius=el.closest('.doubleRange')?12:8
   const fraction=Math.max(0,Math.min(1,(e.clientX-box.left-radius)/(box.width-2*radius)))
   // Let the browser apply min, max and step, including fractional steps.
   el.valueAsNumber=Number(el.min)+fraction*(Number(el.max)-Number(el.min))
   pending.current=el.valueAsNumber
   preview(el.valueAsNumber)
  },
  onChange(e){
   if(touch.current)return
   const n=e.currentTarget.valueAsNumber
   if(pointer.current===null)commit(n)
   else {pending.current=n;preview(n)}
  },
  onPointerUp(e){if(pointer.current===e.pointerId)finish()},
  onPointerCancel(e){
   if(pointer.current!==e.pointerId)return
   pending.current=undefined
   finish()
  },
  onLostPointerCapture(e){if(pointer.current===e.pointerId)finish()},
  onBlur:finish
 }
 return {input,current:draft??value}
}

type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'>&{
 label:string,value:number,format:(v:number)=>string,commit:(v:number)=>void
}
export function Range({label,value,commit,format,...props}:Props){
 const {input,current}=useDrag(value,commit)
 const text=format(current)
 return <label className="range"><span>{label}<strong>{text}</strong></span>
 <input {...props} {...input} aria-label={label} aria-valuetext={text}/></label>
}

const clock=(h:number)=>String(h).padStart(2,'0')+':00'
export function DailyRange({from,to,update}:{from:number,to:number,update:(p:{from?:number,to?:number})=>void}){
 const left=useDrag(from,n=>update({from:Math.min(n,to-1)}))
 const right=useDrag(to,n=>update({to:Math.max(n,from+1)}))
 const a=Math.min(left.current,to-1),b=Math.max(right.current,from+1)
 const start=a/24*100+'%',end=b/24*100+'%'
 return <>
 <div className="bar"><strong>Täglich · Ortszeit Berlin</strong><b>{clock(a)} – {clock(b)} Uhr</b></div>
 <div className="doubleRange" style={{background:'linear-gradient(to right,var(--line) '+start+',var(--blue) '+start+' '+end+',var(--line) '+end+')'}}>
 <input {...left.input} aria-label="Beginn" aria-valuetext={clock(a)} min="0" max="24" value={a}/>
 <input {...right.input} aria-label="Ende" aria-valuetext={clock(b)} min="0" max="24" value={b}/>
 </div></>
}
