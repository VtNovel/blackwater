const endpoint='https://anrweb.vt.gov/DEC/WWInventory/SewageOverflows.aspx'
const iso=n=>'2026-12-'+String(n).padStart(2,'0')
const seed={data:data.map(r=>({...r,day:iso(r.day),end:iso(r.end)})),notices:notices.map(([f,l,d,t,id])=>[f,l,iso(d),t,id]),checked:null}
function date(s){
 if(!s)return ''
 let [a,b,c]=s.split('/')
 let d=c?c+'-'+a.padStart(2,'0')+'-'+b.padStart(2,'0'):s
 if(!/^\d{4}-\d\d-\d\d$/.test(d)||new Date(d).toISOString().slice(0,10)!==d)throw Error('Unexpected date')
 return d
}
function merge(source,old){
 const reports=new Map(old.data.map(r=>[r.sub,r])),alerts=new Map(old.notices.map(a=>[a[4],a]))
 if(!source.includes('Combined Sewer Overflows')||!source.includes('GridView'))throw Error('Unexpected DEC page')
 let seen=0
 for(const [,name,body] of source.matchAll(/<table[^>]+id="body_GridView(\w+)"[^>]*>([\s\S]*?)<\/table>/gi)){
 for(const [raw] of body.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)){
 const c=[...raw.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x=>x[1].replace(/<[^>]*>|&nbsp;/gi,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim())
 if(c.length<=1||!c.some(Boolean))continue
 if(name==='PublicAlerts'){
 if(c.length!==6||!/^\d+$/.test(c[5]))throw Error('Alert layout changed')
 const [dt,...tt]=c[4].split(' '),day=date(dt)
 if(day>='2026-12-01')alerts.set(c[5],[c[0],c[2]+' '+c[3],day,tt.join(' '),c[5]])
 seen++;continue
 }
 const pending=name==='SewageOverflowsUnOfficial'
 if(c.length!==(pending?12:13)||!c[11]||!c[9])throw Error('Report layout changed')
 const day=date(c[1]),end=date(c[2]),sub=c[11],id=c[12]||null
 if(!day||day<'2026-12-01'||(pending&&reports.get(sub)?.id))continue
 const desc=c[7],g=c[8].replaceAll(',',''),water=/^(none|n\/a|unknown|)$/i.test(c[6])?'None reported':c[6].replace(/\b\w/g,x=>x.toUpperCase())
 const type=/combined sewer|\bCSO\b/i.test(desc)?0:/untreated sewage/i.test(desc)?2:/treated.*effluent/i.test(desc)?1:/^(stormwater|runoff) only$/i.test(desc)?4:3
 if(g&&!/^\d+(\.\d+)?$/.test(g))throw Error('Unexpected gallons')
 const fid=raw.match(/updateFacility.aspx\?F=(\d+)/i)?.[1]
 reports.set(sub,{day,end,times:pending?[c[3],c[4]].filter(Boolean).join(' to '):c[3],loc:c[5],water,desc,g:g?Number(g):null,facility:c[9],sub,id,type,fid})
 seen++
 }}
 if(!seen)throw Error('No records parsed')
 return {data:[...reports.values()],notices:[...alerts.values()],checked:new Date().toISOString()}
}
const key='registry-v1.json'
const response=(value,type='application/json')=>new Response(value,{headers:{'content-type':type+'; charset=utf-8','cache-control':'no-store'}})
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(path==='/')return response(html,'text/html')
 if(path==='/admin.html')return response(admin,'text/html')
 if(path==='/temperature-data.js')return response(tempJs,'text/javascript')
 if(path==='/app.js')return response(app,'text/javascript')
 if(!['/refresh','/status','/data.js'].includes(path))return new Response('Missing',{status:404})
 try{
 const obj=await env.BUCKET.get(key)
 let db=obj?await obj.json():seed
 if(path==='/refresh'){
 if(req.method!=='POST'||req.headers.get('X-Registry')!=='refresh'||req.headers.has('origin'))return new Response('Forbidden',{status:403})
 const res=await fetch(endpoint,{redirect:'error',headers:{Accept:'text/html'}})
 if(!res.ok)throw Error('DEC '+res.status)
 db=merge(await res.text(),db)
 await env.BUCKET.put(key,JSON.stringify(db))
 }
 if(path==='/data.js')return response('const {data,notices,checked}='+JSON.stringify(db).replaceAll('<','‹').replaceAll('>','›')+';\nconst registryMeta='+JSON.stringify({dataUpdatedAt:db.dataUpdatedAt||null,sources:db.sources||[]}).replaceAll('<','‹').replaceAll('>','›')+';','text/javascript')
 return Response.json({checked:db.checked,reports:db.data.length,alerts:db.notices.length},{headers:{'cache-control':'no-store'}})
 }catch(e){
 if(path==='/data.js')return response('const {data,notices,checked}='+JSON.stringify(seed)+';\nconst registryMeta={dataUpdatedAt:null,sources:[]};','text/javascript')
 return Response.json({error:e.message},{status:502})
 }
}}

