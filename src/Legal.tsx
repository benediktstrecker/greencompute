const env=import.meta.env
const name=env.VITE_PROVIDER_NAME?.trim()||'Benedikt Strecker'
const address=env.VITE_PROVIDER_ADDRESS?.trim().replaceAll('|','\n')||'c/o Fachhochschule Erfurt\nAltonaer Straße 25\n99085 Erfurt'
const email=env.VITE_PROVIDER_EMAIL?.trim()||'benedikt.strecker@fh-erfurt.de'
export const legalUrl=(page:string)=>location.protocol==='file:'?'./index.html?seite='+page:'/'+page
export function Legal({privacy}:{privacy:boolean}){
 return <section className="wrap legal">
 <a href={location.protocol==='file:'?'./index.html':'/'}>← Startseite</a>
 <h1>{privacy?'Datenschutz':'Impressum'}</h1>
 <h2>{privacy?'Verantwortlich für die Datenverarbeitung':'Anbieter und Kontakt'}</h2>
 <p>{name}<br/>{address}</p><a href={'mailto:'+email}>{email}</a>
 {!privacy?<p>GreenCompute ist ein eigenständiges Studienprojekt im Master Gebäude- und Energietechnik an der FH Erfurt. Die Hochschule ist nicht Anbieterin dieser Seite. Alle Berechnungen dienen der Veranschaulichung. Es werden keine Verträge geschlossen.</p>:<>
 <h2>Besuch der Seite</h2>
 <p>Cloudflare verarbeitet für die Auslieferung und Sicherheit der Seite Verbindungsdaten wie IP-Adresse, Zeitpunkt, Browser und aufgerufene Adresse. Grundlage ist unser berechtigtes Interesse am sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO). Deine Farbwahl bleibt auf deinem Gerät, bis du die Websitedaten löschst.</p>
 <h2>Besuche und Ladezeiten</h2>
 <p>Mit Cloudflare Web Analytics werten wir aus, wie oft die einzelnen Seiten aufgerufen werden und wie schnell sie laden. Dazu übermittelt ein Skript im Browser unter anderem die aufgerufene Seite, gegebenenfalls die verweisende Website und Messwerte zur Ladezeit an Cloudflare. Laut Cloudflare nutzt der Dienst dafür weder Cookies noch Browser-Fingerabdrücke.</p>
 <p>Wir können die Statistiken der letzten sechs Monate einsehen. Wir verknüpfen sie weder mit deinen Eingaben in den Rechnern noch mit deinem Feedback. Soweit personenbezogene Daten verarbeitet werden, stützen wir uns auf unser berechtigtes Interesse, die Reichweite des Studienprojekts zu messen und die Website zu verbessern (Art. 6 Abs. 1 lit. f DSGVO). Weitere Informationen findest du bei <a href="https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/">Cloudflare zur Datenerhebung</a>.</p>
 <h2>Freiwilliges Feedback</h2>
 <p>Die Berechnung läuft in deinem Browser. Erst mit deiner Einwilligung und dem Absenden speichern wir Perspektive, Erfahrungsstufe, Beispielwerte, Ergebnis, Bewertung, Hürden, ggf. Vergütungsmodell und Kommentar sowie Zeitpunkt und Vorgangsnummer. Bitte nenne keine Personen oder vertraulichen Daten.</p>
 <p>Das Projektteam wertet die Antworten zur Weiterentwicklung des Geschäftsmodells und für die Studienarbeit aus. Grundlage ist Art. 6 Abs. 1 lit. a DSGVO. Du kannst beide Rechner ohne Teilnahme nutzen. Wir veröffentlichen nur zusammengefasste Ergebnisse und löschen die Einzelantworten spätestens nach 90 Tagen. Bitte bewahre die Vorgangsnummer für Rückfragen auf.</p>
 <h2>Hosting und Speicherung</h2>
 <p>Wir nutzen Pages, Web Analytics und D1 von Cloudflare, Inc., USA. Die Datenbank liegt in der EU. Bei der Auslieferung und Verarbeitung sind Zugriffe aus Drittländern möglich. Cloudflare beschreibt die Garantien, insbesondere EU-Standardvertragsklauseln, im <a href="https://www.cloudflare.com/cloudflare-customer-dpa/">Auftragsverarbeitungsvertrag</a>. Für technische Daten gelten die <a href="https://www.cloudflare.com/privacypolicy/">Speicherkriterien von Cloudflare</a>. Datenbanksicherungen können bis zu 30 Tage fortbestehen.</p>
 <h2>Deine Rechte</h2>
 <p>Du kannst deine Einwilligung jederzeit für die Zukunft per E-Mail widerrufen. Du hast nach den gesetzlichen Voraussetzungen Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung und Datenübertragbarkeit. Einer Verarbeitung aus berechtigtem Interesse kannst du aus Gründen deiner besonderen Situation widersprechen. Du kannst dich bei einer Datenschutzaufsichtsbehörde beschweren, etwa beim <a href="https://www.tlfdi.de/">Thüringer Landesbeauftragten für den Datenschutz</a>.</p>
 </>}
 </section>
}
