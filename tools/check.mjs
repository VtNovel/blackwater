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
console.log('Passed seed totals, read routes, refresh guard, script syntax and map URL checks.')
