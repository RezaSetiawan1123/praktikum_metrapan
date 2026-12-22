"""Pair complete CHIRPS v3 pentads and aggregate rainfall over BPS map polygons."""
import calendar
import datetime as dt
import json
import re
import tempfile
from pathlib import Path

import numpy as np
import requests
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.windows import Window

HERE = Path(__file__).resolve().parent
CACHE = HERE / 'cache' / 'plant'
BASE = 'https://edcintl.cr.usgs.gov/downloads/sciweb1/shared/fews/web/global/pentadal/chirps'
# Window within the global north-up 0.05 degree raster, 93E–142E, 7N–12S.
WINDOW = Window(5460, 1060, 980, 380)


def weights():
    # Existing simplified map paths encode x=(lon-94)*10000, y=(6.5-lat)*10000.
    areas = json.loads((HERE/'seas/regions.json').read_text())
    paths = json.loads((HERE/'seas/paths.json').read_text())
    result = []
    for area, path in sorted(zip(areas, paths, strict=True)):
        rings = []
        for ring in re.findall('M([^Z]+)Z', path):
            xy = np.fromstring(ring.replace(',', ' '), sep=' ').reshape(-1, 2)
            xy = xy / 500 + [20, 10]
            if len(xy) >= 3:
                rings.append(xy)
        vertices = np.vstack(rings)
        x, y = np.floor(vertices.min(0)).astype(int)
        w, h = np.ceil(vertices.max(0)).astype(int) - [x, y]
        assert x >= 0 and y >= 0 and x+w <= WINDOW.width and y+h <= WINDOW.height
        # Estimate fractional cell coverage with 10 x 10 subpixels.
        shapes = [dict(type='Polygon', coordinates=[((r-[x,y])*10).tolist()]) for r in rings]
        mask = rasterize(shapes, out_shape=(h*10,w*10), dtype='uint8')
        counts = mask.reshape(h,10,w,10).sum((1,3))
        j,i = np.nonzero(counts)
        weight = counts[j,i] * np.cos(np.deg2rad(7-(j+y+0.5)*0.05))
        result.append((area[2], j+y, i+x, weight))
    assert len(result) == 514
    return result


def read_grid(path):
    with rasterio.open('/vsigzip/'+str(path.resolve())) as src:
        assert src.shape == (2400,7200) and src.transform.almost_equals(from_origin(-180,60,.05,.05))
        a = src.read(1,window=WINDOW)
        assert np.isfinite(a).all() and (a >= 0).any() and a.max() < 5000
        return a


def aggregate(first, second, masks):
    grid = np.where((first>=0) & (second>=0), first+second, np.nan)
    result = {}
    for code, j, i, weight in masks:
        rain = grid[j,i]
        valid = np.isfinite(rain)
        if valid.any():
            result[code] = int(round(10*np.average(rain[valid],weights=weight[valid])))
    if len(result) < 490:
        raise ValueError(f'CHIRPS hanya mencakup {len(result)} wilayah')
    return result


def download(kind, name, folder):
    path = folder/name
    url = f'{BASE}/{kind}/downloads/pentadal/{name}'
    with requests.get(url, timeout=(12,60), stream=True) as r:
        r.raise_for_status()
        with path.open('wb') as f:
            for block in r.iter_content(262144):
                f.write(block)
    return read_grid(path)


def update(today):
    CACHE.mkdir(parents=True, exist_ok=True)
    masks = None
    seed = json.loads((HERE.parents[1]/'frontend/portal/regions.json').read_text())
    for t, source in enumerate(seed.get('sources', [])):
        if source not in ('final','prelim'):
            continue
        path = CACHE/f"{seed['months'][t//3]}-{t%3}.json"
        if not path.exists():
            values = {code:row[2][t] for code,row in zip(seed['ids'],seed['areas'],strict=True)}
            path.write_text(json.dumps(dict(source=source,values=values)))
    start = today.year - (today.month < 10)
    for kind in ['final','prelim']:
        url = f'{BASE}/{kind}/downloads/pentadal/'
        try:
            listing = requests.get(url, timeout=30)
            listing.raise_for_status()
        except requests.RequestException as e:
            print(f'::warning::CHIRPS {kind}: {e}')
            continue
        for offset in range(12):
            year, month = start+(9+offset)//12, (9+offset)%12+1
            ym = f'{year}-{month:02}'
            if ym > today.isoformat()[:7]:
                break
            for j, last in enumerate([10,20,calendar.monthrange(year,month)[1]]):
                if dt.date(year,month,last) >= today:
                    continue
                path = CACHE/f'{ym}-{j}.json'
                if path.exists() and json.loads(path.read_text())['source'] in ('final',kind):
                    continue
                names = [f'chirps-v3.0.{year}.{month:02}.{n}.tif.gz' for n in (2*j+1,2*j+2)]
                if not all(n in listing.text for n in names):
                    continue
                try:
                    with tempfile.TemporaryDirectory() as tmp:
                        a,b = [download(kind,n,Path(tmp)) for n in names]
                        if masks is None:
                            masks = weights()
                        values = aggregate(a,b,masks)
                    tmp = path.with_suffix('.tmp')
                    tmp.write_text(json.dumps(dict(source=kind,values=values)))
                    tmp.replace(path)
                    print(ym,j+1,kind,len(values))
                except Exception as e:
                    print(f'::warning::CHIRPS {ym} dasarian {j+1}: {e}')


if __name__ == '__main__':
    update(dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).date())
