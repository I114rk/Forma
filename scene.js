import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
export const $=id=>document.getElementById(id),stage=$('stage'),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,5000),V=T.Vector3
let renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.localClippingEnabled=true
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8))
stage.prepend(renderer.domElement)
camera.up.set(0,0,1)
export const controls=new OrbitControls(camera,renderer.domElement)
controls.minDistance=2;controls.maxDistance=2000
scene.add(new T.HemisphereLight(0xfffaff,0x939cbb,1.55))
function light(x,y,z,c,p){let l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)}
light(-4,-5,7,0xfff3e5,2.25);light(2,4,4,0xc0eaff,3);light(4,-2,1,0xc0d7ff,.45)
export const posts=new T.Group();scene.add(posts)
export const machine=new T.Group(),rail=new T.Group(),tool=new T.Group()
scene.add(machine,rail);rail.add(tool)
export function free(g){g.traverse(m=>{if(m.isInstancedMesh)m.dispose();m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()});g.removeFromParent()}
const black=0x171c23,steel=0x767f8b,dark=0x303743,mint=0x62ead4
function add(g,geo,c,x,y,z){let obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.48,metalness:.22}));obj.position.set(x,y,z);g.add(obj);return obj}
function box(g,x,y,z,w,d,h,c,r=0){return add(g,r?new RoundedBoxGeometry(w,d,h,2,r):new T.BoxGeometry(w,d,h),c,x,y,z)}
function cyl(g,x,y,z,r,h,c,r2=r){let m=add(g,new T.CylinderGeometry(r,r2,h,48),c,x,y,z);m.rotation.x=Math.PI/2;return m}
function rod(g,x,y,z,len,r,c){let m=cyl(g,x,y,z,r,len,c);m.rotation.z=Math.PI/2;return m}
function fan(y,z,r,h,c){return add(tool,new T.CylinderGeometry(r,r,h,48),c,0,y,z)}
function label(g,s,x,y,z,w,h,color){
 let cv=document.createElement('canvas');cv.width=512;cv.height=96;let ctx=cv.getContext('2d');ctx.fillStyle=color;ctx.font='bold 70px Arial';ctx.textAlign='center';ctx.fillText(s,256,73)
 let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true}));m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m)
}
export function printer(W,H,id){
 for(let group of [machine,tool,rail,posts])for(let o of [...group.children])if(o!==tool)free(o)
 let a=W/2,accent=[0xf8a150,mint,0x9286ff][id],body=[0x374458,0xe2e6ee,0x464859][id]
 box(machine,0,0,-23,W+37,W+18,24,black,5)
 box(machine,0,0,-12,W+28,W+10,4,dark,1)
 box(machine,0,0,-5.5,W+4,W+4,9,0x414951,2)
 box(machine,0,0,-.55,W,W,1,0x252c34)
 label(machine,['F O R M A    M1','F O R M A    S2','F O R M A    XL'][id],-a+34,-a-9.1,-23,72,8,'#dfe9fb')
 box(machine,a-17,-a-9.2,-23,24,.6,2,accent,.2)
 let pts=[]
 for(let i=0;i<=W;i+=10){let k=i-a;pts.push(k,-a,0,k,a,0,-a,k,0,a,k,0)}
 let grid=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.LineBasicMaterial({color:0xb1c3d9,transparent:true,opacity:.27}));machine.add(grid)
 for(let s of [-1,1])for(let t of [-1,1]){
 let x=s*(a-5),y=t*(a-5)
 for(let k=0;k<2;k++)box(machine,x-(k?0:s*5),y-(k?t*5:0),.06,k?.8:10,k?10:.8,.1,steel)
 cyl(machine,s*(a+9),t*(a-5),-9,3,3,steel)
 }
 for(let s of id===0?[-1]:[-1,1]){
 let x=s*(a+19)
 for(let y of id===2?[-a-5,a+5]:[24]){
 box(posts,x,y,H/2+21,19,23,H+100,dark,2)
 for(let q of [-1,1])box(posts,x+q*5,y-11.6,H/2+21,2.6,.5,H+98,black)
 box(posts,x,y-12,H/2+21,3,1,H+94,steel)
 box(posts,x,y,H+72,20,24,4,accent,1)
 }
 box(rail,x,24,26,23,31,34,black,3)
 if(id===2)box(rail,x,0,27,17,W+34,16,steel,1)
 }
 if(id!==0)box(posts,0,id===2?a+5:24,H+60,W+33,18,21,dark,2)
 box(rail,0,25,27,W+32,15,21,black,1)
 for(let z of [21,33])rod(rail,0,16,z,W+34,2.5,steel)
 box(rail,0,15,27,W+34,2,3,0x4b515d)
 cyl(tool,0,0,2.6,3,5,0xeaa545,.35)
 cyl(tool,0,0,6,4.4,3,0xeaa545)
 box(tool,0,0,10,15,14,6,black,1)
 box(tool,0,0,29,36,32,34,black,4)
 box(tool,0,-2,32,39,30,34,body,4)
 box(tool,0,-16,33,30,4,29,dark,3)
 fan(-18,33,12.5,2,steel);fan(-19,33,11.6,1,black)
 for(let i=0;i<9;i++){let b=i*2*Math.PI/9;let m=box(tool,6.8*Math.sin(b),-19.6,33+6.8*Math.cos(b),3,.7,7,0x343b46,.3);m.rotation.y=b+.45}
 fan(-20,33,4.5,1,black);fan(-20.6,33,2,.4,accent)
 for(let s of [-1,1])for(let t of [-1,1])add(tool,new T.CylinderGeometry(1,1,1,8),steel,s*12,-18.3,33+t*11.7)
 for(let i=0;i<5;i++)box(tool,19.5,-8+i*3.1,34,.5,1.5,15,black,.2)
 box(tool,0,-17.1,16.9,17,.6,1.3,accent,.3)
 cyl(tool,0,0,51,5,5,black);cyl(tool,0,0,54,4,2,accent)
 let tube=new T.CatmullRomCurve3([[0,0,54],[1,1,74],[-10,9,98],[-44,32,105],[-78,45,76],[-88,42,30]].map(p=>new V(...p)))
 add(tool,new T.TubeGeometry(tube,48,2.1,12),0xadb9ca,0,0,0)
 let glow=new T.PointLight(0xffdca1,50,16);glow.position.set(0,-3,3);tool.add(glow)
}
let shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=256
let ctx=shadowCanvas.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128);grad.addColorStop(0,'#000e');grad.addColorStop(.6,'#0008');grad.addColorStop(1,'#0000');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
export const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}))
shadow.position.z=.09;scene.add(shadow)
let dirty=true
export function invalidate(){dirty=true}
controls.addEventListener('change',invalidate)
new ResizeObserver(()=>{camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);invalidate()}).observe(stage)
let ax=$('axis');ax.width=ax.height=144
export function render(){
 if(!dirty)return;dirty=false
 let c=ax.getContext('2d');c.clearRect(0,0,144,144);c.lineWidth=3;c.font='bold 21px Arial';c.textAlign='center'
 ;['X','Y','Z'].forEach((t,i)=>{let v=new V().setComponent(i,1).applyQuaternion(camera.quaternion.clone().invert());if(Math.hypot(v.x,v.y)<.2)return;c.fillStyle=c.strokeStyle=['#ff8282','#76e5a1','#83bfff'][i];c.beginPath();c.moveTo(72,72);c.lineTo(72+42*v.x,72-42*v.y);c.stroke();c.fillText(t,72+58*v.x,79-58*v.y)})
 renderer.render(scene,camera)
}
