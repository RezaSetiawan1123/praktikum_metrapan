"""Regression tests for planting calendar boundaries, source order and missing data."""
import datetime as dt
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from . import calendar_data as cal
from . import chirps


class CalendarTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        for module in (cal, chirps):
            patcher = patch.object(module, 'CACHE', self.root)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.seed = self.root/'seed.json'
        self.obj = dict(months=['2027-01'],areas=[
            [str(i),'Prov',str(i),0,0,'',[1500,400,500,600]] for i in range(514)])

    def build(self, date='2026-12-22'):
        return json.loads(cal.calendar_data(self.obj,self.seed,dt.date.fromisoformat(date)))

    def test_priority(self):
        self.assertEqual(self.build()['areas'][0][2][9:12],[400,500,600])
        path = self.root/'2027-01-0.json'
        for source,n,expected in [('prelim',300,300),('final',200,200),('prelim',600,200)]:
            path.write_text(json.dumps(dict(source=source,values={'0':n})))
            data = self.build('2027-02-01')
            self.assertEqual(data['areas'][0][2][9],expected)
            self.assertIsNone(data['areas'][1][2][9])

    def test_rollover(self):
        self.obj['months']=['2027-10']
        d = self.build('2027-09-30')
        self.assertEqual(d['months'][0],'2026-10')
        self.assertEqual(d['areas'][0][2][36:],[400,500,600])
        self.obj['months']=['2027-11']
        d = self.build('2027-10-10')
        self.assertEqual(d['months'][0],'2027-10')
        self.assertEqual(d['areas'][0][2][:6],[400,500,600]*2)
        self.assertIsNone(d['areas'][0][2][6])

    @patch.object(chirps,'requests')
    def test_one_pentad_is_not_a_dasarian(self,requests):
        requests.get.return_value.text='chirps-v3.0.2026.12.3.tif.gz'
        chirps.update(dt.date(2026,12,22))
        self.assertFalse((self.root/'2026-12-1.json').exists())
        self.assertEqual(requests.get.call_count,2)
