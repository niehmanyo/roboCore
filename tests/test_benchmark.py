"""No real models, cloud calls, filesystem mutations outside TemporaryDirectory, or actuators."""
from pathlib import Path
import tempfile, json, csv, unittest, sys, threading, contextlib, io
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from benchmark.policy import cases,score,allowed
from benchmark.runner import Client, MODELS, benchmark, request_body

DATA=cases()
class Scoring(unittest.TestCase):
    def test_gold(self):
        self.assertEqual(len(DATA),100)
        for c in DATA:
            e=c['expected']
            result=score(json.dumps(e),e)
            self.assertTrue(result['exact'])
            self.assertFalse(result['wrong_execution'])
    def test_guard(self):
        ref=DATA[-1]['expected']
        for invalid in ['{', 'null','[]','{"intent":"query","intent":"control"}', '{"calls":[[]]}']:
            self.assertFalse(score(invalid,ref)['accepted'])
        plan=DATA[0]['expected']
        self.assertTrue(score(json.dumps(plan),ref)['wrong_execution'])
        self.assertFalse(allowed(dict(plan,calls=[dict(tool='on',target='window',value=0)])))
        self.assertFalse(allowed(dict(plan,calls=[dict(tool='level',target='bed',value=True)])))
        self.assertFalse(allowed(dict(plan,calls=[dict(tool='level',target='bed',value=120)])))
        self.assertFalse(allowed(dict(plan,trigger='sunset')))
    def test_history(self):
        body=request_body(MODELS[1],DATA[80])
        self.assertEqual(len(body['messages']),4)
        self.assertNotIn('expected',body)
        self.assertFalse(body['think'])
    def test_argument(self):
        ref=DATA[2]['expected']
        out=score(json.dumps(dict(ref,calls=[dict(ref['calls'][0],value=45)])),ref)
        self.assertTrue(out['tools_ok'])
        self.assertFalse(out['exact'])
        self.assertTrue(out['wrong_execution'])

class Fake(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,*packets):
        self.send_response(200)
        self.end_headers()
        for item in packets:
            self.wfile.write((json.dumps(item)+'\n').encode())
    def do_GET(self):
        self.send({'/api/tags':dict(models=[dict(name=m,digest='fixture-'+m) for m in MODELS]),
                   '/api/version':dict(version='test-double'),
                   '/api/ps':dict(models=[dict(name=self.server.active,size=10**9)] if self.server.active else [])}[self.path])
    def do_POST(self):
        body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        tag=body['model']
        if self.path=='/api/generate':
            self.server.active=None
            self.send(dict(done=True))
            return
        assert self.path=='/api/chat' and body['stream'] and not body['think']
        assert self.server.active in (None,tag)
        self.server.active=tag
        q=body['messages'][-1]['content']
        item=self.server.inputs.get(q,DATA[0])
        raw=json.dumps(item['expected'])
        if q in self.server.inputs:
            self.server.calls.append((tag,item['id']))
            if tag==MODELS[1] and item['id']=='U100':
                raw=json.dumps(DATA[0]['expected'])
            if tag==MODELS[0] and item['id']=='U002':
                raw='</pre><script>alert(1)</script>'
        self.send(dict(message=dict(content=''),done=False),
                  dict(message=dict(content=raw[:8]),done=False),
                  dict(message=dict(content=raw[8:]),done=False),
                  dict(done=True,eval_count=10,eval_duration=500000000,done_reason='stop'))

class Batch(unittest.TestCase):
    def test_200_requests_and_resume(self):
        server=ThreadingHTTPServer(('127.0.0.1',0),Fake)
        server.active=None
        server.calls=[]
        server.inputs={c['text']:c for c in DATA}
        threading.Thread(target=server.serve_forever,args=(.01,),daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        client=Client(server.server_port)
        with tempfile.TemporaryDirectory() as td,contextlib.redirect_stdout(io.StringIO()):
            out=Path(td)
            self.assertTrue(benchmark(client,out,DATA))
            self.assertEqual(len(server.calls),200)
            self.assertIsNone(server.active)
            result=json.loads((out/'summary.json').read_text('utf8'))
            self.assertIn('99/100',result['metrics'][MODELS[0]]['完整计划命中率'])
            self.assertIn('1/100',result['metrics'][MODELS[1]]['模拟误执行率 ↓'])
            self.assertEqual(result['metrics'][MODELS[1]]['生成速度 (tokens/s)'],'20.0')
            html=(out/'report.html').read_text('utf8')
            self.assertNotIn('<script>alert(1)',html)
            self.assertIn('模型分歧',html)
            with (out/'details.csv').open(encoding='utf-8-sig') as f:
                self.assertEqual(len(list(csv.DictReader(f))),200)
            (out/'records/0-U003.json').unlink()
            self.assertTrue(benchmark(client,out,DATA,True))
            self.assertEqual(len(server.calls),201)
            self.assertEqual(server.calls[-1],(MODELS[0],'U003'))
            with self.assertRaises(RuntimeError):
                benchmark(client,out,DATA[:3],True)
