const run=new Date(D.run||'2026-12-20T00:00:00Z'), validDate=t=>new Date(run.getTime()+3600000*(zoneOffset+t))
const season=D.season||['202701','202702','202703','202704','202705','202706'],climate=D.climate||season
let catalogOK=null,climateIndex=0
const $=s=>document.getElementById(s), A=D.areas,M=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],fmt=(v,n=1)=>v.toFixed(n).replace('.',','),signed=v=>(v>0?'+':'')+fmt(v,2),time=t=>validDate(t).toISOString().slice(11,16).replace(':','.'),day=t=>validDate(t).toLocaleDateString('id-ID',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}),data=D.gfs.map(([t,...vs])=>[t,...vs.map(s=>new Int16Array(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer))])
let id=A.findIndex(a=>/Bandar Lampung/i.test(a[0])),m=0,t=0,index=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,full=false
t=data.reduce((best,row,i)=>Math.abs(+run+row[0]*3600000-Date.now())<Math.abs(+run+data[best][0]*3600000-Date.now())?i:best,0)
const at=(x,y)=>Math.round(20*4-y*4)*321+Math.round((x-80)*4),val=(i,j=index)=>data[t][i][j]/10,speed=j=>Math.hypot(val(3,j),val(4,j))
function update(){
 let [name,p,x,y]=A[id];index=at(x,y);let h=data[t][0]
 $('city').textContent=name.replace(/^Kota |^Kabupaten /,'');$('stamp').textContent=p+' · '+day(h)+' · '+time(h)+' '+zoneName
 $('temp').innerHTML=Math.round(val(1))+'<sup>°C</sup>';$('rh').textContent=Math.round(val(2))+'%';$('speed').textContent=fmt(speed(index))+' m/s';$('prec').textContent=fmt(val(5))+(D.rate?' mm/jam':' mm')
 $('rainy').style.display=val(5)>0?'':'none';$('sunny').style.display=(validDate(h).getUTCHours()>=18||validDate(h).getUTCHours()<6)||val(5)>1?'none':''
 $('hours').innerHTML=data.map(([h,T],i)=>'<button title="'+day(h)+' '+time(h)+' '+zoneName+'" onclick="t='+i+';update()" class="'+(t===i?'chosen':'')+'">'+time(h).slice(0,2)+'<b>'+Math.round(T[index]/10)+'°</b></button>').join('')
 $('valid').textContent='GFS · '+day(h)+' · '+time(h)+' '+zoneName;$('rainTitle').textContent='Hujan di '+$('city').textContent
 change(0);draw()
}
function change(i){
 m=(6+m+i)%6;let ci=climate.indexOf(season[m]);climateIndex=ci>=0?ci:Math.min(5,Math.max(0,m));let a=A[id][4];$('bars').innerHTML=a.map((v,j)=>'<button onclick="change('+(j-m)+')" class="'+(j===m?'chosen':'')+'"><b>'+fmt(v/10,0)+'</b><i style="height:'+Math.max(2,v*74/Math.max(...a))+'px"></i>'+M[+season[j].slice(-2)-1]+'</button>').join('')
 $('month').textContent=monthName(climate[climateIndex])+(ci<0?' · Periode CFSv2 berbeda':' · Prakiraan bulanan')
 $('indices').innerHTML=['Niño 3.4','IOD · DMI','Monsun Australia','Laut Indonesia'].map((n,j)=>{
 let k=[0,1,2,4][j],vs=D.idx.map(r=>r[k]),lo=Math.min(...vs),hi=Math.max(...vs),y=v=>28-24*(v-lo)/(hi-lo||1),col=['#c85020','#7543cb','#136fac','#078576'][j]
 return '<button onclick="openIndex('+k+')">'+n+'<b>'+signed(vs[climateIndex])+' <small>'+(j===2?'m/s':'°C')+'</small></b><svg viewBox="0 0 110 34" preserveAspectRatio="none"><polyline points="'+vs.map((v,i)=>(5+i*20)+','+y(v)).join(' ')+'" stroke="'+col+'" stroke-width="2" fill="none"/><circle cx="'+(5+climateIndex*20)+'" cy="'+y(vs[climateIndex])+'" r="3.5" fill="'+col+'"/></svg></button>'
 }).join('')
}
function openIndex(i){location.hash='iklim/'+i}
function toggleLocal(){$('location').classList.toggle('fold')}
function monthName(ym){return M[+ym.slice(-2)-1]+' '+ym.slice(0,4)}
$('period').textContent=monthName(season[0])+' – '+monthName(season.at(-1))
$('runDate').textContent=run.toISOString().slice(0,13).replace('T',' ')+' UTC'
$('infoRain').textContent=D.rate?'laju hujan saat prakiraan':'akumulasi hujan tiga jam'
$('rainUnit').textContent=D.rate?'Laju hujan':'Hujan 3 jam'
function syncAtlas(){
 const frame=$('gfsMap')
 if(!catalogOK)return
 const zone=['WIB','WITA','WIT'].includes(zoneName)?zoneName:'WIB'
 if(frame.dataset.zone!==zone){
  frame.dataset.zone=zone
  frame.src='cuaca.html?zona='+zone+(window.oldHash||'')
  window.oldHash=''
 }
 frame.contentWindow?.dispatchEvent(new Event('areaChanged'))
}
window.selectedArea=()=>outside?null:A[id].slice(0,4)
function route(){
 let [tab,k]=location.hash.slice(1).split('/');tab=tab||'beranda';full=tab==='cuaca'
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+tab))
 const farm=tab==='tanam',child=farm||['musiman','iklim'].includes(tab)
 document.body.className=child?'inside':full?(catalogOK===false?'weather':'inside atlas-full'):''
 $('atlas').hidden=catalogOK===false
 document.querySelector('.map').hidden=catalogOK!==false
 $('frame').hidden=!child
 if(child)$('frame').src='portal/'+(farm?'musiman':tab)+'.html?view='+(farm?'tanam':'peta')+'&m='+(tab==='iklim'?climateIndex:m)+'&id='+id+'&k='+(+k||0)
 else $('frame').removeAttribute('src')
 if(!child)syncAtlas()
 $('location').classList.toggle('fold',full);document.querySelector('.expand').href=full?'#beranda':'#cuaca';document.querySelector('.expand').textContent=full?'Kembali ↙':'Buka peta ⤢'
 $('town').textContent=full?'Peta cuaca Indonesia':placeName();window.scrollTo(0,0);reset()
}
$('q').oninput=()=>{let v=$('q').value.trim().toLowerCase(),b=$('results');b.hidden=!v;b.innerHTML=A.map((a,i)=>[a,i]).filter(([a])=>a[0].toLowerCase().includes(v)).slice(0,7).map(([a,i])=>'<button onclick="choose('+i+')">'+a[0]+' · '+a[1]+'</button>').join('')||'Wilayah tidak ditemukan'}
$('q').onkeydown=e=>{if(e.key==='Enter')$('results').querySelector('button')?.click();if(e.key==='Escape')$('results').hidden=true}
document.addEventListener('click',e=>{if(!e.target.closest('.search'))$('results').hidden=true})
function choose(i){id=i;$('q').value='';$('results').hidden=true;$('location').classList.remove('fold');reset();setArea(i)}
let b=$('bg'),f=$('flow'),c=b.getContext('2d'),g=f.getContext('2d'),W,H,S,cx,cy,z,particles=[],drag=null,last=0
const X=x=>W/2+(x-cx)*S,Y=y=>H/2+(cy-y)*S,land=new Path2D,field=document.createElement('canvas')
field.width=321;field.height=181
for(let ring of D.land){if(!ring.some(([x,y])=>x>=80&&x<=160&&Math.abs(y)<26))continue;ring.forEach(([x,y],i)=>i?land.lineTo(x,-y):land.moveTo(x,-y));land.closePath()}
const styles=[
 [0,15,'m/s',['#f0eaff','#c7bcfa','#9686e9','#6746b6','#47277a','#2a164c','#160d2f']],
 [0,15,D.rate?'mm/jam':'mm/3 jam',['#122e4a','#1d62ad','#32a5d9','#2cb094','#9dcc4d','#ffa533','#e24465']],
 [18,36,'°C',['#315fbc','#2c9ccb','#3cbfa0','#c0c85f','#eaa84a','#e65b42','#b11c46']],
 [40,100,'%',['#624333','#996340','#928460','#438e91','#278caa','#236ab8','#5d55c1']]]
