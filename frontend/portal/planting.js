// SEAS5 stores tenths of a millimetre, with one monthly total before each triplet.
function firstWetSequence(values){
 let run=0, missing=false;
 for(let i=0;i<values.length;i++){
  const v=values[i];
  if(!Number.isFinite(v)||v<0)missing=true;
  run=Number.isFinite(v)&&v>=500?run+1:0;
  if(run===3)return {start:i-2,missing};
 }
 return {start:null,missing,pending:run};
}
let planting=false;
const periods=F.months.flatMap((ym,i)=>[1,2,3].map(j=>({
 month:i,part:j,roman:['I','II','III'][j-1],date:part(i,j)+' '+months[i],
 short:months[i].slice(0,3)+' '+['I','II','III'][j-1],slot:i*4+j
})));
const wet=A.map(a=>{
 const values=periods.map(p=>a[6][p.slot]);
 return {...firstWetSequence(values),values};
});
const wetColors=['#177d70','#97ecdc','#48bdeb','#6484ef','#bd92ed','#ffab82','#ffdc74','#94a6b8','#f5f7fc'];
const wetLabels=['Sejak awal',...months.map(t=>t.slice(0,3)),'Belum ada','Data kurang'];
function wetClass(i){
 const {start,missing,pending}=wet[i];
 if(missing||pending)return 8;
 return start===null?7:start===0?0:1+periods[start].month;
}
function wetText(i){
 const {start,missing,pending}=wet[i];
 if(missing)return 'Data tidak lengkap';
 if(start===null)return pending?'Perlu '+(3-pending)+' dasarian lagi':'Belum memenuhi syarat';
 return periods[start].short+(start===0?' · sejak awal prakiraan':'');
}
function showRainStep(t){
 const p=periods[t]; planting=false;m=p.month;d=p.part;draw()
}
function wetMap(ids){
 const counts=wetLabels.map(()=>0);
 ids.forEach(i=>counts[wetClass(i)]++);
 $('stamp').innerHTML='<b>Indikasi awal tanam</b><small>'+(prov.value||'Indonesia')+'</small>';
 $('measure').textContent='Dasarian pertama yang memenuhi syarat';
 $('key').innerHTML=wetLabels.map((name,j)=>'<div style="border-color:'+wetColors[j]+'"><b>'+name+'</b><small>'+counts[j]+' wilayah</small></div>').join('');
 shapes.forEach((p,i)=>p.setAttribute('fill',!prov.value||prov.value===A[i][1]?wetColors[wetClass(i)]:'#42586d'));
}
function wetPanel(ids){
 const side=$('side');
 const note='<p class="crop-note">Indikasi dari curah hujan saja. Neraca air, irigasi, kondisi tanah, dan kebutuhan tanaman belum diperhitungkan.</p>';
 if(k===null){
  const early=ids.filter(i=>wetClass(i)===0).length, found=ids.filter(i=>wetClass(i)<7).length;
  side.innerHTML='<div class="ey">Indikasi awal tanam</div><h2>'+(prov.value||'Indonesia')+'</h2>'+
   '<div class="stat"><strong class="crop-date">'+found+' dari '+ids.length+' wilayah</strong><p>memenuhi syarat tiga dasarian berturut-turut.</p></div>'+
   '<p>'+early+' wilayah sudah memenuhi syarat sejak awal prakiraan. Musim hujan bisa dimulai lebih awal.</p>'+
   '<p class="muted">Pilih kabupaten atau kota untuk melihat tanggal dan curah hujan tiap dasarian.</p>'+note;
  return
 }
 const {start,values,missing,pending}=wet[k],p=periods[start],ok=p&&!missing;
 let info,headline;
 if(missing){headline='Data belum lengkap';info='Ada nilai hujan yang hilang. Awal musim belum dapat dipastikan.'}
 else if(ok){
  headline='Dasarian '+p.roman+' · '+months[p.month];
  info=start===0?'Syarat terpenuhi sejak awal prakiraan. Musim hujan mungkin sudah dimulai sebelumnya.':'Awal musim hujan diprakirakan pada dasarian ini. Periode yang sama menjadi indikasi awal tanam.'
 }else if(pending){
  headline='Menunggu data lanjutan';info='Hujan mencapai 50 mm sejak '+periods[values.length-pending].short+'. Masih perlu '+(3-pending)+' dasarian berikutnya untuk memastikan.'
 }else{
  headline='Belum memenuhi syarat';info='Belum ada tiga dasarian berturut-turut dengan hujan masing-masing minimal 50 mm dalam periode prakiraan.'
 }
 const from=ok?start:values.length-3;
 const rows=periods.slice(from,from+3).map((period,j)=>{
  const t=from+j,v=values[t],has=Number.isFinite(v)&&v>=0;
  return '<button class="wet-row" onclick="showRainStep('+t+')" title="Lihat peta hujan '+period.date+'"><span>'+period.short+'</span><span>'+part(period.month,period.part)+' '+months[period.month].slice(0,3)+'</span><b>'+(has?fmt(v/10)+' mm':'–')+'</b><strong aria-label="'+(has&&v>=500?'Memenuhi':'Belum memenuhi')+'">'+(has&&v>=500?'✓':'–')+'</strong></button>'
 }).join('');
 side.innerHTML='<div class="row"><div><div class="ey">'+A[k][1]+'</div><h2>'+A[k][0]+'</h2></div><button class="close" onclick="clearPin()" aria-label="Hapus pin">×</button></div>'+
  '<div class="stat"><div class="ey">Indikasi awal tanam</div><strong class="crop-date">'+headline+'</strong>'+(ok?'<b>'+p.date+'</b>':'')+'<p>'+info+'</p></div>'+
  '<h3>'+(ok?'Tiga dasarian yang memenuhi syarat':'Tiga dasarian terakhir')+'</h3>'+rows+
  '<small>Pilih baris untuk membuka peta hujan dasarian.</small>'+note+
  '<div class="action"><button onclick="fit([k])">Fokus peta</button><button onclick="csv()">CSV hujan</button><button onclick="clearPin()">Hapus pin</button></div>'
}
