import argparse
import hashlib
import http.client
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
import threading
import time
import webbrowser
from datetime import datetime

from .policy import PROMPT,SCHEMA,cases,score
from .report import write_report

MODELS=['qwen3:4b-instruct','qwen3:8b']
OPTIONS=dict(num_ctx=4096,num_predict=384,temperature=0,seed=42)
ROOT=Path(__file__).resolve().parents[1]
ERRORS=(OSError,ValueError,KeyError,TypeError,http.client.HTTPException,RuntimeError,AttributeError)
def dump(obj):
    return json.dumps(obj,ensure_ascii=False,sort_keys=True)

def request_body(tag,case):
    return dict(model=tag,stream=True,think=False,format=SCHEMA,options=OPTIONS,keep_alive='5m',
        messages=[dict(role='system',content=PROMPT),*case['history'],dict(role='user',content=case['text'])])

class Client:
    def __init__(self,port=11434):
        self.port=port

    def api(self,path,body=None,timeout=15):
        conn=http.client.HTTPConnection('127.0.0.1',self.port,timeout=timeout)
        try:
            conn.request('GET' if body is None else 'POST','/api/'+path,
                         dump(body).encode() if body is not None else None,{'Content-Type':'application/json'})
            res=conn.getresponse()
            if res.status!=200:
                raise RuntimeError(f'Ollama {res.status}: '+res.read(500).decode(errors='replace'))
            return json.loads(res.read())
        finally:
            conn.close()

    def unload(self,tag):
        self.api('generate',dict(model=tag,keep_alive=0,stream=False),60)
        for _ in range(50):
            if not any(m.get('name')==tag for m in self.api('ps')['models']):
                return
            time.sleep(.2)
        raise RuntimeError('等待卸载超时 '+tag)

    def chat(self,tag,case):
        conn=http.client.HTTPConnection('127.0.0.1',self.port,timeout=120)
        data=dump(request_body(tag,case)).encode()
        try:
            start=time.perf_counter()
            conn.request('POST','/api/chat',data,{'Content-Type':'application/json'})
            res=conn.getresponse()
            if res.status!=200:
                raise RuntimeError(f'HTTP {res.status} '+res.read(500).decode(errors='replace'))
            chunks=[]
            first=None
            for line in res:
                if not line.strip():
                    continue
                packet=json.loads(line)
                if 'error' in packet:
                    raise RuntimeError(str(packet['error']))
                msg=packet.get('message',{})
                if msg.get('thinking'):
                    raise RuntimeError('模型仍在输出思考内容，请更新 Ollama')
                if msg.get('content'):
                    if first is None:
                        first=(time.perf_counter()-start)*1000
                    chunks.append(msg['content'])
                if packet.get('done') is True:
                    duration=packet.get('eval_duration') or 0
                    tokens=packet.get('eval_count') or 0
                    return dict(raw=''.join(chunks),ttft=first,latency=(time.perf_counter()-start)*1000,
                        tps=tokens*1e9/duration if duration and tokens else None,tokens=tokens,
                        eval_ns=duration,prompt_tokens=packet.get('prompt_eval_count'),
                        load_ns=packet.get('load_duration'),finish=packet.get('done_reason'))
            raise RuntimeError('流中断，缺少 done')
        finally:
            conn.close()

class Monitor:
    def __init__(self,client,model):
        self.client,self.model=client,model
        self.stop=threading.Event()
        self.peak={}
        self.worker=threading.Thread(target=self.watch,daemon=True)
    def sample(self):
        try:
            for m in self.client.api('ps',timeout=2)['models']:
                if m.get('name')==self.model and m.get('size'):
                    self.peak['allocated']=max(self.peak.get('allocated',0),m['size'])
        except ERRORS:
            pass
        try:
            rows=subprocess.check_output(['ps','-axo','rss=,comm='],text=True,timeout=2,stderr=subprocess.DEVNULL).splitlines()
            rss=sum(int(r.split()[0])*1024 for r in rows if len(r.split())>=2 and
                    Path(r.strip().split(None,1)[1]).name.lower() in ('ollama','ollama_llama_server','ollama runner'))
            if rss:
                self.peak['rss']=max(self.peak.get('rss',0),rss)
        except ERRORS+(subprocess.SubprocessError,):
            pass
    def watch(self):
        while not self.stop.is_set():
            self.sample()
            self.stop.wait(.5)

def hardware():
    hw=dict(system=platform.system(),release=platform.release(),arch=platform.machine(),python=platform.python_version())
    if hw['system']=='Darwin':
        for key in ('machdep.cpu.brand_string','hw.memsize'):
            try:
                hw[key]=subprocess.check_output(['sysctl','-n',key],text=True).strip()
            except (OSError,subprocess.SubprocessError):
                pass
    return hw

def save(path,obj):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(dump(obj)+'\n','utf8')
    tmp.replace(path)

