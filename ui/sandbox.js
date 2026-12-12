// Offline interactive sandbox. Auth and sharing stay inside this page.
globalThis.sandbox=(()=>{
  const user=Dawa.id()
  let offset=0, family,uid=user,code,pid
  const now=()=>Date.now()+offset
  const reset=()=>{offset=Dawa.instant(Dawa.date(Date.now(),'Asia/Kolkata')+'T11:14','Asia/Kolkata')-Date.now();uid=user;family=exampleFamily(uid,now());code=pid=null}
  reset()
  return async a=>{
    const t=now()
    switch(a.op){
      case 'config':return {demo:true,url:''}
      case 'demo':reset();break
      case 'step':offset+=a.n*60000;break
      case 'switch':uid=a.pid||user;break
      case 'logout':return {}
      case 'invite':
        if(a.role&&a.role!=='receiver')throw Error('Use the server for caregiver invites')
        code=String(Math.floor(100000+Math.random()*900000));pid=a.pid;return {code}
      case 'resolve':
        Dawa.assert(code===a.code,'Check code')
        return {family:family.name,lang:family.people.find(p=>p.id===pid).lang}
      case 'join':
        Dawa.assert(code&&code===a.code&&a.consent)
        uid=Families.enter(family,{role:'receiver',pid},null,t);code=null
        family.people.find(p=>p.id===uid).lang=a.lang
        break
      case 'state':case 'export':break
      case 'delete':reset();return {}
      case 'leave':Families.operate(family,uid,a,t);uid=user;return {}
      default:Families.operate(family,uid,a,t)
    }
    Families.tick(family,now())
    return {token:'sandbox',state:Families.view(family,uid,now(),a.op==='export')}
  }
})()
