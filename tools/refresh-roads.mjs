import {readFile,writeFile} from 'node:fs/promises'
const registry=JSON.parse(await readFile('data/registry.json','utf8'))
const maps=await readFile('ui/maps.js','utf8')
const mapSites=new Function(maps+'\nreturn mapSites')()
const records=[...registry.data,...registry.notices.map(([facility,loc])=>({facility,loc}))]
const points=[...new Set(records.flatMap(r=>mapSites(r).map(s=>s.point).filter(Boolean)))]
const file='data/road-locations.json'
let saved={};try{saved=JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
const missing=points.filter(p=>process.argv.includes('--refresh')||!Object.hasOwn(saved,p))
if(!missing.length){console.log('No new road lookups needed');process.exit(0)}
const ways=missing.map(p=>`way(around:500,${p})[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)$"][access!~"^(private|no)$"];`).join('')
const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'VTRiverHealth/1.0 (https://vtriverhealth.com)'},body:new URLSearchParams({data:'[out:json][timeout:45];('+ways+');out geom;'}),signal:AbortSignal.timeout(60000)})
if(!response.ok)throw Error('Road lookup failed: '+response.status)
const result=await response.json();if(!Array.isArray(result.elements)||result.remark)throw Error('Incomplete road lookup')
for(const point of missing){
 const [lat,lon]=point.split(',').map(Number),cos=Math.cos(lat*Math.PI/180),scale=111195
 let best=null
 for(const way of result.elements){if(!Array.isArray(way.geometry))continue;for(let i=1;i<way.geometry.length;i++){
  const a=way.geometry[i-1],b=way.geometry[i];if(![a.lat,a.lon,b.lat,b.lon].every(Number.isFinite))continue
  const ax=(a.lon-lon)*cos*scale,ay=(a.lat-lat)*scale,bx=(b.lon-lon)*cos*scale,by=(b.lat-lat)*scale,dx=bx-ax,dy=by-ay
  const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1))),x=ax+t*dx,y=ay+t*dy,distance=Math.hypot(x,y)
  if(distance<=500&&(!best||distance<best.distance))best={distance,lat:a.lat+t*(b.lat-a.lat),lon:a.lon+t*(b.lon-a.lon),name:way.tags?.name||null}
 }}
 saved[point]=best?{point:best.lat.toFixed(6)+','+best.lon.toFixed(6),distanceMeters:Math.round(best.distance),name:best.name}:null
}
await writeFile(file,JSON.stringify(saved,null,2)+'\n')
console.log(`Looked up ${missing.length} locations; ${missing.filter(p=>saved[p]).length} had a mapped road within 500 metres`)