function draw(){
 if(!W||!S)return
 $('read').hidden=true;let a=$('param').selectedIndex,[lo,hi,u,p]=styles[a],pal=p.map(x=>x.slice(1).match(/../g).map(n=>parseInt(n,16)))
 $('bar').style.background='linear-gradient(90deg,'+p.join(',')+')';$('ticks').innerHTML=[0,1,2,3].map(i=>'<span>'+Math.round(lo+i*(hi-lo)/3)+(i==3?' '+u:'')+'</span>').join('')
 let r=field.getContext('2d'),im=r.createImageData(321,181)
 for(let i=0;i<321*181;i++){let v=a?val([0,5,1,2][a],i):speed(i),q=Math.max(0,Math.min(5.999,6*(v-lo)/(hi-lo))),l=Math.floor(q)
 for(let j=0;j<3;j++)im.data[i*4+j]=pal[l][j]*(1-q+l)+pal[l+1][j]*(q-l);im.data[i*4+3]=255}
 r.putImageData(im,0,0);render()
}
function render(){
 S=Math.min(W/54,H/24)*z;let dx=W/2/S,dy=H/2/S;cx=Math.min(160-dx,Math.max(80+dx,cx));cy=dy>22.5?-2.5:Math.min(20-dy,Math.max(-25+dy,cy))
 c.fillStyle='#10263d';c.fillRect(0,0,W,H);c.drawImage(field,X(79.875),Y(20.125),80.25*S,45.25*S)
 c.save();c.translate(X(0),Y(0));c.scale(S,S);c.fillStyle='#03192850';c.fill(land);c.strokeStyle='#071b33bb';c.lineWidth=2/S;c.stroke(land);c.strokeStyle='#c1f3edc9';c.lineWidth=.84/S;c.stroke(land);c.restore()
 c.textAlign='center';c.shadowColor='#011422';c.shadowBlur=4;c.fillStyle='#eefcff';c.font='bold '+(W<550?9:11)+'px Arial'
 let [, ,x,y]=A[id]
 for(let [n,o,l] of [['SUMATRA',101,0],['JAWA',111,-8],['KALIMANTAN',114,0],['SULAWESI',121,-3],['PAPUA',137,-4],['NTT',122,-10],['MALUKU',129,0],['FILIPINA',122,12],['AUSTRALIA',135,-19],['MALAYSIA',102,4]]){
 if(Math.abs(o-x)*S<82&&Math.abs(l-y)*S<30||W<540&&['MALUKU','NTT','MALAYSIA','SULAWESI'].includes(n))continue;c.fillText(n,X(o),Y(l))}
 c.shadowBlur=0;c.beginPath();c.arc(X(x),Y(y),12,0,7);c.fillStyle='#72ffe178';c.fill();c.beginPath();c.arc(X(x),Y(y),5,0,7);c.fillStyle='#29edc9';c.strokeStyle='white';c.lineWidth=2;c.fill();c.stroke()
 let n=$('city').textContent,w=c.measureText(n).width+16,px=Math.max(w/2+3,Math.min(W-w/2-3,X(x)))
 if(X(x)>=0&&X(x)<=W){c.beginPath();c.roundRect(px-w/2,Y(y)-36,w,23,7);c.fillStyle='#071e30ed';c.fill();c.fillStyle='white';c.fillText(n,px,Y(y)-21)}
 particles=[];g.clearRect(0,0,W,H)
}
function reset(){cx=118;cy=-2.5;z=1;$('read').hidden=true;if(W)render()}
function scaleBy(n){z=Math.max(1,Math.min(8,z*n));render()}
new ResizeObserver(()=>{W=b.clientWidth;H=b.clientHeight;if(!W||!H)return;for(let el of [b,f]){let p=Math.min(2,devicePixelRatio);el.width=W*p;el.height=H*p;el.getContext('2d').scale(p,p)}S=1;draw()}).observe(b)
function animate(ts){
 requestAnimationFrame(animate);if(!playing||!S||!W||ts-last<30)return
 let dt=Math.min(2,(ts-last)/33);last=ts;g.globalCompositeOperation='destination-out';g.fillStyle='#0002';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'
 let spawn=()=>[Math.random()*W,Math.random()*H,Math.random()*75]
 if(!particles.length)particles=Array.from({length:Math.round(W*H/285)},spawn)
 g.beginPath();particles.forEach((p,j)=>{let [x,y,l]=p,o=cx+(x-W/2)/S,a=cy-(y-H/2)/S
 if(l>75||x<0||x>W||y<0||y>H||o<80||o>160||a>20||a< -25){particles[j]=spawn();return}
 let i=at(o,a);g.moveTo(x,y);g.lineTo(p[0]+=dt*.26*val(3,i),p[1]-=dt*.26*val(4,i));p[2]+=dt})
 g.strokeStyle='#081527dd';g.lineWidth=3.2;g.stroke();g.strokeStyle='#ffeb52';g.lineWidth=1.35;g.stroke()
}
function motion(){$('motion').textContent=playing?'Ⅱ':'▶';$('motion').title=playing?'Jeda animasi':'Putar animasi';$('motion').setAttribute('aria-label',$('motion').title)}
$('motion').onclick=()=>{playing=!playing;motion()};$('param').onchange=draw
f.onpointerdown=e=>{drag=[e.offsetX,e.offsetY,cx,cy];f.setPointerCapture(e.pointerId)}
f.onpointermove=e=>{if(drag){cx=drag[2]-(e.offsetX-drag[0])/S;cy=drag[3]+(e.offsetY-drag[1])/S;render()}}
f.onpointercancel=()=>drag=null
f.onpointerup=e=>{let d=drag;drag=null;if(!d||Math.hypot(e.offsetX-d[0],e.offsetY-d[1])>4)return;let x=cx+(e.offsetX-W/2)/S,y=cy-(e.offsetY-H/2)/S;if(y>20||y< -25||x<80||x>160)return
 let j=at(x,y),a=$('param').selectedIndex,txt=fmt(x,2)+'°, '+fmt(y,2)+'° · '+fmt(a?val([0,5,1,2][a],j):speed(j))+' '+styles[a][2],r=$('read');r.hidden=!r.hidden&&r.textContent===txt;r.textContent=txt}
if(/^#(?:l|t|model)=/.test(location.hash)){window.oldHash=location.hash;history.replaceState(null,'','#cuaca')}
onhashchange=route
addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==$('frame').contentWindow||!['musiman','tanam'].includes(e.data?.view))return
 const hash='#'+e.data.view
 history.replaceState(null,'',hash)
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===hash))
})
async function checkCatalog(){
 try {
  const res=await fetch('data/output/gfs/catalog.json',{cache:'no-store',signal:AbortSignal.timeout(10000)})
  const cat=res.ok?await res.json():null
  catalogOK=!!cat?.layers&&Object.values(cat.layers).some(l=>l.frames?.length)
 }catch{catalogOK=false}
 route()
}
checkCatalog()
