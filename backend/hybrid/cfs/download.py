from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess,sys,datetime,json
D=Path(sys.argv[1]);D.mkdir(exist_ok=True)
def grab(url,f,r=None):
 f=D/f
 if not f.exists():
  a=subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','75']+(['-r',r] if r else [])+[url])
  if r and len(a)!=1+int(r.split('-')[1])-int(r.split('-')[0]):raise ValueError((url,r,len(a)))
  f.write_bytes(a)
 return f
def job(t):
 run,mo,name=t
 key=f'{run}_{mo}_{name}'
 url=f'https://noaa-cfs-pds.s3.amazonaws.com/cfs.{run}/00/monthly_grib_01/{name}.01.{run}00.{mo}.avrg.grib.grb2'
 idx=grab(url+'.idx',key+'.idx').read_text().splitlines()
 for k,match,last in {'pgbf':[('wind','UGRD:200 mb','ABSV:850 mb'),('slp','PRES:mean sea level','HGT:1 mb')],'flxf':[('olr','ULWRF:top','USWRF:')],'ocnf':[('sst','POT:5 m','')]}[name]:
  i=next(j for j,l in enumerate(idx) if ':'+match in l)
  j=next(j for j in range(i+1,len(idx)) if last in idx[j]) if k=='wind' else i+1
  r=str(idx[i].split(':')[1])+'-'+str(int(idx[j].split(':')[1])-1)
  grab(url,key+k,r)
 print(key,flush=True)
if __name__=='__main__':
 runs=sys.argv[2:5];m=datetime.date.fromisoformat(sys.argv[5]+'-01')
 months=[f'{m.year+(m.month+i-1)//12}{(m.month+i-1)%12+1:02d}' for i in range(6)]
 with ThreadPoolExecutor(6) as ex:list(ex.map(job,[(r,mo,n) for r in runs for mo in months for n in ('pgbf','ocnf','flxf')]))
 (D/'cfg.json').write_text(json.dumps([runs,months]))
