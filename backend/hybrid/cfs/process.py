import json,sys,base64,calendar,warnings
from pathlib import Path
import eccodes as ec,netCDF4 as nc,numpy as np
from shapely.geometry import shape,box
from shapely.affinity import translate
from scipy.interpolate import RegularGridInterpolator
D=Path(sys.argv[1])
runs,months=json.loads((D/'cfg.json').read_text())
y=np.arange(40,-41,-1);x=np.arange(30,291)
yy,xx=np.meshgrid(y,x,indexing='ij')
def grid(la,lo,field):
 return RegularGridInterpolator((np.array(la),np.array(lo)),np.array(field,dtype=float))((yy,xx))
def encode(v):
 a=np.rint(v*100)
 assert np.nanmax(abs(a))<32767
 return base64.b64encode(np.nan_to_num(a,nan=-32768).astype('<i2').tobytes()).decode()
def dates(f):return [a.strftime('%Y%m') for a in nc.num2date(f['time'][:],f['time'].units)]
def monthly(f,var,i):
 a=f[var];v=a[i] if a.ndim==3 else a[i,list(f['level'][:]).index(850)]
 return grid(f['lat'][:],f['lon'][:],v.filled(np.nan))
def mean(v,l,r,b,t):
 idx=(xx>=l)&(xx<=r)&(yy>=b)&(yy<=t)&np.isfinite(v)
 return np.average(v[idx],weights=np.cos(np.deg2rad(yy[idx])))
zones=[(190,240,-5,5),(50,70,-10,10),(90,110,-10,0),(110,130,-15,-5),(100,130,5,15),(110,140,20,30),(95,141,-11,6),(270,280,-10,0),(210,270,-5,5),(160,210,-5,5)]
def indices(s,u):
 v=[mean(u if i in (3,4,5) else s,*b) for i,b in enumerate(zones)]
 return np.round([v[0],v[1]-v[2],v[3],v[4]-v[5],v[6],v[7],v[8],v[9],v[1],v[2]],2).tolist()
def raw(run,m):
 fields={}
 for key in ['pgbfwind','pgbfslp','flxfolr','ocnfsst']:
  with open(D/f'{run}_{m}_{key}','rb') as f:
   while g:=ec.codes_grib_new_from_file(f):
    try:
     get=lambda k:ec.codes_get(g,k)
     var=get('shortName').replace('avg_','')
     if key=='pgbfwind':
      var+=str(get('level'))
      if var not in ['u850','v850','u200','v200','q850']:continue
     else:var=key[4:]
     v=ec.codes_get_values(g).reshape(get('Nj'),get('Ni'))
     if get('numberOfMissing'):v[v==get('missingValue')]=np.nan
     if var=='olr':
      fields[var]=grid(ec.codes_get_array(g,'distinctLatitudes'),ec.codes_get_array(g,'distinctLongitudes'),v)
     else:
      assert v.shape==(181,360) and get('latitudeOfFirstGridPointInDegrees')==90
      fields[var]=v[50:131,30:291]
    finally:ec.codes_release(g)
 fields['sst']-=273.15;fields['slp']/=100
 for k in 'uv':fields[k+'q']=fields[k+'850']*fields['q850']*1000
 return fields
ec.codes_grib_multi_support_on()
sst,rain,olr,slp,uw,obs,ref=[nc.Dataset(D/(n+'.nc')) for n in ['glbSSTMon','glbPrecMon','olr_clim','slp','uwnd','sst.mnmean','sst.mon.ltm.1991-2020']]
assert dates(sst)==dates(rain)==months
meta=dict(runs=runs,months=months,cpc=sst.history,zones=zones,fields=[],indices=[],hist=[],past=[],norm=[])
for m in dates(obs):
 if m>=months[0]:break
 meta['past'].append(m)
meta['past']=meta['past'][-6:]
for m in meta['past']:
 j=int(m[-2:])-1
 # ERSST v5 climatology and analysis share the same grid
 s=(obs['sst'][dates(obs).index(m)]-ref['sst'][j]).filled(np.nan)
 meta['hist'].append(indices(grid(obs['lat'][:],obs['lon'][:],s),np.zeros_like(xx)))
 meta['hist'][-1][2:4]=[None,None]
for i,m in enumerate(months):
 j=int(m[-2:])-1
 vs=[raw(r,m) for r in runs]
 vals={k:np.mean([v[k] for v in vs],axis=0) for k in vs[0] if k!='q850'}
 vals['anom']=sst['anom'][0,i,0,50:131,30:291].filled(np.nan)[::-1]
 vals['rain']=grid(rain['lat'][:],rain['lon'][:],rain['anom'][0,i,0].filled(np.nan))*calendar.monthrange(int(m[:4]),j+1)[1]
 vals['olr']-=monthly(olr,'olr',j)
 vals['slp']-=monthly(slp,'slp',j)
 for k,v in vals.items():
  if not i:print(k,np.nanmin(v),np.nanmax(v))
  assert v.shape==(81,261) and (k in ['anom','sst'] or np.isfinite(v).all()),k
 meta['fields'].append({k:encode(v/10 if k in ['rain','uq','vq'] else v) for k,v in vals.items()})
 meta['indices'].append(indices(vals['anom'],vals['u850']))
 meta['norm'].append(indices(vals['anom'],monthly(uw,'uwnd',j))[2:4])
 print(m,meta['indices'][-1],meta['norm'][-1],flush=True)
print(meta['past']);print(meta['hist'][-1])
land=[]
for f in json.load(open(D/'land.json'))['features']:
 g=shape(f['geometry']).buffer(0)
 for l in [g,translate(g,360)]:
  if l.bounds[0]>290 or l.bounds[2]<30:continue
  z=l.intersection(box(29,-41,291,41)).simplify(.09)
  for p in getattr(z,'geoms',[z]):
   if p.geom_type=='Polygon' and p.area>.008:land.append([[round(a,2),round(b,2)] for a,b in p.exterior.coords])
meta['land']=land
Path('data.json').write_text(json.dumps(meta,separators=(',',':'),allow_nan=False))
