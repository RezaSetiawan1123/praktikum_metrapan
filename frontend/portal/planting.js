const planting=new URLSearchParams(location.search).get('view')==='tanam';
const seasonCaption=$('meta').textContent
let calendarCaption='Memuat kalender hujan…'
const mtNames=['Semua','MT I','MT II','MT III'];
const mtRanges=['12 bulan','Okt–Jan','Feb–Mei','Jun–Sep'];
const windows=[{first:0,end:36},{first:0,end:12},{first:12,end:24},{first:24,end:36}]
let mt=0,wet=[],datasets=[],periods=[],plantMonths=[],sources=[]
function chooseMT(j){mt=j;wet=datasets[j];draw()}
function loadCalendar(data){
 if(data.sources.length!==39||!A.every((a,i)=>data.ids[i]===a[2]&&data.areas[i][2].length===data.sources.length))throw Error('Kalender tidak cocok')
 sources=data.sources
 plantMonths=data.months.map(s=>new Date(s+'-01T12:00Z').toLocaleDateString('id-ID',{month:'long',year:'numeric',timeZone:'UTC'}))
 periods=sources.map((source,t)=>{
  const month=Math.floor(t/3),ym=data.months[month]
  const last=new Date(Date.UTC(+ym.slice(0,4),+ym.slice(-2),0)).getUTCDate()
  const date=['1–10','11–20','21–'+last][t%3]+' '+plantMonths[month]
  return {month,ym,part:t%3+1,date,source:source||'none'}
 })
 datasets=windows.map(({first,end})=>data.areas.map(([,,values])=>{
  if(values.slice(first,end).every(v=>v===null))return {start:null,outside:true,values}
  return {...firstWetSequence(values,first,end),values}
 }))
 mt=currentMT(data)+1
 wet=datasets[mt]
 calendarCaption=plantMonths[0]+' – '+plantMonths[11]+' · Ambang 50 mm per dasarian selama tiga dasarian berurutan'
 if(planting)draw()
}
if(planting)fetch('regions.json',{cache:'no-cache'}).then(r=>r.json()).then(loadCalendar).catch(e=>{
 console.error(e);calendarCaption='Kalender hujan belum tersedia.';if(planting)draw()
})
function calendar(){
 const {first,end}=windows[mt]
 $('mt-tabs').innerHTML=mtNames.map((n,j)=>'<button aria-pressed="'+(mt===j)+'" onclick="chooseMT('+j+')"><strong>'+n+'</strong><small>'+mtRanges[j]+'</small></button>').join('')
 const count=sources.slice(first,end).filter((v,i)=>v&&(k===null||wet[k].values[first+i]!==null)).length
 $('mt-range').textContent=plantMonths[first/3]+' – '+plantMonths[end/3-1]+' · '+count+' dari '+(end-first)+' dasarian tersedia'
}
function rainCSV(){
 const rows=[['Kode BPS','Wilayah','Provinsi','Bulan','Dasarian','Hujan (mm)','Sumber']]
 periods.slice(0,36).forEach((p,t)=>{
  const v=wet[k].values[t]
  rows.push([A[k][2],A[k][0],A[k][1],p.ym,p.part,v===null?'':v/10,rainSources[v===null?'none':p.source]])
 })
 const link=document.createElement('a')
 const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
 link.download=A[k][2]+'_kalender_'+periods[0].ym+'.csv'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500)
}
function rainTable(i){
 const {first,end}=windows[mt]
 const lines=periods.slice(first,end).map((p,j)=>{
  const v=wet[i].values[first+j],s=v===null?'none':p.source
  return '<tr><td>'+p.date+'</td><td>'+(v===null?'—':(v/10).toLocaleString('id-ID'))+'</td><td><span class="rain-tag '+s+'">'+rainSources[s]+'</span></td></tr>'
 })
 return '<details class="rain-table"><summary>Hujan dan sumber per dasarian</summary><table><thead><tr><th>Periode</th><th>mm</th><th>Sumber</th></tr></thead><tbody>'+lines.join('')+'</tbody></table></details>'
}
const partsName=['Awal','Pertengahan','Akhir'];
const swatches=[
 ['#98efcd','#40c49a','#15765c'],['#a2dbff','#489be8','#2855b8'],
 ['#d7b9ff','#ab82eb','#7742be'],['#ffd0a1','#ff9948','#ce5424'],
 ['#ffa9d0','#ea6e9c','#a5356d'],['#f5efa0','#d7be44','#9a781a'],
 ['#a1e8fa','#38b9da','#11677d'],['#f9bde4','#df75b2','#973876'],
 ['#c4e78c','#88b547','#437020'],['#b4c1fa','#7588dd','#344fa6'],
 ['#e3cab0','#bc926b','#81512d'],['#bdd4da','#7097a3','#34525e']
];
function wetClass(i){
 const r=wet[i];
 if(r.outside)return 'outside';
 if(r.missing||r.pending)return 'missing';
 return r.start===null?'none':String(r.start);
}
const statusNames={none:'Belum memenuhi syarat hujan',missing:'Data belum cukup',outside:'Belum tersedia'};
function wetColor(key){
 if(key==='none')return '#91a3b4';
 if(key==='missing'||key==='outside')return '#fafcff';
 const p=periods[+key];
 return swatches[p.month][p.part-1];
}
function dateText(p){
 return partsName[p.part-1]+' '+plantMonths[p.month];
}
function wetText(i){
 if(!wet.length)return calendarCaption
 const key=wetClass(i),p=periods[+key];
 return statusNames[key]||mtNames[Math.floor(p.month/4)+1]+' · '+dateText(p);
}
function cropSummary(i){
 return '<div class="mt-summary">'+datasets.slice(1).map((data,j)=>{
  const r=data[i],p=periods[r.start];
  const text=r.outside?statusNames.outside:r.missing||r.pending?statusNames.missing:!p?statusNames.none:dateText(p);
  return '<button onclick="chooseMT('+(j+1)+')" aria-pressed="'+(mt===j+1)+'"><b>'+mtNames[j+1]+'</b><span>'+text+'</span></button>'
 }).join('')+'</div>'
}
let highlighted=null;
function resetHighlight(){
 highlighted=null;
 for(const shape of shapes)shape.style.removeProperty('opacity');
}
function highlight(key){
 highlighted=highlighted===key?null:key;
 shapes.forEach((shape,i)=>{
  shape.style.opacity=highlighted===null||wetClass(i)===highlighted&&(!prov.value||A[i][1]===prov.value)?'1':'.15'
 });
 $('key').querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.slot===highlighted));
 $('legendHint').textContent=highlighted===null?'Angka menunjukkan jumlah wilayah. Pilih angka untuk menyorot wilayah di peta.':(statusNames[key]||dateText(periods[+key]))+' · Pilih lagi untuk membatalkan.';
}

