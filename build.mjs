import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js','const html='+JSON.stringify(read('ui/index.html'))+',admin='+JSON.stringify(read('ui/admin.html'))+',app='+JSON.stringify(read('ui/maps.js')+'\n'+read('ui/app.js'))+';\n'+read('ui/data.js')+'\n'+read('worker.mjs'))

