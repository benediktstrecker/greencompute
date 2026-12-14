export async function onRequestPost({request,env}){
 if(!env.CLEANUP_SECRET||request.headers.get('Authorization')!=='Bearer '+env.CLEANUP_SECRET)return new Response(null,{status:403})
 await env.DB.prepare("DELETE FROM feedback WHERE created_at <= datetime('now','-89 days')").run()
 return new Response(null,{status:204})
}
