"""Perbarui edisi CFSv2. Jalankan pasang.py lagi setelah berhasil."""
import datetime,sys,subprocess,tempfile,os
from pathlib import Path
base=Path(__file__).resolve().parent
args=sys.argv[1:]
if len(args)!=3:raise SystemExit('Gunakan tiga tanggal YYYYMMDD dari bulan inisialisasi yang sama.')
runs=[datetime.datetime.strptime(x,'%Y%m%d') for x in args]
if sorted(set(runs))!=runs or len({d.strftime('%Y%m') for d in runs})!=1:raise SystemExit('Tanggal harus berbeda dan berurutan dalam satu bulan.')
first=(runs[-1].replace(day=28)+datetime.timedelta(days=4)).strftime('%Y-%m')
D=base/'cache'/'-'.join(args)
D.mkdir(parents=True,exist_ok=True)
cpc='https://www.cpc.ncep.noaa.gov/products/CFSv2/dataInd3/'
psl='https://downloads.psl.noaa.gov/Datasets/'
files={'glbSSTMon.nc':cpc+'glbSSTMon.nc','glbPrecMon.nc':cpc+'glbPrecMon.nc',
'land.json':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson',
'slp.nc':psl+'ncep.reanalysis.derived/surface/slp.mon.ltm.1991-2020.nc',
'olr_clim.nc':psl+'interp_OLR/olr.mon.ltm.1991-2020.nc',
'uwnd.nc':psl+'ncep.reanalysis.derived/pressure/uwnd.mon.ltm.1991-2020.nc',
'sst.mnmean.nc':psl+'noaa.ersst.v5/sst.mnmean.nc',
'sst.mon.ltm.1991-2020.nc':psl+'noaa.ersst.v5/sst.mon.ltm.1991-2020.nc'}
for name,url in files.items():
 f=D/name
 if not f.exists() or name.startswith(('glb','sst.mnmean')):
  tmp=f.with_suffix('.part')
  subprocess.run(['curl','-fSL','--retry','3','-o',str(tmp),url],check=True)
  tmp.replace(f)
subprocess.run([sys.executable,base/'download.py',D,*args,first],check=True)
with tempfile.TemporaryDirectory(dir=base) as folder:
 subprocess.run([sys.executable,base/'process.py',D],cwd=folder,check=True)
 (Path(folder)/'data.json').replace(base/'data.json')
