const el = id => document.getElementById(id);
let timer = null, trail = [];
function render(record=true){
 const a=Number(el('q1').value), b=Number(el('q2').value), r=a*Math.PI/180, s=b*Math.PI/180;
 el('a').setAttribute('transform',`translate(260 310) rotate(${a})`);
 el('b').setAttribute('transform',`translate(0 -144) rotate(${b})`);
 el('o1').textContent=a+'°'; el('o2').textContent=b+'°';
 const p=forward(r,s); for(const k of ['x','y','z']) el('p'+k).textContent=p[k].toFixed(3);
 const reach=Math.hypot(p.x,p.z-.1);el('reach').textContent=reach.toFixed(3)+' m / 0.700 m';el('reachbar').style.width=(reach/.7*100)+'%';
 const x=260+p.x*360,y=346-p.z*360;el('target').setAttribute('transform',`translate(${x} ${y})`);
 if(record){trail.push([x,y]);if(trail.length>120)trail.shift();}el('trail').setAttribute('d',trail.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' '));
 el('state').textContent=JSON.stringify({name:['joint1','joint2'],position:[+r.toFixed(4),+s.toFixed(4)]},null,2);
}
function stop(){if(timer!==null)clearInterval(timer);timer=null;el('auto').textContent='启动自动演示';el('auto').setAttribute('aria-pressed','false');}
function pose(a,b){el('q1').value=a;el('q2').value=b;render();}
for(const id of ['q1','q2'])el(id).addEventListener('input',()=>{stop();render();});
el('reset').onclick=()=>{stop();trail=[];pose(0,0);};el('pose').onclick=()=>{stop();pose(35,-60);};
el('cleartrail').onclick=()=>{trail=[];render(false);};
el('auto').onclick=()=>{if(timer!==null){stop();return;} const t=performance.now();el('auto').textContent='停止自动演示';el('auto').setAttribute('aria-pressed','true');timer=setInterval(()=>{const s=(performance.now()-t)/1000;pose(Math.round(65*Math.sin(s)),Math.round(55*Math.sin(s*1.3)));},40);};
function clock(){el('clock').textContent=new Date().toLocaleTimeString('en-GB');}clock();setInterval(clock,1000);render();
