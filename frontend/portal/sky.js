let zoneOffset=7,zoneName='WIB',tz='Asia/Jakarta',outside=null,model=null,source='',seq=0,preview=0,locReq=0;
const zoneFor=p=>/Papua|Maluku/.test(p)?9:/Bali|Nusa Tenggara|Sulawesi|Gorontalo|Kalimantan (Utara|Timur|Selatan)/.test(p)?8:7;
function placeName(){return outside?'Lokasi saya':A[id][0].replace(/^Kota |^Kabupaten /,'')}
function localISO(){let d=new Date(Date.now()+zoneOffset*3600000);return d.toISOString().slice(0,16)}
function clock(){
 let now=new Date(),s=new Intl.DateTimeFormat('id-ID',{timeZone:tz,weekday:'long',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
 $('clock').textContent=s+' '+zoneName
}
function setArea(i,coords=null){
 id=i;outside=coords;locReq++;zoneOffset=zoneFor(A[id][1]);zoneName=['WIB','WITA','WIT'][zoneOffset-7];tz=['Asia/Jakarta','Asia/Makassar','Asia/Jayapura'][zoneOffset-7]
 if(outside){tz=Intl.DateTimeFormat().resolvedOptions().timeZone;zoneOffset=-new Date().getTimezoneOffset()/60;zoneName=tz}
 $('town').textContent=full?'Peta cuaca Indonesia':placeName();$('notice').textContent=outside?'Peta dan grafik musiman tetap menampilkan Indonesia.':''
 clock();update();syncAtlas();model=null;preview=0;fetchWeather()
}
function locate(){
 if(!navigator.geolocation){$('notice').textContent='GPS tidak tersedia. Pilih kota lewat pencarian.';return}
 let n=++locReq;$('notice').textContent='Mencari lokasi…'
 navigator.geolocation.getCurrentPosition(async ({coords:{latitude:y,longitude:x}})=>{
 if(n!==locReq)return;
 let dist=A.map(a=>Math.hypot((a[2]-x)*Math.cos(y*Math.PI/180),a[3]-y)),best=Math.min(...dist)
 let hit=-1
 if(best<=2&&location.protocol!=='file:'){
  try{
   let text=await (await fetch('portal/musiman.html',{signal:AbortSignal.timeout(6000)})).text()
   let first=text.indexOf('const F=')+8, rows=JSON.parse(text.slice(first,text.indexOf('};',first)+1)).areas
   let g=document.createElement('canvas').getContext('2d')
   hit=rows.findIndex((r,j)=>dist[j]<4&&g.isPointInPath(new Path2D(r[5]),(x-94)*10000,(6.5-y)*10000,'evenodd'))
  }catch{}
 }
 if(n!==locReq)return
 if(hit<0&&best>1.6)setArea(id,[x,y]);else {setArea(hit>=0?hit:dist.indexOf(best));$('notice').textContent=(hit>=0?'Lokasi saya · ':'Perkiraan wilayah terdekat · ')+A[id][0]}
 },()=>{if(n===locReq)$('notice').textContent='Lokasi tidak tersedia atau izin ditolak. Cari kabupaten atau kota di atas.'},{timeout:10000,maximumAge:600000})
}
const wet=c=>c>=51,kind=c=>c>=95?'Badai petir':c>=85||c>=71&&c<80?'Salju':c>=80?['Hujan lokal','Hujan sedang','Hujan lebat'][c-80]||'Hujan':c>=61?c>=65?'Hujan lebat':c>=63?'Hujan sedang':'Hujan ringan':c>=51?'Gerimis':c>=45?'Berkabut':c===3?'Mendung':c===2?'Berawan':c===1?'Cerah berawan':c===0?'Cerah':'Belum tersedia'
function icon(c,day=true){
 let orb=day?'<circle cx="22" cy="13" r="8" fill="#ffdb81"/><path d="M22 1v1m0 22v1M10 13h1m22 0h1M13 4l1 1m16 16 1 1M13 22l1-1M30 5l1-1" stroke="#ffdd87" stroke-width="2" stroke-linecap="round"/>':'<path d="M24 3A10 10 0 1 0 34 17Q18 20 24 3" fill="#fff5d7"/>'
 return '<svg class="wi" viewBox="0 0 44 36" aria-hidden="true">'+(c<3?orb:'')+(c>0?'<path fill="#f1f7ff" d="M10 25C0 25 1 13 10 13C12 1 30 3 31 14C41 12 43 25 33 25Z"/>':'')+(wet(c)?'<path d="M14 29l-2 4m10-4-2 4m10-4-2 4" stroke="#9be0ff" stroke-width="3" stroke-linecap="round"/>':'')+(c>=95?'<path fill="#ffdb61" d="M23 15l-7 10h5l-3 10 10-14h-6z"/>':'')+'</svg>'
}
function valid(d){return d&&Number.isFinite(d.current?.temperature_2m)&&d.hourly?.time?.length>=48&&d.daily?.time?.length>=7}
async function fetchWeather(){
 let serial=++seq,[x,y]=outside||A[id].slice(2,4),digits=outside?1:2,key='rw-'+x.toFixed(digits)+'-'+y.toFixed(digits),cached;
 try{cached=JSON.parse(localStorage.getItem(key))}catch{}
 let old=valid(cached)?cached:outside?null:fallback[id]
 if(valid(old)){renderLocal(old,'Tersimpan');if(cached&&Date.now()-cached.saved<600000)return}
 else if(!model)noData(true)
 let abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000)
 try{
 let url='https://api.open-meteo.com/v1/forecast?latitude='+y.toFixed(digits)+'&longitude='+x.toFixed(digits)+'&current=temperature_2m,relative_humidity_2m,weather_code,cloud_cover,wind_speed_10m,precipitation,is_day&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,sunrise,sunset&timezone='+encodeURIComponent(outside?'auto':tz)+'&wind_speed_unit=ms&models=gfs_seamless'
 let res=await fetch(url,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!res.ok)throw Error()
 let d=await res.json();if(serial!==seq)return;if(!valid(d))throw Error()
 d.saved=Date.now();try{localStorage.setItem(key,JSON.stringify(d))}catch{}renderLocal(d,'GFS')
 }catch{if(serial===seq&&!model)noData(false)}finally{clearTimeout(timer)}
}
function renderLocal(d,s){
 model=d;source=s
 if(outside){tz=d.timezone;zoneName=tz;zoneOffset=d.utc_offset_seconds/3600;clock()}
 $('week').hidden=false;document.querySelector('.hero').classList.remove('single');document.querySelector('.outlook').hidden=false;showHour(preview)
}
function noData(loading){
 let a=localISO(),h=+a.slice(11,13),day=h>=6&&h<18
 sky(0,day,h,6,18,20);$('degrees').textContent='–°';$('condition').textContent=loading?'Memuat cuaca…':'Cuaca saat ini belum tersedia'
 $('liveMeta').textContent='';$('backNow').hidden=true;$('headline').textContent=loading?'Mengambil prakiraan lokal':'Koneksi data lokal terputus';$('advice').textContent=loading?'':'Waktu prakiraan tersimpan tercantum di peta GFS.';$('liveStats').innerHTML=loading?'':'<button onclick="fetchWeather()">Coba lagi</button>'
 $('week').hidden=true;document.querySelector('.hero').classList.add('single');document.querySelector('.outlook').hidden=true
}
const hm=t=>+t.slice(11,13)+(+t.slice(14,16))/60,dateShort=s=>new Date(s.slice(0,10)+'T12:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'UTC'}),pct=v=>v==null?'–':v+'%'
function showHour(n){
 if(!model)return;preview=n
 let {current:r,hourly:h,daily:d}=model,now=localISO(),stale=now.slice(0,10)!==r.time.slice(0,10)||Math.abs(Date.parse(now+'Z')-Date.parse(r.time+'Z'))>5400000,cur=stale?r.time:now,start=Math.max(0,h.time.findIndex(v=>v.slice(0,13)===cur.slice(0,13))),i=start+n,atTime=n?h.time[i]:cur,di=Math.max(0,d.time.indexOf(atTime.slice(0,10))),code=n?h.weather_code[i]:r.weather_code,temp=n?h.temperature_2m[i]:r.temperature_2m,light=n?h.is_day[i]:r.is_day,rise=hm(d.sunrise[di]),set=hm(d.sunset[di]),hr=hm(atTime)
 if(!n&&!stale)light=hr>=rise&&hr<set
 sky(code,light,hr,rise,set,n?null:r.cloud_cover)
 document.querySelector('.outlook h3').textContent=stale?'Prakiraan tersimpan · '+dateShort(r.time):'24 jam ke depan'
 document.querySelector('#week h3').textContent=stale?'Prakiraan 7 hari · arsip':'7 hari ke depan'
 $('degrees').textContent=Math.round(temp)+'°';$('condition').innerHTML=kind(code)+' <span>'+Math.round(d.temperature_2m_min[di])+'° / '+Math.round(d.temperature_2m_max[di])+'°</span>'
 $('backNow').hidden=!n;$('backNow').textContent=stale?'Kembali ke awal':'Kembali ke saat ini'
 $('liveMeta').textContent=(n?'Prakiraan':stale?'Arsip GFS':source+' · Open-Meteo')+' · '+dateShort(n?atTime:r.time)+' · '+(n?atTime:r.time).slice(11,16)+' '+zoneName
 let prob=h.precipitation_probability[i+1]
 $('headline').innerHTML=icon(h.weather_code[i+1],h.is_day[i+1])+(prob==null?'Prakiraan satu jam berikutnya':'Peluang hujan '+pct(prob))
 $('advice').textContent='Hingga '+h.time[i+1].slice(11,16)+' '+zoneName+' diprakirakan '+kind(h.weather_code[i+1]).toLowerCase()+'. '+(prob>=60?'Siapkan payung jika bepergian.':'')
 $('liveStats').innerHTML=(n?[['Terbit',d.sunrise[di].slice(11)],['Terbenam',d.sunset[di].slice(11)]]:[['Kelembapan',pct(r.relative_humidity_2m)],['Angin',fmt(r.wind_speed_10m)+' m/s'],['Tutupan awan',pct(r.cloud_cover)]]).map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')
 let el=$('timeline'),left=el.scrollLeft
 el.innerHTML=h.time.slice(start,start+24).map((t,j)=>'<button class="'+(n===j?'selected':'')+'" aria-pressed="'+(n===j)+'" onclick="showHour('+j+')" title="'+dateShort(t)+' · '+kind(h.weather_code[start+j])+'">'+(!j&&!stale?'Sekarang':t.slice(11)) +icon(j?h.weather_code[start+j]:r.weather_code,j?h.is_day[start+j]:r.is_day)+'<b>'+Math.round(j?h.temperature_2m[start+j]:r.temperature_2m)+'°</b><small>'+pct(h.precipitation_probability[start+j+1])+'</small></button>').join('')
 el.scrollLeft=n?left:0
 $('days').innerHTML=d.time.map((t,j)=>'<div class="dayrow"><span>'+(j||stale?dateShort(t):'Hari ini')+'</span><span>'+icon(d.weather_code[j])+kind(d.weather_code[j])+'</span><small>'+pct(d.precipitation_probability_max[j])+'</small><b>'+Math.round(d.temperature_2m_min[j])+'° / '+Math.round(d.temperature_2m_max[j])+'°</b></div>').join('')
}
function scrollHours(s){$('timeline').scrollBy({left:s*$('timeline').clientWidth*.84,behavior:'smooth'})}
function syncTheme(){
 let doc;try{doc=$('frame').contentDocument}catch{}
 if(doc?.body)doc.documentElement.style.setProperty('--skyTint',getComputedStyle(document.documentElement).getPropertyValue('--skyTint'))
}
$('frame').addEventListener('load',syncTheme)
let skyKey=''
function sky(code,light,h,rise,set,cloud){
 let night=!light,phase=night?'night':h<rise+1.6?'dawn':h>=set-1.6?'evening':'day',rain=wet(code),heavy=code>=63&&code!==80,amount=rain?.97:Math.max((cloud||0)/100,[.04,.25,.53,.85][code]||.72)
 let key=[phase,code,Math.round(amount*10),innerWidth,innerHeight].join();if(key===skyKey)return;skyKey=key;document.body.dataset.phase=phase
 document.documentElement.style.setProperty('--skyTint',night?'#101b36':phase==='evening'?'#71516e':phase==='dawn'?'#6c7896':amount>.7?'#4b637e':'#236696')
 syncTheme()
 let canvas=$('atmos'),w=canvas.width=Math.min(1150,Math.round(innerWidth*.85)),v=canvas.height=Math.min(1100,Math.round(innerHeight*.88)),ctx=canvas.getContext('2d'),img=ctx.createImageData(w,v)
 let palette=night?[[5,14,41],[48,75,122],[14,32,61]]:phase==='dawn'?[[63,119,172],[255,196,154],[84,137,168]]:phase==='evening'?[[82,82,146],[248,151,112],[98,86,131]]:[[22,115,201],[117,193,238],[37,118,181]]
 let haze=night?[[17,25,49],[63,81,112],[31,47,76]]:[[87,109,139],[183,198,214],[98,124,153]]
 let seed=11,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),table=Float32Array.from({length:65536},rnd)
 const mix=(a,b,t)=>a+(b-a)*t,smooth=x=>x*x*(3-2*x),clamp=x=>Math.min(1,Math.max(x,0))
 function noise(x,y){let i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),t=smooth(y-j),q=(i+j*256)&65535;return mix(mix(table[q],table[(q+1)&65535],u),mix(table[(q+256)&65535],table[(q+257)&65535],u),t)}
 function fb(x,y){let z=0,k=.52;for(let i=0;i<7;i++){z+=noise(x,y)*k;k*=.5;let X=x;x=x*1.74+y*1.04+18;y=y*1.74-X*1.04+32}return z}
 let sx=w*.775,sy=v*(night?.21:phase==='day'?.16:.33),radius=Math.min(w,v)*.043,gray=amount*(phase==='day'||night?.86:.47)
 for(let j=0;j<v;j++){
  let y=j/v,line=y<.49?0:1,k=line?(y-.49)/.51:y/.49,base=palette[line].map((vv,i)=>mix(mix(vv,palette[line+1][i],k),mix(haze[line][i],haze[line+1][i],k),gray))
  for(let i=0;i<w;i++){
   let x=i/w,xx=i/v*4.1+4,yy=y*6.7+2.3,a=fb(xx,yy),b=fb(xx+a*.47+13,yy+a*.85-1.4),density=smooth(clamp((a*.55+b*.45-.62+amount*.34+Math.sin(x*8+y*3)*.042)*5.4)),depth=(b-.45)*200+(a-.48)*85
   let r=Math.hypot(i-sx,j-sy)/radius,halo=Math.exp(-r*.48)*(1-amount*.75),star=night&&rnd()>.9986?140:0
   let shine=r<1&&(!night||Math.hypot(i-sx-radius*.45,j-sy+radius*.32)>radius*.88)?1:0,fade=1-.28*smooth(clamp((y-.39)*2.6))-.12*(1-y)-.11*Math.exp(-Math.pow((x-.5)*5,2))
   for(let n=0;n<3;n++){
    let cc=night?[50,63,90][n]+depth*.49:[221,231,242][n]+depth-amount*40-(heavy?26:0)
    if(!night&&phase!=='day')cc-=[0,18,30][n]
    let bg=base[n]+halo*(night?68:150)+star
    img.data[(j*w+i)*4+n]=mix(shine?258:bg,cc,density*(shine?amount:.94))*fade
   }
   img.data[(j*w+i)*4+3]=255
  }
 }
 ctx.putImageData(img,0,0)
 $('drops').innerHTML=rain?Array.from({length:heavy?100:42},()=>'<i style="left:'+rnd()*113+'%;opacity:'+(rnd()*.68+.15)+';animation-delay:-'+rnd()*3+'s;animation-duration:'+(1+rnd())+'s"></i>').join(''):''
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){clock();if(!model||!model.saved||Date.now()-model.saved>900000)fetchWeather()}})
let browserZone=Intl.DateTimeFormat().resolvedOptions().timeZone
if(['Asia/Makassar','Asia/Jayapura','Asia/Pontianak'].includes(browserZone)){
 let match=A.findIndex(a=>a[0]==='Kota '+browserZone.split('/')[1]);if(match>=0)id=match
}
const selectedName=new URLSearchParams(location.search).get('wilayah');
const chosen=A.findIndex(a=>a[0]===selectedName);
if(chosen>=0)id=chosen;
setArea(id);route();motion();requestAnimationFrame(animate)
if(chosen<0&&navigator.permissions)navigator.permissions.query({name:'geolocation'}).then(p=>{if(p.state==='granted'&&locReq===1)locate()}).catch(()=>{})
setInterval(()=>{clock();if(model&&!preview)showHour(0)},60000)
setInterval(()=>{if(!document.hidden)fetchWeather()},900000)
let resizeTimer
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(model)showHour(preview)},240)})
