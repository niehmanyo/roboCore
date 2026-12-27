"""Local launcher and acceptance check for Ultron Core."""
import argparse
import platform
import tempfile
from pathlib import Path
from agent import MODEL, ERRORS, Agent, Ollama
from core import Core, ROOT

def doctor():
    print(platform.system(),platform.machine(),'·',platform.python_version())
    print('数据目录',ROOT)
    model=Ollama(timeout=3)
    try:
        tags=model.request('/api/tags')
        if not any(m.get('name')==MODEL for m in tags['models']):
            print('缺少模型，请运行 ollama pull '+MODEL)
            return 1
    except ERRORS:
        print('未连接本地 Ollama，请启动 Ollama 应用或运行 ollama serve。')
        return 1
    with tempfile.TemporaryDirectory() as d:
        agent=Agent(Core(Path(d)/'acceptance.db'))
        for q,want in [('客厅的窗户现在是什么状态？','status'),('麻烦把书房的灯关一下','lamp_off')]:
            _,out=agent.ask({'text':q})
            print(q,out['source'],out['intent'],out['latency_ms'],'ms')
            if out['source']!=MODEL or out['intent']!=want:
                print('真实模型验收未通过，请检查模型、超时和响应。')
                return 2
        code,result=agent.decide({'ticket':out['ticket'],'approve':True})
        if code!=200 or agent.core.run()[1]['lamp']:
            return 3
        print('模型识别和模拟设备执行通过，仅使用临时数据库。')
    return 0

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--doctor',action='store_true')
    args=p.parse_args()
    if args.doctor:
        return doctor()
    agent=Agent(Core(ROOT/'ultron.sqlite'))
    print('Ultron Core · 设备模拟，磁盘查询读取本机。输入 /quit 退出。')
    print('试试：家庭状态 / 关闭书房灯 / 查看磁盘空间')
    while True:
        q=input('你 > ').strip()
        if q=='/quit':
            return 0
        if not q:
            continue
        _,result=agent.ask({'text':q})
        if 'source' in result:
            print('[%s · %d ms]'%(result['source'],result['latency_ms']))
        print(result['reply'])
        if 'ticket' in result:
            yes=input('确认执行？[y/N] ').strip().lower()=='y'
            print(agent.decide(dict(ticket=result['ticket'],approve=yes))[1]['reply'])

if __name__=='__main__':
    try:
        raise SystemExit(main())
    except (EOFError,KeyboardInterrupt):
        print()
