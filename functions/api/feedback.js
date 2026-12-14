const reply=(status,ok=false)=>Response.json({ok},{status,headers:{'Cache-Control':'no-store'}})
const levels=['Neu im Thema','Grundkenntnisse','Praxiserfahrung']
const models=['Festpreis','Umsatzanteil','Kombination','Keines davon']
const choices={
 energie:['Vergütung','Netzanschluss','Vertragsbedingungen','Technischer Aufwand','Planbarkeit der Abnahme','Sonstiges','Keine'],
 ki:['Wartezeit','Unterbrechungen','Preis','Datenschutz','Verlässlichkeit','Technische Integration','Sonstiges','Keine']
}
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
export async function onRequestPost({request,env}){
 if(!env.DB)return reply(503)
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply(403)
 if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply(415)
 const size=Number(request.headers.get('Content-Length'))
 if(!size||size>12288)return reply(413)
 let body
 try{body=await request.json()}catch{return reply(400)}
 if(!record(body)||body.version!==5||body.consent!==true||!record(body.antworten)||!record(body.szenario)||!record(body.ergebnis))return reply(400)
 const {id,perspektive:p,fachwissen:level,antworten:a}=body
 const {Attraktivität:stars,Hürden:barriers,Modell:model,Kommentar:comment}=a
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)||typeof id!=='string'||!['energie','ki'].includes(p)||!levels.includes(level))return reply(400)
 if(!Number.isInteger(stars)||stars<0||stars>5||!Array.isArray(barriers)||!barriers.length||new Set(barriers).size!==barriers.length||barriers.some(v=>!choices[p].includes(v))||barriers.includes('Keine')&&barriers.length>1)return reply(400)
 if(model!=null&&(p!=='energie'||!models.includes(model))||comment!=null&&(typeof comment!=='string'||comment.length>1500))return reply(400)
 const {szenario,ergebnis,ansicht,zeitraum,standort,manuelleFelder,referenz}=body
 const scenario=JSON.stringify({modellAktivGewählt:a.ModellAktivGewählt===true,szenario,ansicht,zeitraum,standort,manuelleFelder,referenz})
 try{
 const saved=await env.DB.prepare('INSERT INTO feedback (id,perspective,level,stars,barriers,model,comment,scenario,result,consent_version) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING')
 .bind(id,p,level,stars,JSON.stringify(barriers),model??null,comment?.trim()||null,scenario,JSON.stringify(ergebnis),'v5').run()
 return saved.success?reply(200,true):reply(503)
 }catch{return reply(503)}
}
