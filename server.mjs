import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,randomInt,createCipheriv,createDecipheriv,createHmac} from 'node:crypto'
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {verify,push} from './providers.mjs'
import './ui/core.js'
import './ui/family.js'
import './ui/sample.js'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const env=process.env,live=env.MODE==='live',port=Number(env.PORT||8787)
const {id,minute,day,assert}=Dawa
const data=env.DATA_DIR||'data'
mkdirSync(data,{recursive:true,mode:0o700})
if(live)assert(/^https:\/\/[\w.:-]+$/.test(env.PUBLIC_URL)&&env.MASTER_KEY&&env.VERIFY_SID&&env.TWILIO_TOKEN&&env.TWILIO_SID,'Live environment incomplete')
if(!live&&!env.MASTER_KEY&&!existsSync(data+'/demo.key'))writeFileSync(data+'/demo.key',randomBytes(32).toString('hex'),{mode:0o600})
const key=Buffer.from(env.MASTER_KEY||readFileSync(data+'/demo.key','utf8'),'hex')
assert(key.length===32,'Use 32 random bytes in hex')
const hash=x=>createHmac('sha256',key).update(x).digest('hex')
const db=new DatabaseSync(data+'/store.sqlite')
db.exec('PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS vault(k TEXT PRIMARY KEY,v BLOB NOT NULL)')
const read=db.prepare('SELECT v FROM vault WHERE k=?'),save=db.prepare('INSERT OR REPLACE INTO vault VALUES(?,?)'),remove=db.prepare('DELETE FROM vault WHERE k=?')
function put(k,obj){
  const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv)
  c.setAAD(Buffer.from(k))
  const bytes=Buffer.concat([c.update(JSON.stringify(obj)),c.final()])
  save.run(k,Buffer.concat([iv,c.getAuthTag(),bytes]))
}
function get(k){
  const v=read.get(k)?.v
  if(!v)return
  const c=createDecipheriv('aes-256-gcm',key,v.slice(0,12))
  c.setAAD(Buffer.from(k));c.setAuthTag(v.slice(12,28))
  return JSON.parse(Buffer.concat([c.update(v.slice(28)),c.final()]))
}
function keys(prefix){return db.prepare('SELECT k FROM vault WHERE k LIKE ?').all(prefix+':%').map(r=>r.k)}
const del=k=>remove.run(k)
function transact(fn){
  db.exec('BEGIN IMMEDIATE')
  try{const x=fn();db.exec('COMMIT');return x}catch(e){db.exec('ROLLBACK');throw e}
}
function limit(scope,max,period){
  const k='rate:'+hash(scope),now=Date.now()
  const r=get(k)
  assert(!r||r.expires<=now||r.n<max,'Too many attempts. Try later.')
  put(k,!r||r.expires<=now?{expires:now+period,n:1}:{...r,n:r.n+1})
}
function issue(f,uid,now){
  const token=randomBytes(32).toString('base64url')
  put('session:'+hash(token),{fid:f.id,uid,expires:now+90*day})
  put('family:'+f.id,f)
  return {token,state:Families.view(f,uid,now)}
}
function purge(fid,uid){
  for(const type of ['session','invite','device','account']){
    for(const k of keys(type)){
      const r=get(k)
      if(r.fid===fid&&(!uid||uid===r.uid||uid===r.pid))del(k)
    }
  }
  if(!uid)del('family:'+fid)
}
function inviteFor(a,now){
  assert(/^\d{6}$/.test(a.code),'Invalid code')
  const k='invite:'+hash(a.code),i=get(k)
  assert(i&&i.expires>now,'Invite expired or incorrect')
  return [k,i]
}
function login(a,now){
  const account='account:'+hash(a.phone),old=get(account)
  const uid=old?.uid||id()
  let f
  if(a.invite){
    assert(!old,'Already in a family')
    const [k,i]=inviteFor({code:a.invite},now)
    assert(i.role!=='receiver','Use parent sign-in')
    f=get('family:'+i.fid)
    Families.enter(f,i,uid,now);del(k)
  }else f=old?get('family:'+old.fid):Families.create(a.name,uid,now,a.zone)
  put(account,{fid:f.id,uid,phone:a.phone})
  return issue(f,uid,now)
}
function processOp(a,token,now){
  if(!live&&a.op==='demo'){
    const uid=id(),f=exampleFamily(uid,now)
    return issue(f,uid,now)
  }
  if(a.op==='resolve'||a.op==='join'){
    const [k,i]=inviteFor(a,now),f=get('family:'+i.fid)
    assert(i.role==='receiver'&&f.people.some(p=>p.id===i.pid&&!p.consent),'Invite unavailable')
    if(a.op==='resolve')return {family:f.name,lang:f.people.find(p=>p.id===i.pid).lang}
    assert(a.consent===true,'Consent required')
    const uid=Families.enter(f,i,null,now)
    f.people.find(p=>p.id===uid).lang=a.lang==='en'?'en':'hi'
    del(k);return issue(f,uid,now)
  }
  const sk='session:'+hash(token),s=get(sk)
  assert(s&&s.expires>now,'Signed out')
  const f=get('family:'+s.fid),uid=s.uid,u=f?.members.find(m=>m.uid===uid)
  assert(f&&(u||f.people.some(p=>p.id===uid&&p.consent)),'Signed out')
  let extra={}
  if(a.op==='logout'){
    del(sk)
    for(const k of keys('device'))if(get(k).session===sk)del(k)
    return {}
  }
  if(a.op==='delete'){
    if(uid===f.owner){purge(f.id);return {}}
    assert(u)
    f.members=f.members.filter(m=>m.uid!==uid)
    f.alerts=f.alerts.filter(x=>x.uid!==uid)
    f.audit=f.audit.filter(x=>x.uid!==uid)
    purge(f.id,uid);put('family:'+f.id,f);return {}
  }
  if(a.op==='invite'){
    const role=a.role||'receiver'
    assert(u?.role==='admin'&&['admin','viewer','receiver'].includes(role))
    if(role==='receiver')assert(f.people.some(p=>p.id===a.pid&&!p.consent),'Already joined')
    else assert(Families.premium(f,now),'Family plan required')
    for(const k of keys('invite')){
      const r=get(k)
      if(r.fid===f.id&&r.pid===a.pid&&r.role===role)del(k)
    }
    let code
    do code=String(randomInt(1000000)).padStart(6,'0')
    while(get('invite:'+hash(code)))
    put('invite:'+hash(code),{fid:f.id,uid,pid:a.pid,role,expires:now+30*minute})
    extra={code}
  }else if(a.op==='register'){
    assert(['ios','android'].includes(a.platform)&&/^[\w:.\-]{20,500}$/.test(a.token))
    for(const k of keys('device'))if(get(k).session===sk)del(k)
    put('device:'+hash(a.token),{session:sk,uid,fid:f.id,platform:a.platform,token:a.token,expires:s.expires})
  }else if(a.op==='receipt'){
    const alert=f.alerts.find(x=>x.uid===uid&&x.id===a.alert)
    if(alert)alert.delivered??=now
  }else if(!['state','export'].includes(a.op)){
    Families.operate(f,uid,a,now)
    if(a.op==='leave'){purge(f.id,uid);put('family:'+f.id,f);return {}}
  }
  Families.tick(f,now)
  if(u)f.audit.push({at:now,uid,op:a.op,people:f.people.filter(p=>p.consent&&!(p.privateUntil>now)).map(p=>p.id)})
  const state=Families.view(f,uid,now,a.op==='export')
  if(a.op==='export')state.account=getAccount(f.id,uid)
  put('family:'+f.id,f)
  return {state,...extra}
}
function getAccount(fid,uid){
  return keys('account').map(get).find(x=>x.fid===fid&&x.uid===uid)
}
async function api(a,token,ip){
  const now=Date.now()
  if(a.op==='config')return {demo:!live,url:env.PUBLIC_URL||''}
  if(a.op==='resolve'||a.op==='join'||a.invite)limit(ip+'invite',15,15*minute)
  if(a.op==='otp'||a.op==='login'){
    assert(/^\+[1-9]\d{7,14}$/.test(a.phone),'Include country code')
    limit(ip+a.op,20,15*minute)
    limit(a.phone+a.op,6,10*minute)
    const k='otp:'+hash(a.phone)
    if(a.op==='otp'){
      if(live){assert(await verify(a.phone),'Could not send code');return {}}
      const code=String(randomInt(100000,1000000))
      put(k,{code,expires:now+5*minute})
      return {code}
    }
    assert(/^\d{6}$/.test(a.code)&& (live?await verify(a.phone,a.code):get(k)?.code===a.code&&get(k).expires>now),'Check your code')
    del(k)
    return transact(()=>login(a,Date.now()))
  }
  if(a.op==='invite')limit(ip+'create',30,60*minute)
  return transact(()=>processOp(a,token,now))
}
const mime={'index.html':'text/html','style.css':'text/css','core.js':'text/javascript','family.js':'text/javascript','app.js':'text/javascript','qr.js':'text/javascript','config.js':'text/javascript'}
const origins=[env.PUBLIC_URL,'https://appassets.androidplatform.net','null','http://127.0.0.1:'+port,'http://localhost:'+port].filter(Boolean)
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'")
  try{
    if(req.url==='/api'){
      const origin=req.headers.origin
      assert(!origin||origins.includes(origin),'Origin denied')
      if(origin)res.setHeader('Access-Control-Allow-Origin',origin)
      res.setHeader('Access-Control-Allow-Headers','authorization, content-type')
      res.setHeader('Access-Control-Allow-Methods','POST')
      if(req.method==='OPTIONS'){res.writeHead(204);res.end();return}
      assert(req.method==='POST'&&req.headers['content-type']==='application/json')
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req){body+=chunk;assert(body.length<24000)}
      const ip=live?req.headers['x-real-ip']||req.socket.remoteAddress:req.socket.remoteAddress
      const result=await api(JSON.parse(body),String(req.headers.authorization||'').slice(7),ip)
      res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result));return
    }
    const path=req.url.split('?')[0],file=path==='/'?'index.html':path.slice(1)
    if(!Object.hasOwn(mime,file)){res.writeHead(404);res.end();return}
    res.setHeader('Content-Type',mime[file]+'; charset=utf-8')
    res.end(readFileSync('ui/'+file))
  }catch(e){
    const msg=/^[a-zA-Z][a-zA-Z .]{1,64}$/.test(e.message)?e.message:'Request failed'
    res.writeHead(msg==='Signed out'?401:400,{'Content-Type':'application/json'})
    res.end(JSON.stringify({error:msg}))
  }
}).listen(port,'127.0.0.1',()=>console.log('Dawa Saathi • http://127.0.0.1:'+port))
async function dispatch(fid,a,devices,hi){
  const results=await Promise.allSettled(devices.map(d=>push(d,a,hi)))
  const f=get(fid),row=f?.alerts.find(x=>x.id===a.id)
  if(!row)return
  if(results.some(r=>r.status==='fulfilled'))row.sent=Date.now()
  else row.retry=Date.now()+minute
  put(fid,f)
}
function sweep(){
  const now=Date.now()
  for(const prefix of ['rate','invite','otp','session','device'])for(const k of keys(prefix))if(get(k).expires<=now)del(k)
  const devices=keys('device').map(get)
  for(const k of keys('family')){
    const f=get(k)
    Families.tick(f,now)
    for(const a of f.alerts)if(Families.eligible(f,a,now)){
      const ds=devices.filter(d=>d.fid===f.id&&d.uid===a.uid)
      if(!ds.length)continue
      a.retry=now+minute
      const user=[...f.members,...f.people].find(m=>(m.uid||m.id)===a.uid)
      dispatch(k,a,ds,user.lang==='hi').catch(()=>console.warn('Delivery check failed'))
    }
    put(k,f)
  }
}
sweep()
setInterval(sweep,20000)
