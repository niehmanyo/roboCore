import http.client
import json
from pathlib import Path
import sys
import tempfile
import threading
import time
import unittest
from unittest.mock import Mock

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from core import build
from host_status import parse_top, HostStatus


class Mobile(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.server = build('127.0.0.1', 0, Path(folder.name)/'test.sqlite')
        self.server.agent.model.classify = Mock(return_value='lamp_off')
        self.server.host_status.snapshot = Mock(return_value={'online':False})
        self.addCleanup(self.server.server_close)
        threading.Thread(target=self.server.serve_forever,args=(.02,),daemon=True).start()
        self.addCleanup(self.server.shutdown)

    def call(self, path, key='', data=None):
        c = http.client.HTTPConnection(*self.server.server_address, timeout=3)
        c.request('GET' if data is None else 'POST','/api/'+path,
                  None if data is None else json.dumps(data),{'Authorization':'Bearer '+key})
        r = c.getresponse()
        result = r.status,json.loads(r.read())
        c.close()
        return result

    def test_mobile_permissions(self):
        code = self.server.pairing.code
        self.assertEqual(self.call('host',code)[0],401)
        self.assertEqual(self.call('pair',data={'code':'bad'})[0],401)
        key = self.call('pair',data={'code':code})[1]['key']
        self.assertEqual(self.call('pair',data={'code':code})[0],401)
        self.assertEqual(self.call('host',key),(200,{'online':False}))
        self.assertEqual(self.call('action',key,{'action':'lamp','revision':0})[0],403)
        proposal = self.call('ask',key,{'text':'关闭书房灯'})[1]
        self.assertTrue(self.call('state',key)[1]['lamp'])
        body = {'ticket':proposal['ticket'],'approve':True}
        self.assertEqual(self.call('confirm',key,body)[0],200)
        self.assertEqual(self.call('confirm',key,body)[0],410)
        self.assertFalse(self.call('state',key)[1]['lamp'])
        self.assertEqual(self.call('logout',key,{})[0],200)
        self.assertEqual(self.call('state',key)[0],401)

    def test_expired(self):
        self.server.pairing.deadline = time.monotonic()-1
        self.assertEqual(self.call('pair',data={'code':self.server.pairing.code})[0],401)

    def test_mac_sample(self):
        self.assertEqual(parse_top('CPU usage: 90% idle\nCPU usage: 82.5% idle\nPhysMem: 8192M used'),(17.5,8))
        self.assertEqual(parse_top(''),(None,None))

    def test_offline_cache(self):
        s=HostStatus()
        s.client.request=Mock(side_effect=TimeoutError)
        self.assertFalse(s.snapshot()['online'])
        self.assertIsNone(s.snapshot()['loaded'])
        s.client.request.assert_called_once_with('/api/tags')
