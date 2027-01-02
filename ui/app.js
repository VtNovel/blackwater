const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US'),sum=a=>a.reduce((s,r)=>s+r.g,0),unique=(a,k)=>[...new Set(a.map(r=>r[k]))],types=['Runoff + sewage (CSO)','Treated / partial','🗑️💩 Untreated sewage','Other','Runoff only'],colors=['#2476be','#08968b','#dc6437','#8293a7','#4089a4'],base='https://anrweb.vt.gov/DEC/WWInventory/',state=base+'SewageOverflows.aspx',fids={Barton:4,Brandon:63,Wilmington:97,Montpelier:9,Waterbury:94,'Newport City':80,Rutland:54,Vergennes:59,Middlebury:51}
// Rate only reports with enough information; mixture volume is never called sewage volume.
function severity(r){
 if(r.type===4)return 1
 if(r.type===1&&/\bfully treated\b/i.test(r.desc||'')&&!/untreated|part(?:ly|ially)|incomplete/i.test(r.desc||''))return 1
 if(r.type!==0&&r.type!==2)return null
 if(typeof r.g!=='number'||!Number.isFinite(r.g)||r.g<0)return null
 return r.g<=1000?2:r.g<=10000?3:r.g<=100000?4:5
}
const severityText=r=>{const n=severity(r);return n?'💩'.repeat(n)+' '+n+'/5':'Not rated — insufficient information'}
const volumeBasis=r=>r.type===0?'Total mixture (runoff + sewage)':'Reported discharge volume'
function drawTemperatures(reports){
 const panel=$('temperatureContent'),d=typeof temperatureData==='object'?temperatureData:{observations:[]},allStations=typeof temperatureStations!=='undefined'?temperatureStations:[]
 const catalog=allStations.filter(s=>reports.some(r=>r.type!==4&&r.water===s.river&&(!s.facility||r.facility===s.facility)))
 const waters=[...new Set(reports.filter(r=>r.type!==4&&r.water&&r.water!=='None reported'&&!/^(lake|pond|reservoir)\b/i.test(r.water)).map(r=>r.water))].sort()
 const obs=Array.isArray(d.observations)?d.observations:[],valid=obs.filter(o=>waters.includes(o.river)&&catalog.some(s=>s.id===o.stationId&&s.river===o.river)&&typeof o.celsius==='number'&&Number.isFinite(o.celsius)&&!Number.isNaN(Date.parse(o.time))).sort((a,b)=>Date.parse(b.time)-Date.parse(a.time))
 let html='<p class=sub>'+(d.status==='no-matched-stations'?'Last station evaluation: ':'Last successful USGS check: ')+dataTime(d.checkedAt)+(d.status==='no-matched-stations'?' · No configured station matched a reported river.':'')+' · <a href="https://api.waterdata.usgs.gov/" target=_blank rel=noopener>USGS Water Data API</a></p>'
 if(!waters.length)html+='<p class=sub>No reported rivers in the current selection.</p>'
 else html+='<div class=scroll><table><thead><tr><th>Reported waterway</th><th>Last logged water temperature</th><th>Monitoring station</th></tr></thead><tbody>'+waters.map(w=>{
  const sites=catalog.filter(s=>s.river===w),entries=valid.filter(o=>o.river===w),last=entries[0]
  if(!sites.length)return '<tr><td>'+escMap(w)+'</td><td>Unavailable</td><td>No verified USGS station configured</td></tr>'
  if(!last)return '<tr><td>'+escMap(w)+'</td><td>No reading logged</td><td>'+sites.map(s=>'<a href="https://waterdata.usgs.gov/monitoring-location/'+encodeURIComponent(s.id.replace(/^USGS-/,''))+'/" target=_blank rel=noopener>'+escMap(s.name)+'</a>').join('<br>')+'</td></tr>'
  const stale=Date.now()-Date.parse(last.time)>6*3600000
  return '<tr><td>'+escMap(w)+'</td><td>'+escMap(String(last.celsius))+' °C / '+((last.celsius*9/5)+32).toFixed(1)+' °F<br><small>'+escMap(dataTime(last.time))+' · '+escMap(last.status)+(stale?' · older than 6 hours':'')+'</small></td><td><a href="https://waterdata.usgs.gov/monitoring-location/'+encodeURIComponent(last.stationId.replace(/^USGS-/,''))+'/" target=_blank rel=noopener>'+escMap(last.stationName)+'</a></td></tr>'
 }).join('')+'</tbody></table></div>'
 if(valid.length)html+='<details><summary>Recent temperature log ('+valid.length+' readings)</summary><div class=scroll><table><thead><tr><th>Waterway</th><th>Station</th><th>Observed</th><th>Water temperature</th><th>USGS status</th></tr></thead><tbody>'+valid.slice(0,50).map(o=>'<tr><td>'+escMap(o.river)+'</td><td>'+escMap(o.stationName)+'</td><td>'+escMap(dataTime(o.time))+'</td><td>'+escMap(String(o.celsius))+' °C</td><td>'+escMap(o.status)+'</td></tr>').join('')+'</tbody></table></div><p class=sub>Showing up to 50 readings for the current selection. <a href="https://github.com/VtNovel/blackwater/blob/main/data/temperatures.json">View the complete published log</a>.</p></details>'
 panel.innerHTML=html
}
const link=r=>r.id&&!(r.fid||fids[r.facility])?state:r.id?base+'UpdateFacilityIncident.aspx?F='+ (r.fid||fids[r.facility])+'&FI='+escMap(r.id)+'&option=view':base+'nFormSewageOverflow.aspx?S='+r.sub
const icon=d=>'<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const paths=['M6 3h12v18H4V3h2M8 8h6M8 12h6M8 16h4','M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0C19 10 14 6 12 2ZM9 15q0 3 3 3','M2 21V9l7 4V9l6 4 1-10h4l1 18ZM6 17h1m4 0h1m4 0h1','M2 7q2-3 5 0t5 0 5 0 5 0M2 12q2-3 5 0t5 0 5 0 5 0M2 17q2-3 5 0t5 0 5 0 5 0']
$('showMap').onclick=openDischargeMap
$('download').insertAdjacentHTML('afterbegin',icon('M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6'))
$('kind').innerHTML=['All types',...types].map(t=>'<option>'+t+'</option>').join('')
const zone='America/New_York',dateLabel=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{timeZone:zone,month:'short',day:'numeric',year:'numeric'}),first='2026-12-01',last=new Date().toLocaleDateString('sv-SE',{timeZone:zone})
const dataTime=v=>v&&!Number.isNaN(Date.parse(v))?new Date(v).toLocaleString('en-US',{timeZone:zone,dateStyle:'medium',timeStyle:'short'})+' ET':'Not yet recorded'
const meta=typeof registryMeta==='object'&&registryMeta?registryMeta:{},sync=$('sync')
sync.textContent='Last successful data check: '+dataTime(checked)+' · Data last changed: '+dataTime(meta.dataUpdatedAt)+(checked&&Date.now()-Date.parse(checked)>26*3600000?' · Update overdue':'')
const sourceLine=document.createElement('div');sourceLine.textContent='Source for last successful pull: '
if(Array.isArray(meta.sources)&&meta.sources.some(s=>s.url===state)){const a=document.createElement('a');a.href=state;a.textContent='Vermont DEC Wastewater Inventory (public alerts and sewage overflow reports)';sourceLine.append(a)}else sourceLine.append('Not recorded for this backup')
sync.append(sourceLine)
const runLine=document.createElement('div');runLine.textContent='Latest GitHub workflow run: Checking…';sync.append(runLine)
fetch('https://api.github.com/repos/VtNovel/blackwater/actions/workflows/pages.yml/runs?per_page=1',{headers:{Accept:'application/vnd.github+json'}}).then(r=>{if(!r.ok)throw Error('Run status unavailable');return r.json()}).then(body=>{const run=body.workflow_runs?.[0];runLine.textContent=run?'Latest GitHub workflow run (including deployments): '+dataTime(run.created_at)+' · '+(run.conclusion||run.status||'unknown'):'Latest GitHub workflow run: Not available'}).catch(()=>{runLine.textContent='Latest GitHub workflow run: Not available'})
let page=0,from=first,to=last,group='water',filter='',rows=[]
// Facility-name matches only; counties follow Vermont statutes, 24 V.S.A. chapter 1.
// This does not establish the discharge's municipal location.
const facilityAreas={Middlebury:['Middlebury','Addison'],Vergennes:['Vergennes','Addison'],Barton:['Barton','Orleans'],'Newport City':['Newport City','Orleans'],Brandon:['Brandon','Rutland'],Rutland:['Rutland','Rutland'],Montpelier:['Montpelier','Washington'],Waterbury:['Waterbury','Washington'],Wilmington:['Wilmington','Windham']}
const areaFor=r=>Object.hasOwn(facilityAreas,r.facility)?facilityAreas[r.facility]:null
const facilities=[...data.map(r=>r.facility),...notices.map(n=>n[0])]
const areas=[...new Set(facilities)].map(facility=>areaFor({facility})),hasUnknown=areas.some(a=>!a)
const setOptions=(el,items,all)=>{el.replaceChildren(new Option(all,''));for(const [value,label] of items)el.add(new Option(label,value))}
const counties=[...new Set(areas.filter(Boolean).map(a=>a[1]))].sort()
setOptions($('county'),[...counties.map(c=>[c,c+' County']),...(hasUnknown?[['unknown','Unassigned']]:[])],'All counties')
function updateTowns(){const county=$('county').value,selected=$('town').value,filtered=areas.filter(a=>!county||(county==='unknown'?!a:a&&a[1]===county)),towns=[...new Set(filtered.filter(Boolean).map(a=>a[0]))].sort();setOptions($('town'),[...towns.map(t=>[t,t]),...(filtered.some(a=>!a)?[['unknown','Unassigned']]:[])],'All towns');if([...$('town').options].some(o=>o.value===selected))$('town').value=selected}
updateTowns()
const tabs=document.querySelectorAll('.tabs button'),nav=document.querySelectorAll('nav button')
function popup(t,h){$('modal').classList.remove('mapDialog');$('topic').textContent=t;$('details').innerHTML=h;$('modal').showModal()}
function drawIncidentCard(canvas,r){
 canvas.width=1080;canvas.height=1080
 const c=canvas.getContext('2d'),rating=severity(r),water=r.water&&r.water!=='None reported'?r.water:'Receiving water not reported'
 c.fillStyle='#102f43';c.fillRect(0,0,1080,1080);c.fillStyle='#0b746c';c.fillRect(0,830,1080,250)
 const text=(value,x,y,maxWidth,size,weight='normal',color='#ffffff')=>{c.fillStyle=color;c.font=weight+' '+size+'px Arial, sans-serif';let v=String(value||'Not reported');while(c.measureText(v).width>maxWidth&&v.length>1)v=v.slice(0,-1);if(v!==String(value||'Not reported'))v=v.slice(0,-1)+'…';c.fillText(v,x,y)}
 text('VT RIVER HEALTH  /  REPORTED DISCHARGE',64,80,950,30,'bold','#93e0d4')
 text(r.facility||'Facility not reported',64,178,950,65,'bold')
 text(water,64,249,950,46,'bold','#b2e2db')
 text(types[r.type]?.replace('🗑️💩 ','')||'Reported discharge',64,337,950,36,'bold')
 c.fillStyle='#295268';c.fillRect(64,378,952,2)
 text('REPORTED LOCATION',64,430,950,24,'bold','#a8c3cf')
 text(r.loc||'Not reported',64,480,950,35)
 text('REPORTED START',64,550,430,24,'bold','#a8c3cf');text('REPORTED VOLUME',555,550,460,24,'bold','#a8c3cf')
 text(dateLabel(r.day),64,598,430,35,'bold');text(r.g==null?'Not reported':fmt(r.g)+' gallons',555,598,460,35,'bold')
 if(r.type===0)text('Total mixture of runoff and sewage',555,639,460,23,'normal','#d6e8eb')
 text('DISCHARGE SEVERITY',64,705,950,24,'bold','#a8c3cf')
 text(rating?'💩 '.repeat(rating).trim()+'  '+rating+'/5':'Not rated — insufficient information',64,777,950,43,'bold')
 text('Vermont DEC submission: '+(r.sub||'Not reported'),64,890,950,27,'bold')
 text(r.type===0?'Sewage portion is unknown.':'Details are reported and may be revised.',64,941,950,24,'normal','#e2f5f2')
 text('Reference: Vermont DEC wastewater incident records',64,1003,950,24,'normal','#e2f5f2')
}
function shareIncident(r){
 const volume=r.g==null?'Volume not reported':fmt(r.g)+' gallons'+(r.type===0?' (total runoff and sewage mixture)':' reported')
 const reference=link(r),status=r.id?'Reviewed DEC incident #'+r.id:'DEC submission '+r.sub+' (pending review)'
 const rating=severity(r),emojis=rating?'💩 '.repeat(rating).trim():'Not rated — insufficient information'
 const description=typeof r.desc==='string'&&r.desc.trim()?r.desc.trim():'Not reported'
 const sites=mapSites(r),water=typeof r.water==='string'&&r.water.trim()&&r.water!=='None reported'?r.water.trim():null
 const sentence='On '+dateLabel(r.day)+', '+r.facility+' reported a discharge'+(water?' to '+water:'; the receiving water was not reported')+'.'
 const ratingSentence=rating?'The '+emojis+' symbols indicate severity '+rating+' out of 5 on VT River Health’s discharge scale.':'Severity is not rated because the report lacks sufficient information.'
 const locations=sites.map(s=>'Approximate mapped location: '+s.label+' ('+s.kind+')\nGoogle Maps: '+s.url+(s.street?'\nNearby Street View: '+s.street:'')).join('\n')
 const message=sentence+'\n'+ratingSentence+'\nWho: '+(r.facility||'Not reported')+'\nWhat: '+(types[r.type]||'Reported discharge')+' · '+volume+'\nWhere: '+(r.loc||'Location not reported')+' · '+(water||'Receiving water not reported')+'\nWhen: '+dateLabel(r.day)+(r.end&&r.end!==r.day?' to '+dateLabel(r.end):'')+(r.times?' · '+r.times:'')+'\nReported release: '+description+'\nCause and circumstances: See the original Vermont DEC record; the registry listing does not include these details.\n'+locations+'\n'+status+': '+reference+'\nShared by VT River Health.'
 popup('Share this incident','<p>Create a standalone post with an incident-specific information card and the reported details.</p><canvas id=shareCard class=shareCard aria-label="Incident information card; details appear in the message below"></canvas><div id=sharePoop class=sharePoop></div><label for=shareMessage>Post text</label><textarea id=shareMessage class=shareMessage readonly></textarea><div class=shareActions><button class=primary id=shareCopy>Copy post text</button><button id=shareDownload>Download incident image</button><button id=shareNative hidden>Share image and text</button><a class=shareActionLink href="https://www.facebook.com/" target=_blank rel="noopener noreferrer">Open Facebook</a><a class=shareActionLink href="https://www.instagram.com/" target=_blank rel="noopener noreferrer">Open Instagram</a><a class=shareActionLink id=shareX target=_blank rel="noopener noreferrer">Share text on X</a></div><p class=shareHint>On Facebook, start a post, paste the copied text, and attach the downloaded image. On a compatible phone, “Share image and text” may offer Facebook directly. Facebook controls the final post and may not accept prefilled text. Maps and Street View may be nearby rather than exact.</p><div id=shareLocations></div><p id=shareStatus class=sub aria-live=polite></p>')
 $('sharePoop').textContent=emojis
 $('sharePoop').setAttribute('aria-label',rating?'Severity '+rating+' out of 5':'Severity not rated')
 $('shareMessage').value=message
 const canvas=$('shareCard');drawIncidentCard(canvas,r)
 canvas.toBlob(blob=>{if(!blob)return;const file=new File([blob],'vt-river-health-'+(r.sub||'incident')+'.png',{type:'image/png'});$('shareDownload').onclick=()=>{const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)};if(typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})){$('shareNative').hidden=false;$('shareNative').onclick=async()=>{try{await navigator.share({files:[file],text:message})}catch(e){if(e.name!=='AbortError')$('shareStatus').textContent='Sharing was unavailable. Download the image and copy the post text instead.'}}}},'image/png')
 for(const site of sites){
  const box=document.createElement('div');box.className='shareLocation'
  const title=document.createElement('strong');title.textContent=site.label+' · '+site.kind+' (approximate)';box.append(title)
  for(const [label,url] of [['Open Google Maps',site.url],['Open nearby Street View',site.street]]){
   if(!url)continue
   const row=document.createElement('div');row.className='shareLinks'
   const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label
   const copy=document.createElement('button');copy.type='button';copy.textContent='Copy link';copy.setAttribute('aria-label','Copy link: '+label+' · '+site.label)
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(url);$('shareStatus').textContent=label+' link copied.'}catch{$('shareMessage').focus();$('shareMessage').select();$('shareStatus').textContent='Copy the link from the message below.'}}
   row.append(a,copy);box.append(row)
  }
  if(site.road){const note=document.createElement('p');note.className='shareHint';note.textContent='Street View searches near the closest mapped road ('+(site.road.name||'unnamed road')+'). Google selects the nearest available panorama; it may be elsewhere. Road data © OpenStreetMap contributors.';box.append(note)}
  if(site.facilityDirection){const note=document.createElement('p');note.className='shareHint';note.textContent='Direction is estimated from the mapped road toward the reporting treatment facility. The camera can be elsewhere, and the facility may not be visible.';box.append(note)}
  if(!site.street){const note=document.createElement('p');note.className='shareHint';note.textContent='A nearby Street View link is not available for this location.';box.append(note)}
  $('shareLocations').append(box)
 }
 const x=new URL('https://twitter.com/intent/tweet');x.searchParams.set('text',message);$('shareX').href=x.toString()
 $('shareCopy').onclick=async()=>{try{await navigator.clipboard.writeText(message);$('shareStatus').textContent='Message copied. Paste it into your social post.'}catch{$('shareMessage').focus();$('shareMessage').select();$('shareStatus').textContent='Select and copy the message above.'}}
}
function sources(){popup('Data sources and coverage','<a target=_blank href="'+state+'">Vermont DEC Wastewater Inventory</a><p>The hosted service is configured to check the Vermont DEC listing daily and retain prior records from December 1, 2026 onward. This local preview uses the bundled backup and does not refresh automatically. Records may be revised or delayed. Totals omit unknown volumes.</p><p>Each submission counts once by start date, including separate outfalls during one storm. Alerts use submission date and never add gallons. Review status does not establish a violation.</p><p>Water totals include estimates for named waters, including pending reports. The Brandon land release is included only in report counts and facility volumes. Select a report to see the treatment description.</p><p><a target=_blank href="https://www.epa.gov/npdes/combined-sewer-overflow-basics">EPA combined sewer guidance</a> explains how sewage mixes with runoff. The three comparison buttons show all three categories side by side before the type filter. Other filters still apply. No runoff-only reports does not mean zero runoff. 🗑️💩 marks explicit untreated sewage reports. Mixed volumes cannot be split using these records. Authorized wet-weather overflows are shown separately. Treated / partial includes incomplete treatment or disinfection.</p><b>Map locations</b><p>Addresses, plant locations and road searches may be near the release. Street View looks near the closest mapped road when road data is available; Google selects the nearest available panorama, which may be elsewhere. Road data © <a href="https://www.openstreetmap.org/copyright" target=_blank rel=noopener>OpenStreetMap contributors</a>. Where the reporting facility has a verified location, the view is aimed approximately toward it from the mapped road. Google can place the camera elsewhere, and the facility may not be visible. Outfall locations are approximate.</p><p>Sources include DEC facility records, <a target=_blank href="https://maps.vcgi.vermont.gov/arcgis/rest/services/VCGI_VTIMV/VTIMV_FACILITIES_WM_v2/MapServer/0">Vermont address points</a>, the <a target=_blank href="https://www.epa.gov/sites/default/files/2021-05/documents/draftvt0100871permit.pdf#page=28">Rutland draft permit</a> and the <a target=_blank href="https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-1196/3-1196_factsheet.pdf#page=19">Brandon outfall factsheet</a>.</p>Additional sources outside these totals<p><a target=_blank href="'+base+'UnpermittedDischargesPublicReport.aspx">Unpermitted discharges</a><br><a target=_blank href="https://echo.epa.gov/effluent-charts">EPA permit monitoring</a></p>')}
$('about').onclick=e=>{e.preventDefault();sources()}
function clearAll(keepArea=false){filter='';$('q').value='';for(let k of ['kind','review','sort'])$(k).selectedIndex=0;if(!keepArea){$('county').value='';updateTowns();$('town').value=''}from=first;to=last;draw()}
nav.forEach((b,i)=>b.onclick=()=>{if(i===3)return sources();if((page===2)!==(i===2))clearAll(true);page=i;draw();window.scrollTo(0,0)})
tabs.forEach((b,i)=>b.onclick=()=>{group=i?'facility':'water';filter='';draw()})
$('chip').onclick=()=>{filter='';draw()}
$('reset').onclick=()=>clearAll()
$('county').onchange=()=>{updateTowns();draw()}
$('town').onchange=draw
for(let k of ['kind','review','q','sort'])$(k).oninput=draw
$('dates').onclick=()=>{popup('Date range','<p>'+(page===2?'Alert submission':'Incident start')+' dates, inclusive</p><div class=controls><label>From <input type=date id=lo min="'+first+'" max="'+last+'" value="'+from+'"></label><label>To <input type=date id=hi min="'+first+'" max="'+last+'" value="'+to+'"></label><button class=primary id=apply>Apply</button></div><p id=error></p>');$('apply').onclick=()=>{let a=$('lo').value,b=$('hi').value;if(!a||!b||a>b||a<first||b>last){$('error').textContent='Select a valid range within the registry dates.';return}from=a;to=b;$('modal').close();draw()}}
function draw(){
const alerts=page===2,term=$('q').value.trim().toLowerCase(),sort=$('sort').selectedIndex,k=$('kind').selectedIndex,v=$('review').selectedIndex,county=$('county').value,town=$('town').value
nav.forEach((b,i)=>b.classList.toggle('on',page===i));tabs.forEach((b,i)=>b.classList.toggle('on',i===+(group==='facility')))
$('dates').innerHTML=icon('M3 5h18v16H3zM3 10h18M8 3v4m8-4v4')+dateLabel(from)+' – '+dateLabel(to)
$('overview').hidden=page!==0;$('heading').textContent=['Discharge overview','Incident reports','Public alerts'][page]
$('showMap').hidden=alerts;$('kind').hidden=$('review').hidden=alerts;for(let i of [2,3])$('sort').options[i].hidden=alerts
$('chip').hidden=!filter;$('chip').textContent=filter+'  ✕';$('reset').hidden=!(term||k||v||filter||county||town||from!==first||to!==last||sort)
rows=(alerts?notices.map(([facility,loc,day,time,id])=>({facility,loc,day,time,id})):data).filter(r=>{const area=areaFor(r);return r.day>=from&&r.day<=to&&(!county||(county==='unknown'?!area:area?.[1]===county))&&(!town||(town==='unknown'?!area:area?.[0]===town))&&(!filter||r[group]===filter)&&(!v||!!r.id===(v===1))&&[...Object.values(r),types[r.type]].join(' ').toLowerCase().includes(term)}).sort((a,b)=>[b.day.localeCompare(a.day),a.day.localeCompare(b.day),b.g-a.g,a.g-b.g][sort])
if(!alerts){
  $('choices').innerHTML=[4,0,2].map(i=>{
    const groupRows=rows.filter(r=>r.type===i)
    const amount=groupRows.length?fmt(sum(groupRows))+' gal':'No reports'
    const caption=['Total mixture: runoff + sewage','','Reported as untreated sewage','','Stormwater without reported sewage'][i]
    return '<button aria-pressed="'+(k===i+1)+'" style="--tone:'+colors[i]+'"><span>'+types[i]+'</span><strong>'+amount+'</strong><small>'+caption+'</small></button>'
  }).join('')
  document.querySelectorAll('#choices button').forEach((b,j)=>b.onclick=()=>{const n=[5,1,3][j];$('kind').selectedIndex=k===n?0:n;draw()})
  $('allTypes').onclick=()=>{$('kind').selectedIndex=0;draw()}
  if(k)rows=rows.filter(r=>r.type===k-1)
  drawTemperatures(rows)
}
$('label').innerHTML=(alerts?'Operator alerts':'Incident reports')+' <small>('+rows.length+')</small>'
let heads,body
if(alerts){heads=['Submitted','Facility','Location and receiving waters','Alert ID'];body=rows.map(r=>'<tr><td>'+dateLabel(r.day)+', '+escMap(r.time)+'</td><td>'+escMap(r.facility)+'</td><td class=alert>'+escMap(r.loc)+mapLinks(r)+'</td><td>'+escMap(r.id)+'</td></tr>').join('')}
else{
let wet=rows.filter(r=>r.water!=='None reported'),pending=rows.filter(r=>!r.id).length
$('cards').innerHTML=[['Incident reports',rows.length,(rows.length-pending)+' reviewed · '+pending+' pending'],['Estimated gallons',fmt(sum(wet)),'To named waters'],['Facilities',unique(rows,'facility').length,'With incident reports'],['Receiving waters',unique(wet,'water').length,'Distinct waterbodies']].map(([t,n,s],i)=>{let c=['#226bb5','#008477','#7355b5','#087ea3'][i];return '<article><div class=label><span class=icon style="color:'+c+';background:'+c+'15">'+icon(paths[i])+'</span>'+t+'</div><div class=big>'+n+'</div><small>'+s+'</small></article>'}).join('')
let pool=group==='water'?wet:rows,rank=unique(pool,group).map(t=>[t,sum(pool.filter(r=>r[group]===t))]).sort((a,b)=>b[1]-a[1])
$('bars').innerHTML=rank.map(([t,n])=>'<button class=rank><span>'+escMap(t)+'</span><span class=track><i style="width:'+n/rank[0][1]*100+'%"></i></span><b>'+fmt(n)+'</b></button>').join('')||'<p>No matching volumes</p>'
document.querySelectorAll('.rank').forEach((b,i)=>b.onclick=()=>{filter=filter?'':rank[i][0];draw()})
let total=0,counts=types.map((_,i)=>rows.filter(r=>r.type===i).length),gradient=counts.map((n,i)=>{let a=total;total+=100*n/(rows.length||1);return colors[i]+' '+a+'% '+total+'%'}).join(',')
$('mix').innerHTML='<div class=ring style="background:'+(rows.length?'conic-gradient('+gradient+')':'#edf2f6')+'"><div class=hole><div class=big style="margin:0">'+rows.length+'</div><small>Reports</small></div></div><div class=key>'+types.map((t,i)=>'<button><span class=dot style="background:'+colors[i]+'"></span>'+t+'<b>'+counts[i]+'</b></button>').join('')+'</div>'
document.querySelectorAll('.key button').forEach((b,i)=>b.onclick=()=>{$('kind').selectedIndex=k===i+1?0:i+1;draw()})
heads=['Start date','Facility & location','Receiving water','Discharge type','Est. gallons','Severity','DEC review','Record']
body=rows.map((r,i)=>'<tr data-i='+i+'><td>'+dateLabel(r.day)+'</td><td><b>'+escMap(r.facility)+'</b>'+mapLinks(r)+'</td><td>'+escMap(r.water)+'</td><td><span class=pill style="background:'+colors[r.type]+'12"><span class=dot style="background:'+colors[r.type]+'"></span>'+types[r.type]+'</span></td><td><b>'+(r.g==null?'Unknown':fmt(r.g))+'</b>'+(r.type===0?'<br><small>Total mixture</small>':'')+'</td><td>'+severityText(r)+'</td><td>'+(r.id?'Reviewed':'<b style="color:#975807">Pending</b>')+'</td><td><button>View &amp; documents</button> <button class=shareIncident aria-label="Share incident from '+escMap(r.facility)+'">Share</button></td></tr>').join('')
}
$('results').innerHTML=(alerts?'<div style="padding:0 20px 16px" class=sub>Operator submissions may overlap or precede review. These alerts are excluded from incident totals.</div>':'')+(body?'<table><thead><tr>'+heads.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>':(k===5?'<div class=empty>No runoff-only reports in this registry. Ordinary runoff is outside the registry’s coverage.</div>':'<div class=empty>No matches. Try a wider date range or reset filters.</div>'))
document.querySelectorAll('#results tbody tr').forEach(tr=>[...tr.cells].forEach((cell,i)=>{cell.dataset.label=heads[i]||''}))
document.querySelectorAll('[data-i]').forEach(tr=>tr.onclick=e=>{if(e.target.closest('a'))return;let r=rows[tr.dataset.i];if(e.target.closest('.shareIncident')){shareIncident(r);return}popup(r.facility+' · '+(r.g==null?'Unknown':fmt(r.g))+' gal'+(r.type===0?' total mixture':'') ,'<b>'+types[r.type]+'</b><p>Severity: '+severityText(r)+'</p><p>'+escMap(r.desc)+(r.type===0?'. The estimate covers the entire mixture of runoff and sewage. The separate volumes are unknown.':'')+'</p><p>'+dateLabel(r.day)+(r.end!==r.day?' to '+(r.end?dateLabel(r.end):'end unreported'):'')+' · '+escMap(r.times)+'</p><small>Location</small><p>'+escMap(r.loc)+'</p>'+mapLinks(r)+'<small>Receiving water</small><p>'+escMap(r.water)+'</p><small>DEC submission</small><p>'+escMap(r.sub)+' · '+(r.id?'Reviewed #'+r.id:'Pending review')+'</p>'+documentationLinks(r))})
$('download').disabled=!rows.length
}
$('download').onclick=()=>{let a=page===2,dt=n=>n,csv=[a?['Submitted','Time','Facility','Location and water','Alert ID','Source']:['Start','End','Times','Facility','Location','Water','Discharge type','Description','Estimated gallons','Volume basis','Severity level','Included in water total','Status','Submission','ID','Source'],...rows.map(r=>a?[dt(r.day),r.time,r.facility,r.loc,r.id,state]:[dt(r.day),dt(r.end),r.times,r.facility,r.loc,r.water,types[r.type],r.desc,r.g,volumeBasis(r),severity(r)??'Not rated',r.water!=='None reported',r.id?'Reviewed':'Pending',r.sub,r.id,link(r)])].map(line=>line.map(x=>'"'+String(x??'').replace(/^[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"').join(',')).join('\r\n');let el=document.createElement('a');el.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv'}));el.download='VT-'+(a?'alerts':'reports')+'-'+from+'-'+to+'.csv';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),3000)}
draw()
const sharedIncident=new URL(location.href).searchParams.get('incident')
if(sharedIncident){const rowIndex=rows.findIndex(r=>r.sub===sharedIncident),row=rowIndex<0?null:document.querySelector('#results [data-i="'+rowIndex+'"] button');if(row)row.click();else popup('Incident not available','<p>This report is not in the currently displayed registry. Check the Vermont DEC source or return to the overview.</p>')}

