"""Bangun dashboard dari keluaran terbaru yang lolos pemeriksaan."""
import datetime as dt, json, os, subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
WEB=ROOT/'frontend'/'portal'
CACHE=HERE/'cache'
CACHE.mkdir(exist_ok=True)
utc=dt.datetime.now(dt.timezone.utc).date()
def months(first):
    return [f'{first.year+(first.month-1+j)//12:04d}{(first.month-1+j)%12+1:02d}' for j in range(6)]
def target():
    base=utc if utc.day>=7 else utc.replace(day=1)-dt.timedelta(days=1)
    first=(base.replace(day=28)+dt.timedelta(days=4)).replace(day=1)
    return first
def refresh(which):
    child=HERE/which
    def go(script,*args):
        subprocess.run([sys.executable,script,*args],cwd=child,check=True,timeout=1700)
    if which=='seas':
        start=target().strftime('%Y-%m')
        go('fetch.py',start)
        go('aggregate.py',start)
        out=child/'edition.json'
        d=json.loads(out.read_text())
        assert len(d['areas'])==514 and [m.replace('-','') for m in d['months']]==months(target())
    else:
        last=utc-dt.timedelta(days=2)
        if last.day<3:last=last.replace(day=1)-dt.timedelta(days=1)
        go('refresh.py',*[(last-dt.timedelta(days=j)).strftime('%Y%m%d') for j in (2,1,0)])
        out=child/'data.json'
        d=json.loads(out.read_text())
        assert len(d['fields'])==len(d['indices'])==len(d['months'])==6
    dest=CACHE/which/'valid.json'
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.with_suffix('.tmp').write_bytes(out.read_bytes())
    dest.with_suffix('.tmp').replace(dest)
def atomic(path,s):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(s)
    tmp.replace(path)
def gfs(d):
    cat=ROOT/'frontend/data/output/gfs/catalog.json'
    if not cat.is_file():
        print('Katalog lokal belum ada. Peta ringkas tetap memakai edisi tersimpan.')
        return
    obj=json.loads(cat.read_text())
    run=dt.datetime.fromisoformat(obj['run_time'].replace('Z','+00:00'))
    folder=CACHE/'grid'/run.strftime('%Y%m%d%H')
    rows=[]
    for step in range(0,25,3):
        files=[folder/f'{step}-{k}_surface.json' for k in ('temp','humidity','wind','rain')]
        if all(f.exists() for f in files) and all(any(f['forecast_step_hours']==step for f in obj['layers'][k+'_surface']['frames']) for k in ('temp','humidity','wind','rain')):
            row=[step]
            for f in files:row.extend(json.loads(f.read_text()))
            if len(row)==6:rows.append(row)
    if rows:
        d.update(gfs=rows,run=obj['run_time'],rate=True)
    elif os.getenv('GITHUB_ACTIONS'):
        raise RuntimeError('Tidak ada waktu GFS lengkap. Pertahankan publikasi terakhir.')
    else:print('Belum ada grid ringkasan baru. Jalankan pipeline GFS lokal untuk menyegarkan pratinjau.')
def cover_data(obj):
    # Match the seasonal map's order and units (0.1 mm), excluding monthly totals.
    areas=[[a[0],a[1],[v for i,v in enumerate(a[6]) if i%4]] for a in obj['areas']]
    return json.dumps(dict(months=obj['months'],areas=areas),separators=(',',':'))

def build():
    file=WEB/'data.js'
    d=json.loads(file.read_text().removeprefix('const D='))
    gfs(d)
    outputs=[]
    for name,page in [('seas','musiman'),('cfs','iklim')]:
        p=WEB/(page+'.html')
        pre,rest=p.read_text().split('const F=',1)
        raw,post=rest.split('};',1)
        source=CACHE/name/'valid.json'
        obj=json.loads(source.read_text() if source.exists() else raw+'}')
        if name=='seas':
            assert len(obj['areas'])==514 and all(x[0]==y[0] for x,y in zip(obj['areas'],d['areas'],strict=True))
            d['areas']=[[a[0],a[1],a[3],a[4],a[6][::4]] for a in obj['areas']]
            outputs.append((WEB/'regions.json',cover_data(obj)))
            d['season']=[m.replace('-','') for m in obj['months']]
        else:
            d.update(idx=obj['indices'],climate=obj['months'])
        print(page,obj['months'])
        if source.exists():
            outputs.append((p,pre+'const F='+json.dumps(obj,separators=(',',':')).replace('</','<\\/')+';'+post))
    for p,s in outputs:atomic(p,s)
    atomic(file,'const D='+json.dumps(d,separators=(',',':')))
if __name__=='__main__':
    cmd=sys.argv[1] if len(sys.argv)>1 else 'build'
    if cmd=='keys':
        print('seas='+target().strftime('%Y%m'))
        print('cfs='+utc.strftime('%Y%m%d'))
    elif cmd in ['seas','cfs']: refresh(cmd)
    elif cmd=='build': build()
    else:raise SystemExit('Pilih build, keys, seas, atau cfs.')
