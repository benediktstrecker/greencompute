import {Range} from './Range'
import {Sheet,ChapterPreview,useGuide,Walk} from './Guide'
import {Feedback,Payment,type Answers} from './Feedback'
import {SystemIcons} from './SystemIcons'
import {Timeline,type Scale} from './Timeline'
import {Costs} from './Costs'
import {useEffect,useMemo,useState} from 'react'
import {places,snapshot,dataset,initial,simulate,berlin,type Settings} from './model'
import today from '../today.json'
import year from '../year.json'
import './energy.css'

const num=(v:number,n=2)=>v.toLocaleString('de-DE',{maximumFractionDigits:n})
const euro=(v:number)=>num(v)+' €'
const date=(v:string)=>v.split('-').reverse().join('.')
const stamp=(time:number)=>new Date(time).toLocaleString('de-DE',{...berlin,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
function Price(){
 const [now,set]=useState(Date.now)
 useEffect(()=>{const id=setInterval(()=>set(Date.now()),15000);return ()=>clearInterval(id)},[])
 const [daily,update]=useState(today)
 const dayKey=new Date(now).toLocaleDateString('sv-SE',berlin)
 useEffect(()=>{
 if(location.protocol==='file:'||daily.available_from.startsWith(dayKey))return
 const controller=new AbortController()
 const refresh=async()=>{
 try{
 const response=await fetch('/api/day',{signal:controller.signal})
 if(!response.ok)return
 const d=await response.json()
 if(d.available_from?.startsWith(dayKey)&&Array.isArray(d.data))update(d)
 }catch{/* Offline bleibt die Historie nutzbar. */}
 }
 refresh()
 const timer=setInterval(refresh,900000)
 return ()=>{clearInterval(timer);controller.abort()}
 },[dayKey,daily])
 const current=daily.data.find(r=>now>=Date.parse(r.timestamp)&&now<Date.parse(r.timestamp)+900000)
 return <aside>{current?<><small>Day-Ahead · DE/LU · {stamp(Date.parse(current.timestamp))} Uhr</small><strong>{num(current.values.day_ahead_price/10,3)} ct/kWh</strong></>:<><small>Day-Ahead · DE/LU</small><strong>Historische Daten</strong><small>Tagespreis noch nicht verfügbar</small></>}</aside>
}
export function useHistory(){
 const [data,load]=useState(snapshot)
 const {days}=data
 const yesterday=new Date(Date.parse(new Date().toLocaleDateString('sv-SE',berlin))-86400000).toISOString().slice(0,10)
 const outdated=days.at(-1)!==yesterday
 const [fetching,busy]=useState(false)
 useEffect(()=>{
 if(!outdated||location.protocol==='file:')return
 busy(true)
 fetch('/api/year',{cache:'no-store'}).then(async response=>{
 if(!response.ok)return
 const d=await response.json()
 if(!Array.isArray(d.weather)||d.weather.length!==places.length-1||d.weather.some((v:number[][])=>v.length!==d.rows.length/4)||d.end!==yesterday||!Array.isArray(d.rows))return
 const next=dataset(d)
 load(next)
 }).catch(()=>{}).finally(()=>busy(false))
 },[outdated,yesterday])
 return {data,days,outdated,fetching}
}
export function Energy({home,crowd}:{home:string,crowd:string}){
 const {data,days,outdated,fetching}=useHistory()
 const defaults={...initial,days:days.length,end:days.length-1}
 const [input,set]=useState({...initial,limit:8})
 const [firstLevel,first]=useState(-1)
 const [level,setLevel]=useState(-1)
 const guide=useGuide()
 const {visited,chapter,opened,navigate,toggle}=guide
 const [locked,lock]=useState<string[]>([])
 const [windSize,size]=useState(5)
 const [solarSize,pvSize]=useState(2.5)
 const [answers,answer]=useState<Answers>({barriers:[]})
 const levels=['Neu im Thema','Grundkenntnisse','Praxiserfahrung']
 const chapters=['Einstieg','Anlage','Standort','Betrieb','Strompreis','Vergütungsmodell','Feedback']
 const expert=level===2
 const wind=input.source==='wind'
 const mw=wind?windSize:solarSize
 const autoKw=Math.max(25,Math.round(mw*(wind?50:100)/25)*25)
 const [scale,setScale]=useState<Scale>('Jahr')
 const [focusDay,chooseDay]=useState('')
 const selectedDay=days.includes(focusDay)?focusDay:days.at(-1)!
 const months=Array.from(new Set(days.map(d=>d.slice(0,7))))
 const month=selectedDay.slice(0,7)
 const active=scale==='Jahr'?days:scale==='Tag'?[selectedDay]:days.filter(d=>d.startsWith(month))
 const forecastDays=input.site===0?((year as {provisionalDays?:string[]}).provisionalDays??[]).filter(d=>active.includes(d)):[]
 const forecastHint=forecastDays.length?'Deutschlandprofil mit vorläufigen Wind- und Solarprognosen für '+(forecastDays.length<=3?forecastDays.map(date).join(', '):forecastDays.length+' Tage')+'.':''
 const short=scale!=='Jahr'
 const billing=answers.model??"Festpreis"
 const s0={...input,billing,days:active.length,end:days.indexOf(active.at(-1)!),mw,kw:locked.includes('kw')?input.kw:autoKw}
 const before=useMemo(()=>simulate(s0,data),[input,billing,mw,autoKw,s0.kw,data,s0.days,s0.end])
 const possible=before.kwh>0&&before.floor<before.ceiling
 const target=possible?(before.floor+before.ceiling)/2:before.kwh?before.floor:initial.rate
 const rate=locked.includes('rate')?input.rate:Math.min(25,Math.max(0,Math.round(target*10)/10))
 const s={...s0,rate}
 const r=useMemo(()=>simulate(s,data),[before,rate])
 const warnings:Record<string,string>={}
 if(s.kw>s.mw*1000)warnings.kw='Der Server braucht für Volllast mehr als die Anlage liefern kann. Er läuft höchstens in Teillast.'
 if(!short){
 if(!r.kwh)warnings.limit='Kein Strom verfügbar. Erhöhe die Preisgrenze oder wähle einen anderen Zeitraum.'
 else if(!possible)warnings.rate='Bei diesen Kosten gibt es keinen Preis, von dem beide profitieren. Prüfe Betriebszeiten und Standortkosten.'
 else if(billing==="Festpreis"&&rate<=r.floor)warnings.rate='Für die Anlage lohnt sich der Verkauf erst über '+num(r.floor,3)+' ct/kWh.'
 else if(billing==="Festpreis"&&rate>=r.ceiling)warnings.rate='Für GreenCompute lohnt sich der Kauf nur unter '+num(r.ceiling,3)+' ct/kWh.'
 }
 const change=(v:Partial<Settings>)=>{
 const keys=Object.keys(v) as (keyof Settings)[]
 lock(old=>Array.from(new Set([...old,...keys])).filter(key=>v[key as keyof Settings]!==null))
 set(old=>({...old,...v}))
 }


 function reset(){
 setScale('Jahr');chooseDay('');set({...defaults,limit:8});lock([]);size(5);pvSize(2.5);answer({barriers:[]});first(level);navigate(1,true)
 }
 useEffect(()=>{document.title='Energie & Anlagen · GreenCompute'},[])
 function range(key:'aw'|'market'|'fee'|'mw'|'kw'|'limit'|'rate'|'wind'|'pv'|'fixed',label:string,min:number,max:number,step:number,unit:string){
 const field=key==='mw'?s.source+'MW':key
 const defaultValue=key==='mw'?(wind?5:2.5):key==='limit'?8:initial[key]
 const adjustable=key==='kw'||key==='rate'
 return <div className={'dial '+(warnings[key]?'warn':'')}>
 <Range label={label} format={v=>num(v)+' '+unit} aria-describedby={warnings[key]?'warn-'+key:undefined} name={key} min={min} max={max} step={step} value={s[key]} commit={v=>{
 if(key==='mw'){(wind?size:pvSize)(v);lock(old=>Array.from(new Set([...old,s.source+'MW'])))}
 else change({[key]:v})
 }}/>
 <div className="ends"><span>{num(min)} {unit}</span>
 {adjustable&&!locked.includes(key)?<small>Automatisch</small>:<button aria-label={label+' auf Standard zurücksetzen'} disabled={!locked.includes(field)} onClick={()=>{
 lock(old=>old.filter(k=>k!==field))
 if(key==='mw')(wind?size:pvSize)(defaultValue)
 else if(!adjustable)set(old=>({...old,[key]:defaultValue}))
 }}>{adjustable?'↺ Automatik aktivieren':'↺ Auf Standard zurücksetzen'}</button>}<span>{num(max)} {unit}</span></div>
 {warnings[key]&&<p id={'warn-'+key} role="status">{warnings[key]}</p>}</div>
 }
 const span=scale==='Tag'?date(selectedDay):date(days[s.end-s.days+1])+' – '+date(days[s.end])
 const titles=['Wie gut kennst du dich mit Strom aus?','Welche Anlage betreibst du?','Wo befindet sich deine Anlage?','Wann soll der Server laufen?','Welcher Festpreis wäre fair?','Wie verteilt sich der Vorteil?','Wie würdest du dich entscheiden?']
 const descriptions=['Du übernimmst die Rolle eines Anlagenbetreibers. Wähle, wie viel du selbst einstellen möchtest.','Wähle die Energiequelle und ihre Leistung. Der Server passt sich zunächst automatisch an.','Wähle ein Erzeugungsprofil und sieh dir an, wie viel Strom deine Anlage liefern könnte.', 'Verschiebe die Preisgrenze. Je höher sie liegt, desto häufiger kann der Server rechnen.','Vergleiche das Angebot mit dem Erlös, den du sonst für denselben Strom bekommen würdest.','Sieh dir die Rechnung aus beiden Perspektiven an. Alle Tarife sind Beispielannahmen.','Bitte bewerte dasselbe Angebot wie alle anderen Teilnehmenden.']

 const controls=<div className="calendar">
 <div role="group" aria-label="Zeitraum">{(['Jahr','Monat','Tag'] as const).map(t=><button key={t} aria-pressed={scale===t} onClick={()=>setScale(t)}>{t}</button>)}</div>
 <div className="dates">
 {scale==='Monat'&&<select aria-label="Monat auswählen" value={month} onChange={e=>chooseDay(days.find(d=>d.startsWith(e.target.value))!)}>{months.map(m=><option key={m} value={m}>{new Date(m+'-01T12:00Z').toLocaleDateString('de-DE',{...berlin,month:'long',year:'numeric'})}</option>)}</select>}
 {scale==='Tag'&&<input type="date" aria-label="Tag auswählen" min={days[0]} max={days.at(-1)} value={selectedDay} onChange={e=>chooseDay(e.target.value)}/>}
 {scale!=='Tag'&&<span>{span}</span>}
 </div>
 {short&&<small>Die Rechnung gilt nur für {scale==='Tag'?'diesen Tag':'die angezeigten Tage'}. Jahreskosten werden anteilig verteilt.</small>}
 </div>
 const hints=['',(wind?'Wind':'PV')+' · '+num(mw)+(wind?' MW':' MWp')+' · Server '+s.kw+' kW',places[s.site]+' · '+num(r.production/1000,1)+' MWh',
 'Bis '+num(s.limit)+' ct/kWh · '+num(r.hours)+' h Betrieb',num(rate)+' ct/kWh · '+(locked.includes('rate')?'manuell':'automatisch'),
 'Anlage '+euro(r.diff)+' · GreenCompute '+euro(r.grid-r.local),answers.stars!==undefined?answers.stars+' von 5 Sternen':'Gemeinsames Beispiel bewerten']
 const issues=['',warnings.kw,'',warnings.limit,warnings.rate]
 function card(n:number,body:React.ReactNode){
 const open=opened.includes(n)
 const issue=visited>=n&&issues[n]
 return <section className={'part'+(open?' opened':'')+(issue?' conflict':'')} key={n}>
 <h2><button className="lid" id={'lid'+n} aria-expanded={open} aria-controls={'part'+n} disabled={n>visited}
 onClick={()=>toggle(n)}>
 <b>{issue?'!':visited>n?'✓':'0'+n}</b><span>{chapters[n]}<small>{issue||(!open&&visited>=n?hints[n]:titles[n])}</small></span><i aria-hidden="true">{open?'−':'+'}</i>
 </button></h2>
 <div id={'part'+n} hidden={!open} className="inside">
 {open&&<>{n!==5&&<p className="instruction">{descriptions[n]}</p>}{body}
 <Walk n={n} guide={guide} home={home} chapters={chapters}/></>}
 </div></section>
 }
 const place=<><label className="location">Standort<select value={s.site} onChange={e=>change({site:+e.target.value})}>{places.map((p,i)=><option value={i} key={p}>{p}</option>)}</select></label>
 <div className="bar curveTitle"><h2>Geschätzte Erzeugung</h2><strong>{num(r.production/1000,2)} MWh</strong></div>
 {controls}
 <Timeline key={span+scale} r={r} scale={scale} local={!!s.site}/>
 {s.site?<div className="sample">
 <p>Stündliches Wettermodell von <a href="https://open-meteo.com/en/docs/historical-forecast-api">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Die Leistung ist simuliert. Wir verwenden sie für vier Viertelstunden mit jeweils eigenem Börsenpreis.</p>
 <details><summary>Wie wird die Leistung geschätzt?</summary><p>{wind?'Wind in 100 m Höhe. Vereinfachte kubische Kennlinie zwischen 3 und 12 m/s, dann Nennleistung bis unter 25 m/s, pauschal 10 % Verluste.':'Einstrahlung auf eine um 30° geneigte Südfläche im Stundenmittel, multipliziert mit 85 % und bezogen auf 1.000 W/m². Begrenzung auf die Nennleistung.'} Das Beispiel berücksichtigt weder lokale Hindernisse noch technische Ausfälle oder Abregelungen.</p></details>
 </div>:<p>Das deutsche Vergleichsprofil nutzt die viertelstündliche Erzeugung in Deutschland. {forecastHint&&<><strong>{forecastHint}</strong> Die Börsenpreise sind davon unabhängig. </>}Wähle eine Stadt für ein stündliches Wettermodell.</p>}</>


 const hiddenValues:Record<string,string>={
 ...(level===0?{kw:'Servergröße',alternative:'Vermarktung',aw:'Förderwert',fixed:'Vertragspreis'}:{}),
 ...(!expert?{wind:'Wind-Volllaststunden',pv:'PV-Volllaststunden',market:'Marktwert',fee:'Vermarktungskosten',negativeRule:'Regel für negative Preise',stop:'Abschaltung',fees:'Standortkosten'}:{})
 }
 const retained=locked.filter(k=>hiddenValues[k]&&
 (!['wind','pv'].includes(k)||(!s.site&&k===s.source))&&
 (!['market','aw','negativeRule'].includes(k)||s.alternative==='eeg')&&
 (!['stop','fee'].includes(k)||s.alternative!=='fixed')&&
 (k!=='fixed'||s.alternative==='fixed'))
 const comparison=<div className="panel summary"><h2>Dein Beispiel</h2><p>{places[s.site]}</p>{forecastHint&&<small>{forecastHint}</small>}
 <SystemIcons s={s}/>
 {retained.length>0&&<p className="retained">Aus der Detailansicht übernommen · {retained.map(k=>hiddenValues[k]).join(', ')}. Zum Bearbeiten oben die Ansicht wechseln.</p>}
 <dl>{[['Zeitraum',span],['Börsenpreis bis',num(s.limit)+' ct/kWh'],[r.declined?'Modell':'Effektive Vergütung',r.declined?'Kein Verkauf':num(r.effective)+' ct/kWh'],['Lokal genutzter Strom',num(r.declined?0:r.kwh/1000)+' MWh'],['Server-Volllaststunden',num(r.declined?0:r.kwh/s.kw)+' h'],['Vergütung von GreenCompute',euro(r.gross)],['Alternative Vermarktung',euro(r.base)]].filter((_,i)=>visited>=4||i===0||i===3||i===4||(visited===3&&i===1)).map(([label,v])=><div key={label}><dt>{label}</dt><dd>{v}</dd></div>)}</dl>
 {visited>=4&&<div className="miniDeal" aria-live="polite">{[['Anlage',r.diff],['GreenCompute',r.grid-r.local]].map(([label,v])=><div key={label}>{+v<0?'Nachteil':'Vorteil'} {label}<strong className={+v<0?'loss':''}>{euro(+v)}</strong></div>)}</div>}
 {visited>=4&&!opened.includes(4)&&warnings.rate&&<button className="alert" onClick={()=>navigate(4)}>Vergütung prüfen · {warnings.rate}</button>}
 {!opened.includes(1)&&warnings.kw&&<button className="alert" onClick={()=>navigate(1)}>Serverleistung prüfen · {warnings.kw}</button>}
 <p>{visited<3?'Vorläufige Werte mit der Preisgrenze von '+num(s.limit)+' ct/kWh. Im Kapitel Betrieb stellst du sie selbst ein.':'Vergleich vor weiteren Kosten. Die Wirtschaftlichkeit der Server selbst ist offen.'}</p></div>
 return <div className={'wrap energy'+(short?' brief':'')}>
 <div className="bar"><a href={home+'#mitmachen'}>← Zurück zur Startseite</a>
 {chapter>0&&<div className="tools"><button onClick={()=>navigate(0)}>{levels[level]} ändern</button><button className="restart" onClick={reset}>Zurücksetzen</button></div>}</div>
 <div className="heading"><div><div className="tag">Energie & Anlagen · {chapter?'Kapitel '+chapter+' von 6':'Stromverkauf vor Ort'}</div><h1>{chapter?'Dein Strom, deine Rechnung':titles[0]}</h1>{!chapter&&<p>{descriptions[0]}</p>}</div>{chapter>0&&<Price/>}</div>
 {chapter===0&&<>
 <div className="levels">{levels.map((text,i)=><button key={text} aria-pressed={i===level} onClick={()=>{if(firstLevel<0)first(i);setLevel(i);navigate(1)}}>
 <svg width="48" height="40" viewBox="0 0 48 40" aria-hidden="true">{[0,1,2].map(n=><rect key={n} x={n*15+2} y={24-n*10} width="10" height={12+n*10} rx="2" fill={i>=n?'var(--green)':'var(--line)'}/>)}</svg>
 <strong>{text}</strong><p>{['Du wählst Anlage, Standort, Betriebszeiten und Verkaufspreis. Wir erklären die Rechnung Schritt für Schritt.','Du bestimmst auch die Servergröße, die bisherige Vermarktung und den Förderwert.','Du kannst zusätzlich Volllaststunden im Deutschlandprofil, Marktprämie und Standortkosten anpassen.'][i]}</p>
 <span>Auswählen →</span></button>)}</div>
 <p className="common">Wähle deine Stufe, um die sechs Kapitel zu öffnen. Du kannst später wechseln.</p><ChapterPreview chapters={chapters}/></>}

 {chapter>0&&<div className="ladder"><div className="stack">
 {card(1,<><section className="panel settings"><h2>Energiequelle</h2>
 <div className="switches">{(['wind','pv'] as const).map(k=><button key={k} aria-pressed={s.source===k} onClick={()=>change({source:k})}>{k==='wind'?'Wind an Land':'Photovoltaik'}</button>)}</div>
 {range('mw','Anlagenleistung',.5,wind?15:5,.5,wind?'MW':'MWp')}
 <p>{wind?'Zur Orientierung rechnen wir mit 5 MW je Windrad und maximal drei Windrädern.':'Im Beispiel reicht die installierte Spitzenleistung bis 5 MWp.'}</p>
 {level>0?range('kw','Server inkl. Kühlung',25,1500,25,'kW'):<p>Server mit Kühlung · {s.kw} kW {locked.includes('kw')?'(manuell festgelegt)':'(automatisch)'}</p>}
 {warnings.kw&&level===0&&<p className="loss">{warnings.kw} Wechsle zu Grundkenntnissen, um die Leistung anzupassen.</p>}
 {!s.site&&expert&&range(s.source,'Volllaststunden im Deutschlandprofil',500,4000,100,'h')}
 <details><summary>Wie wird die Servergröße gewählt?</summary><p>Als Beispiel nehmen wir 5 % der Windleistung oder 10 % der PV-Leistung, gerundet auf 25 kW. Das ist eine Startannahme. Sobald du den Regler selbst bewegst, bleibt dein Wert fest.</p></details>
 </section></>)}
 {card(2,<section className="panel settings">{place}</section>)}
 {card(3,<><section className="panel settings">
 <h2>Deine Betriebsregel</h2>
 {range('limit','Börsenpreis bis',-5,20,.5,'ct/kWh')}
 <p>Der Server rechnet, wenn der Börsenpreis höchstens {num(s.limit)} ct/kWh beträgt und die Anlage Strom liefert. Den Preis für den lokalen Verkauf legst du im nächsten Schritt fest.</p>
 <div className="quick">Mögliche Betriebszeit <strong>{num(r.hours)} h</strong></div>
 {warnings.rate&&<p className="loss">{warnings.rate}</p>}
 <p>Im Modell nutzt der Server {num(r.kwh/1000)} MWh {scale==='Tag'?'an diesem Tag':'in '+s.days+' Tagen'}. Günstige Preise allein sagen nichts über eine Abregelung aus.</p>
 </section>
  <section className="panel market"><h2>Börsenstrompreis</h2><p>DE/LU · Day-Ahead in ct/kWh · Ortszeit Berlin</p>
 {controls}
 <Timeline key={span+scale} r={r} scale={scale} limit={s.limit}/>
 <details><summary>Welchen Zeitraum decken die Daten ab?</summary><p>{date(days[0])} – {date(days.at(-1)!)} · {fetching?'Aktualisierung läuft …':outdated?'Gespeicherter Stand. Neuere Tage fehlen.':'Das Jahr bis einschließlich gestern.'} Die Börsenpreise liegen je Viertelstunde vor, das Wetter für die Beispielstandorte stündlich.</p></details>
 <div className="legend"><span>Grenze ≤ {num(s.limit)} ct/kWh</span><span>Negativ · {num(r.negative)} h</span></div>
 <p>Preisgrenze eingehalten für <b>{num(r.cheap)} h</b>. Davon mit Strom aus dem Beispielpark <b>{num(r.hours)} h</b>.</p>
 </section></>)}
 {card(4,<><section className="panel settings"><h2>Dein Festpreis</h2>
 {range('rate','Festpreis am Park',0,25,.1,'ct/kWh')}
 <p>{!r.kwh?'Ohne Strommenge lässt sich kein Preis ableiten.':possible?'Spielraum für beide Seiten · '+num(r.floor,3)+' bis '+num(r.ceiling,3)+' ct/kWh. Die Automatik nimmt die gerundete Mitte.':'Die Automatik orientiert sich am bisherigen Erlös der Anlage.'}</p>
 {level===0?<details><summary>Womit vergleichen wir?</summary>
 <p>{s.alternative==='fixed'?'Fester Vertrag mit '+num(s.fixed)+' ct/kWh.':s.alternative==='spot'?'Verkauf zum Börsenpreis ohne Förderung.':'Verkauf zum Börsenpreis zuzüglich einer beispielhaften Marktprämie von '+num(Math.max(0,s.aw-s.market))+' ct/kWh.'}</p>
 <p>Bei negativen Preisen {s.negativeRule?'entfällt im EEG-Beispiel die Prämie.':'bleibt die Beispielprämie bestehen.'} Für den lokalen Verkauf rechnen wir ohne Prämie.</p></details>:<>
  <h3>Vergütung des Parks</h3>
 <label>Alternative zum lokalen Verkauf<select value={s.alternative} onChange={e=>change({alternative:e.target.value})}><option value="eeg">Direktvermarktung mit EEG</option><option value="spot">Börse ohne Förderung</option><option value="fixed">Feste Vergütung / Vertrag</option></select></label>
 {s.alternative==='fixed'?range('fixed','Fester Erlös',0,25,.1,'ct/kWh'):<>
 {s.alternative==='eeg'&&<>
 {range('aw','Anzulegender Wert',0,20,.1,'ct/kWh')}
 {expert&&range('market','Marktwert der Technologie',0,20,.1,'ct/kWh')}
 <p>Marktprämie im Beispiel <b>{num(Math.max(0,s.aw-s.market))} ct/kWh</b> zusätzlich zum Börsenerlös. Für den lokalen Verkauf setzen wir keine Marktprämie an.</p>
 {expert&&<label><input type="checkbox" checked={s.negativeRule} onChange={()=>change({negativeRule:!s.negativeRule})}/> Keine Prämie bei negativem Börsenpreis</label>}</>}
 {expert&&range('fee','Direktvermarktung',0,2,.05,'ct/kWh')}
 {expert&&<label><input type="checkbox" checked={s.stop} onChange={()=>change({stop:!s.stop})}/> Ohne Abnehmer bei Verlust freiwillig abschalten</label>}</>}
 <details><summary>Erzeugung und EEG-Annahmen</summary>

 <p>Alle Vorgaben sind Beispiele. Der anzulegende Wert ist die Förderbasis. Die Prämie ist die positive Differenz zum energieträgerspezifischen Marktwert. Setze einen passenden Monats- oder Jahresmarktwert ein. Dieser bleibt im Szenario konstant. Der tatsächliche Vertrag kann auch anders abrechnen.</p>
 <p>Die Option für negative Preise bildet den Grundfall ab. Inbetriebnahme, Zuschlag und Übergangsregeln können zu anderen Ergebnissen führen. Förderverlängerungen und Redispatch sind nicht eingerechnet. <a href="https://www.gesetze-im-internet.de/eeg_2014/anlage_1.html">Anlage 1 EEG</a> · <a href="https://www.gesetze-im-internet.de/eeg_2014/__51.html">§ 51</a> · <a href="https://www.gesetze-im-internet.de/eeg_2014/__100.html">§ 100</a></p></details>
 </>}</section></>)}
 {card(5,<><Payment answers={answers} answer={answer}/><Costs s={s} r={r} change={change} expert={expert}/><details className="method"><summary>Wie rechnen wir? Daten und Grenzen</summary>
 <p>Für jede Viertelstunde bis zur Preisgrenze nehmen wir die kleinere Leistung von Park und Server und multiplizieren sie mit 0,25 Stunden. Auch Teillast zählt als Einsatzzeit. Die Volllaststunden ergeben sich aus der Strommenge geteilt durch die Serverleistung.</p>
 {!s.site&&<p>Wir skalieren das deutsche Erzeugungsprofil für {s.source==='wind'?'Wind an Land':'Solarstrom'} auf {num(s.mw)} MW × {num(s[s.source])} Volllaststunden im Jahr und begrenzen die Leistung auf die Parkgröße. Das ist eine Annahme. Der tatsächliche Standort kann stark abweichen.</p>}
 <p>Für dieselbe Strommenge ziehen wir den alternativen Erlös von der GreenCompute-Zahlung ab. Bei freiwilliger Abschaltung begrenzen wir den alternativen Nettoerlös je Viertelstunde auf mindestens null. Wir setzen voraus, dass immer passende Aufträge vorliegen und der Strom lokal genutzt werden darf. Weitere Erlöse, Ausfälle und Kosten außerhalb der gezeigten Positionen sind nicht berücksichtigt. Niedrige Preise belegen keine Abregelung.</p>
 <p>{date(days[0])} bis {date(days[days.length-1])} · {num(data.rows.length)} Viertelstunden. Preise von <a href="https://www.smard.de/home/datennutzung">Bundesnetzagentur | SMARD.de</a>, Erzeugung und API von <a href="https://api.energy-charts.info/">energy-charts.info</a> (Fraunhofer ISE). <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Preise umgerechnet und für die Grafik zusammengefasst. Der Tagespreis ist vom Rechenzeitraum getrennt. </p></details></>)}
 {card(6,<><Feedback crowd={crowd} settings={s} level={levels[firstLevel]} view={levels[level]} span={forecastHint?span+' · '+forecastHint:span} r={r} locked={locked} answers={answers} answer={answer}/></>)}
 </div>
 <Sheet guide={guide} title={visited>=4?euro(r.diff)+' für die Anlage':num(r.kwh/1000,1)+' MWh lokal'}>{comparison}
 </Sheet></div>}
 </div>
}
