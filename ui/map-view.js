let leafletLoad
function loadLeaflet(){
 if(window.L)return Promise.resolve(window.L)
 if(leafletLoad)return leafletLoad
 leafletLoad=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';css.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';css.crossOrigin='anonymous';document.head.append(css)
  const script=document.createElement('script');script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';script.crossOrigin='anonymous';script.onload=()=>resolve(window.L);script.onerror=()=>{leafletLoad=null;reject(Error('Map library could not load'))};document.head.append(script)
 })
 return leafletLoad
}
function openDischargeMap(){
 const reports=[...rows],groups=new Map(),unmapped=[]
 reports.forEach((r,i)=>{
  const sites=mapSites(r).filter(s=>s.point&&/^4[2-5]\.\d+,-7[1-3]\.\d+$/.test(s.point))
  if(!sites.length){unmapped.push({r,i});return}
  for(const site of sites){const g=groups.get(site.point)||[];g.push({r,i,site});groups.set(site.point,g)}
 })
 popup('Vermont discharge map','<p class="sub">Showing the current incident filters. Markers indicate the best available mapped area, not necessarily the exact discharge point. Reports without coordinates appear below the map. A marker shows the highest rated incident at that location; select it to see each report and its rating.</p><div class="mapSeverityLegend" aria-label="Map marker severity legend"><span>Map severity:</span> <span class="mapLegendShade mapShade1">💩 1</span> <span class="mapLegendShade mapShade2">💩 2</span> <span class="mapLegendShade mapShade3">💩 3</span> <span class="mapLegendShade mapShade4">💩 4</span> <span class="mapLegendShade mapShade5">💩 5</span> <span class="mapLegendShade mapShade0">💩 ? Not rated</span></div><p id="mapSummary" class="sub"></p><div id="dischargeMap" role="region" aria-label="Interactive map of reported discharges"></div><p id="mapStatus" class="sub" aria-live="polite">Loading map…</p><div id="mappedReports"></div><div id="unmappedReports"></div>')
 $('modal').classList.add('mapDialog')
 $('mapSummary').textContent=(reports.length-unmapped.length)+' of '+reports.length+' incidents have at least one mapped location; '+unmapped.length+' lack coordinates.'
 const openRecord=i=>{const button=document.querySelector('#results tr[data-i="'+i+'"] button');$('modal').close();if(button)button.click()}
 if(groups.size){
  const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='View mapped incidents as a list';details.append(summary)
  const seen=new Set()
  for(const items of groups.values())for(const {r,i} of items){if(seen.has(i))continue;seen.add(i);const line=document.createElement('div'),button=document.createElement('button');button.textContent=r.facility+' · '+dateLabel(r.day)+' · View incident';button.onclick=()=>openRecord(i);line.append(button);details.append(line)}
  $('mappedReports').append(details)
 }
 if(unmapped.length){
  const box=$('unmappedReports'),heading=document.createElement('h3');heading.textContent='Not shown on map';box.append(heading)
  for(const {r,i} of unmapped){const line=document.createElement('div'),button=document.createElement('button');button.textContent=r.facility+' · '+dateLabel(r.day)+' · View incident';button.onclick=()=>openRecord(i);line.append(button);box.append(line)}
 }
 loadLeaflet().then(L=>{
  if(!$('modal').open||!$('dischargeMap'))return
  const map=L.map('dischargeMap').setView([44.1,-72.7],7)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/fixthemap">Report a map issue</a>'}).addTo(map)
  for(const [point,items] of groups){
   const ratings=items.map(({r})=>severity(r)).filter(n=>Number.isInteger(n)&&n>=1&&n<=5),rating=ratings.length?Math.max(...ratings):0
   const markerLabel=(rating?'Highest rated severity '+rating+' out of 5':'Severity not rated')+', '+items.length+' incident'+(items.length===1?'':'s')+' at '+items[0].site.label
   const icon=L.divIcon({className:'mapPoopIcon',html:'<span class="mapPoopMarker mapShade'+rating+'" aria-hidden="true">💩<b>'+(rating||'?')+'</b></span>',iconSize:[42,42],iconAnchor:[21,21],popupAnchor:[0,-21]})
   const marker=L.marker(point.split(',').map(Number),{icon,title:markerLabel,alt:markerLabel,keyboard:true}).addTo(map)
   const content=document.createElement('div'),title=document.createElement('strong');title.textContent=items[0].site.label+' · '+items[0].site.kind+' (approximate)';content.append(title)
   for(const [label,url] of items[0].site.sources||[]){const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=label;const line=document.createElement('p');line.append(link);content.append(line)}
   for(const {r,i} of items){const p=document.createElement('p'),heading=document.createElement('strong'),detail=document.createElement('div'),button=document.createElement('button');heading.textContent=(types[r.type]||'Reported discharge')+' · '+r.facility+' · '+(r.water&&r.water!=='None reported'?r.water:'Receiving water not reported')+' · '+severityText(r);detail.textContent=dateLabel(r.day)+' · '+(r.g==null?'Volume not reported':fmt(r.g)+' gallons'+(r.type===0?' total mixture':' reported'))+' · '+(r.loc||'Location not reported');p.append(heading,detail);button.textContent='View incident';button.onclick=()=>openRecord(i);content.append(p,button)}
   marker.bindPopup(content)
  }
  $('mapStatus').textContent=groups.size?'Select a marker to see the incidents at that location.':'No incident locations in the current selection have coordinates.'
  requestAnimationFrame(()=>map.invalidateSize())
 }).catch(()=>{if($('mapStatus'))$('mapStatus').textContent='The interactive map could not load. The incident list remains available below.'})
}
