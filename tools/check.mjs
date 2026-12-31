import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
import {readFileSync} from 'node:fs'
const env={BUCKET:{get:async()=>null}}
const get=path=>worker.fetch(new Request('http://localhost'+path),env)
const status=await (await get('/status')).json()
assert.equal(status.reports,22)
assert.equal(status.alerts,15)
assert.equal((await get('/refresh')).status,403)
assert.match(await (await get('/')).text(),/Vermont Wastewater/)
new Function(await (await get('/app.js')).text())
const js=await (await get('/data.js')).text()
const maps=readFileSync(new URL('../ui/maps.js',import.meta.url),'utf8')
const {data,notices,mapSites}=new Function(js+'\n'+maps+'\nreturn {data,notices,mapSites}')()
const sum=rs=>rs.reduce((a,r)=>a+r.g,0)
assert.equal(sum(data.filter(r=>r.water!=='None reported')),7538765)
for(const [type,count,volume] of [[2,3,11050],[0,14,4142715]]){
 const rs=data.filter(r=>r.type===type)
 assert.equal(rs.length,count);assert.equal(sum(rs),volume)
}
for(const r of [...data,...notices.map(([facility,loc,day,time,id])=>({facility,loc,id}))]){
 const sites=mapSites(r)
 assert.ok(sites.length)
 if(String(r.id)==='4314')assert.equal(sites.length,4)
 for(const s of sites){
  const u=new URL(s.url)
  assert.equal(u.hostname,'www.google.com')
  assert.ok(u.searchParams.get('query'))
  if(s.street)assert.ok(new URL(s.street).searchParams.get('viewpoint'))
 }
}
console.log('Passed seed totals, read routes, refresh guard, script syntax and map URL checks.')
