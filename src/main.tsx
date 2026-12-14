import {Legal,legalUrl} from './Legal'
import {Project,Credits} from './Project'
import {Compute} from './Compute'
import {ScrollScale} from './ScrollScale'
import {Energy} from './Energy'
import {useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource-variable/manrope/index.css'
import './style.css'
import './guide.css'
import {Landscape} from './Landscape'

const config = {
  crowdUrl: import.meta.env.VITE_CROWD_URL||'',
  energie: {title:'Energie & Anlagen', question:'Wann lohnt sich die lokale Stromnutzung?', benefit:'Wind- und Solarparks könnten Strom vor Ort verkaufen, wenn die Einspeisung wenig einbringt.'},
  ki: {title:'KI & Rechenleistung', question:'Wie lange kann dein Rechenauftrag warten?', benefit:'Wer beim Start flexibel ist oder Pausen zulässt, könnte für dieselbe Rechenleistung weniger zahlen.'}
}
const offline=location.protocol==='file:'
const home=offline?'./index.html':'/'
const route=offline?new URLSearchParams(location.search).get('seite'):location.pathname.split('/')[1]

const steps=[
 ['Erzeugen','Wenn viel Wind- und Solarstrom auf wenig Nachfrage trifft, kann der Börsenpreis sinken. Für den Park stellt sich dann die Frage, ob er den Strom vor Ort besser nutzen kann.','M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0'],
 ['Rechnen','Ein Server am Park startet einen passenden KI-Auftrag. Lässt der Wind nach, kann er den Zwischenstand speichern und später weiterrechnen, sofern der Auftrag das erlaubt.','M3 3h18v7H3zM3 14h18v7H3zM6 6.5h1M6 17.5h1'],
 ['Profitieren','Der Park erhält Geld für den lokal genutzten Strom. Wer beim Rechnen zeitlich flexibel ist, könnte dafür weniger zahlen. Ob die Erlöse auch die Serverkosten decken, prüfen wir.','M2 17l7-7 4 4 9-10m-7 0h7v7']
]
function Icon({d}:{d:string}){return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7"><path d={d}/></svg>}
function Header(){
 const menu=useRef<HTMLDialogElement>(null)
 const pages=[
 {key:'home',name:'Startseite',url:home,icon:'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z'},
 {key:'energie',name:'Energie',url:offline?'./index.html?seite=energie':'/energie',icon:'M14 2 4 14h7l-1 8 10-12h-7z'},
 {key:'ki',name:'KI-Rechner',url:offline?'./index.html?seite=ki':'/ki',icon:steps[1][2]}
 ].filter(p=>p.key!==(route||'home'))
 const links=[['Konzept','konzept'],['Team','team'],['Vorhaben','vorhaben'],['Offene Fragen','fragen']]
 const buttons=<div className="pageLinks">{pages.map(p=><a key={p.key} className={'to-'+p.key} href={p.url} aria-label={p.name} title={p.name} onClick={()=>menu.current?.close()}><Icon d={p.icon}/><span>{p.name}</span></a>)}</div>
 const [light,set]=useState(()=>{try{return localStorage.getItem('gc-theme')==='light'}catch{return false}})
 document.documentElement.dataset.theme=light?'light':'dark'
 const label=light?'Dunklen Modus aktivieren':'Hellen Modus aktivieren'
 return <header><div className="wrap">
 <button className="menuOpen" aria-label="Menü öffnen" aria-haspopup="dialog" onClick={()=>menu.current?.showModal()}><Icon d="M3 5h18M3 12h18M3 19h12"/></button>
 <dialog ref={menu} className="drawer" aria-label="Seitennavigation" onClick={e=>{if(e.clientX>e.currentTarget.getBoundingClientRect().right)menu.current?.close()}}>
 <div>Navigation<button aria-label="Menü schließen" onClick={()=>menu.current?.close()}><Icon d="M5 5l14 14M19 5 5 19"/></button></div>
 {buttons}
 {links.map(([name,id])=><a key={id} href={home+'#'+id} onClick={()=>menu.current?.close()}>{name}<span aria-hidden="true">→</span></a>)}
 </dialog>
 <a className="brand" aria-label="GreenCompute" href={home}><span className="plug">Green</span><span className="cursor">Compute</span></a>
 <nav>{links.map(([name,id])=><a key={id} href={home+'#'+id}>{name}</a>)}</nav>
 {buttons}
 <button className="theme" aria-label={label} title={label} onClick={()=>{set(!light);try{localStorage.setItem('gc-theme',light?'dark':'light')}catch{}}}>
 <Icon d={steps[0][2]}/><Icon d="M21 14A9 9 0 0110 3a9 9 0 1011 11Z"/></button>
 </div></header>
}
function Home(){return <>
 <section className="hero"><div className="intro wrap">
 <h1><span>Strom</span> im Überfluss.<br/><span className="computeWord">Rechenleistung</span> auf Abruf.</h1>
 <p>Wir wollen flexible KI-Aufträge dann ausführen, wenn am Wind- oder Solarpark günstiger Strom verfügbar ist.</p>
 <div className="actions"><a className="cta" href="#mitmachen">Jetzt mitmachen <Icon d="M12 4v16m-6-6 6 6 6-6"/></a><button type="button" disabled style={{font:'inherit',color:'var(--muted)',background:'transparent',border:'none',padding:0,cursor:'default'}}>Zur Challenge</button></div>
 </div><Landscape/></section>
 <section className="wrap block" id="konzept">
 <h2>So funktioniert GreenCompute</h2>
 <div className="steps">{steps.map(([title,text,path],i)=><article key={title}><div className="step"><Icon d={path}/><small>0{i+1}</small></div><h3>{title}</h3><p>{text}</p></article>)}</div>
 <details><summary>Wann lässt sich der Strom vor Ort nutzen?</summary><p>Ein niedriger Börsenpreis sagt noch nichts darüber aus, ob der Park gerade Strom erzeugt oder abgeregelt wird. Auch der Netzanschluss, die Messung und die Verträge müssen eine lokale Nutzung erlauben.</p></details>
 </section>
 <Project/>
 <section className="wrap block" id="mitmachen"><h2>Jetzt bist du gefragt!</h2>
 <p>Teste ein Beispiel und sag uns, welche Bedingungen für dich passen. Du brauchst kein Vorwissen und kannst beide Seiten erkunden.</p>
 <div className="choices">{(['energie','ki'] as const).map(key=>{
 const item=config[key]
 return <a key={key} className={key} href={offline?'?seite='+key:'/'+key}>
 <div className="tag">{key==='energie'?<Icon d="M14 2 4 14h7l-1 8 10-12h-7z"/>:<Icon d={steps[1][2]}/>}{item.title}</div>
 <h3>{item.question}</h3><p>{item.benefit}</p><strong>Perspektive erkunden →</strong></a>
 })}</div>
 <details><summary>Was passiert mit euren Ideen?</summary><p>Wir prüfen Nutzen, Umsetzbarkeit und Wirtschaftlichkeit. Geeignete Vorschläge fließen ins Geschäftsmodell und in den Finanzplan ein.</p></details></section>
 </>}
function App(){return <><Header/><ScrollScale/><main>{route==="impressum"||route==="datenschutz"?<Legal privacy={route==="datenschutz"}/>:route==="energie"?<Energy home={home} crowd={config.crowdUrl}/>:route==='ki'?<Compute home={home} crowd={config.crowdUrl}/>:<Home/>}</main>
 <footer className="wrap"><strong>GreenCompute · Studienprojekt an der FH Erfurt</strong>
 <Credits/><a href={legalUrl('impressum')}>Impressum</a><a href={legalUrl('datenschutz')}>Datenschutz</a></footer></>}
createRoot(document.getElementById('root')!).render(<App/>)
if(location.hash) requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})))



