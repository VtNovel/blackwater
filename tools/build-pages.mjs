import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {stations} from './temperature-stations.mjs'
const data=JSON.parse(await readFile('data/registry.json','utf8'))
if(!Array.isArray(data.data)||!Array.isArray(data.notices))throw Error('Invalid registry backup')
await mkdir('public-site',{recursive:true})
const html=await readFile('ui/index.html','utf8')
let app=(await readFile('ui/maps.js','utf8'))+'\n'+(await readFile('ui/app.js','utf8'))
app=app.replace('The hosted service is configured to check the Vermont DEC listing daily and retain prior records from December 1, 2026 onward. This local preview uses the bundled backup and does not refresh automatically.', 'The registry checks Vermont DEC daily and retains previously captured records from December 1, 2026 onward. See the data status above for the last successful check.')
await writeFile('public-site/index.html',html)
await writeFile('public-site/admin.html',await readFile('ui/admin.html','utf8'))
await writeFile('public-site/app.js',app)
await writeFile('public-site/data.js','const {data,notices,checked}='+JSON.stringify(data).replaceAll('<','‹').replaceAll('>','›')+';\nconst registryMeta='+JSON.stringify({dataUpdatedAt:data.dataUpdatedAt||null,sources:data.sources||[]}).replaceAll('<','‹').replaceAll('>','›')+';')
const temps=JSON.parse(await readFile('data/temperatures.json','utf8'))
if(!Array.isArray(temps.observations))throw Error('Invalid temperature log')
await writeFile('public-site/temperature-data.js','const temperatureData='+JSON.stringify(temps).replaceAll('<','‹').replaceAll('>','›')+';\nconst temperatureStations='+JSON.stringify(stations)+';')
await writeFile('public-site/CNAME','vtriverhealth.com\n')
await writeFile('public-site/.nojekyll','')
console.log(`Built ${data.data.length} reports and ${data.notices.length} alerts`)

