import {readFile,writeFile,rename} from 'node:fs/promises'
import {stations} from './temperature-stations.mjs'
const path='data/temperatures.json'
const registry=JSON.parse(await readFile('data/registry.json','utf8'))
const log=JSON.parse(await readFile(path,'utf8'))
if(!Array.isArray(registry.data)||!Array.isArray(log.observations))throw Error('Invalid data backup')
const selected=stations.filter(s=>registry.data.some(r=>r.type!==4&&r.water===s.river&&(!s.facility||r.facility===s.facility)))
let features=[]
if(selected.length){
 const url=new URL('https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items')
 url.search=new URLSearchParams({f:'json',parameter_code:'00010',limit:'1000',monitoring_location_id:selected.map(s=>s.id).join(',')})
 const response=await fetch(url,{signal:AbortSignal.timeout(45000),headers:{Accept:'application/geo+json'}})
 if(!response.ok)throw Error('USGS request failed: '+response.status)
 const body=await response.json()
 if(!Array.isArray(body.features)||body.links?.some(link=>link.rel==='next'))throw Error('Incomplete USGS response')
 features=body.features
}
const index=new Map(log.observations.map(o=>[o.seriesId+'|'+o.time,o]))
for(const feature of features){
 const p=feature.properties||{},site=selected.find(s=>s.id===p.monitoring_location_id)
 if(!site||p.parameter_code!=='00010'||p.unit_of_measure!=='degC'||!['string','number'].includes(typeof p.value)||String(p.value).trim()===''||!Number.isFinite(Number(p.value))||!p.time_series_id||!p.time||Number.isNaN(Date.parse(p.time)))continue
 const entry={river:site.river,stationId:site.id,stationName:site.name,seriesId:p.time_series_id,time:p.time,celsius:Number(p.value),status:p.approval_status||'Unknown',qualifier:p.qualifier??null}
 index.set(entry.seriesId+'|'+entry.time,entry)
}
log.observations=[...index.values()].sort((a,b)=>a.time.localeCompare(b.time))
log.checkedAt=new Date().toISOString()
log.status=selected.length?'checked':'no-matched-stations'
await writeFile(path+'.tmp',JSON.stringify(log,null,2)+'\n')
await rename(path+'.tmp',path)
console.log(`USGS water temperatures: ${features.length} observations returned; ${log.observations.length} retained`)

