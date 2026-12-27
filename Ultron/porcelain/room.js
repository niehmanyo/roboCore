import * as T from './engine.js'
export function mount(host,room,values,views,click){
 const canvas=host.querySelector('canvas'),scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,4,-4,.1,80)
 let renderer
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})}catch{ return flat(host,room,values,views,click) }
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const view=views[room]??={yaw:.55,pitch:.47,zoom:1}
 const ivory=0xfefaff,blue=0x87aeff,night=0x567ed0,wood=0xf2d3b1
 function mesh(geo,c,x,y,z,parent=scene){let obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.72}));obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;parent.add(obj);return obj}
 function box(x,y,z,w,h,d,c=ivory,r=.08,parent){return mesh(new T.RoundedBoxGeometry(w,h,d,3,r),c,x,y,z,parent)}
 function ball(x,y,z,w,h,d,c){let obj=mesh(new T.SphereGeometry(1,22,14),c,x,y,z);obj.scale.set(w,h,d);return obj}
 function cyl(x,y,z,a,b,h,c,parent){return mesh(new T.CylinderGeometry(a,b,h,36),c,x,y,z,parent)}
 scene.add(new T.HemisphereLight(0xfffaff,0xdce6ff,1.95))
 let sun=new T.DirectionalLight(0xfff3df,2.15);sun.position.set(3,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;scene.add(sun)
 box(0,-.18,0,6,.36,4.5,0xdce5ff,.17)
 box(0,0,0,5.9,.08,4.4,ivory,.04)
 box(.12,.06,.32,3.95,.05,2.99,0xd6e5ff)
 const curtain=new T.Group(),lamp=new T.Group()
 scene.add(curtain,lamp)
 curtain.position.set(.78,1.91,-1.98)
 let sky=box(0,0,0,2.55,1.73,.07,0x9ad5ff,.03,curtain)
 sky.material.emissive.setHex(0x39628e)
 for(let x of [-1.28,0,1.28])box(x,0,.06,.08,1.88,.11,ivory,.02,curtain)
 for(let y of [-.9,.02,.9])box(0,y,.07,2.64,.09,.13,ivory,.02,curtain)
 box(0,1.02,.2,3.2,.07,.07,night,.03,curtain)
 const folds=[]
 for(let side of [-1,1])for(let k=0;k<9;k++){let obj=box(0,-.13,.2+.045*(k%2),.21,2.26,.16,k%2?0xcddaff:0xeff2ff,.075,curtain);folds.push({obj,k,side})}
 if(room===1){
 box(0,.3,.11,2.74,.52,3.14,0xc7d7fc,.21)
 box(0,.9,-1.4,2.85,1.73,.31,ivory,.15)
 box(0,.63,.1,2.68,.4,3,ivory,.18)
 for(let x of [-.62,.62])box(x,1.03,-.94,1.18,.38,.75,ivory,.18).rotation.x=.45
 box(0,.75,.66,2.82,.43,2.12,blue,.2)
 box(0,.95,-.18,2.74,.18,.38,0xcadaff)
 }else if(room===0){
 box(0,.37,-.66,3.15,.59,1.45,blue,.24)
 box(0,.91,-1.21,3.18,1.33,.48,blue,.2)
 for(let x of [-1,0,1])box(x,.72,-.54,.96,.28,1.05,0xbaceff,.13)
 for(let x of [-1.5,1.5]){box(x,.73,-.64,.34,.88,1.46,blue,.16);box(x*.72,1.1,-.76,.56,.64,.26,ivory,.12).rotation.z=x*.21}
 cyl(0,.56,1,.86,.86,.12,ivory);cyl(0,.3,1,.26,.35,.5,wood);cyl(.2,.76,1,.11,.09,.26,blue)
 }else{
 box(0,1.1,-.91,3.4,.16,1.25,wood)
 for(let x of [-1.45,1.45])box(x,.56,-.91,.16,1.05,1,ivory)
 box(0,1.58,-1,.16,.84,.16,0xb5c7ee)
 box(0,1.98,-.99,1.78,1.12,.11,0x51658f)
 box(0,1.98,-.92,1.66,1,.05,0x9bbfff)
 box(0,1.21,-.5,1,.06,.3)
 cyl(0,.4,.55,.08,.34,.76,night);box(0,.8,.55,1,.24,.91,blue,.12);box(0,1.25,.96,1.02,1.1,.18,blue)
 }
 box(-2.13,.48,-.94,1.03,.9,1,ivory,.14)
 box(-2.13,.62,-.43,.84,.33,.07,0xe4ebff)
 ball(-2.13,.62,-.37,.06,.05,.05,night)
 lamp.position.set(-2.13,.94,-.94)
 cyl(0,.05,0,.24,.26,.09,night,lamp);cyl(0,.35,0,.038,.038,.6,wood,lamp)
 let shade=cyl(0,.78,0,.23,.41,.51,ivory,lamp),light=new T.PointLight(0xffb453,3,3);light.position.set(0,.54,0);lamp.add(light)
 cyl(2.27,.41,.04,.37,.26,.76,ivory)
 for(let j=0;j<9;j++){let a=j*2.4;ball(2.27+Math.sin(a)*.23,1.03+.18*Math.cos(j),.04+Math.cos(a)*.23,.143,.44,.12,[0x77c66c,0xa9d974,0x59b691][j%3]).rotation.z=-Math.sin(a)*.7}
 let pins=[lamp,curtain].map((obj,j)=>{let p=document.createElement('button');p.className='pin';p.title=p.ariaLabel=j?'控制窗帘':'开关灯光';p.innerHTML='<i data-lucide="'+(j?'blinds':'lightbulb')+'"></i>';p.onclick=()=>click(j?4:room);host.append(p);return p})
 lucide.createIcons()
 let W,H
 function render(){
 const {yaw,pitch,zoom}=view
 cam.position.set(12*Math.sin(yaw)*Math.cos(pitch),1.3+12*Math.sin(pitch),12*Math.cos(yaw)*Math.cos(pitch))
 cam.lookAt(0,1.3,0);cam.zoom=zoom;cam.updateProjectionMatrix()
 shade.material.color.setHex(values[room]?0xffda91:0xb6ceff);shade.material.emissive.setHex(0xffb231);shade.material.emissiveIntensity=values[room]/75;light.intensity=values[room]*.055
 for(let {obj,k,side} of folds){obj.position.x=side*(1.44-k*(.173-.139*values[4]/100));obj.scale.x=1-values[4]*.005}
 renderer.render(scene,cam)
 pins.forEach((p,j)=>{let v=new T.Vector3(...(j?[.78,2.91,-1.98]:[-2.13,2.25,-.94])).project(cam)
 p.style.left=Math.min(W-22,Math.max(22,(1+v.x)*W/2))+'px';p.style.top=Math.min(H-21,Math.max(21,(1-v.y)*H/2))+'px';p.classList.toggle('lit',!!values[j?4:room])})
 }
 const resize=new ResizeObserver(()=>{W=host.clientWidth;H=host.clientHeight;renderer.setSize(W,H,false);let span=Math.max(5.75,7.9*H/W);cam.top=span/2;cam.bottom=-span/2;cam.right=span*W/H/2;cam.left=-cam.right;render()})
 resize.observe(host)
 function hit(x,y){const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((x-b.left)/W*2-1,1-(y-b.top)/H*2),cam);let o=ray.intersectObjects(scene.children,true)[0]?.object?.parent;if(o===lamp||o===curtain)click(o===lamp?room:4)}
 return setup(canvas,view,render,hit,()=>{resize.disconnect();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});sun.shadow.dispose();renderer.dispose()})
}
function setup(el,view,render,hit,dispose){
 const pts=new Map(),dist=()=>Math.hypot(...['x','y'].map(k=>[...pts.values()][0][k]-[...pts.values()][1][k]))
 let start=null
 const scale=x=>{view.zoom=Math.max(.66,Math.min(2.3,view.zoom*x));render()}
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});start=pts.size===1?[e.clientX,e.clientY]:null}
 el.onpointermove=e=>{let p=pts.get(e.pointerId);if(!p)return;let d=pts.size===2?dist():0,dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY
 if(start&&Math.hypot(start[0]-p.x,start[1]-p.y)>5)start=null
 if(pts.size===1){view.yaw-=dx*.012;view.pitch=Math.max(.14,Math.min(1.36,view.pitch+dy*.009));render()}else if(d>2)scale(dist()/d)}
 el.onpointerup=e=>{if(start)hit(e.clientX,e.clientY);pts.delete(e.pointerId);start=null}
 el.onpointercancel=e=>{pts.delete(e.pointerId);start=null}
 el.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.002))},{passive:false})
 dispose.zoom=i=>{if(i===2){Object.assign(view,{yaw:.55,pitch:.47,zoom:1});render()}else scale(i?1/1.16:1.16)}
 dispose.update=render;return dispose
}
function flat(host,r,vals,views,click){
 const view=views[r]??={yaw:.55,pitch:.47,zoom:1}
 let el=document.createElement('div');host.querySelector('canvas').replaceWith(el)
 el.style='position:absolute;inset:0;touch-action:none;perspective:950px;overflow:hidden'
 let floor=document.createElement('div');el.append(floor);floor.style='position:absolute;width:60%;height:75%;top:14%;left:20%;background:#e1ebff;box-shadow:0 5px 0 #b8ccff,0 20px 50px #7894ce44;transform-style:preserve-3d;border-radius:18px'
 function render(){floor.style.transform='scale('+view.zoom+') rotateX('+(Math.PI/2-view.pitch)+'rad) rotateZ('+view.yaw+'rad)'
 floor.innerHTML=['lamp',['living','bedroom','desk'][r],'curtain'].map((n,i)=>'<button style="position:absolute;bottom:'+[53,13,80][i]+'%;left:'+[-5,22,55][i]+'%;width:'+[32,60,40][i]+'%;transform-origin:bottom;transform:rotateX(-70deg);opacity:'+(i===1||vals[i===0?r:4]?1:.58)+'"><img width="100%" src="art/'+n+'.webp" /></button>').join('')}
 render();return setup(el,view,render,(x,y)=>{let b=document.elementFromPoint(x,y)?.closest('button');if(b&&floor.contains(b))click(b===floor.lastElementChild?4:r)},()=>{})
}
