import {readFileSync as read,writeFileSync as write,readdirSync,mkdirSync,copyFileSync} from 'node:fs'
const dir='vendor/QRCode/'
const modules=readdirSync(dir).map(f=>JSON.stringify('./'+f.slice(0,-3))+':function(module,require){\n'+read(dir+f,'utf8')+'\n}').join(',\n')
write('ui/qr.js',`(()=>{const modules={${modules}},cache={};function req(s){if(!cache[s]){const m={};modules[s](m,req);cache[s]=m.exports}return cache[s]}globalThis.QR=req('./index')})()`)
if(process.argv.includes('--native')&&!process.env.PUBLIC_URL)throw Error('PUBLIC_URL is required for a native build')
if(process.env.PUBLIC_URL){
  const url=process.env.PUBLIC_URL
  if(!/^https:\/\/[\w.:-]+$/.test(url))throw Error('Use an HTTPS origin without trailing slash')
  for(const d of ['android/app/src/main/assets/','ios/Saathi/Web/']){
    mkdirSync(d,{recursive:true})
    for(const f of ['index.html','core.js','family.js','style.css','qr.js','app.js'])copyFileSync('ui/'+f,d+f)
    write(d+'config.js','globalThis.API='+JSON.stringify(url))
  }
}
if(!process.argv.includes('--native')){
  const content=f=>read('ui/'+f,'utf8')
  const html=content('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+content('style.css')+'</style>')
    .replace(/<script src="(.*?)"><\/script>/g,(_,f)=>'<script>\n'+(f==='app.js'?content('sample.js')+'\n'+content('sandbox.js')+'\n':'')+content(f)+'\n</script>')
  write('../Dawa-Saathi-Demo.html',html)
}
