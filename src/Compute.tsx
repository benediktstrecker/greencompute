import {useEffect,useMemo,useState,type ReactNode} from 'react'
import {ChapterPreview,useGuide,Walk,Sheet} from './Guide'
import {useHistory} from './Energy'
import {output,initial,places,berlin} from './model'
import {baseline,quantities,estimate,suggestedDeadline,rates,jobs,normalize,liveCoverage,evaluate,type Job} from './computeModel'
import {Survey,type Answers} from './Feedback'
const levels=['Neu im Thema','Grundkenntnisse','Praxiserfahrung']
const chapters=['','Auftrag','Rechenbedarf','Zeitfenster','Kostenvergleich','Standortbeispiel','Feedback']
const questions=['','Was möchtest du berechnen?','Wie viel Rechenzeit brauchst du?','Wie flexibel ist der Zeitplan?','Was kostet dein Auftrag?','Wann hätte der Strom vor Ort gereicht?','Würdest du flexibel buchen?']
const euro=(v:number)=>v.toLocaleString('de-DE',{style:'currency',currency:'EUR'})
const fmt=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:2})
const day=(time:number)=>new Date(time).toLocaleDateString('de-DE',berlin)
const gpuSource='https://www.scaleway.com/en/pricing/gpu/'
export function Compute({home,crowd}:{home:string,crowd:string}){
 const guide=useGuide()
 const {visited,chapter,opened,navigate,toggle}=guide
 const {data,outdated,fetching}=useHistory()
 const [level,setLevel]=useState(-1)
 const [first,record]=useState(-1)
 const [s,set]=useState<Job>(baseline)
 const [manual,lock]=useState<string[]>([])
 const [answers,answer]=useState<Answers>({barriers:[]})
 const expert=level===2
 const live=s.job===2
 const gpu=2**s.group
 const runtime=s.hours
 const quantity=quantities[s.job]
 const predicted=estimate(s.job,s.quantity,s.group)
 const clock=(h:number)=>String(h).padStart(2,'0')+':00'
 const windowText=clock(s.from)+' – '+clock(s.to)+' Uhr'
 const duration=(h:number)=>h===0?'sofort':[Math.floor(h)?Math.floor(h)+' Std.':'',h%1?Math.round(h%1*60)+' Min.':''].filter(Boolean).join(' ')
 const [history,save]=useState<Record<number,{s:Job,manual:string[]}>>({})
 const reference=rates[s.group]
 const period=day(data.start)+' – '+day(data.rows.at(-1)!.time)
 useEffect(()=>{document.title='KI & Rechenleistung · GreenCompute'},[])
 function update(p:Partial<Job>,resetKey?:string){
 if(p.job!==undefined){
 if(p.job===s.job)return
 save({...history,[s.job]:{s,manual}})
 const cached=history[p.job]
 const specific=['quantity','pause','deadline','hours','wait']
 const next={...s,job:p.job,quantity:cached?.s.quantity??quantities[p.job].initial,pause:cached?.s.pause??p.job===0}
 const keys=[...manual.filter(k=>!specific.includes(k)),...(cached?.manual??[]).filter(k=>specific.includes(k))]
 if(cached)Object.assign(next,{wait:cached.s.wait,hours:cached.s.hours,deadline:cached.s.deadline})
 lock(keys);set(normalize(next,keys));return
 }
 const keys=Array.from(new Set([...manual,...Object.keys(p)])).filter(k=>k!==resetKey)
 lock(keys);set(normalize({...s,...p},keys))
 }
 function reset(){save({});set(baseline);lock([]);answer({barriers:[]});navigate(1,true)}
 const starts=useMemo(()=>data.rows.flatMap((r,i)=>i===0||r.date!==data.rows[i-1].date?[i]:[]),[data])
 const slots=useMemo(()=>{
 const park={...initial,mw:5,source:s.source}
 const weather=data.weather[s.site-1]
 return data.rows.map((row,i)=>row.price<=s.limit&&output(park,weather[Math.floor(i/4)])>=s.kw)
 },[data,s.site,s.source,s.limit,s.kw])
 const available=useMemo(()=>slots.filter(Boolean).length/4,[slots])
 const result=useMemo(()=>evaluate({...s,pause:s.pause&&!live},slots,starts),[slots,s,starts,live])
 const alternative=useMemo(()=>evaluate({...s,pause:!s.pause},slots,starts),[s,slots,starts])
 const {median,ref,flex,saving}=result
 const {count,attempts}=live?liveCoverage(slots,starts,s.from,s.to):result
 const valid=s.deadline>=runtime
 const feasible=!live&&count>0
 const success=fmt(count/attempts*100)+' %'
 const info=['',jobs[s.job],gpu+' × L4 · '+fmt(runtime)+' h',live?windowText:fmt(s.deadline)+' h Frist · '+(s.pause?'Pausen möglich':'am Stück'),live?euro(ref)+' pro Tag':valid?euro(flex)+' pro Auftrag':'Frist zu kurz',places[s.site]+' · '+success+' abgedeckt',answers.stars===undefined?'Angebot einschätzen':answers.stars+' von 5 Sternen']
 const controls=(key:'quantity'|'hours'|'deadline'|'limit'|'wait'|'extra'|'restart'|'kw',label:string,min:number,max:number,step:number,unit:string)=>{
 const value=s[key]
 const def=key==='quantity'?quantity.initial:key==='hours'?predicted:key==='deadline'?suggestedDeadline(s.hours):key==='wait'?suggestedDeadline(runtime)-runtime:key==='kw'?[1,1.5,2,3][s.group]:baseline[key]
 return <div className={'dial '+(key==='deadline'&&value<runtime?'warn':'')}><label className="range"><span>{label}<strong>{fmt(value)} {unit}</strong></span>
 <input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e=>update({[key]:Number(e.target.value)})}/></label>
 <div className="ends"><span>{fmt(min)} {unit}</span><button disabled={!manual.includes(key)} onClick={()=>{update({[key]:def},key)}}>↺ Auf Standard zurücksetzen</button><span>{fmt(max)} {unit}</span></div></div>
 }
 function card(n:number,body:ReactNode){
 const open=opened.includes(n)
 return <section key={n} className={'part'+(open?' opened':'')+(n===3&&!live&&s.deadline<runtime?' conflict':'')}>
 <h2><button className="lid" id={'lid'+n} aria-expanded={open} aria-controls={'part'+n} disabled={n>visited} onClick={()=>toggle(n)}>
 <b>{visited>n?'✓':'0'+n}</b><span>{chapters[n]}<small>{!open&&visited>=n?info[n]:questions[n]}</small></span><i aria-hidden="true">{open?'−':'+'}</i></button></h2>
 <div id={'part'+n} className="inside" hidden={!open}>{open&&<>{body}<Walk n={n} guide={guide} home={home} chapters={chapters} compute/></>}</div></section>
 }
 const summary=<div className="panel summary"><h2>Dein Rechenauftrag</h2>
 <div className="computeIcon"><svg viewBox="0 0 80 60" aria-hidden="true"><rect x="17" y="7" width="46" height="46" rx="6"/><rect x="26" y="16" width="28" height="28" rx="3"/>{[0,1,2,3].map(i=><path key={i} transform={'rotate('+90*i+' 40 30)'} d="M25 1v6M35 1v6M45 1v6M55 1v6"/>)}</svg><strong>{gpu} × NVIDIA L4</strong><small>{jobs[s.job]}</small></div>
 <dl><div><dt>Rechenzeit</dt><dd>{fmt(runtime)} h</dd></div><div><dt>GPU-Stunden</dt><dd>{fmt(runtime*gpu)}</dd></div>
 {visited>=3&&<div><dt>{live?'Täglich':'Frist'}</dt><dd>{live?windowText:fmt(s.deadline)+' h'}</dd></div>}
 {visited>=5&&!live&&<div><dt>Frist eingehalten</dt><dd>{success}</dd></div>}</dl>
 <div className="miniDeal"><div>{live?'Pro Tag':'Regulär'}<strong>{euro(ref)}</strong></div>{visited>=4&&<div>{live?'30 Tage':'GreenCompute'}<strong>{live?euro(ref*30):valid?euro(flex):'Frist zu kurz'}</strong></div>}</div><p>Nettopreise im Modell. Standort und Wetter ändern den Preis nicht.</p></div>
 return <div className="wrap energy compute">
 <div className="bar"><a href={home+'#mitmachen'}>← Zurück zur Startseite</a>
 {chapter>0&&<div className="tools"><button onClick={()=>navigate(0)}>{levels[level]} ändern</button><button className="restart" onClick={reset}>Zurücksetzen</button></div>}</div>
 <div className="heading"><div><div className="tag">KI & Rechenleistung · {chapter?'Kapitel '+chapter+' von 6':'Perspektive Rechenkunden'}</div>
 <h1>{chapter?'Wie flexibel ist dein Auftrag?':'Wie gut kennst du dich mit GPU-Servern aus?'}</h1>
 <p>{chapter?'Teste, wie sich Wartezeit und Unterbrechungen auf deinen Auftrag auswirken.':'Du brauchst Rechenleistung. Entscheide, wie viel du selbst einstellen möchtest.'}</p></div></div>
 {!chapter?<><div className="levels">{levels.map((text,i)=><button key={text} aria-pressed={i===level} onClick={()=>{if(first<0)record(i);setLevel(i);navigate(1)}}>
 <svg width="48" height="40" viewBox="0 0 48 40" aria-hidden="true">{[0,1,2].map(n=><rect key={n} x={n*15+2} y={24-n*10} width="10" height={12+n*10} rx="2" fill={i>=n?'var(--green)':'var(--line)'}/>)}</svg>
 <strong>{text}</strong><p>{['Wähle ein Beispiel und entscheide, wie lange du auf das Ergebnis warten kannst.','Vergleiche den Zeitbedarf und die Kosten verschiedener GPU-Konfigurationen.','Passe zusätzlich Preisgrenze, Neustartzeit, Leistung und Nebenkosten an.'][i]}</p><span>Auswählen →</span></button>)}</div>
 <p className="common">Wähle deine Stufe, um die sechs Kapitel zu öffnen. Du kannst später wechseln.</p><ChapterPreview chapters={chapters}/></>:
 <div className="ladder"><div className="stack">
 {card(1,<><div className="jobOptions">{jobs.map((j,i)=><button key={j} aria-pressed={s.job===i} onClick={()=>update({job:i})}><strong>{j}</strong><small>{['Aus Texten Bilder erzeugen, etwa für einen Katalog. Zwischen Bildern kann der Server pausieren.','Einem Sprachmodell mit Fragen und passenden Antworten den Stil deines Kundendienstes beibringen.','Ein Chatdienst soll täglich zu festen Zeiten sofort antworten.'][i]}</small></button>)}</div>
 <section className="settings">
 {live?<div className="daily">
 <div className="bar"><strong>Täglich · Ortszeit Berlin</strong><b>{windowText}</b></div>
 <div className="doubleRange" style={{background:'linear-gradient(to right,var(--line) '+s.from/24*100+'%,var(--blue) '+s.from/24*100+'% '+s.to/24*100+'%,var(--line) '+s.to/24*100+'%)'}}>
 <input aria-label="Beginn" aria-valuetext={clock(s.from)} type="range" min="0" max="24" value={s.from} onChange={e=>update({from:Math.min(+e.target.value,s.to-1)})}/>
 <input aria-label="Ende" aria-valuetext={clock(s.to)} type="range" min="0" max="24" value={s.to} onChange={e=>update({to:Math.max(+e.target.value,s.from+1)})}/>
 </div><div className="ends"><span>00:00</span><button onClick={()=>{update({from:8,to:18});lock(old=>old.filter(k=>k!=='from'&&k!=='to'))}}>↺ 08–18 Uhr</button><span>24:00</span></div></div>
 :controls('quantity',quantity.label,quantity.min,quantity.max,quantity.step,quantity.unit)}
 <div className="quick">{live?'Pro Tag':fmt(s.quantity)+' '+quantity.unit} · {gpu} × L4<strong>{duration(runtime)}</strong></div>
 <p>{live?'Der Server bleibt auch dann reserviert, wenn gerade niemand schreibt.':s.job===0?'Für 1.500 Bilder planen wir auf einem Grafikprozessor (GPU) etwa eine Stunde ein.':'Für 1.000 Frage-Antwort-Paare planen wir auf einem Grafikprozessor (GPU) rund 85 Minuten ein.'} {manual.includes('hours')?'Deine eigene Laufzeit ist fest eingestellt. In Kapitel 2 kannst du die Automatik wieder einschalten.':'Die Rechenzeit passt sich automatisch an.'}</p>
 </section></>)}
 {card(2,<section className="settings"><p>Eine GPU ist ein Grafikprozessor, der viele Berechnungen gleichzeitig ausführen kann. Eine GPU-Stunde bedeutet eine Stunde Nutzung eines solchen Prozessors.</p>
 <h3>Wie viele GPUs sollen gleichzeitig arbeiten?</h3>
 <div className="gpuChoices">{rates.map((price,i)=><button key={i} aria-pressed={i===s.group} onClick={()=>update({group:i})}>
 <span aria-hidden="true">{Array.from({length:2**i},(_,k)=><i key={k}/>)}</span><b>{2**i} × L4</b><small>{euro(price)} / h</small></button>)}</div>
 <p>Der Preis gilt für den ganzen Server. Mehr GPUs kosten pro Stunde mehr. {live?'Die Betriebszeit bleibt gleich.':'Sie teilen sich die Arbeit, brauchen aber Zeit für die Abstimmung.'}</p>
 <p>{live?'Für '+s.quantity+' Stunden Verfügbarkeit läuft der Server '+s.quantity+' Stunden. Zusätzliche GPUs erhöhen die mögliche Kapazität.':(s.job===0?fmt(s.quantity)+' Bilder × 2,4 Sekunden pro Bild':fmt(s.quantity)+' Paare × 512 Textbausteine × 3 Durchgänge bei 300 Textbausteinen pro Sekunde')+' ergeben auf einer L4 rund '+duration(estimate(s.job,s.quantity,0))+'.'} {!live&&gpu>1&&'Verteilt auf '+gpu+' GPUs schätzen wir '+duration(predicted)+'.'}</p>
 {!live&&controls('hours','Laufzeit auf der gewählten Instanz',.25,72,.25,'h')}
 {manual.includes('hours')&&<p>Eigene Laufzeit aktiv. Die automatische Schätzung liegt bei {duration(predicted)}.</p>}
 <div className="quick">{gpu} GPU × {fmt(runtime)} Stunden <strong>{fmt(gpu*runtime)} GPU-h</strong></div>
 <p>Du mietest den ganzen Server für {duration(runtime)}. Bei {euro(reference)} pro Stunde kostet das regulär {euro(runtime*reference)} netto. {live?'':'Wartezeit kommt später hinzu und kostet in diesem Beispiel nichts.'}</p>
 {!live&&<details><summary>Woher kommt die Schätzung?</summary>
 {s.job===0?<p>Ein <a href="https://gpubattle.com/guides/sd-1-5-gpu-benchmarks">Test mit Stable Diffusion 1.5</a> ergab 2,09 Sekunden je Bild auf einer L4 bei 512 × 512 Pixeln und 30 Schritten. Wir rechnen mit etwas Puffer. Größere Bilder können deutlich länger dauern.</p>:<p>Wir nehmen 512 Textbausteine (Tokens) je Paar und drei Durchgänge an. Ein <a href="https://huggingface.co/Hikmet58/qwen3-4b-unsloth-qlora-l4-bench">QLoRA-Test mit Qwen3-4B</a> auf einer L4 erreichte je nach Software rund 273 bis 359 Tokens pro Sekunde bei einer Sequenz pro Schritt.</p>}
 <p>Jede weitere GPU bringt im Modell {s.job===0?90:60} % der Leistung der ersten hinzu. Das ist eine Annahme für die Aufteilung der Arbeit. Wir runden auf volle Viertelstunden auf. Für dein Projekt kannst du die Laufzeit aus einem Testlauf eintragen.</p></details>}</section>)}
 {card(3,live?<p>Du brauchst täglich von {clock(s.from)} bis {clock(s.to)} Uhr eine feste Reservierung. Weil Start und Ende feststehen, entfällt der Flex-Rabatt.</p>:<section className="settings">
 <div className="switches"><button aria-pressed={!s.pause} onClick={()=>update({pause:false})}>Am Stück</button><button aria-pressed={s.pause} onClick={()=>update({pause:true})}>Pausen erlaubt</button></div>
 {s.pause?<><p>Der Server darf später beginnen und zwischendurch anhalten. Die Frist läuft ab Auftragseingang und umfasst alle Pausen.</p>
 {controls('deadline','Fertig nach spätestens',.25,168,.25,'h')}
 {valid?<p>Nach {duration(runtime)} Rechenzeit bleiben {fmt(s.deadline-runtime)} h für Wartezeit und Pausen. Jeder Neustart braucht {s.restart} Minuten.</p>:<p className="loss">Die Frist ist kürzer als die reine Rechenzeit. Wähle mehr Zeit oder mehr GPUs.</p>}
 {expert&&controls('restart','Zeit je Wiederaufnahme',0,60,15,'min')}</>:<>
 <p>Nach dem Start läuft der Auftrag {duration(runtime)} ohne Pause.</p>
 {controls('wait','Wie lange darf der Start warten?',0,168,.25,'h')}
 <p>Wir starten {s.wait?'spätestens nach '+duration(s.wait):'sofort'}. Dein Ergebnis ist spätestens nach {duration(s.deadline)} fällig.</p></>}
 {valid&&<div className="quick">Flex-Rabatt im Beispiel<strong>{s.discount} %</strong></div>}
 <details><summary>Wie entsteht der Rabatt?</summary><p>Wir ziehen die Rechenzeit von der Frist ab. Ab 1, 6, 24 oder 72 Stunden Spielraum gibt es im Beispiel 5, 10, 15 oder 20 % Rabatt. Sind Pausen erlaubt, kommen ab einer Stunde Spielraum 5 Prozentpunkte hinzu.</p></details></section>)}
 {card(4,<section className="settings"><h2>{live?'Kosten der täglichen Reservierung':'Preis für den fertigen Auftrag'}</h2>
 <p>{gpu} × L4 · {fmt(runtime)} h × {euro(reference)} je Serverstunde = <b>{euro(ref)}</b> netto{live?' pro Tag':''}.</p>
 {live?<><div className="quick">30 Tage · {fmt(runtime*30*gpu)} GPU-Stunden<strong>{euro(ref*30)}</strong></div><p>Wir rechnen mit 30 gleich langen Betriebstagen. Auch während ruhiger Zeiten bleiben die GPUs für dich reserviert.</p></>:!valid?<p>Bitte verlängere die Frist in Kapitel 3, damit wir den Flexpreis berechnen können.</p>:<>
 {expert&&controls('extra','Zusätzliche Kosten bei GreenCompute',0,100,1,'€')}
 <div className="deal"><div>Regulär<strong>{euro(ref)}</strong></div><div>GreenCompute<strong>{euro(flex)}</strong></div></div>
 <p>{s.discount} % Rabatt auf die Rechenzeit plus {euro(s.extra)} Nebenkosten. {saving>=0?'Du sparst ':'Mehrkosten je Auftrag '}{euro(Math.abs(saving))}.</p>
 <p>Wir berechnen nur die produktive Zeit. Wartezeiten und Neustarts trägt GreenCompute. Das ist ein Tarifbeispiel ohne Lieferzusage. Im nächsten Kapitel kannst du die Stromversorgung prüfen.</p></>}
 <details><summary>Marktpreise und Abrechnung</summary><p><a href={gpuSource}>Scaleway, PAR-1, L4-{gpu}-24G</a> · Listenpreis netto, recherchiert am 14.12.2026. Speicher, Datenübertragung und IP-Adressen sind im Vergleich nicht separat kalkuliert. Speicher kann <a href="https://www.scaleway.com/en/docs/instances/reference-content/understanding-instance-pricing/">auch nach dem Ausschalten Kosten verursachen</a>.</p>
 <p><a href="https://docs.cloud.google.com/kubernetes-engine/docs/concepts/consumption-option">Google Cloud</a> unterscheidet flexible Starts und unterbrechbare Ressourcen. Bei Unterbrechungen helfen <a href="https://docs.aws.amazon.com/batch/latest/userguide/bestpractice6.html">gespeicherte Zwischenstände</a>. Für planbare Termine gibt es auch <a href="https://docs.aws.amazon.com/us_en/AWSEC2/latest/UserGuide/capacity-blocks-pricing-billing.html">vorab bezahlte Zeitblöcke</a>.</p></details></section>)}
 {card(5,<section className="settings"><p>Hier siehst du, wie oft eine einzelne Anlage den Auftrag im Rückblick hätte versorgen können. Wir nehmen freie GPUs an. Die Standortwahl dient nur dem Vergleich.</p><label>Standort der Beispielanlage<select value={s.site} onChange={e=>update({site:+e.target.value})}>{places.slice(1).map((p,i)=><option key={p} value={i+1}>{p}</option>)}</select></label>
 <div className="switches">{(['wind','pv'] as const).map(v=><button key={v} aria-pressed={s.source===v} onClick={()=>update({source:v})}>{v==='wind'?'Wind':'Photovoltaik'}</button>)}</div>
 {expert&&controls('limit','Börsenpreis bis',-5,20,.5,'ct/kWh')}
 {expert&&controls('kw','Gesamte Instanz inkl. Kühlung',.5,10,.5,'kW')}
 <p>{live?'Wir prüfen täglich das Zeitfenster '+windowText+'. Die beiden Tage der Zeitumstellung lassen wir aus.':'Wir testen für jeden vollständigen Zeitraum ab Mitternacht in Berlin, ob der Auftrag vor Fristablauf fertig wird.'} Die Anlage muss mindestens {fmt(s.kw)} kW liefern und der Börsenpreis darf höchstens {fmt(s.limit)} ct/kWh betragen.</p>
 {live?<><div className="quick">{count} von {attempts} Tagen vollständig versorgt<strong>{success}</strong></div><p>Für die übrigen Tage wäre eine zusätzliche Versorgung nötig, etwa Netzstrom. Bereits eine fehlende Viertelstunde zählt als Lücke.</p></>:<>
 <div className="quick">{count} von {attempts} Starttagen fristgerecht<strong>{success}</strong></div>
 <div className="windows">{['Am Stück','Mit Pausen'].map((name,i)=>{
 const fraction=(s.pause===Boolean(i)?count:alternative.count)/attempts
 return <div key={name}><span>{name}</span><meter min={0} max={1} value={fraction}/><b>{fmt(fraction*100)} %</b></div>
 })}</div>
 <p>Vergleich bei gleicher Frist und {s.restart} Minuten je Wiederaufnahme. Ein Neustart zählt nur, wenn danach mindestens 15 Minuten zum Rechnen bleiben.</p>
 {feasible?<p>Bei erfolgreichen Läufen lag die Zeit bis zum Ergebnis im Median bei {fmt(median!)} Stunden. Im Schnitt gab es {fmt(result.stops)} Pausen.</p>:<p>Kein passendes Zeitfenster gefunden. Prüfe die Frist, den Standort oder die Betriebsregel.</p>}
 <details><summary>Wie viele Aufträge schafft dieser Server?</summary>
 <p>Im betrachteten Jahr erfüllen {fmt(available)} Stunden beide Bedingungen. Bei {fmt(runtime)} Stunden pro Auftrag wären das höchstens {fmt(Math.floor(available/runtime)/12)} Aufträge im Monatsmittel auf einer Instanz mit {gpu} × L4. Das setzt voraus, dass immer genug Aufträge vorliegen und jede passende Viertelstunde nutzbar ist. Fristen, Neustarts und Lücken können die Zahl senken.</p>
 <p>Die Quote oben prüft jeden Starttag einzeln mit freiem Server. Sie sagt daher wenig darüber aus, wie viele Aufträge derselbe Server nacheinander erledigt.</p></details>
 <h3>Beispiel ab {day(data.rows[result.example].time)}</h3>
 <div className="trace" aria-label="Zeitverlauf des Auftrags">{result.sample.map((v,i)=><i key={i} className={'state'+v}/>)}</div>
 <div className="bar"><small>0 h</small><small>{fmt(result.sample.length/4)} h · {feasible?'fertig':'Frist abgelaufen'}</small></div>
 <div className="keyline"><span>Warten</span><span>Rechnen</span><span>Neustart</span></div></>}
 <details><summary>Daten und Annahmen</summary><p>{period} · {fetching?"Aktualisierung läuft …":outdated?"Gespeicherter Stand. Neuere Tage fehlen.":"Das Jahr bis einschließlich gestern."}</p><p>Für eine Anlage mit 5 MW bzw. 5 MWp gelten dieselben Wettermodelle wie auf der Energieseite. Wir setzen freie Hardware und {s.kw} kW Leistungsbedarf voraus. Die Anlage muss genug liefern und der Börsenpreis darf {fmt(s.limit)} ct/kWh nicht überschreiten. Kein Netzersatz. Der Leistungsbedarf für 1, 2, 4 und 8 GPUs ist mit 1, 1,5, 2 und 3 kW beispielhaft angesetzt. Rechenschritte dauern 15 Minuten, die Wetterdaten sind stündlich. Wir kennen im Rückblick alle Zeitfenster und unterstellen verlustfreie Zwischenstände. Weder Warteschlangen noch Prognosefehler sind berücksichtigt. Die Quote ist keine Garantie.</p>
 <p>Preise <a href="https://www.smard.de/home/datennutzung">Bundesnetzagentur | SMARD.de</a> über <a href="https://api.energy-charts.info/">Energy-Charts</a>, Wetter <a href="https://open-meteo.com/en/docs/historical-forecast-api">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Für das Modell umgerechnet.</p></details></section>)}
 {card(6,<Survey crowd={crowd} answers={answers} answer={answer} reference="Gemeinsames Beispiel für alle · Acht Stunden auf einer NVIDIA L4 kosten regulär 6,32 €. Würdest du 5,06 € zahlen, wenn der Auftrag pausieren darf und spätestens in 48 Stunden fertig sein soll?" options={['Wartezeit','Unterbrechungen','Preis','Datenschutz','Verlässlichkeit','Technische Integration','Sonstiges','Keine']} data={{perspektive:'ki',standort:places[s.site],fachwissen:levels[first],ansicht:levels[level],szenario:s,zeitraum:period,manuelleFelder:manual,ergebnis:{fristgerecht:live?null:count,liveTage:live?count:null,starttage:attempts,vergleichEUR:ref,flexEUR:valid&&!live?flex:null,monatEUR:live?ref*30:null}}}/>)}
 </div><Sheet guide={guide} title={fmt(gpu*runtime)+' GPU-h · '+euro(ref)+' regulär'}>{summary}</Sheet></div>}
 </div>
}
