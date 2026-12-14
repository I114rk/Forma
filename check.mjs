import {slicer} from './slice.js'
import {BoxGeometry} from 'three'
import assert from 'node:assert/strict'
let cube=w=>new BoxGeometry(w,w,10).translate(0,0,5).toNonIndexed().attributes.position.array
let a=new Float32Array([...cube(40),...cube(10)])
for(let pattern of ['lines','grid','tri']){
let last=-1
for(let d of [0,20,50,100]){
let s=slicer(a,10,.2,d,pattern),layer=s.get(25)
let len=0
for(let [x,y,u,v,,draw] of layer.paths.slice(layer.wallCount)){
if(!draw)continue
len+=Math.hypot(u-x,v-y)
for(let t=0;t<=100;t++){
let r=Math.max(Math.abs(x+(u-x)*t/100),Math.abs(y+(v-y)*t/100))
assert(r>=4.999&&r<=20.001)
}}
assert(len>last);last=len;console.log(pattern,d,Math.round(len))
}}
