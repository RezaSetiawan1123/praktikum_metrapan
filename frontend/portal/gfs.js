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
