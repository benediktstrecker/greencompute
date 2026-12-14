import {costs,type Settings,type simulate} from './model'
const fmt=(n:number)=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})
const eur=(n:number)=>fmt(n)+' €'
type Props={s:Settings,r:ReturnType<typeof simulate>,change:(v:Partial<Settings>)=>void,expert:boolean}
export function Costs({s,r,change,expert}:Props){
 const value=(n:number)=>r.kwh?fmt(100*n/r.kwh)+' ct':'–'
 const diff=r.grid-r.local
 const combined=s.billing==='Kombination'
 const shareKey=combined?'comboShare':'share'
 const automatic=s[shareKey]===null
 const setShare=(v:number|null)=>change({[shareKey]:v===null?null:Math.round(Math.min(100,Math.max(0,v))*100)/100})
 const pct=(v:number)=>fmt(v)+' %'
 const shareHint=!r.kwh?'Ohne lokalen Verbrauch entsteht kein Rechenumsatz.':!r.revenue?'Bei null Umsatz ändert der Anteil die Zahlung nicht.':r.ceiling<=r.floor?'Der Standort bietet derzeit keinen gemeinsamen Vorteil.':automatic&&Math.abs(r.diff-diff)>.01?'Mit dem gewählten Grundbetrag und Umsatz ist keine gleiche Aufteilung möglich.':automatic?'Die Automatik teilt den gemeinsamen Vorteil gleich auf.':'Die Automatik würde '+pct(r.balanced)+' wählen.'
 const setFee=(i:number,j:number,n:number)=>change({fees:s.fees.map((row,k)=>i===k?row.map((v,l)=>j===l?n:v):row)})
 return <section className="panel costs">
 {(combined||s.billing==='Umsatzanteil')&&<div className="shareDial">
 <label className="range"><span>Umsatzanteil des Parks<strong>{automatic?'≈ ':''}{pct(r.percent)}</strong></span>
 <input type="range" name="parkShare" aria-label="Umsatzanteil des Parks" min="0" max="100" step="any" value={r.percent} disabled={!r.revenue}
 aria-valuetext={pct(r.percent)} onChange={e=>setShare(+e.target.value)}
 onKeyDown={e=>{
 const direction=['ArrowRight','ArrowUp'].includes(e.key)?1:['ArrowLeft','ArrowDown'].includes(e.key)?-1:0
 if(direction){e.preventDefault();setShare(r.percent+direction*(e.shiftKey?1:.01))}
 }}/></label>
 <div className="ends"><span>0 %</span><button disabled={automatic} onClick={()=>setShare(null)}>{automatic?'Automatisch':'↺ Vorteile ausgleichen'}</button><span>100 %</span></div>
 <p>{shareHint}</p>
 </div>}
 <div className="deal" aria-live="polite">
 <div>{r.diff<0?'Nachteil':'Vorteil'} für den Park<strong className={r.diff<0?'loss':''}>{eur(r.diff)}</strong>gegenüber der Einspeisung</div>
 <div>{diff<0?'Nachteil':'Vorteil'} für GreenCompute<strong className={diff<0?'loss':''}>{eur(diff)}</strong>gegenüber Netzbezug</div>
 </div>
 {r.declined?<p>Der Park bleibt bei der bisherigen Vermarktung. GreenCompute bezieht den Strom aus dem Netz. Für beide ändert sich nichts.</p>:<>
 <p className="settlement">{s.billing} · {fmt(r.kwh/1000)} MWh · Zahlung an den Park <strong>{eur(r.gross)}</strong></p>
 {s.billing!=='Festpreis'&&<div className="shareSettings">
 <p>Vom Rechenumsatz von {eur(r.revenue)} erhält der Park {eur(r.revenue*r.percent/100)}{combined?' plus '+eur(r.kwh*r.fixedPart/100)+' Grundbetrag ('+fmt(r.fixedPart)+' ct/kWh)':''}. Das entspricht insgesamt {fmt(r.effective)} ct/kWh.</p>
 <details><summary>Wie wird der Rechenumsatz geschätzt?</summary>
 <p>Wir rechnen beispielhaft mit einer L4 bei 1 kW und 0,79 € pro Stunde abzüglich 20 % Rabatt. Das ergibt 63,2 ct Umsatz je verbrauchter kWh. Die Übertragung auf den gesamten Server ist eine Annahme.</p>
 <label>Rechenumsatz in ct/kWh<input type="number" min="0" step="any" value={s.revenue} onFocus={e=>e.target.select()} onChange={e=>change({revenue:Math.max(0,+e.target.value)})}/></label>
 <button onClick={()=>change({revenue:63.2})}>Umsatz zurücksetzen</button></details></div>}
 <details><summary>Wie verteilt sich der Vorteil?</summary>
 <p>Eine höhere Vergütung erhöht den Erlös des Parks. Die Stromkosten von GreenCompute steigen um denselben Betrag. Die Vorteile beziehen sich auf den Stromvergleich vor Hardwarekosten.</p>
 <p>Park · {eur(r.gross)} Vergütung abzüglich {eur(r.base)} aus der bisherigen Vermarktung.</p>
 <p>GreenCompute · {eur(r.grid)} Netzkosten abzüglich {eur(r.local)} am Park. Gemeinsam ergibt das {eur(diff+r.diff)} netto.</p>
 <p>{!r.kwh?'Ohne Strombezug gibt es keinen Preisvergleich je kWh.':r.ceiling>r.floor?'Beide profitieren bei einer Vergütung über '+fmt(r.floor)+' und unter '+fmt(r.ceiling)+' ct/kWh.':'Bei diesen Kosten gibt es keinen gemeinsamen Preisvorteil.'}</p>
  <dl>{s.alternative==='fixed'?<div><dt>Fester Erlös</dt><dd>{eur(r.base)}</dd></div>:<>
 <div><dt>Verkauf zum Börsenpreis</dt><dd>{eur(r.spot)}</dd></div>
 {s.alternative==='eeg'&&<div><dt>Marktprämie</dt><dd>+ {eur(r.premium)}</dd></div>}
 <div><dt>Direktvermarktungskosten</dt><dd>− {eur(r.marketing)}</dd></div>
 {s.stop&&<div><dt>Vermiedene Verluste durch Abschalten</dt><dd>+ {eur(r.avoided)}</dd></div>}
 <div><dt>Alternative insgesamt</dt><dd>{eur(r.base)}</dd></div></>}</dl></details>
 <details className="powerCosts"><summary>Was kostet GreenCompute der Strom?</summary>
 <p>Nettowerte inklusive anteiliger Jahreskosten.</p>
 <div className="tariff">
 <b>Kosten je kWh</b><b>Netz</b><b>Am Park</b>
 <span>Strompreis bzw. Vergütung</span><span>{value(r.spot)}</span><span>{value(r.gross)}</span>
 <span>Nebenkosten</span><span>{value(r.grid-r.spot)}</span><span>{value(r.local-r.gross)}</span>
 <b>Gesamt je kWh</b><b>{value(r.grid)}</b><b>{value(r.local)}</b>
 <b>Im Zeitraum</b><b>{eur(r.grid)}</b><b>{eur(r.local)}</b>
 </div>
 <details><summary>{expert?'Standortkosten anpassen':'Alle Kostenpositionen ansehen'}</summary><div className="bar"><h3>Tarife im Vergleich</h3>{expert&&<button onClick={()=>change({fees:s.fees.map(()=>[0,0])})}>Ohne Nebenkosten</button>}</div>
 {[0,8].map(start=><div key={start} className="tariff">
 <b>{start?'Jahreskosten in €':'In ct/kWh'}</b><b>Netz</b><b>Am Park</b>
 {costs.map(([name],i)=>i>=start&&i<(start?costs.length:8)?<div key={name} className="pair"><span>{name}</span>
 {s.fees[i].map((v,j)=><input readOnly={!expert} key={j} aria-label={name+(j?' am Park':' Netz')} type="number" step="any" min="0" value={v} onFocus={e=>e.target.select()} onChange={e=>setFee(i,j,Math.max(0,+e.target.value))}/>)}</div>:null)}</div>)}
 {expert&&<button className="reset" onClick={()=>change({fees:costs.map(([,a,b])=>[a,b])})}>Beispielkosten wiederherstellen</button>}
 <p>Leistungspreis × {fmt(r.peak)} kW Spitzenleistung im gewählten Zeitraum. Alle Jahreskosten werden nach Tagen verteilt. Die echte Abrechnung kann von der Jahresspitze und den Benutzungsstunden abhängen.</p>
 </details><details><summary>Herkunft der Werte und Grenzen</summary>
 <p>Die <a href="https://www.sw-blaustein.de/geschaeftskunden/strom/industriekunden-produkte/steuern-abgaben-und-umlagen-strom-mit-leistungsmessung">Umlagen 2026</a> sind ungekürzte Beispielsätze für Netzbezug bis 1 GWh. Für die gesamte Simulation gelten konstante Sätze, ohne Staffelung oder Privilegien. <a href="https://www.gesetze-im-internet.de/stromstg/__3.html">Regelstromsteuer</a> auf beiden Seiten. Alle weiteren Kosten sind frei gewählte Annahmen.</p>
 <p>Die Nullwerte am Park modellieren eine separate Direktleitung ohne Nutzung des öffentlichen Netzes. Ob das möglich ist und welche Entgelte tatsächlich entfallen, hängt vom Anschluss, den Verträgen und der rechtlichen Einordnung ab. Für einen Standortvergleich bitte die jeweiligen Preisblätter und Angebote einsetzen.</p>
 <p>Wir vergleichen nur Stromkosten. Bei Umsatzbeteiligung dient der Rechenumsatz als Basis für die Zahlung an den Park. Die Hardwarekosten bleiben offen.</p></details>
 </details></>}
 </section>
}
