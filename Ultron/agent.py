"""Local intent classification. Only Core may mutate device state."""
import http.client
import json
import secrets
import shutil
import threading
import time
from pathlib import Path

MODEL = 'qwen3:4b-instruct'
INTENTS = {
    'status': '查询家庭状态、灯、窗户或能否离家',
    'disk': '查询运行管家的电脑磁盘可用空间',
    'lamp_off': '明确请求关闭书房灯',
    'lamp_on': '明确请求打开书房灯',
    'away': '明确要求执行离家模式',
    'home': '明确要求执行在家模式',
    'focus': '明确要求进入专注模式',
    'unknown': '其他、否定、不清楚、多个操作或不支持的请求',
}
ACTIONS = {'lamp_off':'关闭书房灯','lamp_on':'打开书房灯',
           'away':'进入离家模式并关闭书房灯','home':'进入在家模式并打开书房灯',
           'focus':'进入专注模式并打开书房灯'}
RULES = {'家里怎么样':'status','家庭状态':'status','可以出门了吗':'status','客厅窗关了吗':'status',
         '查看磁盘空间':'disk','磁盘空间':'disk','关掉书房灯':'lamp_off','关闭书房灯':'lamp_off',
         '打开书房灯':'lamp_on','离家模式':'away','在家模式':'home','专注模式':'focus'}
SCHEMA = {'type':'object','properties':{'intent':{'type':'string','enum':list(INTENTS)}},
          'required':['intent'],'additionalProperties':False}

class Ollama:
    def __init__(self, port=11434, timeout=45):
        self.port, self.timeout = port, timeout

    def request(self, path, payload=None):
        conn = http.client.HTTPConnection('127.0.0.1',self.port,timeout=self.timeout)
        try:
            conn.request('POST' if payload else 'GET',path,
                         json.dumps(payload).encode() if payload else None,
                         {'Content-Type':'application/json'})
            response = conn.getresponse()
            if response.status != 200:
                raise ValueError('Ollama HTTP '+str(response.status))
            return json.loads(response.read(1024*1024))
        finally:
            conn.close()

    def classify(self, text):
        prompt = '只对用户输入做单一意图分类。查询不执行动作。不符合时返回 unknown。返回 JSON {"intent":"..."}。'+json.dumps(INTENTS,ensure_ascii=False)
        result = self.request('/api/chat',{'model':MODEL,'stream':False,'format':SCHEMA,
             'messages':[{'role':'system','content':prompt},{'role':'user','content':text}],
             'options':{'temperature':0,'num_ctx':4096,'num_predict':64},'keep_alive':'5m'})
        raw = json.loads(result['message']['content'])
        if not isinstance(raw,dict) or set(raw)!={'intent'} or raw['intent'] not in INTENTS:
            raise ValueError('Unexpected intent')
        return raw['intent']

ERRORS = (OSError,http.client.HTTPException,ValueError,KeyError,TypeError,AttributeError,RecursionError)

def describe(state):
    mode = {'home':'在家','focus':'专注','away':'离家'}[state['mode']]
    return '模拟家庭 · '+mode+'模式，书房灯'+('亮着' if state['lamp'] else '已关')+'，客厅窗'+('未关，请确认。' if state['window'] else '已关。')

class Agent:
    def __init__(self,core,model=None):
        self.core = core
        self.model = model or Ollama()
        self.lock = threading.Lock()
        self.inference = threading.BoundedSemaphore(1)
        self.pending = {}

    def ask(self,body):
        if not isinstance(body,dict) or set(body)!={'text'} or not isinstance(body['text'],str):
            return 400,{'reply':'需要 text 字段。'}
        text = body['text'].strip()
        if not 0<len(text)<=300:
            return 400,{'reply':'请输入 1 到 300 个字符。'}
        start = time.monotonic()
        if not self.inference.acquire(False):
            return 429,{'reply':'本地模型忙，请稍后重试。'}
        try:
            intent = self.model.classify(text)
            source = MODEL
        except ERRORS:
            intent = RULES.get(text.rstrip('。？！!?'),'unknown')
            source = 'rules'
        finally:
            self.inference.release()
        state = self.core.run()[1]
        out = dict(source=source,intent=intent,revision=state['revision'],
                   latency_ms=round(1000*(time.monotonic()-start)),reply=describe(state))
        if intent=='disk':
            size = shutil.disk_usage(Path.home())
            out['reply'] = f'当前主机 · 用户目录所在磁盘可用 {size.free/2**30:.1f} GiB，总计 {size.total/2**30:.1f} GiB。'
        elif intent=='unknown':
            out['reply']='未执行。请试试“家庭状态”“打开书房灯”或“查看磁盘空间”。'
        elif intent in ACTIONS:
            if intent.startswith('lamp_') and state['lamp']==(intent=='lamp_on'):
                return 200,out
            token = secrets.token_urlsafe(20)
            now = time.monotonic()
            with self.lock:
                self.pending={k:v for k,v in self.pending.items() if v[0]>now}
                if len(self.pending)>=32:
                    return 429,{'reply':'待确认操作过多，请稍后再试。'}
                self.pending[token]=(now+60,state['revision'],'lamp' if intent.startswith('lamp_') else intent)
            out.update(ticket=token,expires_in=60,reply='模拟家庭 · 待确认：'+ACTIONS[intent]+'。尚未执行。')
        return 200,out

    def decide(self,body):
        if (not isinstance(body,dict) or set(body)!={'ticket','approve'}
                or type(body['approve']) is not bool or not isinstance(body['ticket'],str)):
            return 400,{'reply':'确认格式错误。'}
        with self.lock:
            request=self.pending.pop(body['ticket'],None)
        if not request or request[0]<=time.monotonic():
            return 410,{'reply':'请求不存在、已使用或过期。'}
        if not body['approve']:
            return 200,{'reply':'已取消。'}
        code,state=self.core.run(dict(revision=request[1],action=request[2]))
        return code,{'reply':('状态已变化，请重新发起。' if code==409 else '已执行。')+describe(state),
                     'revision':state['revision']}
