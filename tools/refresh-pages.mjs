import {readFile,writeFile} from 'node:fs/promises'
const endpoint='https://anrweb.vt.gov/DEC/WWInventory/SewageOverflows.aspx'
const old=JSON.parse(await readFile('data/registry.json','utf8'))
const response=await fetch(endpoint,{signal:AbortSignal.timeout(45000)})
if(!response.ok)throw Error('DEC request failed: '+response.status)
const source=await response.text()
for(const id of ['PublicAlerts','SewageOverflowsUnOfficial'])if(!source.includes('body_GridView'+id))throw Error('Missing DEC table '+id)
const code=await readFile('worker.mjs','utf8')
const fragment=code.slice(code.indexOf('function date('),code.indexOf("const key='registry-v1.json'"))
if(!fragment.startsWith('function date(')||!fragment.includes('function merge('))throw Error('Importer unavailable')
const merge=new Function(fragment+'\nreturn merge')()
const next=merge(source,old)
if(next.data.length<old.data.length||next.notices.length<old.notices.length)throw Error('Refusing to lose saved records')
const changed=JSON.stringify([next.data,next.notices])!==JSON.stringify([old.data,old.notices])
next.dataUpdatedAt=changed?next.checked:(old.dataUpdatedAt||null)
next.sources=[{name:'Vermont DEC Wastewater Inventory: public alerts and sewage overflow reports',url:endpoint}]
await writeFile('data/registry.json',JSON.stringify(next,null,2)+'\n')
console.log(`Updated ${next.data.length} reports and ${next.notices.length} alerts`)

