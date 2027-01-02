// NPDES IDs matched to Vermont DEC reporting facilities; retain unknowns as unknown.
const facilityPermits={
 '4':{name:'Barton',npdes:'VT0100641',extras:[['Vermont DEC permit fact sheet (2019)','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-1202/3-1202_factsheet.pdf']]},
 '63':{name:'Brandon',npdes:'VT0100056',extras:[['Vermont DEC permit fact sheet','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-1196/3-1196_factsheet.pdf']]},
 '51':{name:'Middlebury',npdes:'VT0100188',extras:[['Vermont DEC draft permit fact sheet (2024)','https://anrweb.vt.gov/Pubdocs/DEC/ENB/ENB_V2/25301-3-1210_DraftFactSheet.202410.pdf']]},
 '9':{name:'Montpelier',npdes:'VT0100196',extras:[['EPA draft permit package and fact sheet (2017)','https://19january2021snapshot.epa.gov/sites/static/files/2017-06/documents/draftvt0100196permit.pdf']]},
 '80':{name:'Newport City',npdes:'VT0100200',extras:[['Vermont DEC permit fact sheet (2004)','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-1241/3-1241_factsheet.pdf']]},
 '54':{name:'Rutland',npdes:'VT0100871',extras:[['Vermont DEC permit fact sheet','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-1285/3-1285_factsheet.pdf']]},
 '59':{name:'Vergennes',npdes:'VT0100404',extras:[['Vermont DEC historical final permit (issued 2004; in control plan)','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-0368/3-0368.LTCP.2022.pdf#page=155'],['Vermont DEC overflow order (2023)','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-0368/3-0368.SSO.1272Order.20230215.pdf'],['Vergennes long-term control plan (2022; includes historical permit)','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-0368/3-0368.LTCP.2022.pdf']]},
 '94':{name:'Waterbury',npdes:'VT0100463',extras:[['Vermont DEC permit fact sheet (2021)','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-1160/3-1160_factsheet.pdf']]},
 '97':{name:'Wilmington',npdes:'VT0100706',extras:[['Vermont DEC draft permit fact sheet (2018)','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-1281/3-1281_factsheet.pdf']]}
}
function documentationLinks(r){
 const rawId=r.fid||fids[r.facility],id=/^\d+$/.test(String(rawId||''))?String(rawId):null
 const record=id&&Object.hasOwn(facilityPermits,id)?facilityPermits[id]:null
 const auto=id&&typeof permitCatalog==='object'?permitCatalog.facilities?.[id]:null
 const matched=Array.isArray(auto?.npdes)?auto.npdes.filter(n=>/^VT\d{7}$/.test(n)):[]
 const permits=matched.length?matched:(record?[record.npdes]:[])
 const item=(label,url)=>'<li><a target="_blank" rel="noopener noreferrer" href="'+escMap(url)+'">'+escMap(label)+'</a></li>'
 let html='<section class="incidentDocs"><h3>Incident and facility documents</h3><ul>'
 if(r.sub)html+=item('Original Vermont DEC incident submission',base+'nFormSewageOverflow.aspx?S='+encodeURIComponent(r.sub))
 if(r.id&&id)html+=item('DEC reviewed incident record',base+'UpdateFacilityIncident.aspx?F='+id+'&FI='+encodeURIComponent(r.id)+'&option=view')
 if(id){html+=item('DEC reporting facility record',base+'updateFacility.aspx?F='+id+'&option=view');html+=item('DEC permits for this facility',base+'ListPermitsForFacility.aspx?F='+id)}
 html+='</ul>'
 if(permits.length){
  html+='<p>Reporting facility permit ID'+(permits.length===1?'':'s')+': <b>'+permits.map(escMap).join(', ')+'</b>. '+(matched.length?'Matched using Vermont DEC facility ID. ':'')+'These are facility records, not proof that this particular release was authorized.</p>'
  for(const permit of permits){
   const docs=typeof permitCatalog==='object'&&Array.isArray(permitCatalog.documents?.[permit])?permitCatalog.documents[permit]:[]
   if(docs.length)html+='<p>EPA final documents for '+escMap(permit)+' (newest issue date first):</p><ul>'+docs.map(d=>item(d.label+' — issued '+d.issued,d.url)).join('')+'</ul>'
   else html+='<p>No final permit document was located in the EPA listing for '+escMap(permit)+'; see the records and search links below.</p>'
  }
  if(record?.extras?.length)html+='<p>Related records:</p><ul>'+record.extras.map(([label,url])=>item(label,url)).join('')+'</ul>'
  html+='<p>EPA permit-list check: '+escMap(dataTime(permitCatalog.checkedAt))+'. Issue date alone does not establish the current permit status; later amendments, renewals or administrative continuation may apply.</p>'
 }else html+='<p>A facility-specific permit has not yet been matched. Use the official searches below; a match will not be guessed from a town name.</p>'
 html+='<ul>'+item('Search Vermont DEC wastewater permit records','https://anrweb.vt.gov/DEC/WWInventory/ListPermits.aspx')+item('EPA Vermont final permit listing','https://www.epa.gov/npdes-permits/vermont-final-individual-npdes-permits')+item('EPA ECHO facility search and reports','https://echo.epa.gov/facilities')+'</ul></section>'
 return html
}
