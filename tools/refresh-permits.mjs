import {writeFile} from 'node:fs/promises'
const source='https://www.epa.gov/system/files/other-files/2025-07/permit-listing-vt.json'
// Matched to Vermont DEC facilities using the EPA permit listing and DEC facility records.
const ids=['VT0100641','VT0100056','VT0100188','VT0100196','VT0100200','VT0100871','VT0100404','VT0100463','VT0100706']
const response=await fetch(source,{headers:{Accept:'application/json','User-Agent':'VT-River-Health/1.0 (https://vtriverhealth.com)'},signal:AbortSignal.timeout(45000)})
if(!response.ok)throw Error('EPA permit index request failed: '+response.status)
const raw=await response.json();if(!Array.isArray(raw.data)||raw.data.length<100)throw Error('Unexpected EPA permit index')
const documents=Object.fromEntries(ids.map(id=>[id,[]]))
for(const row of raw.data){
 const id=row['Permit Number'];if(!Object.hasOwn(documents,id))continue
 const text=row['Applicant / Facility Name']||'',date=row['Date of Issuance']||''
 if(!/^\d\d\/\d\d\/\d{4}$/.test(date))throw Error('Invalid permit issue date for '+id)
 for(const match of text.matchAll(/<a\s+href=['"](https:\/\/www\.epa\.gov\/[^'"]+\.pdf)['"][^>]*>([\s\S]*?)<\/a>/gi)){
  const label=match[2].replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
  documents[id].push({url:match[1],label,issued:date})
 }
}
for(const id of ids.filter(id=>id!=='VT0100404'))if(!documents[id].length)throw Error('Expected permit listing missing for '+id+'; previous catalog retained')
for(const items of Object.values(documents))items.sort((a,b)=>Date.parse(b.issued)-Date.parse(a.issued))
const body={source,indexUrl:'https://www.epa.gov/npdes-permits/vermont-final-individual-npdes-permits',checkedAt:new Date().toISOString(),documents}
await writeFile('data/permit-documents.json',JSON.stringify(body,null,2)+'\n')
console.log('EPA final permit documents: '+Object.values(documents).reduce((n,a)=>n+a.length,0))
