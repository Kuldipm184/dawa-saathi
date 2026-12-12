import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('two client API, consent, sharing, restart, isolated families and erasure',async ctx=>{
  const dir=mkdtempSync(join(tmpdir(),'saathi-')),port=22000+Math.floor(Math.random()*15000)
  let child
  async function start(){
    child=spawn(process.execPath,['server.mjs'],{env:{MODE:'demo',PORT:port,DATA_DIR:dir},stdio:['ignore','pipe','inherit']})
    await once(child.stdout,'data')
  }
  async function stop(){child.kill();await once(child,'exit')}
  ctx.after(async()=>{if(child.exitCode===null&&!child.killed)await stop();rmSync(dir,{recursive:true,force:true})})
  await start()
  const post=async (op,a={},token='')=>{
    const res=await fetch('http://127.0.0.1:'+port+'/api',{method:'POST',headers:{'Content-Type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({op,...a})})
    const r=await res.json()
    if(!res.ok)throw Error(r.error)
    return r
  }
  async function login(phone,invite){
    const {code}=await post('otp',{phone})
    const args={phone,code,zone:'UTC',name:'Fictional Household',invite}
    const result=await post('login',args)
    await assert.rejects(post('login',args))
    return result.token
  }
  const owner=await login('+12025550111'),other=await login('+12025550112')
  const add=await post('add',{name:'Test Member',lang:'hi',zone:'Asia/Kolkata'},owner)
  const pid=add.state.people[0].id
  const med={name:'Fictional A',dose:'Demo',start:new Date().toISOString().slice(0,10),times:['09:00'],rule:'daily',pid}
  await assert.rejects(post('save',med,other))
  await post('save',med,owner)
  const saved=await post('save',{...med,name:'Fictional B'},owner)
  assert.equal(saved.state.people[0].doses.length,0)
  const {code}=await post('invite',{pid},owner)
  await assert.rejects(post('join',{code,consent:false}))
  const parent=await post('join',{code,consent:true,lang:'hi'})
  assert.ok(parent.state.people[0].doses.length)
  await assert.rejects(post('join',{code,consent:true}))
  await assert.rejects(post('save',med,parent.token))
  await post('test',{pid},parent.token)
  const co=await post('invite',{role:'viewer'},owner)
  const viewer=await login('+12025550113',co.code)
  await assert.rejects(post('save',med,viewer))
  assert.ok((await post('state',{},viewer)).state.people[0].test)
  await post('private',{pid,hours:8},parent.token)
  await stop()
  assert.ok(!readFileSync(dir+'/store.sqlite').includes(Buffer.from('Fictional A')))
  await start()
  assert.equal((await post('state',{},owner)).state.people[0].private,true)
  assert.ok(!(await post('export',{},viewer)).state.people[0].doses)
  await post('leave',{pid},parent.token)
  await assert.rejects(post('state',{},parent.token))
  assert.equal((await post('state',{},owner)).state.people.length,0)
  await post('delete',{},owner)
  await assert.rejects(post('state',{},owner))
  await assert.rejects(post('state',{},viewer))
  assert.ok((await post('state',{},other)).state.owner)
})
