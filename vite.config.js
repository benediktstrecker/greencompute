import {onRequestGet} from './functions/api/year.js'
import {day} from './functions/api/day.js'
export default {build:{assetsInlineLimit:100000},plugins:[{
 name:'energy-day',
 configureServer(server){
 server.middlewares.use('/api/year',async(_,res)=>{
 const response=await onRequestGet()
 res.statusCode=response.status
 res.setHeader('Content-Type','application/json')
 res.end(await response.text())
 })
 server.middlewares.use('/api/day',async(_,res)=>{
 try{const data=await day();res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
 catch{res.statusCode=503;res.end()}
 })
 }
}]}
