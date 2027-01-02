import fs from 'node:fs'
import {stations} from './tools/temperature-stations.mjs'
const read=p=>fs.readFileSync(p,'utf8')
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
const permitsJs='const permitCatalog='+JSON.stringify(JSON.parse(read('data/permit-documents.json'))).replaceAll('<','\u2039').replaceAll('>','\u203a')+';\n'
const roadsJs='const roadLocations='+JSON.stringify(JSON.parse(read('data/road-locations.json'))).replaceAll('<','\u2039').replaceAll('>','\u203a')+';\n'
const tempJs='const temperatureData='+JSON.stringify(JSON.parse(read('data/temperatures.json'))).replaceAll('<','‹').replaceAll('>','›')+';\nconst temperatureStations='+JSON.stringify(stations)+';'
fs.writeFileSync('dist/server/index.js','const html='+JSON.stringify(read('ui/index.html'))+',admin='+JSON.stringify(read('ui/admin.html'))+',app='+JSON.stringify(roadsJs+permitsJs+read('ui/maps.js')+'\n'+read('ui/documents.js')+'\n'+read('ui/map-view.js')+'\n'+read('ui/app.js'))+',tempJs='+JSON.stringify(tempJs)+';\n'+read('ui/data.js')+'\n'+read('worker.mjs'))