def benchmark(client,out,data,resume=False,order=None):
    out.mkdir(parents=True,exist_ok=True)
    info=out/'run.json'
    tags={m['name']:m for m in client.api('tags')['models']}
    order=order or MODELS
    missing=[t for t in order if t not in tags]
    if missing:
        raise RuntimeError('缺少模型，请执行：\n'+'\n'.join('ollama pull '+t for t in missing))
    version=client.api('version')['version']
    fingerprint=hashlib.sha256(dump([data,PROMPT,SCHEMA,OPTIONS,order,version,[tags[t]['digest'] for t in order],hardware()]).encode()).hexdigest()
    if resume:
        meta=json.loads(info.read_text('utf8'))
        if fingerprint!=meta['fingerprint']:
            raise RuntimeError('模型、顺序、用例、运行环境或设置发生变化，请新建一轮')
    else:
        if info.exists():
            raise RuntimeError('目录已存在，请显式使用 --resume')
        meta=dict(fingerprint=fingerprint,hardware=hardware(),version=version,order=order,models={t:tags[t] for t in order},
                  options=OPTIONS,started=datetime.now().isoformat(timespec='seconds'),warmups=[],peaks={})
        save(info,meta)
        save(out/'suite.json',dict(cases=data,prompt=PROMPT,schema=SCHEMA))
    rows={}
    cache=out/'records'
    cache.mkdir(exist_ok=True)
    for path in cache.glob('*.json'):
        entry=json.loads(path.read_text('utf8'))
        rows[(entry['model'],entry['id'])]=entry
    try:
        for tag in order:
            todo=[c for c in data if rows.get((tag,c['id']),{}).get('error',True)]
            if not todo:
                continue
            running=[m['name'] for m in client.api('ps')['models']]
            for other in running:
                if other in order:
                    client.unload(other)
                else:
                    print('注意：有其他模型驻留，内存读数可能偏高：',other)
            monitor=Monitor(client,tag)
            monitor.worker.start()
            try:
                print(f'\n{tag} · 预热并检查推理接口',flush=True)
                warm=client.chat(tag,dict(text='查看音箱状态',history=[]))
                meta['warmups'].append(dict(model=tag,**warm))
                save(info,meta)
                bad=0
                for case in todo:
                    key=tag,case['id']
                    try:
                        result=client.chat(tag,case)
                        row=dict(model=tag,id=case['id'],error='',**result,**score(result['raw'],case['expected']))
                        bad=0
                    except ERRORS as exc:
                        row=dict(model=tag,id=case['id'],error=type(exc).__name__+' '+str(exc)[:500])
                        bad+=1
                    rows[key]=row
                    save(cache/(str(MODELS.index(tag))+'-'+case['id']+'.json'),row)
                    print(tag,case['id'],case['category'],row['error'] or ('✓' if row['exact'] else '×'),flush=True)
                    if bad>=3:
                        raise RuntimeError('连续 3 次服务异常，请检查 Ollama 后续跑')
            finally:
                monitor.stop.set()
                monitor.worker.join()
                monitor.sample()
                peak=meta['peaks'].setdefault(tag,{})
                for name,n in monitor.peak.items():
                    peak[name]=max(peak.get(name,0),n)
                save(info,meta)
                client.unload(tag)
    finally:
        write_report(out,meta,data,rows)
    return len(rows)==2*len(data) and not any(x['error'] for x in rows.values())

def main():
    p=argparse.ArgumentParser(description='Ultron 模型评测')
    p.add_argument('--smoke',action='store_true',help='每类第一题')
    p.add_argument('--reverse',action='store_true',help='先跑 8B')
    p.add_argument('--resume',type=Path)
    p.add_argument('--report',type=Path,help='基于已有记录离线重建报告')
    p.add_argument('--open',action='store_true')
    args=p.parse_args()
    out=args.report or args.resume or ROOT/'results'/datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    print('结果目录',out,flush=True)
    try:
        data=cases()
        if args.report:
            meta=json.loads((out/'run.json').read_text('utf8'))
            data=json.loads((out/'suite.json').read_text('utf8'))['cases']
            rows=[json.loads(path.read_text('utf8')) for path in (out/'records').glob('*.json')]
            write_report(out,meta,data,{(r['model'],r['id']):r for r in rows})
            successful=True
        else:
            order=MODELS[::-1] if args.reverse else MODELS
            smoke=args.smoke
            if args.resume:
                order=json.loads((out/'run.json').read_text('utf8'))['order']
                smoke=len(json.loads((out/'suite.json').read_text('utf8'))['cases'])==7
            if smoke:
                data=[c for i,c in enumerate(data) if not i or c['category']!=data[i-1]['category']]
            successful=benchmark(Client(),out,data,bool(args.resume),order)
    except (KeyboardInterrupt,)+ERRORS as exc:
        print('评测未完成。请确认 Ollama 已启动且模型已安装。',type(exc).__name__,exc)
        successful=False
    if (out/'report.html').exists():
        print('报告',out/'report.html')
        if args.open:
            webbrowser.open((out/'report.html').resolve().as_uri())
    if not successful and (out/'run.json').exists():
        import shlex
        print('续跑命令：python3 -m benchmark.runner --open --resume '+shlex.quote(str(out.resolve())))
    return 0 if successful else 1

if __name__=='__main__':
    sys.exit(main())
