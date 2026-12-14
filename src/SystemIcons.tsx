import type {Settings} from './model'
export function SystemIcons({s}:{s:Settings}){
 const wind=s.source==='wind'
 return <div className="machines">
 <div><svg viewBox="0 0 80 68" aria-hidden="true">{wind?<g>
 <path d="M38 31 36 62H44L42 31M27 62H53"/>
 {[0,120,240].map(a=><path key={a} transform={'rotate('+(a+12)+' 40 27)'} d="M38 23 37 17 40 2 42 17 42 23Z" fill="currentColor"/>)}
 <circle cx="40" cy="27" r="4"/></g>:<g>
 <path d="M14 13H66L75 50H5ZM40 13V50M27 13 22 50M53 13 58 50M11 25H69M8 37H72M36 50V60M44 50V60M24 60H56"/></g>}</svg>
 <small>{wind?'Wind an Land':'Photovoltaik'}</small><strong>{s.mw.toLocaleString('de-DE')} {wind?'MW':'MWp'}</strong></div>
 <span aria-hidden="true">→</span>
 <div><svg viewBox="0 0 80 68" aria-hidden="true">{[7,26,45].map(y=><g key={y} transform={'translate(12 '+y+')'}>
 <rect width="56" height="16" rx="3"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><path d="M16 8H19M34 8H48"/></g>)}</svg>
 <small>Server inkl. Kühlung</small><strong>{s.kw.toLocaleString('de-DE')} kW</strong></div>
 </div>
}
