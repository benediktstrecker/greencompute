import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {onRequestPost} from './functions/api/feedback.js'
import {onRequestPost as cleanup} from './functions/api/cleanup.js'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('schema.sql','utf8'))
const env={CLEANUP_SECRET:crypto.randomUUID(),DB:{prepare(q){
 const stmt=sql.prepare(q)
 return {bind(...values){return {run(){stmt.run(...values);return {success:true}}}},run(){stmt.run()}}
}}}
const base='https://greencompute.example'
const send=async(data,origin=base)=>{
 const body=JSON.stringify(data)
 const request=new Request(base+'/api/feedback',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))},body})
 return (await onRequestPost({request,env})).status
}
const data={version:5,id:crypto.randomUUID(),consent:true,perspektive:'energie',fachwissen:'Grundkenntnisse',szenario:{site:1},ergebnis:{},antworten:{Attraktivität:0,Hürden:['Keine'],Modell:'Kombination',Kommentar:'Test'}}
assert.equal(await send(data),200)
assert.equal(await send(data),200)
assert.equal(await send({...data,consent:false}),400)
assert.equal(await send(data,'https://different.example'),403)
assert.equal(await send({...data,antworten:{...data.antworten,Attraktivität:6}}),400)
assert.equal(await send({...data,id:crypto.randomUUID(),perspektive:'ki',antworten:{Attraktivität:4,Hürden:['Preis','Wartezeit']}}),200)
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM feedback').get().n,2)
assert.equal(sql.prepare('SELECT * FROM auswertung').all().length,2)
sql.exec("UPDATE feedback SET created_at=datetime('now','-90 days') WHERE perspective='ki'")
const purge=token=>cleanup({request:new Request(base+'/api/cleanup',{method:'POST',headers:{Authorization:'Bearer '+token}}),env})
assert.equal((await purge('invalid')).status,403)
assert.equal((await purge(env.CLEANUP_SECRET)).status,204)
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM feedback').get().n,1)
sql.close()
console.log('Feedback, SQL und Löschung OK')
