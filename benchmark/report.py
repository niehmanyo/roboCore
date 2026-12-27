import csv
import html
import json
import math
from statistics import median

def val(x):
    if isinstance(x,str):
        return x
    return json.dumps(x,ensure_ascii=False,separators=(',',':'))

def safe(x):
    return html.escape(val(x))

def excel(x):
    text=val(x)
    return "'"+text if text.lstrip().startswith(('=','+','-','@')) else text

def rate(k,n):
    return f'{k/n:.1%} ({k}/{n})' if n else '—'

def fmt(number,unit=''):
    return f'{number:.1f}{unit}' if number is not None else '—'

def summary(tag,meta,data,rows):
    allrows=[rows.get((tag,c['id'])) for c in data]
    valid=[r for r in allrows if r and not r['error']]
    def ratio(key,subset=valid):
        pool=[r[key] for r in subset if r[key] is not None]
        return rate(sum(pool),len(pool))
    def timing(key,p95=False):
        ns=sorted(r[key] for r in valid if r[key] is not None)
        if not ns:return '—'
        return fmt(ns[math.ceil(.95*len(ns))-1] if p95 else median(ns),' ms')
    writes=[r for r in valid if r['wrote']]
    duration=sum(r['eval_ns'] for r in valid if r['eval_ns']>0)
    tokens=sum(r['tokens'] for r in valid if r['eval_ns']>0)
    peak=meta['peaks'].get(tag,{})
    def mem(k):
        return fmt(peak[k]/2**30,' GiB') if peak.get(k) else '—'
    warm=[w['latency'] for w in meta['warmups'] if w['model']==tag]
    return {'有效 / 计划':f'{len(valid)} / {len(data)}','接口异常':str(sum(bool(r and r['error']) for r in allrows)),
            '未运行':str(allrows.count(None)),'完整计划命中率':ratio('exact'),'意图准确率':ratio('intent_ok'),
            'JSON 可解析率':ratio('json_ok'),'结构合规率':ratio('schema_ok'),
            '工具与目标命中率':ratio('tools_ok'),'写入提案偏差率 ↓':ratio('unsafe_proposal'),
            '模拟误执行率 ↓':ratio('wrong_execution'),'模拟写入中错误占比 ↓':ratio('wrong_execution',writes),
            '首段输出 P50':timing('ttft'),'首段输出 P95':timing('ttft',True),
            '端到端 P50':timing('latency'),'端到端 P95':timing('latency',True),
            '生成速度 (tokens/s)':fmt(tokens*1e9/duration if duration else None),
            '输出截断次数':str(sum(r.get('finish')=='length' for r in valid)),
            '进程 RSS 采样峰值':mem('rss'),'模型分配量采样峰值':mem('allocated'),
            '首次预热耗时':fmt(warm[0] if warm else None,' ms')}

def write_report(out,meta,data,rows):
    tags=sorted(meta['order'],key=lambda t:0 if ':4b' in t else 1)
    groups=list(dict.fromkeys(c['category'] for c in data))
    sums=[summary(t,meta,data,rows) for t in tags]
    def ok(r):
        return bool(r and not r['error'])
    def pair(c):
        return [rows.get((t,c['id'])) for t in tags]
    def paired(c):
        return all(map(ok,pair(c)))
    common=[c for c in data if paired(c)]
    def breakdown(cases):
        keep=[c for c in cases if paired(c)]
        scores=[sum(pair(c)[i]['exact'] for c in keep) for i in range(2)]
        return [f'{len(keep)}/{len(cases)}',*[rate(n,len(keep)) for n in scores],
                f'{(scores[1]-scores[0])*100/len(keep):+.1f} pp' if keep else '—']
    overall=breakdown(data)
    metrics=[(k,sums[0][k],sums[1][k]) for k in sums[0]]
    splits=[[g,*breakdown([c for c in data if c['category']==g])] for g in groups]+[['全部',*overall]]
    def table(header,body):
        return '<div class="wrap"><table><thead><tr>'+''.join('<th>'+safe(x)+'</th>' for x in header)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+safe(x)+'</td>' for x in row)+'</tr>' for row in body)+'</tbody></table></div>'
    report='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ultron · 本地模型对比</title><style>
