import http from 'node:http'
import {readFile} from 'node:fs/promises'
import worker from '../dist/server/index.js'
// Preview the saved registry, including the latest successful local refresh.
const env={BUCKET:{get:async key=>key==='registry-v1.json'?{json:async()=>JSON.parse(await readFile(new URL('../data/registry.json',import.meta.url),'utf8'))}:null}}
http.createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 if(req.method==='GET'&&(path==='/robots.txt'||path==='/sitemap.xml'||path==='/social-preview.png'||/^\/incidents\/(?:[A-Za-z0-9-]{1,80}\/)?$/.test(path))){
  const file=path==='/robots.txt'?'robots.txt':path==='/sitemap.xml'?'sitemap.xml':path==='/social-preview.png'?'social-preview.png':path.slice(1)+'index.html'
  try{const content=await readFile(new URL('../public-site/'+file,import.meta.url));const type=path==='/robots.txt'?'text/plain':path==='/sitemap.xml'?'application/xml':path==='/social-preview.png'?'image/png':'text/html';res.writeHead(200,{'content-type':type+'; charset=utf-8'}).end(content)}catch{res.writeHead(404).end('Not found')}
  return
 }
 if(req.method!=='GET'||!['/','/admin.html','/app.js','/data.js','/temperature-data.js','/status'].includes(path)){
   res.writeHead(404).end();return
 }
 try{
   const r=await worker.fetch(new Request('http://localhost'+req.url),env)
   res.writeHead(r.status,Object.fromEntries(r.headers)).end(await r.text())
 }catch{res.writeHead(500).end('Preview failed')}
}).listen(0,'127.0.0.1',function(){const url='http://127.0.0.1:'+this.address().port+'/'; console.log('Local registry preview '+url); import('node:child_process').then(({spawn})=>spawn('cmd',['/c','start','',url],{detached:true,stdio:'ignore',windowsHide:true}).unref())})

