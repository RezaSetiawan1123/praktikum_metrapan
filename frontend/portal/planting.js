// SEAS5 stores tenths of a millimetre, with one monthly total before each triplet.
// Only the first dasarian must be inside the selected planting period.
function firstWetSequence(values,first=0,end=values.length){
 if(first<0||first>=end)return {start:null,outside:true};
 for(let i=first;i<end;i++){
  const group=values.slice(i,i+3);
  if(group.some(v=>Number.isFinite(v)&&v>=0&&v<500))continue;
  if(group.some(v=>!Number.isFinite(v)||v<0))return {start:null,missing:true};
  if(group.length<3)return {start:null,pending:group.length};
  return {start:i,continued:i===first&&i>0&&values[i-1]>=500};
 }
 return {start:null};
}
let planting=false;
const periods=F.months.flatMap((ym,i)=>[1,2,3].map(j=>({
 month:i,part:j,roman:['I','II','III'][j-1],date:part(i,j)+' '+months[i],
 short:months[i].slice(0,3)+' '+['I','II','III'][j-1],slot:i*4+j
})));
const mtNames=['Semua','MT I','MT II','MT III'];
const mtRanges=['6 bulan','Okt–Jan','Feb–Mei','Jun–Sep'];
const seasonOf=ym=>1+Math.floor(((Number(ym.slice(5))-10+12)%12)/4);
const windows=mtNames.map((name,j)=>{
 const included=periods.map((p,t)=>!j||seasonOf(F.months[p.month])===j?t:-1).filter(t=>t>=0);
 return {first:included[0]??-1,end:(included.at(-1)??-1)+1};
});
const datasets=windows.map(({first,end})=>A.map(a=>{
 const values=periods.map(p=>a[6][p.slot]);
 return {...firstWetSequence(values,first,end),values};
}));
let mt=0,wet=datasets[0];
function chooseMT(j){mt=j;wet=datasets[j];draw()}
function calendar(){
 const {first,end}=windows[mt];
 $('mt-tabs').innerHTML=mtNames.map((n,j)=>'<button aria-pressed="'+(mt===j)+'" onclick="chooseMT('+j+')"><strong>'+n+'</strong><small>'+mtRanges[j]+'</small></button>').join('');
 const span=first<0?'Di luar prakiraan':months[periods[first].month]+(end-first>3?' – '+months[periods[end-1].month]:'');
 $('mt-range').textContent=(mt?mtNames[mt]+' · ':'')+span+(mt&&first>=0&&end-first<12?' · sebagian periode':'');
}
const partsName=['Awal','Pertengahan','Akhir'];
const swatches=[
 ['#98efcd','#40c49a','#15765c'],['#a2dbff','#489be8','#2855b8'],
 ['#d7b9ff','#ab82eb','#7742be'],['#ffd0a1','#ff9948','#ce5424'],
 ['#ffa9d0','#ea6e9c','#a5356d'],['#f5efa0','#d7be44','#9a781a']
];
function wetClass(i){
 const r=wet[i];
 if(r.outside)return 'outside';
 if(r.missing||r.pending)return 'missing';
 return r.start===null?'none':String(r.start);
}
const statusNames={none:'Belum memenuhi',missing:'Data kurang',outside:'Di luar prakiraan'};
function wetColor(key){
 if(key==='none')return '#91a3b4';
 if(key==='missing'||key==='outside')return '#fafcff';
 const p=periods[+key];
 return swatches[p.month][p.part-1];
}
function dateText(p){
 return partsName[p.part-1]+' '+months[p.month]+' · Dasarian '+p.roman;
}
function wetText(i){
 const key=wetClass(i),p=periods[+key];
 return statusNames[key]||mtNames[seasonOf(F.months[p.month])]+' · '+dateText(p);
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
 $('legendHint').textContent=highlighted===null?'Angka menunjukkan jumlah wilayah. Pilih angka untuk menyorot peta.':(statusNames[key]||dateText(periods[+key]))+' · Pilih lagi untuk membatalkan.';
}
function showRainStep(t){
 const p=periods[t]; planting=false;m=p.month;d=p.part;draw()
}
function wetMap(ids){
 calendar();resetHighlight();
 const {first,end}=windows[mt],counts={};
 ids.forEach(i=>{const key=wetClass(i);counts[key]=(counts[key]||0)+1});
 $('stamp').innerHTML='<b>'+(mt?mtNames[mt]+' · '+mtRanges[mt]:'Indikasi awal tanam')+'</b><small>'+(prov.value||'Indonesia')+'</small>';
 $('measure').textContent='Indikasi awal tanam'+(mt?' · '+mtNames[mt]:'');
 const chip=key=>{
  const n=counts[key]||0,p=periods[+key],label=statusNames[key]||dateText(p);
  return '<button data-slot="'+key+'" aria-pressed="false" aria-label="'+label+', '+n+' wilayah" title="'+(p?p.date:label)+'" '+(n?'':'disabled')+'><i style="background:'+wetColor(key)+'"></i>'+(p?'':label+' · ')+n+'<span> wilayah</span></button>';
 };
 let html='';
 if(first>=0){
  html='<section class="when-grid"><strong>Bulan</strong>'+partsName.map((t,j)=>'<strong>'+t+'<small>Dasarian '+['I','II','III'][j]+'</small></strong>').join('');
  for(let t=first;t<end;t+=3){
   const month=periods[t].month;
   html+='<strong>'+months[month].split(' ')[0]+'<small>'+F.months[month].slice(0,4)+'</small></strong>'+[0,1,2].map(j=>chip(String(t+j))).join('');
  }
  html+='</section><section class="when-other">'+chip('none')+chip('missing')+'</section><small id="legendHint" aria-live="polite">Angka menunjukkan jumlah wilayah. Pilih angka untuk menyorot peta.</small>';
 }else html='<section class="when-other">'+chip('outside')+'</section><small id="legendHint"></small>';
 $('key').innerHTML=html;
 $('key').querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>highlight(b.dataset.slot));
 shapes.forEach((p,i)=>p.setAttribute('fill',!prov.value||prov.value===A[i][1]?wetColor(wetClass(i)):'#42586d'));
}
function wetPanel(ids){
 const side=$('side'),{first,end}=windows[mt];
 const note='<p class="crop-note">Indikasi hujan SEAS5 saja. Kesiapan lahan, waktu panen, dan neraca air belum dinilai. <a href="https://agroklimat.brmp.pertanian.go.id/index.php/layanan/layanan-brmp-agroklimat-dan-hidrologi-pertanian/siap-tanam-20-last-update-20-juli-2026" target="_blank" rel="noopener">Acuan SIAP TANAM BRMP ↗</a></p>';
 if(first<0&&k===null){
  side.innerHTML='<div class="ey">'+mtNames[mt]+' · '+mtRanges[mt]+'</div><h2>'+(k===null?prov.value||'Indonesia':A[k][0])+'</h2><div class="stat">Di luar jangkauan prakiraan</div><p>Belum ada data untuk periode ini. Pilih MT lain atau lihat semua bulan.</p>'+note;
  return
 }
 if(k===null){
  const found=ids.filter(i=>wet[i].start!==null).length;
  side.innerHTML='<div class="ey">Indikasi awal tanam'+(mt?' · '+mtNames[mt]:'')+'</div><h2>'+(prov.value||'Indonesia')+'</h2>'+
   '<div class="stat"><strong class="crop-date">'+found+' dari '+ids.length+' wilayah</strong><p>memenuhi syarat tiga dasarian berturut-turut.</p></div>'+
   '<p class="muted">Pilih kabupaten atau kota untuk melihat tanggal dan curah hujan tiap dasarian.</p>'+note;
  return
 }
 const {start,values,missing,pending,continued}=wet[k],p=periods[start],ok=p&&!missing;
 let info,headline;
 if(first<0){headline=statusNames.outside;info='Tidak ada bulan dalam MT ini yang tercakup prakiraan.'}
 else if(missing){headline=statusNames.missing;info='Ada nilai hujan yang hilang. Awal musim belum dapat dipastikan.'}
 else if(ok){
  headline=dateText(p);
  info=continued?'Hujan berlanjut dari MT sebelumnya. Tanggal ini menandai awal periode yang diuji, bukan awal musim hujan baru.':start===0?'Syarat terpenuhi sejak awal prakiraan. Musim hujan mungkin sudah dimulai sebelumnya.':'Ini dasarian pertama yang memenuhi syarat hujan dalam periode yang dipilih.'
 }else if(pending){
  headline=statusNames.missing;info='Hujan mencapai 50 mm sejak '+periods[values.length-pending].short+'. Masih perlu '+(3-pending)+' dasarian berikutnya untuk memastikan.'
 }else{
  headline=statusNames.none;info='Belum ada tiga dasarian berturut-turut dengan hujan masing-masing minimal 50 mm dalam periode prakiraan.'
 }
 const from=ok?start:end-3;
 const rows=first<0?'':periods.slice(from,from+3).map((period,j)=>{
  const t=from+j,v=values[t],has=Number.isFinite(v)&&v>=0;
  return '<button class="wet-row" onclick="showRainStep('+t+')" title="Lihat peta hujan '+period.date+'"><span>'+period.short+'</span><span>'+part(period.month,period.part)+' '+months[period.month].slice(0,3)+'</span><b>'+(has?fmt(v/10)+' mm':'–')+'</b><strong aria-label="'+(has&&v>=500?'Memenuhi':'Belum memenuhi')+'">'+(has&&v>=500?'✓':'–')+'</strong></button>'
 }).join('');
 side.innerHTML='<div class="row"><div><div class="ey">'+A[k][1]+'</div><h2>'+A[k][0]+'</h2></div><button class="close" onclick="clearPin()" aria-label="Hapus pin">×</button></div>'+
  '<div class="stat"><div class="ey">Indikasi awal tanam'+(ok?' · '+mtNames[seasonOf(F.months[p.month])]:mt?' · '+mtNames[mt]:'')+'</div><strong class="crop-date">'+headline+'</strong>'+(ok?'<b>'+p.date+'</b>':'')+'<p>'+info+'</p></div>'+
  cropSummary(k)+(first<0?'':'<h3>'+(ok?'Tiga dasarian yang memenuhi syarat':'Tiga dasarian terakhir')+'</h3>'+rows+
  '<small>Pilih baris untuk membuka peta hujan dasarian.</small>')+note+
  '<div class="action"><button onclick="fit([k])">Fokus peta</button><button onclick="csv()">CSV hujan</button><button onclick="clearPin()">Hapus pin</button></div>'
}
