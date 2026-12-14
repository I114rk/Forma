import * as T from 'three'
import * as mp4 from 'mp4-muxer'
import * as webm from 'webm-muxer'
const $=id=>document.getElementById(id)
export function setupVideo({scene,camera,controls,seek,pause,getProgress,refresh}){
 let renderer,cam,base,original,abort=false,busy=false,url,config,version=0
 let dialog=$('video'),report=$('report'),save=$('save'),meter=$('meter')
 function draw(f){
 cam.position.copy(base)
 if($('orbit').checked){
 let rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),2*Math.PI*f)
 cam.position.sub(controls.target).applyQuaternion(rot).add(controls.target)
 cam.quaternion.copy(camera.quaternion).premultiply(rot)
 }
 renderer.render(scene,cam)
 }
 async function preview(){
 let serial=++version
 $('start').disabled=true;report.textContent='';save.hidden=true
 let [width,height]=$('resolution').value.split('x').map(Number)
 renderer.setSize(width,height,false)
 cam=camera.clone();cam.clearViewOffset();cam.aspect=width/height;cam.updateProjectionMatrix()
 base=camera.position.clone().sub(controls.target).multiplyScalar(Math.max(1,1/cam.aspect)).add(controls.target)
 draw(0)
 if(!window.VideoEncoder){report.textContent='Для экспорта откройте файл в актуальном Chrome или Edge с поддержкой WebCodecs.';return}
 let configs=await Promise.all(['avc1.420028','vp09.00.41.08'].map(async codec=>{
 let c={codec,width,height,framerate:30,bitrate:width*height>1500000?11500000:6200000}
 if(codec.startsWith('avc'))c.avc={format:'avc'}
 try{if((await VideoEncoder.isConfigSupported(c)).supported)return c}catch{}
 }))
 if(serial!==version)return
 let dropdown=$('format')
 configs.forEach((v,i)=>dropdown.options[i].disabled=!v)
 if(!configs[dropdown.selectedIndex])dropdown.selectedIndex=configs.findIndex(Boolean)
 config=configs[dropdown.selectedIndex]
 if(!config){report.textContent='Браузер не поддерживает кодирование. Попробуйте Chrome или Edge.';return}
 if(!configs[0])report.textContent='В этом браузере доступен экспорт WebM. Для MP4 нужен кодировщик H.264.'
 $('start').disabled=false
 }
 $('export').onclick=()=>{
 pause();original=getProgress();seek(original)
 if(!renderer){
 renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.localClippingEnabled=true;renderer.setClearColor(0x1b222d);$('screen').append(renderer.domElement)
 }
 $('part').disabled=original>=1;$('part').checked=false
 dialog.showModal();preview()
 }
 for(let name of ['format','resolution','duration','orbit','part'])$(name).onchange=preview
 $('stop').onclick=()=>abort=true
 $('close').onclick=()=>busy?abort=true:dialog.close()
 dialog.oncancel=e=>{if(busy){e.preventDefault();abort=true}}
 $('start').onclick=async()=>{
 if(!config||busy)return
 busy=true;abort=false
 let encoder,problem
 let ext=$('format').value,isMP4=ext==='mp4',lib=isMP4?mp4:webm
 let frames=30*Number($('duration').value),start=$('part').checked?original:0
 $('settings').hidden=$('start').hidden=save.hidden=true
 meter.hidden=$('stop').hidden=false;meter.value=0;report.textContent='Подготовка кадров…'
 try{
 let target=new lib.ArrayBufferTarget()
 let mux=new lib.Muxer({target,video:{codec:isMP4?'avc':'V_VP9',width:config.width,height:config.height,frameRate:30},...(isMP4?{fastStart:'in-memory'}:{})})
 encoder=new VideoEncoder({output:(chunk,meta)=>{try{mux.addVideoChunk(chunk,meta)}catch(e){problem=e}},error:e=>problem=e})
 encoder.configure(config)
 for(let i=0;i<frames;i++){
 if(abort||problem)break
 let f=i/(frames-1)
 seek(start+(1-start)*Math.min(1,f/.95));draw(f)
 let frame=new VideoFrame(renderer.domElement,{timestamp:Math.round(i*1e6/30),duration:Math.round((i+1)*1e6/30)-Math.round(i*1e6/30)})
 try{encoder.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}
 meter.value=(i+1)/frames;report.textContent='Создание видео · '+Math.round(meter.value*100)+' % · Кадр '+(i+1)+' из '+frames
 if(i%3===0)await new Promise(r=>setTimeout(r,0))
 while(encoder.encodeQueueSize>4&&!abort&&!problem)await new Promise(r=>setTimeout(r,8))
 }
 if(problem)throw problem
 if(!abort){
 await encoder.flush();if(problem)throw problem
 if(!abort){
 mux.finalize()
 let blob=new Blob([target.buffer],{type:'video/'+ext})
 if(url)URL.revokeObjectURL(url)
 url=URL.createObjectURL(blob);save.href=url;save.download='Forma-'+$('name').textContent.replace(/\.[^.]+$/,'')+'.'+ext;save.hidden=false
 report.textContent='Готово · '+ext.toUpperCase()+' · '+(blob.size/1048576).toFixed(1)+' МБ'
 save.click()
 }}
 if(abort)report.textContent='Экспорт отменён'
 }catch(e){console.error(e);report.textContent='Ошибка экспорта. Попробуйте другой формат или меньшее разрешение.'}
 finally{
 if(encoder&&encoder.state!=='closed')encoder.close()
 busy=false;seek(original);draw(0);refresh()
 $('settings').hidden=$('start').hidden=false;meter.hidden=$('stop').hidden=true
 }
 }
}
