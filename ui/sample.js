// Synthetic and time-relative. No actual contacts or prescribed doses.
globalThis.exampleFamily=function(uid,now){
  const {minute,day,date,wall,shift,person,validate,plan,action,id}=Dawa
  const zone='Asia/Kolkata',f=Families.create('Mehta family',uid,now-12*day,'America/Los_Angeles')
  const p=person({name:'Maa',relation:'Mother',lang:'hi',zone})
  f.demo=true;f.people.push(p);p.consent=now-12*day;p.test=p.consent+minute;p.version='1'
  p.device={os:'Android 15',model:'Samsung',exact:true,notifications:true,battery:true,seen:now,zone,full:true,clock:0}
  const dt=date(now,zone),h=wall(now,zone).slice(11),t=Number(h.slice(0,2))*60+Number(h.slice(3))
  const clock=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0')
  const times=t>=80&&t<1380?[clock(Math.max(0,Math.min(480,t-75))),clock(t-34),clock(Math.max(780,t+20)),clock(Math.max(1200,t+50))]:['08:00','10:00','14:00','20:00']
  const names=['Morning tablet','Vitamin D','Calcium','Evening tablet']
  p.meds=names.map((name,i)=>validate({name,rule:'daily',times:[times[i]],dose:['1 tablet','1 capsule','1 tablet','1 tablet'][i],note:['After breakfast','With food','After lunch','After dinner'][i],start:shift(dt,-10),stock:i===2?13:40},p.consent))
  plan(p,p.consent,26)
  let i=0
  for(const d of p.doses)if(d.at<=now){
    if(d.local.startsWith(dt)&&d.at>now-60*minute)continue
    const bad=[7,18,24,33].includes(i++)
    const when=d.at+(bad?120:3)*minute
    if(when>now)continue
    d.fired=d.at+2000
    action(p,{id:id(),key:d.id,when,status:bad?'missed':'taken'},bad?'system':'receiver',now)
  }
  Families.tick(f,now)
  return f
}
