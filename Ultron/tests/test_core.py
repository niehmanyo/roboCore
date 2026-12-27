import sys, unittest, tempfile, threading, json, http.client
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from core import Core, build

class Test(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path=Path(temp.name)/'test.db'
        self.core=Core(self.path)

    def test_persistence(self):
        _,s=self.core.run(dict(action='away',revision=0))
        self.assertFalse(s['lamp'])
        self.assertIn('未关',s['events'][0][1])
        self.assertEqual(Core(self.path).run()[1],s)

    def test_conflict(self):
        self.core.run(dict(action='away',revision=0))
        code,s=self.core.run(dict(action='home',revision=0))
        self.assertEqual((code,s['mode'],len(s['events'])),(409,'away',2))

    def test_limit(self):
        for n in range(25):
            _,s=self.core.run(dict(action='window',revision=n))
        self.assertEqual(len(s['events']),20)
        self.assertFalse(s['window'])

    def test_invalid(self):
        for data in [[],{},dict(action='exec',revision=0),dict(action='home',revision=False)]:
            self.assertEqual(self.core.run(data)[0],400)
        self.assertEqual(self.core.run()[1]['revision'],0)

    def test_http(self):
        server=build('127.0.0.1',0,self.path)
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        self.addCleanup(server.shutdown)
        for key,status in [('wrong',401),(server.key,200)]:
            conn=http.client.HTTPConnection(*server.server_address)
            conn.request('POST','/api/action',json.dumps(dict(action='focus',revision=0)),{'Authorization':'Bearer '+key})
            res=conn.getresponse()
            self.assertEqual(res.status,status)
            res.read()
            conn.close()
