import seed from '../../year.json' with {type:'json'}
import {rolling,windowFor} from '../lib/history.js'
let cache=seed,pending,retry=0
export async function onRequestGet(){
 try{
 if(cache.end!==windowFor().end){
 if(!pending){
 if(Date.now()<retry)throw Error()
 retry=Date.now()+900000
 pending=rolling(cache).finally(()=>{pending=null})
 }
 cache=await pending
 }
 return Response.json(cache,{headers:{'Cache-Control':'public, max-age=300'}})
 }catch{return new Response(null,{status:503})}
}
