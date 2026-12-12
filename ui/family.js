globalThis.Families=(()=>{
  const {minute,day,id,assert,date,shift,dow,wall,quiet,taken,open,plan,stock,action,person,change,replan,validTime,clean}=Dawa
  function create(name,uid,now,zone){
    wall(now,zone)
    return {id:id(),name:clean(name)||'My family',owner:uid,created:now,
      members:[{uid,role:'admin',zone,lang:'en',push:true,quiet:[]}],people:[],alerts:[],audit:[]}
  }
  const trial=(f,now)=>{f.trial=f.trial??now}
  const premium=(f,now)=>!!(f.demo||f.paidUntil>now||f.trial&&now<f.trial+30*day)
  function tick(f,now){
    const owner=f.members.find(m=>m.uid===f.owner)
    for(const p of f.people){
      if(!p.consent)continue
      if(p.planDate!==date(now,p.zone)){
        for(const m of p.meds)if(m.pause&&m.pause<=date(now,p.zone))m.pause=''
        plan(p,now);p.planDate=date(now,p.zone)
      }
      const hidden=p.privateUntil>now
      function alert(kind,key,uid,d,threshold,extra={}){
        const code=[kind,key,uid].join('/')
        if(hidden||d?.private||f.alerts.some(x=>x.code===code))return
        f.alerts.push({id:id(),code,kind,pid:p.id,key:d?.id,uid,threshold,created:now,...extra})
      }
      for(const d of p.doses){
        if(d.at>now)break
        if(p.privacy?.some(r=>d.at>=r.from&&d.at<r.to))d.private=true
        if(!open(d))continue
        if(now>=d.miss){
          action(p,{key:d.id,when:d.miss,id:id(),status:'missed'},'system',now)
          continue
        }
        if(hidden||d.private||d.until>now)continue
        if(!d.fired&&now>=d.at+minute&&now<d.first&&!d.silent&&!d.updated)
          alert('backup',d.id,p.id,d,d.at+minute)
        if(now>=d.first){
          trial(f,now)
          alert('primary',d.id,f.owner,d,d.first)
          if(now>=d.second&&premium(f,now)&&!f.alerts.some(a=>a.key===d.id&&a.kind==='primary'&&a.ack)){
            for(const u of f.members)if(u.uid!==f.owner)alert('secondary',d.id,u.uid,d,d.second)
          }
        }
      }
      if(hidden)continue
      if(premium(f,now)){
        for(const m of p.meds)if(!m.removed&&m.stock!=null&&stock({...p,doses:p.doses.filter(d=>!d.private)},m)<=5)
          alert('refill',m.id+'-'+m.filled,owner.uid,null,now,{med:m.id})
        for(const u of f.members){
          const dt=date(now,u.zone)
          if(dow(dt)===0&&wall(now,u.zone).slice(11)>='09:00')alert('weekly',p.id+dt,u.uid,null,now)
        }
      }
      for(const a of f.alerts.filter(a=>a.pid===p.id&&!a.closed)){
        const d=p.doses.find(x=>x.id===a.key),m=p.meds.find(x=>x.id===a.med)
        if(a.key&&(!d||!open(d)||d.private||a.kind==='backup'&&(d.fired||d.updated||now>=d.first))||
          a.kind==='refill'&&(!m||m.removed||stock({...p,doses:p.doses.filter(d=>!d.private)},m)>5)||a.kind==='weekly'&&now-a.created>day||
          a.kind==='secondary'&&f.alerts.some(x=>x.kind==='primary'&&x.key===a.key&&x.ack))a.closed=now
      }
    }
  }
  function eligible(f,a,now){
    const p=f.people.find(x=>x.id===a.pid),d=p?.doses.find(x=>x.id===a.key)
    if(!p?.consent||p.privateUntil>now||a.closed||a.ack||a.sent||a.retry>now)return false
    if(a.kind==='backup')return true
    const u=f.members.find(m=>m.uid===a.uid)
    return !!u&&u.push&&!(u.mute>now)&&(!d?.until||d.until<=now)&&(d?.important||!quiet(wall(now,u.zone).slice(11),u.quiet))
  }
  function enter(f,invite,uid,now){
    if(invite.role==='receiver'){
      const p=f.people.find(x=>x.id===invite.pid)
      assert(p&&!p.consent,'Invite expired')
      p.consent=now;p.version='1';p.resetAt=now
      plan(p,now)
      return p.id
    }
    assert(uid&&!f.members.some(m=>m.uid===uid)&&premium(f,now),'Family membership unavailable')
    f.members.push({uid,role:invite.role,zone:'Asia/Kolkata',lang:'en',push:true,quiet:[]})
    return uid
  }
  function view(f,uid,now,exporting=false){
    const u=f.members.find(x=>x.uid===uid), self=f.people.find(p=>p.id===uid&&p.consent)
    assert(u||self,'Signed out')
    const people=(self?[self]:f.people).map(p=>{
      if(!self&&p.privateUntil>now)return {id:p.id,name:p.name,private:true,zone:p.zone,consent:p.consent}
      const out={...p,doses:!p.consent?[]:p.doses.filter(d=>(self||!d.private)&&(exporting||d.at>now-91*day||open(d))).map(d=>{
        if(exporting)return d
        const {events,...rest}=d
        return rest
      })}
      if(!self){
        delete out.privacy
        // Do not reveal a private confirmation through a stock delta.
        out.meds=p.meds.map(m=>{
          const older=p.doses.filter(d=>!d.private&&d.med===m.id&&taken(d)&&d.action>=m.filled&&!exporting&&d.at<=now-91*day).length
          return older&&m.stock!=null?{...m,stock:Math.max(0,m.stock-older)}:m
        })
      }
      if(!self&&!p.consent){delete out.device;delete out.test}
      return out
    })
    const visible=f.alerts.filter(a=>a.uid===uid&&people.some(p=>p.id===a.pid&&!p.private&&p.consent&&(!a.key||p.doses.some(d=>d.id===a.key))))
    const alerts=visible.filter(a=>exporting||!a.closed&&!a.ack)
    const receipts=visible.filter(a=>a.kind==='primary'||a.kind==='secondary').map(a=>({pid:a.pid,threshold:a.threshold,sent:a.sent,delivered:a.delivered,ack:a.ack}))
    return {id:f.id,name:f.name,me:u||{uid,role:'receiver',lang:self.lang},owner:f.owner===uid,
      now,people,alerts,receipts,trial:f.trial,premium:premium(f,now),demo:f.demo,
      ...(exporting?{audit:f.audit.filter(a=>a.uid===uid||self&&a.people.includes(uid))}:{})}
  }
  function operate(f,uid,a,now){
    const u=f.members.find(x=>x.uid===uid),p=f.people.find(x=>x.id===a.pid)
    const self=p?.id===uid&&p.consent,admin=u?.role==='admin'
    assert(u||self,'Access denied')
    if(a.op==='add'){
      assert(admin&&(f.people.length===0||premium(f,now)),'Family plan required')
      f.people.push(person(a));return
    }
    if(a.op==='prefs'){
      assert(u&&['hi','en'].includes(a.lang)&&typeof a.zone==='string'&&Array.isArray(a.quiet)&&(!a.quiet.length||a.quiet.length===2&&a.quiet.every(validTime)))
      wall(now,a.zone)
      Object.assign(u,{zone:a.zone,lang:a.lang,push:!!a.push,quiet:a.quiet})
      return
    }
    if(a.op==='mute'){
      assert(u)
      u.mute=a.off?0:Dawa.instant(shift(date(now,u.zone),1)+'T00:00',u.zone);return
    }
    if(a.op==='ack'){
      const x=f.alerts.find(t=>t.id===a.alert&&t.uid===uid)
      assert(x&&u);x.ack=now;return
    }
    assert(p&&(self||u&&!(p.privateUntil>now)),'Private or unavailable')
    if(a.op==='action'){
      const d=p.doses.find(x=>x.id===a.key)
      assert(d&&((admin&&!d.private&&a.status==='taken')||self&&['taken','snoozed','late','skipped'].includes(a.status)),'Action unavailable')
      action(p,a,self?'receiver':'caregiver',now)
      if(self&&(p.privateUntil>now||p.privacy?.some(r=>a.when>=r.from&&a.when<r.to)))d.private=true
      return
    }
    if(self){
      switch(a.op){
        case 'test':p.test=now;break
        case 'device':
          p.device={model:clean(a.model),os:clean(a.os),zone:clean(a.zone),battery:!!a.battery,exact:!!a.exact,notifications:!!a.notifications,full:!!a.full,clock:Math.round((Number(a.clock)-now)/minute),seen:now}
          if(a.zone&&a.zone!==p.zone&&a.zone!==p.kept){
            const old=p.zone
            change(p,{op:'zone',zone:a.zone},now)
            p.travel={from:old,to:a.zone,at:now}
          }
          break
        case 'fired':{
          const d=p.doses.find(d=>d.id===a.key)
          if(d&&Number.isFinite(a.when)&&a.when<=now+minute&&a.when>=d.at-minute&&(!d.fired||d.fired>a.when)){
            d.fired=a.when;d.fireDevice=p.device
          }
          break
        }
        case 'language':assert(['en','hi'].includes(a.lang));p.lang=a.lang;break
        case 'private':
          assert([0,1,8,24,168].includes(a.hours))
          p.privacy=p.privacy??[]
          for(const r of p.privacy)r.to=Math.min(r.to,now)
          p.privateUntil=now+a.hours*60*minute
          if(a.hours){
            p.privacy.push({from:now,to:p.privateUntil})
            for(const d of p.doses)if(open(d)&&d.at<=now)d.private=true
          }
          break
        case 'leave':
          f.people=f.people.filter(x=>x!==p)
          f.alerts=f.alerts.filter(x=>x.pid!==uid)
          f.audit=f.audit.filter(x=>!x.people.includes(uid))
          break
        default: throw Error('Access denied')
      }
      return
    }
    assert(admin,'Read only')
    if(a.op==='travel'){delete p.travel;return}
    if(a.op==='profile'){
      const next=person({...a,zone:p.zone,lang:p.lang})
      Object.assign(p,{name:next.name,phone:next.phone,relation:next.relation})
      return
    }
    if(a.op==='save'&&!a.med){
      const n=p.meds.filter(m=>!m.removed).length
      assert(n<3||premium(f,now),'Family plan required')
      change(p,a,now)
      if(n===1)trial(f,now)
    }else change(p,a,now)
  }
  return {create,tick,enter,view,operate,eligible,premium}
})()
