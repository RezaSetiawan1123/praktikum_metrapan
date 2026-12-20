(()=>{
 const root=document.documentElement;
 if(window.parent!==window){
   root.classList.add('embedded');
   try {
     const host=parent.document.documentElement;
     const sync=()=>root.style.setProperty('--skyTint',getComputedStyle(host).getPropertyValue('--skyTint').trim()||'#496582');
     sync();
     new MutationObserver(sync).observe(host,{attributes:true,attributeFilter:['style']});
   }catch{}
 }
 const search=document.querySelector('#search-input');
 const compact=matchMedia('(max-width: 970px)');
 const label=()=>{if(search)search.placeholder=compact.matches?'Cari wilayah':'Cari kota atau kabupaten ( / )'};
 label();compact.addEventListener('change',label);
 if(typeof tandaiSumber==='function')setInterval(tandaiSumber,60000);
})();

(()=>{
 if(parent===window||typeof map==='undefined')return
 let marker,key
 function locateArea(){
   const area=parent.selectedArea?.()
   if(marker&&key===area?.[0])return
   marker?.remove();marker=null
   if(!area)return
   const [name,,lng,lat]=area
   key=name
   const label=document.createElement('span')
   label.textContent=name.replace(/^(Kota |Kabupaten )/,'')
   marker=L.circleMarker([lat,lng],{radius:6,color:'#fff',weight:2,fillColor:'#16dabd',fillOpacity:1})
    .addTo(map).bindTooltip(label,{direction:'top',offset:[0,-9],className:'area-label',permanent:true})
   marker.on('click',()=>marker.remove())
 }
 if(location.origin===document.referrer.split('/').slice(0,3).join('/')){
   map.whenReady(locateArea)
   window.addEventListener('areaChanged',locateArea)
 }
})();
(()=>{
 const rail=document.querySelector('.rel--kiri');
 const close=()=>rail.querySelector('.sisi.terbuka .sisi-spine')?.click();
 for(const panel of rail.querySelectorAll('.sisi')){
  const trigger=panel.querySelector('.sisi-spine');
  const title=document.createElement('div');
  title.className='drawer-title';title.textContent=trigger.querySelector('.sisi-lbl').textContent;
  const x=document.createElement('button');x.type='button';x.textContent='×';x.ariaLabel='Tutup '+title.textContent;
  x.onclick=()=>{close();trigger.focus()};
  title.append(x);panel.querySelector('.sisi-body').prepend(title);
  trigger.addEventListener('click',()=>{if(!panel.classList.contains('terbuka'))close()},true)
 }
 document.addEventListener('pointerdown',e=>{if(!rail.contains(e.target))close()},true)
})();
