const $=q=>document.querySelector(q), main=$('main'),modal=$('dialog')
const pages=['家庭总览','AI 管家','房间','设备','自动化','记忆','时间线','生活洞察','模型中心','设置'],labels=['首页','管家','房间','设备','自动化','记忆','时间线','洞察','模型','设置'],icons=['house','bot','layout-grid','layers','workflow','bookmark','clock','chart-column','box','settings']
const rooms=['客厅','卧室','书房'], modes=['在家','专注','离家'],titles=['客厅灯','床头灯','书房灯','空调','客厅窗帘','窗磁','音箱','温湿度计','卧室窗帘','书房窗帘'],pictures=['lamp','lamp','desk','ac','curtain','sensor','sound','temp','curtain','curtain']
const defaults=()=>({alerts:true,mode:0,val:[70,35,65,26,60,0,0,0,60,75],events:[['08:24','客厅窗已关','panels-top-left'],['08:16','客厅灯已开','lamp'],['08:15','回到家','house']],mem:[['耳机盒','最后看到 · 书房桌面','今天 08:12','case'],['睡前喜欢暖光','个人偏好','昨天 21:30','lamp']],privacy:[true,false,false],model:0,loaded:[true,false],rule:[true,0,0,40],extra:[],name:'Russell',chat:[]})
let s=JSON.parse(localStorage.getItem('ultron-p3')||'null')||defaults(),page=0,room=1,filter=0,query='',timer,stop,period=0,day=0,section=0,answer='',last='',rec
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=n=>'<i data-lucide="'+n+'"></i>',art=n=>'<img alt="" class="art" src="art/'+n+'.webp">',ico=()=>lucide.createIcons(),save=()=>localStorage.setItem('ultron-p3',JSON.stringify(s))
const btn=(text,act,cls='btn',aria='')=>'<button class="'+cls+'" onclick="'+act+'" '+(aria?'aria-label="'+aria+'"':'')+'>'+text+'</button>'
const seg=(items,cur,fn)=>'<div class="seg">'+items.map((t,i)=>btn(t,fn+'('+i+')','chip '+(cur===i?'active':''))).join('')+'</div>'
const sw=(b,green=false)=>'<span class="switch '+(b?'on':'')+(green?' green':'')+'"></span>'
const time=()=>new Date().toTimeString().slice(0,5)
function toast(t){if(s.alerts===false&&/已打开|已关闭|开度|调至/.test(t))return;clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',2450)}
function log(t,n='circle-check'){s.events.unshift([time(),t,n,new Date().toDateString()]);s.events.length=Math.min(s.events.length,100);save()}
function show(title,html){modal.innerHTML='<div class="stack"><div class="between"><h2>'+title+'</h2>'+btn(icon('x'),'modal.close()','','关闭')+'</div>'+html+'</div>';ico();if(!modal.open)modal.showModal()}
modal.onclick=e=>{if(e.target===modal)modal.close()}
function go(i){if(i!==4)draft=null;if(modal.open)modal.close();if(rec)rec.abort();room=i===2?room:1;page=i;filter=0;query='';section=0;day=0;draw();scrollTo(0,0)}
function more(){show('全部页面','<div class="grid two">'+labels.map((t,i)=>btn(icon(icons[i])+t,'go('+i+')')).join('')+'</div><p>模拟家庭 · 数据保存在此浏览器</p>')}
function draw(){
 stop?.();stop=null
 $('aside').innerHTML=btn('ULTRON','go(0)','logo')+labels.map((t,i)=>btn(icon(icons[i])+t,'go('+i+')','link '+(page===i?'selected':''))).join('')+'<div class="foot">'+icon('monitor')+' 模拟家庭</div>'
 $('nav').innerHTML=[0,1,3,9,10].map(i=>btn(icon(icons[i]||'grid-2x2')+(labels[i]||'全部'),i===10?'more()':'go('+i+')',(page===i||i===10&&![0,1,3,9].includes(page))?'selected':'')).join('')
 main.innerHTML='<header><div class="row desktop"><span class="clock">'+time()+'</span><b class="crumb">'+pages[page]+'</b></div>'+btn('ULTRON','more()','mobile logo')+seg(modes.map((m,i)=>icon(['house','laptop','car'][i])+m),s.mode,'mode')+'</header>'+[home,ai,roomPage,devices,automation,memory,events,insights,models,settings][page]()
 ico();if(page===2)loadRoom()
}
setInterval(()=>{if($('.clock'))$('.clock').textContent=time()},10000)
function hero(title,img='plant',desc=''){return '<div class="hero"><div><h1>'+esc(title)+'</h1>'+(desc?'<p>'+desc+'</p>':'')+'</div>'+(img?art(img):'')+'</div>'}
function mode(i){s.mode=i;if(i===2){s.val.fill(0,0,4);for(let i=10;i<s.val.length;i++)s.val[i]=0;s.val[6]=0}if(i===1)s.val[2]=85;if(i===0)s.val[0]=70
 let msg=modes[i]+'模式 · '+['客厅灯已打开','书房灯已调至 85%','灯光、空调和音箱已关闭'][i]+(i===2&&s.val[5]?'，客厅窗未关':'')
 log(msg,'house');draw();toast(msg)}
function home(){
 let warn=s.val[5]
 return hero((new Date().getHours()<12?'早上好，':new Date().getHours()<18?'下午好，':'晚上好，')+s.name)+'<button style="width:100%" class="card row summary '+(warn?'warn':'')+'" onclick="device(5)"><span class="check">'+icon(warn?'triangle-alert':'check')+'</span><strong>'+(warn?'客厅窗未关':'家中一切正常')+'</strong><div class="metrics"><span>'+icon('thermometer')+' 24°C</span><span>'+icon('droplet')+' 湿度 52%</span></div></button><h2>房间</h2><div class="grid rooms">'+rooms.map((r,i)=>btn(art(['living','bedroom','desk'][i])+'<div class="between"><strong>'+icon(['sofa','bed-double','book-open'][i])+' '+r+'</strong>'+icon('chevron-right')+'</div>','room='+i+';go(2)','card roomTile')).join('')+'</div><h2>快捷灯光</h2><div class="grid lights">'+rooms.map((r,i)=>btn('<span class="row">'+icon('sun')+r+'灯</span>'+sw(s.val[i]),'flip('+i+')','toggle')).join('')+'</div>'
}
const isCurtain=i=>[4,8,9].includes(i),curtainId=()=>[4,8,9][room]
function nameOf(i){return titles[i]||s.extra[i-10]}
function status(i){let v=s.val[i];return i===7?'离线':i===5?(v?'未关':'已关'):isCurtain(i)?v+'%':i===3&&v?v+'°C':v?'在线 · 开':'在线 · 关'}
function change(i,v,refresh=true){
 s.val[i]=+v;let note=nameOf(i)+(isCurtain(i)?'开度 '+v+'%':i===3&&v?'调至 '+v+'°C':i===5?(v?'已打开':'已关闭'):v?(v===100?'已打开':'调至 '+v+'%'):'已关闭')
 log(note,isCurtain(i)||i===5?'panels-top-left':'power');if(refresh)draw();toast(note)
}
function flip(i){change(i,s.val[i]?0:i===3?26:100)}
function slider(i,title){return '<div><div class="between"><b>'+icon(isCurtain(i)?'blinds':'lamp')+' '+title+'</b><em id="v'+i+'">'+s.val[i]+'%</em></div><input aria-label="'+title+'" type="range" value="'+s.val[i]+'" oninput="adjust('+i+',this.value)" onchange="change('+i+',this.value,false)"></div>'}
function adjust(i,v){s.val[i]=+v;$('#v'+i).textContent=v+'%';stop?.update()}
let views=[null,null,null]
function roomPage(){return '<div class="between smallTools"><h2>房间</h2>'+seg(rooms,room,'pickRoom')+'</div><div class="scene"><canvas aria-label="立体房间"></canvas><div class="zoom">'+['plus','minus','rotate-ccw'].map((x,i)=>btn(icon(x),'stop?.zoom('+i+')','btn',['放大','缩小','复位'][i])).join('')+'</div></div><p class="center">拖动旋转 · 双指或滚轮缩放 · 点灯和窗帘控制</p><section class="card stack controls"><div class="between"><strong>'+rooms[room]+'</strong><em>'+[24,23,25][room]+'°C</em></div><div class="grid two">'+slider(room,titles[room])+slider(curtainId(),'窗帘')+'</div></section>'}
function pickRoom(i){room=i;draw()}
async function loadRoom(){let node=$('.scene');let {mount}=await import('./room.js');if(node.isConnected)stop=mount(node,room,{get [room](){return s.val[room]},get 4(){return s.val[curtainId()]}},views,i=>{if(i===4)i=curtainId();let v=s.val[i]?0:100;adjust(i,v);node.parentNode.querySelectorAll('input')[isCurtain(i)?1:0].value=v;change(i,v,false)})}
function setFilter(i){filter=i;draw()}
function search(val){query=val;$('#result').innerHTML=page===3?deviceList():memList();ico()}
function tools(items){return '<div class="tools"><div class="grow"><input type="search" placeholder="搜索'+pages[page]+'" value="'+esc(query)+'" oninput="search(this.value)"></div>'+btn(icon('plus'),page===3?'addDevice()':'edit(-1)','primary','添加')+'</div><div class="tools">'+seg(items,filter,'setFilter')+'</div>'}
function devices(){return hero('设备')+tools(['全部','在线','离线'])+'<div id="result" class="grid devices">'+deviceList()+'</div>'}
function deviceList(){return s.val.map((v,i)=>!nameOf(i).includes(query)||filter===1&&i===7||filter===2&&i!==7?'':btn(art(pictures[i]||'lamp')+'<div class="between"><div><strong>'+esc(nameOf(i))+'</strong><p><span class="dot '+(i===7?'offline':'')+'"></span>'+status(i)+'</p></div>'+icon('chevron-right')+'</div>','device('+i+')','card device')).join('')||'<p>没有匹配的设备</p>'}
function addDevice(){show('添加模拟灯具','<input id="newlamp" maxlength="16" placeholder="灯具名称">'+btn('添加','addLamp()','primary'))}
function addLamp(){let t=$('#newlamp').value.trim();if(!t||[...titles,...s.extra].includes(t)){$('#newlamp').value='';return $('#newlamp').placeholder='请输入不重复的名称'}s.extra.push(t);s.val.push(0);log('添加灯具 · '+t);go(3)}
function device(i){let v=s.val[i];show(esc(nameOf(i)),art(pictures[i]||'lamp')+'<p class="center">模拟设备 · '+status(i)+'</p>'+(i===7?'<p>传感器离线，等候重新连接。</p>':(i===3||isCurtain(i)||i<3?'<input type="range" min="'+(i===3?16:0)+'" max="'+(i===3?30:100)+'" value="'+(i===3?v||26:v)+'" oninput="this.nextElementSibling.textContent=this.value+this.dataset.unit" data-unit="'+(i===3?'°C':'%')+'"><b class="center">'+(i===3?(v||26)+'°C':v+'%')+'</b>'+btn('应用设置','change('+i+',modal.querySelector(\'input\').value);modal.close()','primary'):'')+btn((i===5?'模拟窗磁 · ':'')+(v?'关闭':'打开'),'flip('+i+');modal.close()')))}
function ai(){
 const msg=answer||'客厅窗'+(s.val[5]?'还开着':'已关')+'，书房灯'+(s.val[2]?'还亮着':'已关')+'。'
 return hero('AI 管家','', '模拟对话 · 试试“关闭书房灯”')+'<div class="chat"><div class="stack"><div class="center">'+art('orb').replace('art','art orb')+'</div><div class="row"><span class="btn">'+icon('audio-lines')+esc(last||'睡前还有什么要检查？')+'</span></div><div class="card stack"><strong>'+esc(msg)+'</strong>'+btn('查看客厅','room=0;go(2)')+'</div><div class="wave">'+Array.from({length:43},(_,i)=>'<i style="height:'+(5+Math.abs(Math.cos(i*4)*Math.sin(i/14))*40)+'px;animation-delay:-'+i/21+'s"></i>').join('')+'</div><form class="row" onsubmit="event.preventDefault();ask(this.elements[0].value)"><input placeholder="输入指令" maxlength="120"><button class="primary" aria-label="发送">'+icon('send')+'</button>'+btn(icon('mic'),'event.preventDefault();voice()','primary mic','模拟语音')+'</form></div><section class="card"><h3>最近对话</h3><div class="list">'+[...s.chat,'睡前还有什么要检查？','今天家里情况如何？','帮我关掉书房灯','客厅窗户状态？'].slice(0,7).map(q=>'<button class="line" onclick="ask(this.innerText)">'+icon('message-circle')+esc(q)+'</button>').join('')+'</div></section></div>'
}
function voice(){show('模拟语音','<p>选择一句模拟语音，无需麦克风。</p>'+['客厅窗关了吗？','打开卧室灯','关闭书房灯'].map((t,i)=>btn(t,'modal.close();ask(this.innerText)')).join(''))}
function ask(q){q=q.trim();if(!q)return;last=q;let i=rooms.findIndex(r=>q.includes(r));answer=''
 if(q.includes('灯')&&i>=0&&/打开|关闭|关掉|开灯|关灯/.test(q)){change(i,/关/.test(q)?0:100,false);answer=titles[i]+(s.val[i]?'已打开':'已关闭')}
 else if(q.includes('窗')||q.includes('检查')||q.includes('情况'))answer='客厅窗'+(s.val[5]?'未关':'已关')+'，书房灯'+(s.val[2]?'还亮着':'已关')+'，室温 24°C。'
 else if(i>=0&&q.includes('灯'))answer=titles[i]+status(i)
 else answer='模拟管家目前可以查询门窗、灯光，或执行“打开客厅灯”。'
 s.chat=[q,...s.chat.filter(t=>t!==q)].slice(0,5);save();draw()}
let draft
const when=['日落时','每天 19:00','回到家时'],cond=['有人在家','专注模式','无条件']
function automation(){draft??=[...s.rule];return hero('自动化')+'<div class="card between"><strong>'+icon('workflow')+' '+(draft[1]===0?'日落开灯':'客厅照明')+'</strong>'+btn((draft[0]?'已启用':'已停用')+sw(draft[0]),'draft[0]=!draft[0];draw()','row')+'</div><div style="margin:28px 0" class="grid flow">'+[when[draft[1]],cond[draft[2]],'客厅灯 '+draft[3]+'%'].map((t,i)=>btn('<div><p>'+['当','如果','执行'][i]+'</p><b>'+t+'</b></div>'+art(['sun','house','lamp'][i]),'ruleEdit('+i+')','card')).join('')+'</div><div class="row">'+btn(icon('play')+'测试运行','testRule()','btn grow')+btn('保存','saveRule()','primary grow')+'</div><p style="margin-top:18px">点选步骤可修改规则。演示环境仅通过测试按钮触发。</p>'}
function ruleEdit(i){show(['触发条件','执行条件','灯光亮度'][i],i===2?'<input type="range" value="'+draft[3]+'" oninput="this.nextElementSibling.textContent=this.value+\'%\'"><b>'+draft[3]+'%</b>'+btn('确定','draft[3]=+modal.querySelector(\'input\').value;modal.close();draw()','primary'):[when,cond][i].map((t,j)=>btn(t,'draft['+(i+1)+']='+j+';modal.close();draw()',draft[i+1]===j?'primary':'btn')).join(''))}
function testRule(){if(!draft[0])return toast('请先启用规则');if((draft[2]===0&&s.mode===2)||(draft[2]===1&&s.mode!==1))return toast('当前模式不符合条件');change(0,draft[3])}
function saveRule(){s.rule=[...draft];log('已保存自动化 · '+when[draft[1]]);toast('已保存到此浏览器')}
function memory(){return hero('记忆','plant','个人记忆归档')+tools(['全部','偏好','物品'])+'<div class="card list" id="result">'+memList()+'</div>'}
function memList(){return s.mem.map(([a,b,c,d],i)=>!(a+b).includes(query)||filter===1&&d==='case'||filter===2&&d!=='case'?'':'<div class="line">'+btn(art(d)+'<div class="grow"><b>'+esc(a)+'</b><p>'+esc(b)+'</p><small>'+esc(c)+'</small></div>','edit('+i+')','line grow')+btn(icon('pencil'),'edit('+i+')','blue','编辑')+btn(icon('trash-2'),'removeMem('+i+')','','删除')+'</div>').join('')||'<p>没有匹配的记忆</p>'}
function edit(i){let [a,b,c,d]=s.mem[i]||['','','','lamp'];show('编辑记忆',art(d)+'<input id="ma" placeholder="记忆名称" maxlength="32" value="'+esc(a)+'"><textarea id="mb" placeholder="内容" maxlength="120">'+esc(b)+'</textarea><select id="type"><option value="lamp">偏好</option><option value="case" '+(d==='case'?'selected':'')+'>物品</option></select>'+btn('保存','saveMem('+i+')','primary'))}
function saveMem(i){let a=$('#ma').value.trim();if(!a)return $('#ma').focus();s.mem[i<0?s.mem.length:i]=[a,$('#mb').value,i<0?time():s.mem[i][2],$('#type').value];save();go(5)}
function removeMem(i){show('删除此记忆？',btn('确认删除','s.mem.splice('+i+',1);save();go(5)','btn danger'))}
function events(){let date=new Date();date.setDate(date.getDate()-day);let entries=s.events.filter(e=>e[3]?e[3]===date.toDateString():day===0);if(day===1)entries.push(['22:30','睡眠模式已启用','moon'],['17:45','日落开灯','lamp']);return hero('时间线','','家庭事件记录')+'<div class="tools">'+seg(['今天','昨天'],'01'[day]*1,'setDay')+'</div><div class="card list"><img class="cover" src="art/family.webp" alt="">'+entries.map(([t,n,ic])=>'<div class="line"><b>'+t+'</b><span class="bubble">'+icon(ic)+'</span>'+esc(n)+'</div>').join('')+'</div>'}
function setDay(i){day=i;draw()}
function insights(){let data=period?[5,4,5,3,5,4,5]:[3,4,4,5,4,3,5];return hero('生活洞察','power')+'<div class="tools">'+seg(['本周','上周'],period,'setPeriod')+'</div><div class="stack"><div class="card"><div class="between"><strong><span class="big">'+(period?31:28)+'</span> kWh</strong><span class="tag" id="stat">'+(period?'上周用电':'较上周减少 10%')+'</span></div><div class="bar">'+data.map((v,i)=>'<button aria-label="周'+'一二三四五六日'[i]+v+'度" style="height:'+v*18+'%" onclick="bar(this,'+i+','+v+')"><span>'+'一二三四五六日'[i]+'</span></button>').join('')+'</div></div><div class="card row"><div class="donut"></div><div class="grow list">'+['空调','照明','其他'].map((t,i)=>'<div class="between line"><span><i class="dot" style="background:'+['#68aaff','#bea5ff','#88e5bc'][i]+'"></i>'+t+'</span><b>'+[45,32,23][i]+'%</b></div>').join('')+'</div></div></div>'}
function setPeriod(i){period=i;draw()}
function bar(el,i,v){document.querySelectorAll('.bar button').forEach(x=>x.classList.toggle('active',x===el));$('#stat').textContent='周'+'一二三四五六日'[i]+' · '+v+' kWh'}
function models(){let mem=(6+s.loaded[0]*4.8+s.loaded[1]*1.2).toFixed(1);return hero('模型中心','plant','模拟配置 · 未连接真实模型')+'<div class="stack"><div class="card row model">'+art('mini')+'<div class="stack grow"><strong>Mac mini · M4 · 16 GB</strong>'+seg(['本地','混合','云端'],s.model,'setModel')+'<b>内存　'+mem+' / 16 GB</b><progress max="16" value="'+mem+'"></progress></div></div><div class="card list">'+['Qwen3 4B','Whisper','OpenAI API'].map((t,i)=>btn('<span class="blue">'+icon(['box','audio-lines','cloud'][i])+'</span><b class="grow">'+t+'</b><small><i class="dot '+(s.loaded[i]?'':'offline')+'"></i>'+(s.loaded[i]?'运行中':i===2?'未连接':'待命')+'</small>'+icon('chevron-right'),'manage('+i+')','line')).join('')+'</div></div>'}
function setModel(i){if(i&&s.privacy[0])return show('仅本地处理','<p>当前隐私设置限制了云端模式。可在隐私与权限中修改模拟配置。</p>'+btn('查看设置','go(9)'));s.model=i;save();draw();if(i)toast('模拟模式，未连接云端')}
function manage(i){show(['Qwen3 4B','Whisper','OpenAI API'][i],i===2?'<p>演示版未连接云端，不收集 API 密钥。</p>':btn(s.loaded[i]?'模拟卸载':'模拟加载','s.loaded['+i+']=!s.loaded['+i+'];save();modal.close();draw()','primary'))}
function settings(){return hero('设置','shield')+'<div class="grid two"><div class="card list">'+['隐私与权限','我的家','通知','关于'].map((t,i)=>btn(icon(['shield','house','bell','info'][i])+t,'section='+i+';draw()','line '+(section===i?'blue':''))).join('')+'</div><div class="card list">'+[ ['仅本地处理','上传家庭影像','保存原始录音'].map((t,i)=>btn('<span class="grow">'+t+'</span>'+sw(s.privacy[i],true),'privacy('+i+')','line')).join('')+btn('已配对设备 '+icon('chevron-right'),'paired()','line')+'<p>模拟权限，不会上传或录音。</p>', '<div class="stack"><b>家庭成员昵称</b><input maxlength="14" id="nick" value="'+esc(s.name)+'">'+btn('保存','nickname()','primary')+'</div>',btn('设备事件提醒'+sw(s.alerts,true),'s.alerts=!s.alerts;save();draw()','line')+'<p>模拟通知，仅在当前页面内生效。</p>', '<p>ULTRON · 晨光白瓷<br>所有数据仅用于演示，保存在本机浏览器。</p>'+btn('重置模拟家庭','resetHome()','line danger')][section]+'</div></div>'}
function nickname(){s.name=$('#nick').value.trim()||s.name;save();draw();toast('昵称已保存')}
function privacy(i){if(i===1&&s.privacy[0])return toast('仅本地处理时不能上传');s.privacy[i]=!s.privacy[i];if(s.privacy[0]){s.model=0;s.privacy[1]=false}save();draw()}
function paired(){show('已配对设备','<p>Mac mini M4 · 模拟主机</p><p>iPhone · 模拟客户端</p>')}
function resetHome(){show('恢复初始状态？',btn('确认重置','reset()','btn danger'))}
function reset(){s=defaults();draft=null;last=answer='';save();go(0)}
draw()
