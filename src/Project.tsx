const team=[
 ['Julien','Projektkoordination & Plattform'],
 ['Benedikt','Webseite & Technik'],
 ['Elias','Aktivierung & Kommunikation'],
 ['Antonius','Auswertung & Geschäftsmodell']
]
const challenges=[
 ['Energie','Was müsste der Park verdienen?','Wer Strom und Platz für Server bereitstellt, verzichtet unter Umständen auf Erlöse aus der Einspeisung. Welcher Preis oder Umsatzanteil wäre für dich fair? Wer sollte Anschluss und Wartung bezahlen?'],
 ['KI','Welche Aufträge können warten?','Ein Chat braucht sofort eine Antwort. Eine Serie von Bildern kann vielleicht bis morgen warten. Welche deiner Aufgaben verträgt Pausen? Wie viel günstiger müsste sie dafür werden?'],
 ['Beide','Wie bleiben die Server ausgelastet?','Hardware kostet auch dann Geld, wenn sie stillsteht. Was würdest du bei Flaute tun? Uns interessiert, wie sich etwa Netzstrom, längere Fristen oder ein zweiter Standort auf Kosten und Verlässlichkeit auswirken.']
]
export function Project(){
 return <>
 <section className="teamBand" id="team"><div className="wrap">
 <h2>Wer wir sind</h2><p>Wir studieren Gebäude- und Energietechnik im Master an der FH Erfurt. Zu viert entwickeln wir die Idee hinter GreenCompute.</p>
 <div className="people">{team.map(([name,role])=><article key={name}>
 <img src={name==='Benedikt'?'./Profilbild.jpg':'./'+name+'.png'} width="280" height="280" alt={name} loading="lazy"/>
 <h3>{name}</h3><p>{role}</p></article>)}</div>
 </div></section>
 <section className="wrap block plan" id="vorhaben"><div>
 <div className="tag">In der Konzeptphase</div><h2>Was wir vorhaben</h2>
 <p>Wir wollen einen Server direkt an einem Wind- oder Solarpark betreiben. Der Kunde gibt an, wann das Ergebnis vorliegen muss. Wir suchen innerhalb dieser Frist die passenden Stunden für den Auftrag.</p>
 <p>Mit euren Rückmeldungen prüfen wir zuerst, welche Aufträge dafür infrage kommen und was beide Seiten dafür verlangen würden.</p>
 </div>
 <figure><figcaption>Ein Auftrag, zwei Rechenphasen</figcaption>
 <p>Ein Shop braucht bis morgen früh neue Produktbilder. Die Berechnung dauert acht Stunden.</p>
 <div className="dayPlan" aria-hidden="true"><span>3 h</span><span>2 h</span><span>5 h</span></div>
 <div className="dayTicks" aria-hidden="true"><span>08 Uhr</span><span>11</span><span>13</span><span>18 Uhr</span></div>
 <p>Von 8 bis 11 Uhr entstehen die ersten Bilder. Dann lässt der Wind nach. Um 13 Uhr geht es weiter, um 18 Uhr ist der Auftrag fertig.</p>
 <small>Beispiel mit zwei Stunden Pause inklusive Neustart</small></figure>
 </section>
 <section className="wrap block questions" id="fragen">
 <div><h2>Was uns noch herausfordert</h2>
 <p>Strom ist vor Ort nicht immer verfügbar. Gleichzeitig müssen sich die Server rechnen und die Kunden auf ihre Termine verlassen können.</p></div>
 <div>{challenges.map(([area,title,body])=><details key={area}>
 <summary><span className="tag">{area}</span>{title}</summary><p>{body}</p></details>)}</div>
 </section>
 </>
}
export function Credits(){
 return <details className="credits"><summary>Quellen, Annahmen und Umsetzung</summary>
 <p><strong>Strom und Wetter.</strong> Preise von <a href="https://www.smard.de/home/datennutzung">Bundesnetzagentur | SMARD.de</a>, Erzeugung von <a href="https://api.energy-charts.info/">Energy-Charts, Fraunhofer ISE</a>. Wetter von <a href="https://open-meteo.com/en/docs/historical-forecast-api">Open-Meteo</a>. Daten nach <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Preise umgerechnet, Leistung modelliert, Zeitreihen verdichtet.</p>
 <p><strong>Vergütung und Kosten.</strong> <a href="https://www.gesetze-im-internet.de/eeg_2014/">EEG</a>, das <a href="https://www.gesetze-im-internet.de/stromstg/__3.html">Stromsteuergesetz</a> und Angaben zu <a href="https://www.netztransparenz.de/de-de/Erneuerbare-Energien-und-Umlagen">Umlagen der Übertragungsnetzbetreiber</a>. </p>
 <p><strong>Rechenleistung.</strong> Referenzpreise von <a href="https://www.scaleway.com/en/pricing/gpu/">Scaleway</a>. Orientierungswerte zur Laufzeit von <a href="https://gpubattle.com/guides/sd-1-5-gpu-benchmarks">GPU Battle</a> und aus dem <a href="https://huggingface.co/Hikmet58/qwen3-4b-unsloth-qlora-l4-bench">QLoRA-Test von Hikmet58</a>. Rabatte, Leistungsaufnahme und Zeitpläne sind Modellannahmen. </p>
 <p>Illustration, Animationen und Webseite mit Unterstützung von OpenAI Codex. Schriftart <a href="https://fonts.google.com/specimen/Manrope">Manrope</a>.</p>
 </details>
}
