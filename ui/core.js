// Pure domain functions shared by the server, offline client and isolated preview.
globalThis.Dawa = (() => {
  const minute=60000, day=1440*minute
  const id=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
  const assert=(ok,msg='Invalid request')=>{if(!ok)throw Error(msg)}
  const formats=new Map()
  function wall(t,z){
    if(!formats.has(z)){
      if(formats.size>100) formats.clear()
      formats.set(z,new Intl.DateTimeFormat('sv-SE',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))
    }
    return formats.get(z).format(t).replace(' ','T')
  }
  const date=(t,z)=>wall(t,z).slice(0,10)
  const shift=(d,n)=>new Date(Date.parse(d)+day*n).toISOString().slice(0,10)
  const dow=d=>new Date(d).getUTCDay()
  // Find the first occurrence in a fold, and advance through a gap minute by minute.
  function instant(local,z){
    const naive=Date.parse(local+'Z')
    const offsets=[...new Set([-day,0,day].map(i=>Date.parse(wall(naive+i,z)+'Z')-naive-i))].sort((a,b)=>b-a)
    for(let i=0;i<=1440;i++){
      const at=naive+i*minute
      for(const off of offsets) if(wall(at-off,z)===new Date(at).toISOString().slice(0,16))return at-off
    }
    throw Error('Invalid time')
  }
  const taken=d=>['taken','late'].includes(d.status)
  const open=d=>['pending','snoozed'].includes(d.status)
  const quiet=(h,q)=>!!(q?.[0]&&q[1]&&(q[0]<q[1]?h>=q[0]&&h<q[1]:q[0]>q[1]&&(h>=q[0]||h<q[1])))
  function wake(t,z,q){
    const [dt,h]=wall(t,z).split('T')
    return quiet(h,q)?instant(shift(dt,+(h>=q[1]))+'T'+q[1],z):t
  }
  function schedule(m,d){
    return !m.removed && d>=m.start && (!m.end||d<=m.end) &&
      (!m.pause||d>=m.pause) && (m.rule==='days'?m.days.includes(dow(d)):
      m.rule==='every'?((Date.parse(d)-Date.parse(m.start))/day)%m.every===0:true)
  }
  const defaults=important=>important?[0,5,15,30,60]:[0,10,20,30,60,120]
  function plan(p,now,horizon=14){
    const today=date(now,p.zone)
    const seen=new Set(p.doses.map(d=>d.id))
    for(const m of p.meds){
      for(let i=0;i<=horizon;i++){
        const dt=shift(today,i)
        if(!schedule(m,dt))continue
        for(const hh of m.times){
          const local=dt+'T'+hh, key=m.id+'_'+local
          if(seen.has(key))continue
          const at=instant(local,p.zone)
          if(at<Math.max(m.since,p.consent||0,p.resetAt||0))continue
          const base=m.important?at:wake(at,p.zone,p.quiet)
          const ladder=m.ladder||defaults(m.important)
          const [first,second,miss]=ladder.slice(-3).map(n=>base+n*minute)
          p.doses.push({id:key,med:m.id,name:m.name,dose:m.dose,note:m.note,important:m.important,zone:p.zone,
            local,at,adjusted:wall(at,p.zone)!==local,silent:base!==at,
            rings:ladder.slice(0,-3).map(n=>at+n*minute),first,second,miss,status:'pending',events:[]})
          seen.add(key)
        }
      }
    }
    p.doses.sort((a,b)=>a.at-b.at)
  }
  function reminderTimes(d){
    if(!open(d))return []
    if(d.status!=='snoozed')return d.rings
    return [d.until,...d.rings.filter(t=>t>d.until)].filter(t=>t<d.miss)
  }
  const stock=(p,m)=>m.stock==null?null:Math.max(0,m.stock-p.doses.filter(d=>d.med===m.id&&taken(d)&&d.action>=m.filled).length)
  function action(p,a,actor,now){
    const d=p.doses.find(x=>x.id===a.key)
    assert(d&&p.consent&&d.at<=now+minute,'Dose unavailable')
    assert(['taken','late','skipped','snoozed','missed'].includes(a.status))
    if(d.events.some(e=>e.id===a.id))return
    const when=Math.min(now,a.when)
    assert(Number.isFinite(when)&&when>=d.at-minute&&typeof a.id==='string'&&a.id.length<=100,'Check device time')
    if(a.status==='snoozed')assert([10,30].includes(a.minutes)&&when<d.miss)
    const at=a.status==='late'?a.at:when
    assert(Number.isFinite(at)&&at>=d.at-minute&&at<=now+minute,'Check time')
    const status=a.status==='taken'&&at>d.at+10*minute?'late':a.status
    const e={id:a.id,actor,when,at,status,local:wall(at,d.zone),reason:String(a.reason||'').slice(0,200),device:actor==='receiver'?p.device:undefined}
    d.events.push(e)
    // An inferred timeout must never overwrite a delayed human confirmation.
    if(d.updated>when && d.status!=='missed')return
    if(status==='snoozed'&&d.status==='missed')return
    if(status==='snoozed')d.miss=Math.max(d.miss,when+(a.minutes+1)*minute)
    Object.assign(d,{status,updated:when,action:at,source:actor,until:status==='snoozed'?when+a.minutes*minute:null})
  }
  function stats(p,n,now,only){
    const today=date(now,p.zone),from=shift(today,1-n)
    const rows=p.doses.filter(d=>d.at<=now&&d.local.slice(0,10)>=from&&(!only||d.med===only))
    const done=rows.filter(taken).length
    const daily=Array.from({length:n},(_,i)=>{
      const dt=shift(from,i), r=rows.filter(d=>d.local.startsWith(dt))
      return {dt,count:r.length,done:r.filter(taken).length}
    })
    let streak=0
    for(const r of daily.slice().reverse()){
      if(!r.count||r.dt===today&&r.count!==r.done)continue
      if(r.count!==r.done)break
      streak++
    }
    const missed=rows.filter(d=>d.status==='missed')
    return {rows,done,total:rows.length,streak,daily,missed,percent:rows.length?Math.round(100*done/rows.length):null}
  }
  function reliability(p,receipts,n,now){
    const {rows,daily}=stats(p,n,now)
    return daily.map(({dt})=>{
      const due=rows.filter(d=>d.local.startsWith(dt)&&d.at+minute<=now)
      const ok=due.filter(d=>d.fired&&Math.abs(d.fired-d.at)<=minute).length
      const alerts=receipts.filter(a=>a.pid===p.id&&date(a.threshold,p.zone)===dt)
      const times=alerts.filter(a=>a.delivered).map(a=>Math.max(0,a.delivered-a.threshold)).sort((x,y)=>x-y)
      return {dt,due:due.length,ok,alerts:alerts.length,sent:alerts.filter(a=>a.sent).length,receipts:times.length,
        p95:times.length?Math.ceil(times[Math.ceil(.95*times.length)-1]/1000):null}
    })
  }
  const clean=(s,n=80)=>String(s??'').trim().slice(0,n)
  const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&shift(s,0)===s
  const validTime=h=>/^([01]\d|2[0-3]):[0-5]\d$/.test(h)
  function validate(m,now){
    const times=[...new Set(m.times)].sort()
    const important=!!m.important, ladder=m.ladder||defaults(important)
    assert(clean(m.name)&&clean(m.dose)&&times.length&&times.length<=12&&times.every(validTime),'Check medicine and times')
    assert(validDate(m.start)&&(!m.end||validDate(m.end)&&m.end>=m.start),'Check dates')
    assert(['daily','every','days'].includes(m.rule))
    assert(m.rule!=='days'||m.days.length&&m.days.every(x=>Number.isInteger(x)&&x>=0&&x<7),'Choose weekdays')
    assert(m.rule!=='every'||Number.isInteger(m.every)&&m.every>=1&&m.every<=365,'Check interval')
    assert(m.stock==null||Number.isInteger(m.stock)&&m.stock>=0&&m.stock<=100000,'Check quantity')
    assert(ladder.length===defaults(important).length&&ladder[0]===0&&ladder.every((x,i)=>Number.isInteger(x)&&x<=1440&&(!i||ladder[i-1]<x)),'Check reminder intervals')
    return {id:id(),name:clean(m.name),dose:clean(m.dose,160),note:clean(m.note,140),important,ladder,times,
      stock:m.stock??null,filled:now,rule:m.rule,days:m.rule==='days'?m.days:[],every:m.every||1,start:m.start,end:m.end||'',since:now}
  }
  function person(a){
    const zone=clean(a.zone)
    assert(zone&&clean(a.name)&&['hi','en'].includes(a.lang))
    wall(Date.now(),zone)
    assert(!a.phone||/^\+\d{7,15}$/.test(a.phone),'Include country code')
    return {id:id(),name:clean(a.name),phone:a.phone||'',relation:clean(a.relation),lang:a.lang,zone,meds:[],doses:[],consent:null,privateUntil:0,quiet:[]}
  }
  function replan(p,now,med){
    p.doses=p.doses.filter(d=>med&&d.med!==med||d.at<=now||d.events.length)
    if(p.consent)plan(p,now)
  }
  function change(p,a,now){
    const m=p.meds.find(x=>x.id===a.med&&!x.removed)
    switch(a.op){
      case 'save':{
        const next=validate(a,now)
        if(a.med){
          assert(m)
          if(next.stock===stock(p,m)){next.stock=m.stock;next.filled=m.filled}
          Object.assign(m,next,{id:m.id})
        }else p.meds.push(next)
        break
      }
      case 'pause':case 'remove':
        assert(m&&(!a.resume||validDate(a.resume)&&a.resume>date(now,p.zone)),'Check resume date')
        if(a.op==='remove')m.removed=true
        else m.pause=m.pause?'':a.resume||'9999-12-31'
        if(m.pause||m.removed)p.doses=p.doses.filter(d=>d.med!==m.id||!open(d))
        break
      case 'refill':
        assert(m&&Number.isInteger(a.count)&&a.count>0&&a.count<=100000)
        m.stock=a.count;m.filled=now
        return
      case 'quiet':
        assert(Array.isArray(a.quiet)&&(a.quiet.length===0||a.quiet.length===2&&a.quiet.every(validTime)))
        p.quiet=a.quiet
        break
      case 'zone':
        assert(a.zone&&typeof a.zone==='string')
        wall(now,a.zone)
        p.zone=a.zone;p.resetAt=now
        break
      default:throw Error('Unknown operation')
    }
    replan(p,now,a.med)
  }
  return {reliability,minute,day,id,assert,date,shift,dow,instant,wall,quiet,wake,taken,open,defaults,plan,reminderTimes,stock,action,stats,person,change,replan,validate,validTime,clean}
})()
