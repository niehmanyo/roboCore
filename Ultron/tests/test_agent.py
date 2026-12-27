import http.client
import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from core import build
from agent import Ollama,MODEL

class Fixture(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def do_POST(self):
        self.server.last=(self.path,json.loads(self.rfile.read(int(self.headers['Content-Length']))))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(json.dumps({'message':{'content':self.server.output}}).encode())

class Integration(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.model=ThreadingHTTPServer(('127.0.0.1',0),Fixture)
        self.model.output='{"intent":"lamp_off"}'
        self.api=build('127.0.0.1',0,Path(temp.name)/'test.db')
        self.api.agent.model=Ollama(port=self.model.server_port)
        for server in [self.model,self.api]:
            self.addCleanup(server.server_close)
            threading.Thread(target=server.serve_forever,args=(.02,),daemon=True).start()
            self.addCleanup(server.shutdown)
    def post(self, route, data, auth=True):
        conn=http.client.HTTPConnection(*self.api.server_address,timeout=3)
        conn.request('POST','/api/'+route,json.dumps(data),
                     {'Authorization':'Bearer '+self.api.key} if auth else {})
        res=conn.getresponse()
        out=res.status,json.loads(res.read())
        conn.close()
        return out
    def ticket(self):
        code,data=self.post('ask',{'text':'帮我把书房的灯熄掉'})
        self.assertEqual((code,data['source']),(200,MODEL))
        return {'ticket':data['ticket'],'approve':True}
    def state(self):
        return self.api.core.run()[1]
    def test_endpoint(self):
        action=self.ticket()
        path,data=self.model.last
        self.assertEqual((path,data['model'],data['stream']),('/api/chat',MODEL,False))
        self.assertEqual(data['options']['num_ctx'],4096)
        self.assertTrue(self.state()['lamp'])
        self.assertEqual(self.post('confirm',action)[0],200)
        self.assertFalse(self.state()['lamp'])
        self.assertEqual(self.post('confirm',action)[0],410)
        self.assertEqual(self.state()['revision'],1)
    def test_cancel(self):
        action=self.ticket()
        self.post('confirm',dict(action,approve=False))
        self.assertEqual(self.post('confirm',action)[0],410)
        self.assertEqual(self.state()['revision'],0)
    def test_stale(self):
        action=self.ticket()
        self.post('action',{'action':'window','revision':0})
        self.assertEqual(self.post('confirm',action)[0],409)
        self.assertTrue(self.state()['lamp'])
    def test_auth(self):
        for endpoint in ['ask','confirm']:
            self.assertEqual(self.post(endpoint,{},False)[0],401)
    def test_expiry(self):
        action=self.ticket()
        with patch('agent.time.monotonic',return_value=10**14):
            self.assertEqual(self.api.agent.decide(action)[0],410)
        self.assertTrue(self.state()['lamp'])
    def test_bad_output(self):
        for bad in ['not json','{"intent":"shell"}','{"intent":"lamp_on","cmd":"foo"}']:
            self.model.output=bad
            _,data=self.post('ask',{'text':'执行未知命令'})
            self.assertEqual((data['source'],data['intent']),('rules','unknown'))
            self.assertNotIn('ticket',data)
    def test_timeout(self):
        with patch.object(self.api.agent.model,'classify',side_effect=TimeoutError):
            _,data=self.post('ask',{'text':'查看磁盘空间'})
            self.assertEqual(data['source'],'rules')
            self.assertIn('GiB',data['reply'])
    def test_reject_extra_fields(self):
        action=self.ticket()
        self.assertEqual(self.post('confirm',dict(action,approve='false'))[0],400)
        self.assertEqual(self.post('confirm',dict(action,action='away'))[0],400)
        self.assertTrue(self.state()['lamp'])
    def test_noop(self):
        self.model.output='{"intent":"lamp_on"}'
        self.assertNotIn('ticket',self.post('ask',{'text':'开灯'})[1])
    def test_busy(self):
        with self.api.agent.inference:
            self.assertEqual(self.post('ask',{'text':'家庭状态'})[0],429)
