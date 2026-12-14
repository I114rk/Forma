export function slicer(a,H,h,density,pattern){
 const count=Math.max(1,Math.ceil(H/h-1e-6)), bins=Array.from({length:Math.ceil(count/32)},()=>[]),large=[],cache=new Map()
 for(let i=0;i<a.length;i+=9){
 let low=Math.max(0,Math.floor(Math.min(a[i+2],a[i+5],a[i+8])/(32*h))),high=Math.min(bins.length-1,Math.floor(Math.max(a[i+2],a[i+5],a[i+8])/(32*h)))
 if(high-low>8)large.push(i);else for(let j=low;j<=high;j++) bins[j].push(i)
 }
 function get(n){
 if(cache.has(n))return cache.get(n)
 let z=(n*h+Math.min(H,(n+1)*h))*.5, lines=[],ends=new Map(),rows=new Map(),paths=[],dist=0,x=0,y=0
 const solid=n<3||n>=count-3||density===100
 const angles=solid||pattern==='lines'?[n%2?45:-45]:pattern==='tri'?[0,60,120]:[45,-45]
 const spacing=solid?.45:45*angles.length/density
 const passes=angles.map(deg=>[Math.cos(deg*Math.PI/180),Math.sin(deg*Math.PI/180)])
 function key(x,y){return Math.round(x*10000)*10000000+Math.round(y*10000)}
 function cut(i){
 let x1,y1
 for(let k=i;k<i+9;k+=3){
 let j=k===i+6?i:k+3
 if((a[k+2]>z)===(a[j+2]>z))continue
 let t=(z-a[k+2])/(a[j+2]-a[k+2]),u=a[k]+t*(a[j]-a[k]),v=a[k+1]+t*(a[j+1]-a[k+1])
 if(x1===undefined){x1=u;y1=v;continue}
 let l=[x1,y1,u,v]
 let b=key(x1,y1),c=key(u,v)
 if(b===c)return
 lines.push(l)
 for(let p of [b,c]){if(!ends.has(p))ends.set(p,[]);ends.get(p).push(l)}
 return
 }}
 bins[n>>5].forEach(cut);large.forEach(cut)
 function move(u,v,draw){
 let len=Math.hypot(u-x,v-y)
 if(len>.00001){dist+=draw?len:len*.4;paths.push([x,y,u,v,dist,draw])}
 x=u;y=v
 }
 for(let first of lines){
 if(first.used)continue
 move(first[0],first[1],false)
 let l=first
 while(l){l.used=true;let k=key(x,y)===key(l[0],l[1])?2:0
 move(l[k],l[k+1],true);l=ends.get(key(x,y))?.find(s=>!s.used)}
 }
 let wallCount=paths.length
 if(isFinite(spacing))for(let [c,s] of passes){
 rows.clear()
 for(let [x1,y1,x2,y2] of lines){
 let X=x1*c+y1*s,Y=y1*c-x1*s,U=x2*c+y2*s,V=y2*c-x2*s
 for(let r=Math.ceil(Math.min(Y,V)/spacing);r*spacing<Math.max(Y,V);r++){
 if(!rows.has(r))rows.set(r,[])
 rows.get(r).push(X+(U-X)*(r*spacing-Y)/(V-Y))
 }}
 for(let r of [...rows.keys()].sort((a,b)=>a-b)){
 let xs=rows.get(r).sort((a,b)=>a-b)
 if(r%2)xs.reverse()
 for(let j=0;j+1<xs.length;j+=2)for(let k=0;k<2;k++){
 let u=xs[j+k],v=r*spacing
 move(u*c-v*s,u*s+v*c,!!k)
 }}
 }
 let result={wallCount,paths,dist:Math.max(dist,1)}
 if(cache.size>=12)cache.delete(cache.keys().next().value)
 cache.set(n,result);return result
 }
 return {get,count}
}
