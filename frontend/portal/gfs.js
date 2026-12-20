(()=>{
 const root=document.documentElement;
 if(window.parent!==window){
   root.classList.add('embedded');
   try {
     const host=parent.document.documentElement;
     const sync=()=>root.style.setProperty('--sky',getComputedStyle(host).getPropertyValue('--skyTint').trim()||'#496582');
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
