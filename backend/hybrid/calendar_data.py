"""October–September planting calendar. Values in tenths of a millimetre."""
import datetime as dt
import json
from pathlib import Path

CACHE = Path(__file__).resolve().parent / 'cache' / 'plant'
PRIORITY = {'seas': 1, 'prelim': 2, 'final': 3}


def calendar_data(obj, seed, today=None):
    today = today or dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).date()
    year = today.year - (today.month < 10)
    # October confirms late September starts and preserves the next current month.
    months = [f'{year+(9+i)//12}-{(9+i)%12+1:02}' for i in range(13)]
    areas = obj['areas']
    ids = [a[2] for a in areas]
    assert len(set(ids)) == len(ids) == 514
    store = {}
    CACHE.mkdir(parents=True, exist_ok=True)
    for file in [seed, CACHE/'calendar.json']:
        if not file.exists():
            continue
        prev = json.loads(file.read_text())
        if 'sources' not in prev:
            continue
        assert prev['ids'] == ids
        for t,source in enumerate(prev['sources']):
            if source:
                key = (prev['months'][t//3],t%3)
                row = [a[2][t] for a in prev['areas']]
                if PRIORITY[source] >= PRIORITY.get(store.get(key,[None])[0],0):
                    store[key] = source,row

    for i,ym in enumerate(obj['months']):
        for j in range(3):
            if store.get((ym,j),[None])[0] not in ('final','prelim'):
                store[ym,j] = 'seas',[a[6][4*i+j+1] for a in areas]

    sources, columns = [], []
    for t in range(39):
        ym, j = months[t//3], t%3
        source, values = store.get((ym,j),(None,[None]*len(ids)))
        file = CACHE/f'{ym}-{j}.json'
        if file.exists():
            obs = json.loads(file.read_text())
            if PRIORITY[obs['source']] >= PRIORITY.get(source,0):
                source = obs['source']
                values = [obs['values'].get(code) for code in ids]
        assert all(v is None or isinstance(v,int) and v>=0 for v in values)
        sources.append(source)
        columns.append(values)
    rows = [[a[0],a[1],list(v)] for a,v in zip(areas,zip(*columns,strict=True),strict=True)]
    content = json.dumps(dict(months=months,ids=ids,areas=rows,sources=sources),separators=(',',':'))
    tmp = CACHE/'calendar.tmp'
    tmp.write_text(content)
    tmp.replace(CACHE/'calendar.json')
    return content