function wetMap(ids){
 if(!wet.length){
  $('key').textContent=calendarCaption
  shapes.forEach(shape=>shape.setAttribute('fill','#dae6ed'))
  return
 }
 calendar();resetHighlight();
 const {first,end}=windows[mt],counts={};
 ids.forEach(i=>{const key=wetClass(i);counts[key]=(counts[key]||0)+1});
 $('stamp').innerHTML='<b>'+(mt?mtNames[mt]+' · '+mtRanges[mt]:'Perkiraan awal tanam')+'</b><small>'+(prov.value||'Indonesia')+'</small>';
 $('measure').textContent='Perkiraan awal tanam'+(mt?' · '+mtNames[mt]:'');
 const chip=key=>{
  const n=counts[key]||0,p=periods[+key],label=statusNames[key]||dateText(p);
  if(p&&p.source==='none')return '<button disabled class="empty-slot" title="Belum tersedia">—</button>'
  return '<button data-slot="'+key+'" aria-pressed="false" aria-label="'+label+', '+n+' wilayah" title="'+(p?p.date+' · '+rainSources[p.source]:label)+'" '+(n?'':'disabled')+'><i style="background:'+wetColor(key)+'"></i>'+(p?'':label+' · ')+n+'<span> wilayah</span>'+(p?'<small class="rain-tag '+p.source+'">'+({final:'Final',prelim:'Sementara',seas:'Prakiraan'})[p.source]+'</small>':'')+'</button>';
 };
 let html='';
 if(first>=0){
  html='<section class="when-grid"><strong>Bulan</strong>'+partsName.map((t,j)=>'<strong>'+t+'<small>'+['1–10','11–20','21–akhir bulan'][j]+'</small></strong>').join('');
  for(let t=first;t<end;t+=3){
   const month=periods[t].month;
   html+='<strong>'+plantMonths[month].split(' ')[0]+'<small>'+periods[t].ym.slice(0,4)+'</small></strong>'+[0,1,2].map(j=>chip(String(t+j))).join('');
  }
  html+='</section><section class="when-other">'+chip('none')+chip('missing')+(counts.outside?chip('outside'):'')+'</section><small id="legendHint" aria-live="polite">Angka menunjukkan jumlah wilayah. Pilih angka untuk menyorot wilayah di peta.</small>';
 }else html='<section class="when-other">'+chip('outside')+'</section><small id="legendHint"></small>';
 $('key').innerHTML='<div class="rain-legend">'+Object.entries(rainSources).map(([s,n])=>'<span class="rain-tag '+s+'">'+n+'</span>').join('')+'</div>'+html;
 $('key').querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>highlight(b.dataset.slot));
 shapes.forEach((p,i)=>p.setAttribute('fill',!prov.value||prov.value===A[i][1]?wetColor(wetClass(i)):'#dae6ed'));
}
function wetPanel(ids){
 if(!wet.length){$('side').textContent=calendarCaption;return}
 const side=$('side'),{first,end}=windows[mt];
 const note='<p class="crop-note">Indikator hujan, bukan catatan penanaman. Periksa kondisi lahan dan ketersediaan air sebelum menanam. <a href="https://agroklimat.brmp.pertanian.go.id/index.php/layanan/layanan-brmp-agroklimat-dan-hidrologi-pertanian/siap-tanam-20-last-update-20-juli-2026" target="_blank" rel="noopener">Acuan SIAP TANAM BRMP ↗</a></p>';
 if(!sources.slice(first,end).some(Boolean)&&k===null){
  side.innerHTML='<div class="ey">'+mtNames[mt]+' · '+mtRanges[mt]+'</div><h2>'+(k===null?prov.value||'Indonesia':A[k][0])+'</h2><div class="stat">Di luar jangkauan prakiraan</div><p>Belum ada data untuk periode ini. Pilih MT lain atau lihat semua bulan.</p>'+note;
  return
 }
 if(k===null){
  const found=ids.filter(i=>wet[i].start!==null).length;
  side.innerHTML='<div class="ey">Perkiraan awal tanam'+(mt?' · '+mtNames[mt]:'')+'</div><h2>'+(prov.value||'Indonesia')+'</h2>'+
   '<div class="stat"><strong class="crop-date">'+found+' dari '+ids.length+' wilayah</strong><p>memenuhi syarat hujan untuk perkiraan awal tanam.</p></div>'+
   '<p class="muted">Pilih kabupaten atau kota untuk melihat rentang tanggalnya.</p>'+note;
  return
 }
 const {start,values,missing,pending,continued}=wet[k],p=periods[start],ok=p&&!missing;
 let info,headline;
 if(wet[k].outside){headline=statusNames.outside;info='Tidak ada bulan dalam MT ini yang tercakup prakiraan.'}
 else if(missing){headline=statusNames.missing;info='Ada nilai hujan yang hilang. Awal musim belum dapat dipastikan.'}
 else if(ok){
  headline=dateText(p);
  info=sequenceLabel(sources,start)+'. '+(continued?'Hujan berlanjut dari MT sebelumnya. ':'')+'Hujan tiap dasarian mencapai ambang 50 mm selama tiga dasarian berurutan.'
 }else if(pending){
  headline=statusNames.missing;info='Rangkaian hujan belum dapat dikonfirmasi.'
 }else{
  headline=statusNames.none;info='Belum ada tiga periode berturut-turut dengan hujan masing-masing minimal 50 mm dalam periode prakiraan.'
 }
 side.innerHTML='<div class="row"><div><div class="ey">'+A[k][1]+'</div><h2>'+A[k][0]+'</h2></div><button class="close" onclick="clearPin()" aria-label="Hapus pin">×</button></div>'+
  '<div class="stat"><div class="ey">Perkiraan awal tanam'+(ok?' · '+mtNames[Math.floor(p.month/4)+1]:mt?' · '+mtNames[mt]:'')+'</div><strong class="crop-date">'+headline+'</strong>'+(ok?'<b>'+p.date+'</b>':'')+'<p>'+info+'</p></div>'+
  cropSummary(k)+rainTable(k)+note+
  '<div class="action"><button onclick="fit([k])">Fokus peta</button><button onclick="rainCSV()">CSV kalender</button><button onclick="clearPin()">Hapus pin</button></div>'
}
