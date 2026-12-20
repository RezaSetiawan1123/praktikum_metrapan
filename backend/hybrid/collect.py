"""Ambil salinan kecil dari grid yang sudah dihitung pipeline GFS."""
import base64, json
import numpy as np
from pathlib import Path

def save(folder, run, step, key, grid, *arrays):
    if key not in ('wind_surface','rain_surface','temp_surface','humidity_surface'):
        return
    try:
        h,w=arrays[0].shape
        if not (np.isclose((grid['east']-grid['west'])/(w-1),.25) and np.isclose((grid['north']-grid['south'])/(h-1),.25)):
            raise ValueError('Perlu grid GFS 0,25 derajat')
        x=round((80-grid['west'])*4)
        y=round((grid['north']-20)*4)
        if x<0 or y<0:raise ValueError('Cakupan GFS di luar batas')
        fields=[]
        for a in arrays:
            part=a[y:y+181,x:x+321]
            if part.shape!=(181,321) or not np.isfinite(part).all():raise ValueError('Data grid tidak lengkap')
            fields.append(base64.b64encode(np.rint(part*10).astype('<i2').tobytes()).decode())
        target=Path(folder).parents[3]/'backend'/'hybrid'/'cache'/'grid'/run.strftime('%Y%m%d%H')
        target.mkdir(parents=True,exist_ok=True)
        (target/f'{step}-{key}.json').write_text(json.dumps(fields))
    except Exception as exc:
        print('Pratinjau dilewati',exc)
