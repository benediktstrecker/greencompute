import {legalUrl} from './Legal'
import {useState} from 'react'
import {places,type Settings,type simulate} from './model'

export type Answers={comment?:string,model?:string,stars?:number,barriers:string[]}
type Selection={answers:Answers,answer:(a:Answers)=>void}
const energyReference='Eine Windanlage mit 5 MW liefert Strom an einen Server mit 250 kW. Bei Börsenpreisen bis 8 ct/kWh zahlt GreenCompute dem Betreiber 5,5 ct für jede lokal genutzte kWh.'
const endpoint=import.meta.env.VITE_FEEDBACK_PATH||'/api/feedback'
const active=location.protocol!=='file:'&&!!endpoint&&/^\/api\/[a-zA-Z0-9_-]+$/.test(endpoint)
export function Payment({answers,answer}:Selection){
 return <fieldset className="payment"><legend>Welche Vergütung würdest du wählen?</legend>
 <div className="models">{[
 ['Festpreis','Der Preis pro kWh aus Kapitel 4.'],
 ['Umsatzanteil','Ein Anteil am Rechenumsatz.'],
 ['Kombination','Halber Festpreis plus der gewählte Umsatzanteil.'],
 ['Keines davon','Kein lokaler Stromverkauf.']
 ].map(([m,description])=><label key={m}><input type="radio" name="Modell" value={m} checked={(answers.model??'Festpreis')===m} onChange={()=>answer({...answers,model:m})}/>{m}<small>{description}</small></label>)}</div>
 </fieldset>
}

export function Feedback({crowd,settings,level,view,span,r,locked,answers,answer}:Selection&{crowd:string,settings:Settings,level:string,view:string,span:string,r:ReturnType<typeof simulate>,locked:string[]}){
 return <Survey crowd={crowd} answers={answers} answer={answer} reference={energyReference} data={{perspektive:'energie',standort:places[settings.site],fachwissen:level,ansicht:view,szenario:settings,zeitraum:span,manuelleFelder:locked,ergebnis:{parkAnteilProzent:r.percent,zahlungParkEUR:r.gross,erzeugungKWh:r.production,kWh:r.declined?0:r.kwh,anlageEUR:r.diff,greenComputeEUR:r.grid-r.local}}}/>
}
export function Survey({crowd,answers,answer,reference,data,options}:Selection&{crowd:string,reference:string,data:Record<string,unknown>,options?:string[]}){
 const [status,set]=useState<'ready'|'pending'|'sent'|'error'>('ready')
 const [consent,agree]=useState(false)
 const [id]=useState(()=>crypto.randomUUID())
 const blocked=status==='pending'||status==='sent'
 function toggle(item:string){
 const rest=answers.barriers.filter(v=>v!=='Keine')
 const barriers=answers.barriers.includes(item)?rest.filter(v=>v!==item):item==='Keine'?['Keine']:[...rest,item]
 answer({...answers,barriers})
 }
 return <form className="panel feedback" onSubmit={async e=>{
 e.preventDefault()
 if(!consent||!active||blocked||answers.stars===undefined||!answers.barriers.length)return
 const payload={version:5,id,consent,...data,referenz:reference,antworten:{Modell:answers.model??(data.perspektive==="energie"?"Festpreis":null),ModellAktivGewählt:answers.model!==undefined,Attraktivität:answers.stars,Hürden:answers.barriers,Kommentar:answers.comment?.trim()||null}}
 set('pending')
 try{
 const response=await fetch(endpoint!,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(15000)})
 if(!response.ok||(await response.json()).ok!==true)throw Error()
 set('sent')
 }catch{set('error')}
 }}>
 <p className="reference">{reference}</p>
 <fieldset disabled={blocked}><legend>Wie attraktiv ist dieses Angebot?</legend>
 <div className="starsVote">{[0,1,2,3,4,5].map(n=><label key={n} className={n<=(answers.stars??-1)?'lit':''}>
 <input type="radio" required name="stars" aria-label={n+(n===1?' Stern':' Sterne')} value={n} checked={answers.stars===n} onChange={()=>answer({...answers,stars:n})}/>
 {n===0?<span>0</span>:<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2 15 8.6 22 9.5 16.8 14.5 18.2 22 12 18.3 5.8 22 7.2 14.5 2 9.5 9 8.6Z"/></svg>}
 </label>)}</div>
 <small aria-live="polite">{answers.stars===undefined?'0 = gar nicht attraktiv · 5 = sehr attraktiv':answers.stars+' von 5 Sternen'}</small></fieldset>
 <fieldset disabled={blocked}><legend>Wo siehst du die größten Hürden?</legend>
 <small>Mehrere Antworten möglich</small>
 <div className="barriers">{(options??['Vergütung','Netzanschluss','Vertragsbedingungen','Technischer Aufwand','Planbarkeit der Abnahme','Sonstiges','Keine']).map(item=><label key={item}><input type="checkbox" checked={answers.barriers.includes(item)} onChange={()=>toggle(item)}/>{item}</label>)}</div>
 </fieldset>
 <label>Was möchtest du uns noch mitgeben? (optional)
 <textarea rows={4} maxLength={1500} disabled={blocked} placeholder="Deine Idee – bitte ohne persönliche Daten." value={answers.comment??''} onChange={e=>answer({...answers,comment:e.target.value})}/></label>
 {active&&<label className="consent"><input type="checkbox" required disabled={blocked} checked={consent} onChange={e=>agree(e.target.checked)}/> Ich willige ein, dass das Team meine Antworten, Erfahrungsstufe und Beispielrechnung für das Studienprojekt bis zu 90 Tage speichert und auswertet. Widerruf jederzeit möglich. <a target="_blank" rel="noopener" href={legalUrl('datenschutz')}>Datenschutz</a></label>}
 <p role="status">{!active?'Offline · Antworten werden nicht gesendet.':status==='error'?'Speichern nicht bestätigt. Bitte erneut versuchen.':status==='sent'?'Danke! Bewahre diese Vorgangsnummer für Rückfragen auf: '+id:''}</p>
 <button className="cta" disabled={!active||!consent||blocked||answers.stars===undefined||!answers.barriers.length} type="submit">{status==='sent'?'Feedback gesendet':status==='pending'?'Wird gesendet …':'Feedback absenden'}</button>
 {crowd&&<a href={crowd}>Zur Crowd-Challenge →</a>}
 </form>
}
