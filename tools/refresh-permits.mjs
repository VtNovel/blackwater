import {readFile,writeFile} from 'node:fs/promises'
const source='https://www.epa.gov/system/files/other-files/2025-07/permit-listing-vt.json'
const decIndex='https://anrweb.vt.gov/DEC/WWInventory/ListNPDES.aspx'
const headers={'User-Agent':'VT-River-Health/1.0 (https://vtriverhealth.com)'}
const old=JSON.parse(await readFile('data/permit-documents.json','utf8'))
const registry=JSON.parse(await readFile('data/registry.json','utf8'))
const response=await fetch(source,{headers:{...headers,Accept:'application/json'},signal:AbortSignal.timeout(45000)})
if(!response.ok)throw Error('EPA permit index request failed: '+response.status)
const raw=await response.json();if(!Array.isArray(raw.data)||raw.data.length<100)throw Error('Unexpected EPA permit index')
const documents={}
for(const row of raw.data){
 const id=row['Permit Number'];if(!/^VT\d{7}$/.test(id||''))continue
 const text=row['Applicant / Facility Name']||'',date=row['Date of Issuance']||''
 if(!/^\d\d\/\d\d\/\d{4}$/.test(date))continue
 for(const match of text.matchAll(/<a\s+href=['"](https:\/\/www\.epa\.gov\/[^'"]+\.pdf)['"][^>]*>([\s\S]*?)<\/a>/gi)){
  const label=match[2].replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
  ;(documents[id]??=[]).push({url:match[1],label,issued:date})
 }
}
if(Object.keys(documents).length<100)throw Error('Incomplete EPA permit index; prior data retained')
for(const items of Object.values(documents))items.sort((a,b)=>Date.parse(b.issued)-Date.parse(a.issued))
const facilities={...(old.facilities||{})},requested=new Map()
for(const r of registry.data){const fid=String(r.fid||'');if(/^\d+$/.test(fid)&&typeof r.facility==='string'&&r.facility.trim())requested.set(fid,r.facility.trim())}
let failed=0
for(const [fid,name] of requested){
 try{
  const initial=await fetch(decIndex,{headers,signal:AbortSignal.timeout(20000)});if(!initial.ok)throw Error('DEC search unavailable')
  const html=await initial.text(),params=new URLSearchParams()
  for(const [tag] of html.matchAll(/<input\b[^>]*type="hidden"[^>]*>/gi)){const n=tag.match(/\bname="([^"]+)"/)?.[1],v=tag.match(/\bvalue="([^"]*)"/)?.[1]||'';if(n)params.set(n,v.replace(/&amp;/g,'&'))}
  if(!params.has('__VIEWSTATE')||!params.has('__EVENTVALIDATION'))throw Error('DEC search form changed')
  params.set('ctl00$body$TextBoxSearchFacilityName',name);params.set('ctl00$body$ButtonSearch','Search')
  const cookie=initial.headers.get('set-cookie')?.split(';')[0]
  const res=await fetch(decIndex,{method:'POST',headers:{...headers,'Content-Type':'application/x-www-form-urlencoded',...(cookie?{cookie}:{})},body:params,signal:AbortSignal.timeout(20000)})
  if(!res.ok)throw Error('DEC search failed')
  const content=await res.text(),table=content.match(/<table[^>]*id="body_GridViewNPDES"[\s\S]*?<\/table>/i)?.[0]
  if(!table)throw Error('DEC results unavailable')
  const found=new Set()
  for(const [row] of table.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)){
   const cells=[...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x=>x[1]);if(cells.length<7)continue
   const linked=cells[3].match(/ListPermitsForFacility\.aspx\?F=(\d+)/i)?.[1],permit=cells[1].replace(/<[^>]*>/g,'').trim(),status=cells[2].replace(/<[^>]*>/g,'').trim()
   if(linked===fid&&/^VT\d{7}$/.test(permit)&&/^Active$/i.test(status))found.add(permit)
  }
  // An empty search is not proof that a previously verified match disappeared.
  if(found.size)facilities[fid]={name,npdes:[...found].sort(),source:decIndex}
 }catch(e){failed++;console.error('Could not check DEC facility '+fid+': '+e.message)}
}
const body={source,indexUrl:'https://www.epa.gov/npdes-permits/vermont-final-individual-npdes-permits',checkedAt:new Date().toISOString(),facilities,documents}
await writeFile('data/permit-documents.json',JSON.stringify(body,null,2)+'\n')
console.log(`EPA permits indexed: ${Object.keys(documents).length}; DEC facility IDs matched: ${Object.keys(facilities).length}; lookup failures: ${failed}`)
