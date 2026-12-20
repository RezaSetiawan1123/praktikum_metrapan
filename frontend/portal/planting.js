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
const wetColors=['#177d70','#97ecdc','#48bdeb','#6484ef','#bd92ed','#ffab82','#ffdc74','#94a6b8','#f5f7fc'];
const wetLabels=['Sejak awal',...months.map(t=>t.slice(0,3)),'Belum ada','Data kurang'];
function wetClass(i){
 const {start,missing,pending,continued,outside}=wet[i];
 if(missing||pending||outside)return 8;
 return start===null?7:start===0||continued?0:1+periods[start].month;
}
function wetText(i){
 const {start,missing,pending,continued,outside}=wet[i];
 if(outside)return 'Di luar prakiraan';
 if(continued)return 'Hujan berlanjut sejak MT sebelumnya';
 if(missing)return 'Data tidak lengkap';
 if(start===null)return pending?'Perlu '+(3-pending)+' dasarian lagi':'Belum memenuhi syarat';
 return periods[start].short+(start===0?' · sejak awal prakiraan':'');
}
function showRainStep(t){
 const p=periods[t]; planting=false;m=p.month;d=p.part;draw()
}
function wetMap(ids){
 calendar();
 const {first,end}=windows[mt];
 wetLabels[0]=first>0?'Berlanjut':'Sejak awal';
 wetLabels[8]=first<0?'Di luar prakiraan':'Data kurang';
 const counts=wetLabels.map(()=>0);
 ids.forEach(i=>counts[wetClass(i)]++);
 $('stamp').innerHTML='<b>'+(mt?mtNames[mt]+' · '+mtRanges[mt]:'Indikasi awal tanam')+'</b><small>'+(prov.value||'Indonesia')+'</small>';
 $('measure').textContent='Dasarian pertama yang memenuhi syarat';
 $('key').innerHTML=wetLabels.map((name,j)=>first<0&&j!==8||j>0&&j<7&&(3*(j-1)<first||3*(j-1)>=end)?'':'<div style="border-color:'+wetColors[j]+'"><b>'+name+'</b><small>'+counts[j]+' wilayah</small></div>').join('');
 shapes.forEach((p,i)=>p.setAttribute('fill',!prov.value||prov.value===A[i][1]?wetColors[wetClass(i)]:'#42586d'));
}
function wetPanel(ids){
 const side=$('side'),{first,end}=windows[mt];
 const note='<p class="crop-note">Indikasi hujan SEAS5 saja. Kesiapan lahan, waktu panen, dan neraca air belum dinilai. <a href="https://agroklimat.brmp.pertanian.go.id/index.php/layanan/layanan-brmp-agroklimat-dan-hidrologi-pertanian/siap-tanam-20-last-update-20-juli-2026" target="_blank" rel="noopener">Acuan SIAP TANAM BRMP ↗</a></p>';
 if(first<0){
  side.innerHTML='<div class="ey">'+mtNames[mt]+' · '+mtRanges[mt]+'</div><h2>'+(k===null?prov.value||'Indonesia':A[k][0])+'</h2><div class="stat">Di luar jangkauan prakiraan</div><p>Belum ada data untuk periode ini. Pilih MT lain atau lihat semua bulan.</p>'+note;
  return
 }
 if(k===null){
  const early=ids.filter(i=>wetClass(i)===0).length, found=ids.filter(i=>wetClass(i)<7).length;
  side.innerHTML='<div class="ey">Indikasi awal tanam'+(mt?' · '+mtNames[mt]:'')+'</div><h2>'+(prov.value||'Indonesia')+'</h2>'+
   '<div class="stat"><strong class="crop-date">'+found+' dari '+ids.length+' wilayah</strong><p>memenuhi syarat tiga dasarian berturut-turut.</p></div>'+
   '<p>'+early+' wilayah '+(first>0?'mengalami hujan yang berlanjut dari MT sebelumnya.':'sudah memenuhi syarat sejak awal prakiraan. Musim hujan bisa dimulai lebih awal.')+'</p>'+
   '<p class="muted">Pilih kabupaten atau kota untuk melihat tanggal dan curah hujan tiap dasarian.</p>'+note;
  return
 }
 const {start,values,missing,pending,continued}=wet[k],p=periods[start],ok=p&&!missing;
 let info,headline;
 if(missing){headline='Data belum lengkap';info='Ada nilai hujan yang hilang. Awal musim belum dapat dipastikan.'}
 else if(ok){
  headline='Dasarian '+p.roman+' · '+months[p.month];
  info=continued?'Hujan berlanjut dari MT sebelumnya. Tanggal ini menandai awal periode yang diuji, bukan awal musim hujan baru.':start===0?'Syarat terpenuhi sejak awal prakiraan. Musim hujan mungkin sudah dimulai sebelumnya.':'Ini dasarian pertama yang memenuhi syarat hujan dalam periode yang dipilih.'
 }else if(pending){
  headline='Menunggu data lanjutan';info='Hujan mencapai 50 mm sejak '+periods[values.length-pending].short+'. Masih perlu '+(3-pending)+' dasarian berikutnya untuk memastikan.'
 }else{
  headline='Belum memenuhi syarat';info='Belum ada tiga dasarian berturut-turut dengan hujan masing-masing minimal 50 mm dalam periode prakiraan.'
 }
 const from=ok?start:end-3;
 const rows=periods.slice(from,from+3).map((period,j)=>{
  const t=from+j,v=values[t],has=Number.isFinite(v)&&v>=0;
  return '<button class="wet-row" onclick="showRainStep('+t+')" title="Lihat peta hujan '+period.date+'"><span>'+period.short+'</span><span>'+part(period.month,period.part)+' '+months[period.month].slice(0,3)+'</span><b>'+(has?fmt(v/10)+' mm':'–')+'</b><strong aria-label="'+(has&&v>=500?'Memenuhi':'Belum memenuhi')+'">'+(has&&v>=500?'✓':'–')+'</strong></button>'
 }).join('');
 side.innerHTML='<div class="row"><div><div class="ey">'+A[k][1]+'</div><h2>'+A[k][0]+'</h2></div><button class="close" onclick="clearPin()" aria-label="Hapus pin">×</button></div>'+
  '<div class="stat"><div class="ey">Indikasi awal tanam'+(mt?' · '+mtNames[mt]:'')+'</div><strong class="crop-date">'+headline+'</strong>'+(ok?'<b>'+p.date+'</b>':'')+'<p>'+info+'</p></div>'+
  '<h3>'+(ok?'Tiga dasarian yang memenuhi syarat':'Tiga dasarian terakhir')+'</h3>'+rows+
  '<small>Pilih baris untuk membuka peta hujan dasarian.</small>'+note+
  '<div class="action"><button onclick="fit([k])">Fokus peta</button><button onclick="csv()">CSV hujan</button><button onclick="clearPin()">Hapus pin</button></div>'
}
