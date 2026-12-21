'use strict';
const el=id=>document.getElementById(id);
const input=el('region'), list=el('matches'), select=el('district');
const dashboard=(name,tab='beranda')=>'dashboard.html?wilayah='+encodeURIComponent(name)+'#'+tab;
let entries=[],active=-1,choices=[],months=[],unavailable=false;
const normalize=s=>s.toLowerCase().trim().replace(/\s+/g,' ');
function closeList(){
 list.hidden=true;active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')
}
function showMatches(){
 closeList();
 const query=normalize(input.value);
 if(!query)return;
 choices=entries.filter(([name,province])=>normalize(name+' '+province).includes(query)).slice(0,8);
 list.replaceChildren();
 choices.forEach(([name,province],i)=>{
  const option=document.createElement('div');
  option.id='place'+i;option.role='option';option.textContent=name+' · '+province;
  option.onmousedown=e=>e.preventDefault();
  option.onclick=()=>location.assign(dashboard(name));
  list.append(option)
 });
 if(!choices.length)list.textContent=unavailable?'Daftar wilayah belum tersedia. Buka dasbor untuk mencari.':entries.length?'Wilayah tidak ditemukan. Coba nama lain.':'Memuat wilayah…';
 list.hidden=false;input.setAttribute('aria-expanded','true')
}
input.oninput=showMatches;input.onfocus=showMatches;
input.onkeydown=e=>{
 if(e.key==='Escape')closeList();
 if(!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();if(list.hidden)showMatches();
 if(!choices.length)return;
 active=e.key==='ArrowDown'?(active+1)%choices.length:active<=0?choices.length-1:active-1;
 [...list.children].forEach((o,i)=>o.setAttribute('aria-selected',i===active));
 input.setAttribute('aria-activedescendant','place'+active);
 list.children[active].scrollIntoView({block:'nearest'})
};
input.form.onsubmit=e=>{
 e.preventDefault();
 if(!input.value.trim()){input.focus();return}
 if(list.hidden)showMatches();
 if(choices.length===1||active>=0)location.assign(dashboard(choices[Math.max(0,active)][0]));
 else if(choices.length){input.focus();active=0;list.firstChild.setAttribute('aria-selected','true');input.setAttribute('aria-activedescendant','place0')}
};
document.addEventListener('pointerdown',e=>{if(!input.form.contains(e.target))closeList()});
input.form.onfocusout=e=>{if(!input.form.contains(e.relatedTarget)&&!list.matches(':hover'))closeList()};
const month=s=>new Date(s+'-01T12:00Z').toLocaleDateString('id-ID',{month:'long',year:'numeric',timeZone:'UTC'});
function render(){
 const [name,province,values]=entries[+select.value],r=firstWetSequence(values),i=r.start;
 const text=i===null?(r.missing||r.pending?'Data belum cukup':'Belum memenuhi syarat hujan'):['Awal','Pertengahan','Akhir'][i%3]+' '+month(months[Math.floor(i/3)]);
 el('outlook').textContent=text;
 el('period').textContent='Periode prakiraan '+month(months[0])+' – '+month(months.at(-1))+' · ECMWF SEAS5'+(i===0?'. Hujan mungkin sudah dimulai sebelumnya.':'');
 el('plant').href=dashboard(name,'tanam')
}
select.onchange=render;
fetch('portal/regions.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
 months=data.months;entries=data.areas;
 select.replaceChildren(...entries.map(([name,province],i)=>new Option(name+' · '+province,i)));
 select.value=String(Math.max(0,entries.findIndex(a=>a[0]==='Kota Bandar Lampung')));
 select.disabled=false;render()
}).catch(()=>{
 unavailable=true;select.replaceChildren(new Option('Data wilayah belum tersedia'));
 el('outlook').textContent='Buka peta untuk melihat prakiraan.'
}).finally(()=>{if(input===document.activeElement)showMatches()});
