// Dasarian totals in 0.1 mm. A missing value stays null.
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

const rainSources={final:'CHIRPS Final',prelim:'CHIRPS sementara',seas:'Prakiraan SEAS5',none:'Belum tersedia'};
function sequenceLabel(sources,i){
 const group=sources.slice(i,i+3)
 if(group.includes('seas'))return group.every(s=>s==='seas')?'Diprakirakan · SEAS5':'Masih berupa prakiraan · CHIRPS + SEAS5'
 if(group.includes('prelim'))return 'Terindikasi dari CHIRPS sementara'
 return 'Syarat hujan terpenuhi · CHIRPS Final'
}
function currentMT(data){
 const now=new Date(Date.now()+7*3600000).toISOString().slice(0,7)
 const idx=data.months.slice(0,12).indexOf(now)
 return idx===-1?0:Math.floor(idx/4)
}
function summaryMT(data,values){
 const mt=currentMT(data),first=mt*12
 const r=firstWetSequence(values,first,first+12)
 const i=r.start
 const label='MT '+['I','II','III'][mt]
 const month=ym=>new Date(ym+'-01T12:00Z').toLocaleDateString('id-ID',{month:'long',year:'numeric',timeZone:'UTC'})
 const date=i===null?(r.missing||r.pending?'Data belum cukup':'Belum memenuhi syarat hujan'):
  ['Awal','Pertengahan','Akhir'][i%3]+' '+month(data.months[Math.floor(i/3)])
 const status=i===null?month(data.months[first/3])+' – '+month(data.months[first/3+3]):sequenceLabel(data.sources,i)
 return {date,status,label}
}
