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
const roads=JSON.parse(readFileSync(new URL('../data/road-locations.json',import.meta.url),'utf8'))
const {data,notices,mapSites}=new Function('const roadLocations='+JSON.stringify(roads)+';\n'+js+'\n'+maps+'\nreturn {data,notices,mapSites}')()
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
  if(s.street){
   const streetUrl=new URL(s.street)
   const viewpoint=streetUrl.searchParams.get('viewpoint')
   const heading=streetUrl.searchParams.get('heading')
   assert.equal(heading!==null,s.facilityDirection)
   if(heading!==null)assert.ok(Number(heading)>=0&&Number(heading)<360)
   assert.equal(viewpoint,s.road?.point||s.point)
   if(s.road){assert.ok(s.road.distanceMeters>=0&&s.road.distanceMeters<=500);assert.match(s.road.point,/^4[2-5]\.\d+,-7[1-3]\.\d+$/)}
  }
 }
}
const plant=mapSites({facility:'Wilmington',loc:'59 Fairview Ave'})[0]
assert.equal(plant.facilityDirection,true)
const unknown=mapSites({facility:'Newport City',loc:'601 Bluff Rd'})[0]
assert.equal(unknown.facilityDirection,false)
const mismatched=mapSites({facility:'Wilmington',fid:123,loc:'59 Fairview Ave'})[0]
assert.equal(mismatched.facilityDirection,false)
const permitCatalog=JSON.parse(readFileSync(new URL('../data/permit-documents.json',import.meta.url),'utf8'))
const docsCode=readFileSync(new URL('../ui/documents.js',import.meta.url),'utf8')
const docs=new Function('permitCatalog','fids','base','escMap','dataTime',docsCode+'\nreturn documentationLinks')(permitCatalog,{Barton:4,Brandon:63,Middlebury:51,Montpelier:9,'Newport City':80,Rutland:54,Vergennes:59,Waterbury:94,Wilmington:97},'https://anrweb.vt.gov/DEC/WWInventory/',s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\"','&quot;'),s=>s||'not recorded')
for(const r of data){const html=docs(r);assert.ok(html.includes(encodeURIComponent(r.sub)));assert.ok(html.includes('EPA Vermont final permit listing'));assert.ok(html.includes('Reporting facility permit ID'))}
assert.match(docs({facility:'Unknown',fid:'99999',sub:'TEST-123'}),/has not yet been matched/)
assert.doesNotMatch(docs({facility:'Middlebury',fid:'99999',sub:'TEST-123'}),/VT0100188/)
assert.match(docs({facility:'Vergennes',fid:'59',sub:'TEST-123'}),/No final permit document was located/)
assert.match(docs({facility:'Montpelier',fid:'9',sub:'TEST-123'}),/draft permit package/)
permitCatalog.facilities['212']={name:'Montpelier Water Treatment Plant',npdes:['VT0000825']}
const autoDocs=docs({facility:'Montpelier Water Treatment Plant',fid:'212',sub:'TEST-123'})
assert.match(autoDocs,/VT0000825/)
assert.doesNotMatch(autoDocs,/VT0100196/)
assert.match(autoDocs,/ListPermitsForFacility.aspx\?F=212/)

console.log('Passed seed totals, read routes, refresh guard, script syntax and map URL checks.')
