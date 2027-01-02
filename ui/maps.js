// Only use known coordinates for matching sites. Never assign a town's WWTF to all of its spills.
const mapRoot='https://www.google.com/maps/'
const escMap=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
// Facility locations are DEC facility records, separate from incident and outfall positions.
// https://anrweb.vt.gov/DEC/WWInventory/updateFacility.aspx?F=<id>&option=view
const facilityPoints={Middlebury:{id:51,point:'44.0415606634353,-73.1744813919067'},Brandon:{id:63,point:'43.791382,-73.088676'},Montpelier:{id:9,point:'44.2549457525046,-72.6003049314022'},Vergennes:{id:59,point:'44.1665878295898,-73.2594223022461'},Wilmington:{id:97,point:'42.870718,-72.881764'},Waterbury:{id:94,point:'44.345796,-72.769146'}}
function bearingTo(from,to){
 const [lat1,lon1]=from.split(',').map(Number),[lat2,lon2]=to.split(',').map(Number),rad=Math.PI/180
 const a=lat1*rad,b=lat2*rad,d=(lon2-lon1)*rad
 if(Math.abs(lat1-lat2)<1e-9&&Math.abs(lon1-lon2)<1e-9)return null
 return (Math.round(Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d))/rad)+360)%360
}
function mapSites(r){
 const town=r.facility.replace(/^City of /i,'').replace(/ City$/i,'')
 const loc=r.loc||'', sites=[]
 const facility=Object.hasOwn(facilityPoints,town)?facilityPoints[town]:null
 const facilityPoint=facility&&(!r.fid||String(r.fid)===String(facility.id))?facility.point:null
 function add(label,kind,point,search=label,sources=[]){
   const target=point||[search,town,'Vermont','USA'].filter(Boolean).join(', ')
   const road=point&&typeof roadLocations==='object'?roadLocations[point]:null
   const heading=road?.point&&facilityPoint?bearingTo(road.point,facilityPoint):null
   const street=point?mapRoot+'@?api=1&map_action=pano&viewpoint='+encodeURIComponent(road?.point||point)+(heading===null?'':'&heading='+heading):''
   sites.push({label,kind,point,sources,url:mapRoot+'search/?api=1&query='+encodeURIComponent(target),road:road||null,facilityDirection:heading!==null,street})
 }
 // EPA Rutland permit, discharge IDs 002, 003, 009 (combined School and Meadow).
 if(town==='Rutland'){
   if(/Calvary Cemetery/i.test(loc))add('Calvary Cemetery','Outfall area','43.59557,-72.98704')
   if(/home plate/i.test(loc))add('Home Plate ball field','Outfall area','43.60329,-72.98994')
   if(/third base|school street.*meadow street/i.test(loc))add('Third Base · School & Meadow','Combined outfall area','43.60487,-72.988701')
 }
 // Vermont DEC facility coordinates for matched plant addresses, VCGI E911 for civic addresses.
 if(town==='Middlebury'){
   if(/243 Industrial/i.test(loc))add('243 Industrial Ave','Plant','44.041561,-73.174481')
   if(/668 Weybridge/i.test(loc))add('668 Weybridge St','Address','44.019332,-73.179322')
   if(/206 Lucius Shaw/i.test(loc))add('206 Lucius Shaw Lane','Reported address area; exact release point unknown','44.01730556,-73.17461111',undefined,[['FCC radio-site record','https://fcc.report/ULS/3040105']]);else if(/Lucius Shaw/i.test(loc))add('Lucius Shaw Lane','Road area')
 }
 if(town==='Wilmington'&&/59 Fairview/i.test(loc))add('59 Fairview Ave','Plant','42.870718,-72.881764')
 if(town==='Waterbury'&&/187 (US )?Route 2/i.test(loc))add('187 US Route 2','Plant','44.345796,-72.769146')
 if(town==='Newport'&&/601 Bluff/i.test(loc))add('601 Bluff Rd','Address','44.954809,-72.204236')
 if(town==='Brandon'){
   if(/WWTF outfall/i.test(loc))add('Neshobe River','Outfall area','43.7904,-73.0880')
   else if(/Wastewater plant/i.test(loc))add('Brandon WWTF','Plant','43.7913,-73.0886')
   if(/RT\s*73\s*E/i.test(loc))add('Route 73 East','Road area',null,'VT Route 73 East')
 }
 if(town==='Montpelier'){
   if(/Taylor St.*Bridge/i.test(loc))add('Taylor Street Bridge','Bridge area; exact outfall point unknown','44.25957,-72.57987',undefined,[['River monitoring site coordinates','https://winooskiriver.org/uploads/files/2018FourRiversWQReport%281%29.pdf#page=3']])
   if(/Bailey Ave/i.test(loc))add('Bailey Avenue','Road area',null,'Bailey Avenue')
   if(/\b10 Main St/i.test(loc))add('10 Main Street','Address area; exact outfall point unknown','44.2584790,-72.5770040',undefined,[['OpenStreetMap address search','https://www.openstreetmap.org/search?query=10%20Main%20Street%2C%20Montpelier%2C%20Vermont'],['DEC outfall descriptions','https://anrweb.vt.gov/PubDocs/DEC/WSMD/Wastewater/permits/3-1207/3-1207.2024.CSOAnnualReport.20250131.pdf#page=17']])
   if(/152 Main St/i.test(loc))add('152 Main St','Address','44.262669,-72.572491')
   if(/US 2.*302.*Roundabout/i.test(loc))add('US 2 & US 302 roundabout','Intersection area; exact pump station point unknown','44.2464534,-72.5495303',undefined,[['OpenStreetMap roundabout','https://www.openstreetmap.org/node/1706151836'],['Vermont intersection reference','https://localroads.vermont.gov/sites/localroads/files/files/resources/CompleteStreetsGuideForVTCommunities.pdf#page=34']])
 }
 if(town==='Vergennes'&&/Macdonough.*(?:Pump|CSO)|(?:CSO|Outfall)\s*#?0*02\b/i.test(loc))add('31 Macdonough Drive pump station','Pump station area; exact outfall point unknown','44.1688288076,-73.2563598720',undefined,[['City pump station address','https://cms8.revize.com/revize/vergennes/CC%20Packet%2005%2013%2025.pdf#page=3'],['Vermont address records','https://maps.vcgi.vermont.gov/arcgis/rest/services/VCGI_VTIMV/VTIMV_FACILITIES_WM_v2/MapServer/0']])
 if(town==='Barton'&&/Barton Rover/i.test(loc))add('Barton River','River area')
 if(!sites.length){
   const point=loc.match(/\b(4[2-5]\.\d{4,})\s*[, ]\s*(-7[1-3]\.\d{4,})\b/)
   if(point)add('Reported coordinates','Reported point',point[1]+','+point[2])
   else{
     const matches=loc.match(/\b\d{1,5}\s+(?:[\w.'-]+\s+){1,5}(?:street|st|road|rd|ave|avenue|dr|drive|lane|ln|way|place|pl|blvd|route\s*\d+)\b/gi)||[]
     for(const address of new Set(matches))add(address,'Address search')
     if(!matches.length){
       const detail=loc.replace(/^CSO\s*#?\d+\s*-?\s*/i,'').trim()
       if(detail&&detail.length<100&&!/failure|unknown|none|not reported|overflow|discharg|malfunction/i.test(detail))add(detail,'Location search')
       else add(town,'Town only',null,'')
     }
   }
 }
 return sites
}
function mapLinks(r){
 const anchor=(url,label)=>'<a href="'+escMap(url)+'" target="_blank" rel="noopener noreferrer">'+label+'</a>'
 return mapSites(r).map(s=>'<div class="siteMap"><div>'+escMap(s.label)+' <span>· '+s.kind+'</span></div><div class="mapLinks">'+anchor(s.url,'Google Maps')+(s.street?anchor(s.street,'Nearby Street View'):'')+(s.sources||[]).map(([label,url])=>anchor(url,escMap(label))).join('')+'</div></div>').join('')
}
