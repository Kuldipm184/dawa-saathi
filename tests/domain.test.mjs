import test from 'node:test'
import assert from 'node:assert/strict'
import '../ui/core.js'
import '../ui/family.js'
import '../ui/sample.js'
const {instant,wall,minute,day,id,plan,stats,stock,reminderTimes}=Dawa
const {create,enter,tick,operate,view,eligible}=Families
const zone='Asia/Kolkata',start='2026-12-09',base=instant(start+'T07:59',zone),at=base+minute
const item={name:'Example',dose:'Test',op:'save',rule:'daily',times:['08:00'],start,stock:6}
function scenario(extra={},join=true){
  const f=create('Test','owner',base,zone)
  operate(f,'owner',{op:'add',zone,lang:'hi',name:'Sample'},base)
  const p=f.people[0],pid=p.id
  const run=(op,t=base,u='owner')=>operate(f,u,{pid,...op},t)
  run({...item,...extra})
  if(join)enter(f,{role:'receiver',pid},null,base)
  const d=p.doses[0]
  const act=(status,t,extra={})=>run({op:'action',id:id(),when:t,status,key:d.id,...extra},t,pid)
  return {f,p,d,run,pid,act}
}
test('US gap advances to 03:00, fall fold selects the first occurrence',()=>{
  const z='America/Los_Angeles'
  assert.equal(wall(instant('2026-03-08T02:35',z),z),'2026-03-08T03:00')
  assert.equal(new Date(instant('2026-11-01T01:30',z)).toISOString(),'2026-11-01T08:30:00.000Z')
})
test('schedule in gap records the adjustment',()=>{
  const z='America/New_York',t=instant('2026-03-08T00:00',z)
  const p=Dawa.person({name:'X',lang:'en',zone:z})
  p.meds=[Dawa.validate({...item,start:'2026-03-08',times:['02:20']},t)]
  plan(p,t,0)
  assert.equal(p.doses[0].adjusted,true)
})
test('mixed schedule matches pilot date bounds and weekdays',()=>{
  const {p,run}=scenario({name:'Hair Rest',end:'2027-01-07'})
  for(const [name,days,end] of [['Hair Vitamin'],['Lotion',[1,3,5]],['Scalp oil',[2,4,6]],['Ketoconazole',[2,4,6]],['Nasal drops',null,'2026-12-29']])
    run({...item,name,days,rule:days?'days':'daily',end:end||'2027-01-07'})
  plan(p,base,45)
  assert.deepEqual(p.meds.map(m=>p.doses.filter(d=>d.med===m.id).length),[30,30,13,13,13,21])
})
test('every N days, deduplication, five minutes apart',()=>{
  const {p}=scenario({times:['08:00','08:05','08:00'],rule:'every',every:3})
  plan(p,base)
  assert.equal(p.doses.length,10)
  assert.equal(p.doses[1].at-p.doses[0].at,5*minute)
  assert.equal(p.doses[2].at-p.doses[0].at,3*day)
})
test('consent gates dose creation and caregiver alerts',()=>{
  const {p,f}=scenario({},false)
  tick(f,at+day)
  assert.equal(p.doses.length,0)
  assert.deepEqual(f.alerts,[])
  assert.throws(()=>enter(f,{role:'receiver',pid:'bad'},null,base))
})
for(const important of [false,true])test('alert sequence '+(important?'important':'normal'),()=>{
  const {f,d}=scenario({important})
  f.demo=true
  enter(f,{role:'viewer'},'other',base)
  const [a,b,c]=important?[15,30,60]:[30,60,120]
  assert.deepEqual(reminderTimes(d).map(t=>(t-at)/minute),important?[0,5]:[0,10,20])
  tick(f,at+minute)
  assert.ok(f.alerts.find(x=>x.kind==='backup'))
  tick(f,at+a*minute-1)
  assert.ok(!f.alerts.some(x=>x.kind==='primary'))
  tick(f,at+a*minute);tick(f,at+a*minute)
  assert.equal(f.alerts.filter(x=>x.kind==='primary').length,1)
  tick(f,at+b*minute)
  assert.ok(f.alerts.find(x=>x.kind==='secondary'))
  tick(f,at+c*minute)
  assert.equal(d.status,'missed')
  assert.equal(view(f,'owner',at+c*minute).alerts.length,0)
})
test('acknowledgment suppresses secondary escalation',()=>{
  const {f,run}=scenario()
  tick(f,at+30*minute)
  enter(f,{role:'viewer'},'other',at+31*minute)
  run({op:'ack',alert:f.alerts.find(x=>x.kind==='primary').id},at+32*minute)
  tick(f,at+61*minute)
  assert.ok(!f.alerts.some(x=>x.kind==='secondary'))
})
test('no duplicate refill decrement, latest action wins, retain all events',()=>{
  const {d,p,act,run,f}=scenario()
  const event=id()
  act('taken',at,{id:event});act('taken',at,{id:event})
  assert.equal(stock(p,p.meds[0]),5)
  run({...item,name:'Two'})
  tick(f,at)
  assert.ok(f.alerts.some(x=>x.kind==='refill'))
  act('skipped',at+minute)
  act('taken',at)
  assert.equal(stock(p,p.meds[0]),6)
  assert.equal(d.events.length,3)
  run({op:'refill',med:d.med,count:40},at+3*minute)
  assert.equal(stock(p,p.meds[0]),40)
})
test('offline action beats timeout, caregiver override tracked separately',()=>{
  const {f,d,pid,run}=scenario()
  tick(f,d.miss)
  assert.equal(d.status,'missed')
  run({op:'action',id:id(),key:d.id,when:at+minute,status:'taken'},d.miss+1000,pid)
  assert.equal(d.status,'taken')
  run({op:'action',id:id(),key:d.id,when:d.miss+2000,status:'taken'},d.miss+2000)
  assert.equal(d.status,'late');assert.equal(d.source,'caregiver')
  assert.equal(d.events.length,3)
})
test('paused schedule excludes doses through resume, editing keeps past',()=>{
  const {p,d,run,act}=scenario()
  act('taken',at)
  run({op:'pause',med:d.med,resume:'2026-12-12'},at+minute)
  assert.equal(p.doses[1].local,'2026-12-12T08:00')
  assert.equal(stats(p,7,at+day).percent,100)
  run({...item,med:d.med,times:['09:00']},at+2*minute)
  assert.equal(p.doses[0].at,at)
  assert.equal(p.doses[1].local,'2026-12-12T09:00')
})
test('snooze crosses midnight and preserves original scheduled day',()=>{
  const {d,act}=scenario({times:['23:55']})
  act('snoozed',d.at,{minutes:10})
  assert.equal(wall(reminderTimes(d)[0],zone),'2026-12-10T00:05')
})
test('care receiver quiet hours delay escalation, important overrides',()=>{
  for(const important of [true,false]){
    const {p,run}=scenario({times:['23:30'],important})
    run({op:'quiet',quiet:['22:00','07:00']})
    assert.equal(wall(p.doses[0].first,zone),important?'2026-12-09T23:45':'2026-12-10T07:30')
  }
})
test('caregiver quiet hours defer normal push and respect acknowledgments',()=>{
  const {f,run}=scenario()
  run({op:'prefs',quiet:['07:00','09:00'],push:true,zone,lang:'hi'})
  tick(f,at+30*minute)
  const a=f.alerts.find(x=>x.kind==='primary')
  assert.ok(!eligible(f,a,at+30*minute))
  assert.ok(eligible(f,a,at+60*minute))
  run({op:'ack',alert:a.id},at+61*minute)
  assert.ok(!eligible(f,a,at+61*minute))
})
test('private mode hides activity, blocks overrides and prevents retrospective sharing',()=>{
  const {f,pid,run,d}=scenario()
  run({op:'private',hours:1},at,pid)
  tick(f,at+35*minute)
  assert.equal(view(f,'owner',at).people[0].doses,undefined)
  assert.throws(()=>run({op:'action',key:d.id,status:'taken',id:id(),when:at},at))
  tick(f,at+65*minute)
  assert.ok(!view(f,'owner',at+65*minute).people[0].doses.some(x=>x.id===d.id))
  assert.ok(!f.alerts.some(x=>x.key===d.id))
  run({op:'leave'},at+66*minute,pid)
  assert.equal(f.people.length,0)
})
test('viewer cannot modify medicines, impersonate parent or confirm a dose',()=>{
  const {run,d,f}=scenario()
  f.demo=true;enter(f,{role:'viewer'},'viewer',base)
  for(const op of [item,{op:'test'},{op:'action',id:id(),key:d.id,when:at,status:'taken'}])assert.throws(()=>run(op,at,'viewer'))
})
test('travel to US preserves wall clock, clock skew visible',()=>{
  const {run,p,pid}=scenario()
  run({op:'device',zone:'America/New_York',clock:base-6*minute},base,pid)
  assert.equal(p.device.clock,-6)
  assert.equal(wall(p.doses[0].at,p.zone).slice(-5),'08:00')
  assert.equal(p.travel.from,zone)
})
test('trial starts on second medicine, weekly report issued once',()=>{
  const {run,f}=scenario()
  assert.equal(f.trial,undefined)
  run({...item,name:'Two'})
  assert.equal(f.trial,base)
  const sunday=instant('2026-12-13T09:00',zone)
  tick(f,sunday);tick(f,sunday+minute)
  assert.equal(f.alerts.filter(a=>a.kind==='weekly').length,1)
})
test('private mode does not erase earlier public history',()=>{
  const {p,pid,run,f,act,d}=scenario()
  act('taken',at)
  run({op:'private',hours:1},at+5*minute,pid)
  tick(f,at+10*minute);tick(f,at+70*minute)
  assert.equal(view(f,'owner',at+70*minute).people[0].doses[0].id,d.id)
  assert.equal(stock(p,p.meds[0]),5)
})
test('daily latency uses device receipts and keeps missing deliveries visible',()=>{
  const {p,pid,run}=scenario()
  run({op:'fired',key:p.doses[0].id,when:at+1000},at+minute,pid)
  const r=Dawa.reliability(p,[{pid,threshold:at,sent:at+5000,delivered:at+9000},{pid,threshold:at}],1,at+minute)[0]
  assert.deepEqual(r,{dt:start,due:1,ok:1,alerts:2,sent:1,receipts:1,p95:9})
})
test('caregiver profile correction validates international phone format',()=>{
  const {p,run}=scenario()
  run({op:'profile',name:'Demo',phone:'+12025550123'})
  assert.equal(p.name,'Demo')
  assert.throws(()=>run({op:'profile',name:'Demo',phone:'invalid'}))
})
