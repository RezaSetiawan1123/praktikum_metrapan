import json,datetime as dt,subprocess,time,sys
from pathlib import Path
start=dt.date.fromisoformat(sys.argv[1]+'-01')
end=dt.date(start.year+(start.month+5)//12,(start.month+5)%12+1,1)-dt.timedelta(days=1)
folder=Path('cache')/str(start)
folder.mkdir(exist_ok=True,parents=True)
pts=json.load(open('points.json'))
for i in range(0,len(pts),50):
 f=folder/f'{i}.json'
 if f.exists():continue
 p=pts[i:i+50]
 url='https://seasonal-api.open-meteo.com/v1/seasonal?latitude='+','.join(str(j) for j,k in p)+'&longitude='+','.join(str(k) for j,k in p)+f'&daily=precipitation_sum&models=ecmwf_seas5&start_date={start}&end_date={end}&timezone=Asia%2FJakarta&cell_selection=nearest'
 t=time.time()
 for retry in range(3):
  h=folder/'headers.txt'
  b=subprocess.run(['curl','-D',str(h),'-sS','--compressed','--max-time','65',url],capture_output=True)
  if b.returncode==0 and b.stdout.startswith(b'['):break
  print(i,b.stdout[:140],b.stderr[:100],flush=True)
  time.sleep(65 if b'429' in h.read_bytes() else 12)
 else:raise RuntimeError(i)
 a=json.loads(b.stdout)
 assert len(a)==len(p)
 print(i,len(b.stdout),[s for s in h.read_text().splitlines() if 'ratelimit-cost' in s],flush=True)
 f.write_bytes(b.stdout)
 time.sleep(max(0,6.6-(time.time()-t)))
