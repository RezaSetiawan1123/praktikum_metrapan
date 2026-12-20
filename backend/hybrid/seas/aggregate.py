import datetime as dt,sys,json,numpy as np
from pathlib import Path
def load(s):return json.load(open(s+'.json'))
start=dt.date.fromisoformat(sys.argv[1]+'-01')
end=dt.date(start.year+(start.month+5)//12,(start.month+5)%12+1,1)-dt.timedelta(days=1)
dates=[str(start+dt.timedelta(days=i)) for i in range(1+(end-start).days)]
months=sorted(set(t[:7] for t in dates))
groups=[[i for i,t in enumerate(dates) if t[:7]==m and lo<=int(t[8:])<=hi] for m in months for lo,hi in [(1,31),(1,10),(11,20),(21,31)]]
pts=load('points');a=load('regions');p=load('paths');data=[];neg=0
for i in range(0,len(pts),50):
 records=load('cache/'+str(start)+'/'+str(i))
 assert len(records)==len(pts[i:i+50])
 for j,d in enumerate(records):
  assert np.max(np.abs(np.array(pts[i+j])-[d['latitude'],d['longitude']]))<0.001
  u=d['daily'];assert u.pop('time')==dates and len(u)==51 and d['daily_units']['precipitation_sum']=='mm'
  x=np.array([u['precipitation_sum'+(f'_member{k:02}' if k else '')] for k in range(51)],float)
  assert x.shape==(51,len(dates)) and np.isfinite(x).all() and x.min()>=-1 and x.max()<2000,(i,j,x.min(),x.max())
  neg+=int((x<0).sum());x=x.clip(min=0)
  data.append(np.stack([x[:,ids].sum(1) for ids in groups]))
X=np.array(data)
assert np.allclose(X[:,::4],X[:,1::4]+X[:,2::4]+X[:,3::4])
out=[]
for r,path in zip(a,p,strict=True):
 ids,w=zip(*r[5]);assert abs(sum(w)-1)<1e-7 and min(w)>0
 v=np.einsum('i,ijk->jk',w,X[list(ids)]).mean(1)
 assert max(abs(v[::4]-v[1::4]-v[2::4]-v[3::4]))<1e-6
 out.append(r[:5]+[path,np.rint(v*10).astype(int).tolist()])
assert len(out)==len(set(i[2] for i in out))==514
print(len(out),neg,next(x[-1] for x in out if 'Lampung Selatan' in x[0]))
obj=dict(areas=sorted(out),provinces=load('provinces'),months=months,updated=str(dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).date()))
Path('edition.json').write_text(json.dumps(obj,separators=(',',':')))