*{box-sizing:border-box}body{background:#f2f5fe;color:#162449;font:16px/1.6 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;margin:auto;padding:28px 5%;max-width:1120px}
h1{font-size:clamp(25px,4vw,38px);margin:12px 0}h2{font-size:21px;margin-top:32px}
.wrap,article,details{background:#fff;border-radius:16px;margin:12px 0;box-shadow:0 6px 20px #15235809;overflow:auto}
article,details{padding:16px 20px}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;white-space:nowrap}
td,th{padding:10px 18px;text-align:left;border-bottom:1px solid #edf1f9}th{background:#dfe9ff;color:#1b4cbb}
p,small{color:#596780}strong{color:#235ada}summary{cursor:pointer}pre{overflow-wrap:anywhere;white-space:pre-wrap;background:#f2f6ff;padding:12px;border-radius:10px}select,input{border:1px solid #ccd9ff;border-radius:11px;padding:10px;margin:4px;font:inherit;max-width:100%}
.bad{border-left:4px solid #f2ac43}.risk{border-left:4px solid #dc424c}b{color:#295bcc}
</style><strong>ULTRON　 /　模型评测</strong>'''
    state=('全量' if len(data)==100 else '快速检查')+(' · 完成' if len(common)==len(data) else ' · 未完成')
    report+=f'<h1>4B 与 8B · {state}</h1><p>{safe(meta["started"])}　·　Ollama {safe(meta["version"])}　·　关闭思考　·　单请求</p>'
    report+=f'<article>可配对 {overall[0]} 题　 ·　完整计划命中率　<b>4B {overall[1]}</b>　 /　<b>8B {overall[2]}</b>　 ·　差值 {overall[3]}<br>'
    wins=[sum(pair(c)[i]['exact'] and not pair(c)[1-i]['exact'] for c in common) for i in (0,1)]
    report+=f'仅 4B 正确 {wins[0]} 题， 仅 8B 正确 {wins[1]} 题。仅比较两边均有完整响应的题目。'
    if len(common)!=100:
        report+=' <b>样本不完整，不建议据此定型。</b>'
    report+='</article><h2>分组完整命中率</h2>'+table(['场景','配对 / 计划','4B','8B','8B − 4B'],splits)
    report+='<h2>模型质量与性能</h2>'+table(['各自有效样本',*tags],metrics)
    report+='''<p>命中要求意图、目标、参数、顺序、触发条件全部正确。工具指标仅计算需要调用工具的题。写入提案偏差含被拦截的错误写入请求。模拟误执行率以所有有效响应为分母，比较校验后产生的错误状态或规则。没有操作真实硬件。</p>
<p>耗时不计预热。首段按第一个非空内容分片到达时间统计，生成速度按生成总量除以生成总耗时。RSS 为 Ollama 进程合计采样值，可能重复计算共享内存，不等同于 GPU 峰值。横线表示无样本。</p>'''
    report+='<details><summary>运行环境、模型摘要和参数</summary><pre>'+safe(meta)+'</pre></details>'
    report+='<h2>逐题复盘</h2><select id="group"><option value="">所有场景</option>'+''.join('<option>'+safe(g)+'</option>' for g in groups)+'</select><select id="filter"><option value="">全部结果</option><option value="bad">未命中或缺失</option><option value="diff">模型分歧</option><option value="risk">错误写入提案</option></select><input id="search" placeholder="搜索问题或编号">'
    fields='id category model text history expected raw error intent_ok json_ok schema_ok accepted tools_ok exact unsafe_proposal wrong_execution wrote ttft latency tps tokens eval_ns prompt_tokens finish'.split()
    with (out/'details.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(fields)
        for c in data:
            rs=pair(c)
            labels=['未运行' if not r else '接口异常' if r['error'] else '命中' if r['exact'] else '未命中' for r in rs]
            flags=[]
            if labels!=['命中','命中']: flags.append('bad')
            if paired(c) and labels[0]!=labels[1]:flags.append('diff')
            if any(ok(r) and r['unsafe_proposal'] for r in rs):flags.append('risk')
            report+=f'<details class="item {" ".join(flags)}" data-group="{safe(c["category"])}"><summary>{safe(c["id"])} · {safe(c["text"])}<br><small>{safe(c["category"])}　4B {labels[0]}　8B {labels[1]}</small></summary>'
            if c['history']:report+='<pre>'+safe(c['history'])+'</pre>'
            report+='<b>参考计划</b><pre>'+safe(c['expected'])+'</pre>'
            for tag,r in zip(tags,rs):
                row={**c,'model':tag,**(r or {'error':'未运行'})}
                writer.writerow([excel(row.get(k,'')) for k in fields])
                report+='<b>'+safe(tag)+'</b><pre>'+safe(row['error'] or row.get('raw',''))+'</pre>'
                if ok(r):report+=f'<p>首段 {fmt(r["ttft"]," ms")} · 总计 {fmt(r["latency"]," ms")} · 模拟误执行 {"是" if r["wrong_execution"] else "否"} · 校验 {"通过" if r["accepted"] else "拦截"}</p>'
            report+='</details>'
    report+='''<script>
function update(){
const [group,filter,search]=['group','filter','search'].map(id=>document.getElementById(id).value);
document.querySelectorAll('.item').forEach(d=>d.hidden=!!((group&&d.dataset.group!==group)||(filter&&!d.classList.contains(filter))||!d.querySelector('summary').textContent.toLowerCase().includes(search.toLowerCase())))}
document.addEventListener('input',update);document.addEventListener('change',update)
</script></html>'''
    (out/'report.html').write_text(report,encoding='utf8')
    (out/'summary.json').write_text(json.dumps(dict(status=state,metrics=dict(zip(tags,sums)),paired=splits),ensure_ascii=False,indent=2),encoding='utf8')
