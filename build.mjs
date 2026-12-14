import fs from 'node:fs'
import {build} from 'esbuild'
import {icons} from 'lucide'
let html=fs.readFileSync('ui.html','utf8').replace(/@([A-Z]\w*)/g,(_,name)=>{
let icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[name].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
return icon})
let js=(await build({entryPoints:['app.js'],bundle:true,minify:true,write:false})).outputFiles[0].text
fs.writeFileSync('Forma.html',html.replace('APP',()=>js.replace(/<\/script/gi,'<\\/script'))+'<!--'+['three','lucide','mp4-muxer','webm-muxer'].map(x=>fs.readFileSync('node_modules/'+x+'/LICENSE','utf8')).join('\n')+'-->')
