"""Ultron Core v0.4. Single household, simulated devices only."""
import argparse, json, secrets, sqlite3, threading, webbrowser
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from agent import Agent

ROOT = Path(__file__).resolve().parent
MODES = {'home':'在家', 'focus':'专注', 'away':'离家'}
INITIAL = dict(mode='home', lamp=True, window=True, revision=0)

class Core:
    def __init__(self, path):
        self.path = path
        with sqlite3.connect(path) as db:
            db.execute('CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, ts TEXT, note TEXT, state TEXT)')
            if not db.execute('SELECT 1 FROM events LIMIT 1').fetchone():
                self.record(db, INITIAL, '已连接 2 台模拟设备')

    def record(self, db, state, note):
        db.execute('INSERT INTO events(ts,note,state) VALUES(?,?,?)',
                   (datetime.now(timezone.utc).isoformat(), note, json.dumps(state)))

    def run(self, body=None):
        with sqlite3.connect(self.path) as db:
            db.execute('BEGIN IMMEDIATE' if body is not None else 'BEGIN')
            state = json.loads(db.execute('SELECT state FROM events ORDER BY id DESC LIMIT 1').fetchone()[0])
            code = 200
            if body is not None:
                if not isinstance(body, dict) or type(body.get('revision')) is not int or set(body) != {'revision','action'}:
                    return 400, {}
                action = body['action']
                if not isinstance(action,str) or action not in (*MODES, 'window','lamp'):
                    return 400, {}
                if body['revision'] != state['revision']:
                    code = 409
                else:
                    if action in MODES:
                        state['mode'] = action
                        state['lamp'] = action != 'away'
                        note = MODES[action] + '模式 · 书房灯已' + ('打开' if state['lamp'] else '关闭')
                    else:
                        state[action] = not state[action]
                        note = ('客厅窗' if action=='window' else '书房灯')+'已'+('打开' if state[action] else '关闭')
                    if state['mode']=='away' and state['window']:
                        note += ' · 客厅窗未关'
                    state['revision'] += 1
                    self.record(db, state, note)
            state['events'] = db.execute('SELECT ts,note FROM events ORDER BY id DESC LIMIT 20').fetchall()
            return code, state

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def send(self, status, data):
        html = isinstance(data, bytes)
        payload = data if html else json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', ('text/html' if html else 'application/json')+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def route(self):
        if self.path=='/' and self.command=='GET':
            return self.send(200, (ROOT/'index.html').read_bytes())
        auth = self.headers.get('Authorization','').encode()
        if not secrets.compare_digest(auth, ('Bearer '+self.server.key).encode()):
            return self.send(401,{})
        if self.path=='/api/state' and self.command=='GET':
            return self.send(*self.server.core.run())
        routes={'/api/action':self.server.core.run, '/api/ask':self.server.agent.ask,
                '/api/confirm':self.server.agent.decide}
        if self.path in routes and self.command=='POST':
            try:
                n = int(self.headers.get('Content-Length','0'))
                if not 0 < n <= 4096:
                    raise ValueError()
                body=json.loads(self.rfile.read(n))
                if not isinstance(body,dict):
                    raise ValueError()
            except (ValueError,RecursionError):
                return self.send(400,{})
            return self.send(*routes[self.path](body))
        self.send(404,{})

    do_GET = do_POST = route

def build(host,port,path):
    server=ThreadingHTTPServer((host,port),Handler)
    server.key=secrets.token_urlsafe(24)
    server.core=Core(path)
    server.agent=Agent(server.core)
    return server

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--lan',action='store_true')
    p.add_argument('--port',type=int,default=8765)
    p.add_argument('--open',action='store_true')
    args=p.parse_args()
    server=build('0.0.0.0' if args.lan else '127.0.0.1',args.port,ROOT/'ultron.sqlite')
    url=f'http://127.0.0.1:{server.server_port}/#{server.key}'
    print('Mac',url,flush=True)
    if args.lan:
        import socket
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as sock:
            try:
                sock.connect(('192.0.2.1',80))
                ip=sock.getsockname()[0]
            except OSError:
                ip='<Mac局域网IP>'
        print('手机（仅限可信局域网，HTTP 明文）', url.replace('127.0.0.1',ip),flush=True)
    print('配对码',server.key,flush=True)
    if args.open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
