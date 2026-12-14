import * as T from 'three'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js'
import {ThreeMFLoader} from 'three/addons/loaders/3MFLoader.js'
import {slicer} from './slice.js'
import {$,stage,scene,camera,controls,posts,rail,tool,free,printer,shadow,render,invalidate,V} from './scene.js'
let sizes=[[160,180],[220,250],[320,350]],W,H,id,h=.2,color='#ff793c',source,model,ghost,scale=1,maxScale,dims,slices,progress=0,playing=false,mode=0,view=0
let plane=new T.Plane(new V(0,0,-1),0)
let lines=new T.Group();scene.add(lines)
let playIcon=$('play').innerHTML
const fmt=(n,d=1)=>n.toLocaleString('ru-RU',{maximumFractionDigits:d}),size=v=>v.map(x=>fmt(x)).join(' × ')+' мм'
function bar(el){el.style.setProperty('--p',100*(el.value-el.min)/(el.max-el.min)+'%')}
function select(parent,i){[...$(parent).children].forEach((el,j)=>el.classList.toggle('on',i===j))}
function clicks(parent,fn){[...$(parent).children].forEach((el,i)=>el.onclick=()=>fn(i))}
let timer
function msg(s){$('msg').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',4700)}
function demo(hollow=false){
 let out=[],N=144,M=88
 function p(i,j,inner=false){let t=j/M,a=i/N*Math.PI*2,r=33+10*Math.sin(t*5.6+.1)-6*Math.sin(t*3.1)+2.25*Math.cos(16*a-12*t)-(inner?2.4:0)
 return [r*Math.cos(a),r*Math.sin(a),t*110]}
 function quad(a,b,c,d){out.push(...a,...b,...c,...a,...c,...d)}
 for(let i=0;i<N;i++){
 let k=i+1
 for(let j=0;j<M;j++){
 quad(p(i,j),p(k,j),p(k,j+1),p(i,j+1))
 if(hollow&&j>=2)quad(p(k,j,true),p(i,j,true),p(i,j+1,true),p(k,j+1,true))
 }
 if(!hollow){out.push(0,0,0,...p(k,0),...p(i,0),0,0,110,...p(i,M),...p(k,M));continue}
 quad(p(i,M),p(k,M),p(k,M,true),p(i,M,true))
 out.push(0,0,0,...p(k,0),...p(i,0),0,0,220/M,...p(i,2,true),...p(k,2,true))
 }
 load(new Float32Array(out),hollow?'Спиральная ваза.stl':'Спиральная форма.stl',.485)
}
function load(a,name,p){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3))
 if(!a.length||a.length%9||!a.every(Number.isFinite))throw Error('Проверьте геометрию модели')
 g.center();g.computeBoundingBox()
 let d=g.boundingBox.getSize(new V())
 if(Math.min(...d.toArray())<.00001)throw Error('Нужна объёмная модель')
 g.translate(0,0,d.z/2);g.computeVertexNormals()
 source?.dispose();source=g
 $('name').textContent=$('name').title=name
 scale=1;progress=p;$('ghost').checked=p===0;mode=p===0&&Math.max(...d.toArray())<W*.28?1:0;view=0;rebuild();if(scale<1)msg('Модель уменьшена до '+fmt(scale*100,3)+' %, чтобы поместиться на столе')
}
function rebuild(){
 pause()
 let d=source.boundingBox.getSize(new V())
 maxScale=Math.min((W-2)/d.x,(W-2)/d.y,(H-.01)/d.z)
 scale=Math.min(maxScale,scale)
 $('scale').min=maxScale*.005;$('scale').max=maxScale;$('scale').value=scale;bar($('scale'))
 $('scaleVal').textContent=fmt(scale*100,3)+' %'
 dims=d.multiplyScalar(scale);$('size').textContent=size(dims.toArray())
 if(model){free(model);free(ghost)}
 let g=source.clone().scale(scale,scale,scale)
 let mat=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.55,clippingPlanes:[plane]})
 mat.onBeforeCompile=s=>{
 s.vertexShader='varying float altitude;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n altitude=position.z;')
 s.fragmentShader='varying float altitude;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n if(!gl_FrontFacing) diffuseColor.rgb*=0.085; float t=altitude/'+h.toFixed(3)+'; float w=fwidth(t); diffuseColor.rgb*=0.93-0.18*cos(t*6.283185)*(1.-smoothstep(.3,1.3,w))-0.052*cos(t*1.5708)*(1.-smoothstep(1.,4.,w));')
 }
 mat.customProgramCacheKey=()=>String(h)
 model=new T.Mesh(g,mat);scene.add(model)
 ghost=new T.Mesh(g,new T.MeshBasicMaterial({color:0xbadbe8,opacity:.115,transparent:true,depthWrite:false,clippingPlanes:[new T.Plane(new V(0,0,1),0)]}));scene.add(ghost)
 shadow.scale.set(dims.x*1.56,dims.y*1.56,1)
 slices=slicer(g.attributes.position.array,dims.z,h,+$('density').value,$('pattern').value)
 last=-1;seek(progress);frame()
}
function frame(){
 select('views',view)
 let ratio=stage.clientWidth/stage.clientHeight
 let extent=mode===2?H*1.95:mode===1?Math.max(dims.x,dims.y,dims.z)*1.62:Math.max(W*1.12,dims.z*1.62)
 extent*=Math.max(1,1.22/ratio)
 let center=mode===2?H*.51:mode===1?dims.z*.5:Math.max(W*.18,dims.z*.38)
 let dir=[new V(.39,-1,.49),new V(0,-.00001,1),new V(0,-1,0)][view].normalize()
 controls.target.set(0,0,center)
 if(view===1)controls.target.set(0,0,dims.z*.5)
 camera.position.copy(controls.target).addScaledVector(dir,extent*1.54)
 camera.setViewOffset(stage.clientWidth,stage.clientHeight,0,Math.min(52,stage.clientHeight*.065),stage.clientWidth,stage.clientHeight)
 controls.update();invalidate()
}
function changePrinter(){
 id=$('printer').selectedIndex;[W,H]=sizes[id];$('area').textContent=size([W,W,H]);printer(W,H,id)
 if(source)rebuild()
}
function ribbon(data,z){
 let vertices=[],ends=[]
 for(let [x,y,u,v,,draw] of data.paths){
 if(draw){let r=.235/Math.hypot(u-x,v-y),a=(v-y)*r,b=(x-u)*r
 vertices.push(x+a,y+b,z,x-a,y-b,z,u-a,v-b,z,x+a,y+b,z,u-a,v-b,z,u+a,v+b,z)}
 ends.push(vertices.length/3)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 let o=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide}));o.ends=ends;lines.add(o);return o
}
let last=-1,current,restore
function infill(n){
 let depth=Math.min(n,8),total=0,layers=[]
 for(let j=1;j<=depth;j++){
 let data=slices.get(n-j),paths=data.paths.slice(data.wallCount).filter(p=>p[5])
 if(total>45000)break
 layers.push(paths);total+=paths.length
 }
 if(!total)return
 let bars=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.65}),total)
 let obj=new T.Object3D(),k=0
 layers.forEach((paths,j)=>{
 let tint=new T.Color(color).multiplyScalar(.82*Math.pow(.68,j))
 for(let [x,y,u,v] of paths){
 obj.position.set((x+u)/2,(y+v)/2,(n-j-.5)*h)
 obj.rotation.z=Math.atan2(v-y,u-x)
 obj.scale.set(Math.hypot(u-x,v-y),.45,h)
 obj.updateMatrix();bars.setMatrixAt(k,obj.matrix);bars.setColorAt(k++,tint)
 }})
 lines.add(bars)
}
function seek(p){
 progress=Math.max(0,Math.min(1,p));let n=Math.min(slices.count-1,Math.floor(progress*slices.count+1e-9)),f=progress*slices.count-n
 let data=slices.get(n),target=data.dist*f,z=Math.min(dims.z,(n+1)*h)
 if(restore){restore();restore=null}
 if(n!==last){
 for(let obj of [...lines.children])free(obj)
 if(n&&!(view===1&&$('isolate').checked)){infill(n);let prev=slices.get(n-1),walls=ribbon({paths:prev.paths.slice(0,prev.wallCount)},n*h+.005);walls.material.color.multiplyScalar(.8)}
 current=ribbon(data,z);last=n
 }
 let i=data.paths.findIndex(l=>l[4]>=target)
 if(i<0)i=data.paths.length-1
 let [x,y,u,v,end,draw]=data.paths[i]||[0,0,0,0,1,false],before=data.paths[i-1]?.[4]||0,t=Math.min(1,Math.max(0,(target-before)/(end-before)))
 if(i===0&&!draw&&n){let prev=slices.get(n-1).paths.at(-1);if(prev){x=prev[2];y=prev[3]}}
 let X=x+(u-x)*t,Y=y+(v-y)*t
 current.geometry.setDrawRange(0,current.ends[i]||0)
 if(draw){let a=current.geometry.attributes.position,k=current.ends[i]-6
 let backup=a.array.slice(k*3,k*3+18);restore=()=>{a.array.set(backup,k*3);a.needsUpdate=true}
 for(let j of [2,4,5]){let base=k+(j===5?0:1);a.setXY(k+j,a.getX(base)+X-x,a.getY(base)+Y-y)}
 a.needsUpdate=true
 }
 plane.constant=progress===1?dims.z+.01:n*h;model.visible=(progress===1||n>0)&&!(view===1&&$('isolate').checked)
 ghost.material.clippingPlanes[0].constant=-plane.constant;ghost.visible=!(view===1&&$('isolate').checked)&&$('ghost').checked&&p<1
 posts.visible=view!==1;shadow.visible=n>0&&view!==1;rail.visible=$('head').checked&&view!==1&&progress<1
 posts.position.y=id===2?0:Y;tool.position.x=X;rail.position.set(0,Y,z)
 $('seek').value=progress;bar($('seek'));$('percent').textContent=fmt(Math.floor(progress*1000)/10)+' %'
 $('layer').textContent='Слой '+(n+1)+' / '+slices.count;$('z').textContent='Z '+fmt(z,2)+' мм'
 $('state').textContent=progress===1?'Готово':playing?'Печать':progress===0?'К старту':'Пауза';invalidate()
}
function pause(){playing=false;$('play').innerHTML=playIcon}
function toggle(){if(playing)pause();else{if(progress>=1)seek(0);playing=true;$('play').innerHTML='<svg viewBox="0 0 16 16"><path d="M3 2h4v12H3zm6 0h4v12H9z"/></svg>'}seek(progress)}
let then=performance.now()
function tick(now){
 let dt=Math.min(.15,(now-then)/1000);then=now
 if(playing){
 let amount=dt*60*+$('speed').value,n=Math.floor(progress*slices.count),fraction=progress*slices.count-n
 while(n<slices.count){let length=slices.get(n).dist;if(amount<(1-fraction)*length){fraction+=amount/length;break}amount-=(1-fraction)*length;fraction=0;n++}
 if(n>=slices.count)pause()
 seek((n+fraction)/slices.count)
 }
 if(!document.getElementById('video').open)render();requestAnimationFrame(tick)
}
$('play').onclick=toggle;$('reset').onclick=()=>{pause();seek(0)}
$('seek').oninput=e=>{pause();seek(+e.target.value)}
for(let k of [-1,1])$(k===1?'next':'prev').onclick=()=>{pause();seek((Math.min(slices.count-1,Math.floor(progress*slices.count+1e-9))+k+.999999)/slices.count)}
$('printer').onchange=changePrinter
$('demo').onclick=()=>demo();$('vase').onclick=()=>demo(true)
$('fit').onclick=()=>{scale=maxScale;rebuild()}
$('scale').oninput=e=>{bar(e.target);$('scaleVal').textContent=fmt(e.target.value*100,3)+' %'}
$('scale').onchange=e=>{scale=+e.target.value;rebuild()}
$('density').oninput=e=>{bar(e.target);$('densityVal').textContent=e.target.value+' %'}
$('pattern').onchange=$('density').onchange=()=>{pause();slices=slicer(model.geometry.attributes.position.array,dims.z,h,+$('density').value,$('pattern').value);last=-1;seek(progress)};bar($('density'))
clicks('height',i=>{h=[.12,.2,.28][i];select('height',i);rebuild()})
clicks('rotate',i=>{source['rotate'+'XYZ'[i]](Math.PI/2);source.center();source.translate(0,0,-source.boundingBox.min.z);rebuild()})
clicks('views',i=>{view=i;last=-1;mode=0;seek(progress);frame()})
$('isolate').onchange=()=>{view=1;last=-1;seek(progress);frame()};$('head').onchange=$('ghost').onchange=()=>seek(progress)
$('focus').onclick=()=>{mode=1;frame()}
$('all').onclick=()=>{mode=2;view=0;last=-1;seek(progress);frame()}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():stage.requestFullscreen()
for(let k of [1,-1])$(k===1?'plus':'minus').onclick=()=>{camera.position.sub(controls.target).multiplyScalar(k===1?.79:1.26).add(controls.target);controls.update()}
function paint(c,b){color=c;model.material.color.set(c);last=-1;seek(progress);for(let o of $('colors').children)o.classList.toggle('picked',o===b)}
for(let c of ['#ff793c','#64dbce','#588dff','#b68aff','#f4f4ed','#292b31']){
 let b=document.createElement('button');b.style.background=c;b.title=c;b.onclick=()=>paint(c,b);if(c===color)b.className='picked';$('colors').insertBefore(b,$('custom'))
}
$('custom').oninput=e=>paint(e.target.value,e.target)
window.onkeydown=e=>{if(!$('video').open&&e.code==='Space'&&!e.repeat&&e.target.tagName!=='SELECT'){e.preventDefault();toggle()}}
async function read(file){
 if(!file)return
 try{
 if(file.size>100*1024*1024)throw Error('Файл больше 100 МБ')
 let data=await file.arrayBuffer(),ext=file.name.split('.').pop().toLowerCase(),a
 if(ext==='stl')a=new STLLoader().parse(data).attributes.position.array
 else if(ext==='obj'||ext==='3mf'){
 let root=ext==='obj'?new OBJLoader().parse(new TextDecoder().decode(data)):new ThreeMFLoader().parse(data)
 root.updateMatrixWorld(true)
 let arrays=[],length=0
 root.traverse(m=>{if(m.isMesh){let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld);let p=g.attributes.position.array;arrays.push(p);length+=p.length}})
 a=new Float32Array(length);let off=0;for(let p of arrays){a.set(p,off);off+=p.length}
 }else throw Error('Выберите STL, OBJ или 3MF')
 if(a.length>18000000)throw Error('Упростите модель до 2 млн треугольников')
 load(a,file.name,0)
 }catch(e){console.warn(e);msg(/^[А-Я]/.test(e.message)?e.message:'Не удалось прочитать модель. Попробуйте экспорт в STL.')}
}
$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>{read(e.target.files[0]);e.target.value=''}
window.ondragover=e=>{e.preventDefault();stage.classList.add('drag')}
window.ondragleave=()=>stage.classList.remove('drag')
window.ondrop=e=>{e.preventDefault();stage.classList.remove('drag');if(!$('video').open)read(e.dataTransfer.files[0])}
import {setupVideo} from './video.js'
setupVideo({scene,camera,controls,seek,pause,getProgress:()=>progress,refresh:invalidate})
changePrinter();demo();requestAnimationFrame(tick)
