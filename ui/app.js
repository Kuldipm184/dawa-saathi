'use strict'
const {minute,day,id,date,shift,dow,wall,instant,taken,open:pending,defaults,reminderTimes,stock,stats}=Dawa
const $=q=>document.querySelector(q),root=$('#root'),modal=$('#modal')
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const paths={
 home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
 pill:'M4 12 12 4a5.66 5.66 0 0 1 8 8l-8 8a5.66 5.66 0 0 1-8-8M8 8l8 8',
 chart:'M4 20V10m8 10V4m8 16v-7',plus:'M12 4v16M4 12h16',close:'M6 6l12 12M6 18 18 6',
 check:'M4 12l5 5L20 6',clock:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M12 6v6l4 2',
 phone:'M6 3h3l2 5-3 2c1 3 3 5 6 6l2-3 5 2v3c0 2-2 3-4 3C9 19 5 15 3 7c0-2 1-4 3-4Z',
 settings:'M4 6h6m4 0h6M4 18h10m4 0h2M4 12h2m4 0h10M14 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 bell:'M4 17h16c-4-5 1-13-8-13S8 12 4 17M10 20q2 3 4 0M12 2v2',
 arrow:'M4 12h16m-6-6 6 6-6 6',down:'M6 9l6 6 6-6',heart:'M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13Z',
 shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 edit:'m4 15 12-12 5 5-12 12-6 1ZM13 6l5 5',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
}
const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
const brand=`<div class="brand"><svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="13" fill="#09695d"/><path d="M19 31Q2 20 9 11Q14 7 20 14Q27 7 31 12Q37 20 19 31Z" fill="#ffebca"/><path d="M8 17Q20 16 21 31Q10 29 8 17" fill="#72c9a3"/><path d="M20 30Q20 21 29 17" fill="none" stroke="#09695d" stroke-width="2"/></svg>Dawa Saathi</div>`
const scene=`<svg aria-hidden="true" class="scene" viewBox="0 0 295 222">
<circle cx="178" cy="125" r="100" fill="#f8d792"/><path d="M8 222Q61 159 151 164T305 139V225" fill="#b0d9c5"/>
<path d="M32 222Q71 211 85 126M67 194Q57 164 36 165Q40 191 67 194M77 172Q112 162 100 143Q80 143 77 172M81 151Q60 136 73 116Q92 122 81 151M53 211Q16 212 19 187Q45 188 53 211" fill="#459581" stroke="#459581" stroke-width="3"/>
<path d="M220 222Q269 166 314 198V228M251 202Q224 153 244 147Q263 148 251 202M260 194Q270 143 296 155Q305 172 260 194" fill="#549b80"/>
<circle cx="217" cy="73" r="22" fill="#244d48"/><path d="M133 94Q119 51 160 43Q202 38 213 77Q221 103 196 120L153 119Z" fill="#244d48"/>
<path d="M96 227Q98 161 147 141L187 136Q235 149 247 227" fill="#09695d"/>
<path d="M156 109L155 139L140 146Q169 183 193 139L183 133L185 100" fill="#bf6845"/>
<path d="M135 75Q131 116 149 126Q173 134 186 108Q203 103 195 91Q191 86 184 94L182 80Q165 79 151 62Z" fill="#e89f73"/>
<g fill="none" stroke="#20453e" stroke-width="2.2"><circle cx="140" cy="89" r="10"/><circle cx="167" cy="90" r="11"/><path d="M150 89L156 89M178 89L189 86M137 89q3-4 6 0M163 90q4-4 8 0M150 111q8 5 14-2" stroke-linecap="round"/></g>
<path d="M149 95l-3 7 5 1" stroke="#a65133" stroke-width="1.5" fill="none"/><circle cx="153" cy="78" r="3.5" fill="#b03523"/><circle cx="189" cy="106" r="4.8" fill="#ffd580"/>
<path d="M196 135Q155 179 106 184L129 223H244Q240 139 196 135" fill="#e97551"/><path d="M205 138Q171 178 116 193" stroke="#ffd68f" stroke-width="7" fill="none"/>
<path d="M139 229L113 173Q109 163 98 165Q88 168 95 188L110 229" fill="#dc895f"/>
<path d="M96 165L86 130H122L117 165Z" fill="#ebfff9" stroke="#438c81" stroke-width="2"/><path d="M92 144H117L114 162H98" fill="#9cd2c6"/>
<path d="M94 170Q76 140 92 146L107 151Q110 161 97 157L106 170" fill="#e89f73"/><path d="M94 182l23-8m-21 14 23-8" stroke="#ffdc85" stroke-width="4"/>
<path fill="#fffdf2" d="M85 46l4 11 11 4-11 4-4 11-4-11-11-4 11-4ZM252 77l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/></svg>`
function tile(i){
  const c=['#208875','#e38b36','#7870b6','#cb647c'][i%4]
  return `<div class="tile c${i%4}"><svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(42 16 16)" stroke="${c}" stroke-width="2">${i%2?
    '<circle cx="16" cy="16" r="11" fill="white"/><path d="M5 16h22"/>':
    '<rect x="9" y="2" width="14" height="28" rx="7" fill="white"/><path fill="'+c+'" d="M9 16h14v7a7 7 0 0 1-14 0Z"/>'}</g></svg></div>`
}
let S,p,tab='today',lang='en',config={},selected='',offset=0,days=7,online=true,joinCode='',familyName='',lastAlarm='',busy=false
const local=!!window.sandbox,android=window.Saathi,apple=window.webkit?.messageHandlers?.saathi,native=android||apple
const deviceZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone
const store={
  read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},
  clear(){for(const k of ['session','state','queue','voice','rings'])localStorage.removeItem(k)}
}
let token=local?'sandbox':store.read('session'),queue=local?[]:store.read('queue')||[]
const now=()=>Date.now()+offset,T=(en,hi)=>lang==='hi'?hi:en
const admin=()=>S.me.role==='admin',parent=()=>S?.me.role==='receiver'
const clock=t=>new Date('2000-01-01T'+t+'Z').toLocaleTimeString(lang==='hi'?'hi-IN':'en-US',{timeZone:'UTC',hour:'numeric',minute:'2-digit',hour12:true}).replace(/am/i,T('AM','पूर्वाह्न')).replace(/pm/i,T('PM','अपराह्न'))
const pretty=(d,weekday=false)=>new Date(d).toLocaleDateString(lang==='hi'?'hi-IN':'en-US',{timeZone:'UTC',month:'short',day:'numeric',...(weekday?{weekday:'long'}:{})})
const today=()=>date(now(),p.zone)
const medication=mid=>p.meds.find(m=>m.id===mid)
const dose=key=>p.doses.find(d=>d.id===key)
const btn=(a,label,cls='',v='')=>`<button type="button" class="${cls}" data-a="${a}" data-v="${esc(v)}">${label}</button>`
const submit=s=>`<button type="submit">${s}</button>`
const field=(name,label,value='',type='text',attrs='')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}></label>`
const select=(name,label,opts,v)=>`<label>${label}<select name="${name}">${opts.map(([k,s])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(s)}</option>`).join('')}</select></label>`
const check=(name,label,v)=>`<label class="choice"><input type="checkbox" name="${name}" ${v?'checked':''}>${label}</label>`
const form=(name,s)=>`<form class="stack" data-form="${name}">${s}<div class="error" role="alert"></div></form>`
const notice=()=>T('Reminders only. No medical advice. In an emergency, call local emergency services.','यह ऐप केवल याद दिलाता है। यह चिकित्सा सलाह नहीं देता। आपात स्थिति में स्थानीय आपातकालीन सेवा को फ़ोन करें।')
let timeout
function toast(s){const el=$('#toast');el.textContent=s;clearTimeout(timeout);timeout=setTimeout(()=>el.textContent='',3500)}
function popup(title,s){
  modal.innerHTML=`<div class="row heading"><h2>${title}</h2><button class="bare" aria-label="${T('Close','बंद करें')}" data-a="close">${icon('close')}</button></div>${s}<div class="error" id="err" role="alert"></div>`
  if(!modal.open)modal.showModal()
}
function tell(type,data={}){
  const m={type,...data}
  if(android)android.send(JSON.stringify(m))
  else if(apple)apple.postMessage(m)
}
async function api(a){
  if(local)return sandbox(a)
  const r=await fetch(API+'/api',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(token||'')},body:JSON.stringify(a),signal:AbortSignal.timeout?.(12000)})
  const j=await r.json()
  if(!r.ok){
    if(r.status===401&&token)clear()
    throw Object.assign(Error(j.error),{response:true})
  }
  return j
}
function clear(){
  tell('alarms',{list:[]})
  token=S=p=null;queue=[];selected='';modal.close();if(!local)store.clear();scheduled=''
  tab='today';entry()
}
function accept(j,paint=true){
  if(j.token){token=j.token;if(!local)store.set('session',token)}
  if(!j.state)return
  S=j.state
  offset=local?S.now-Date.now():0
  p=S.people.find(x=>x.id===selected)||S.people[0]
  selected=p?.id
  lang=parent()?p.lang:S.me.lang
  online=true
  if(!local&&parent()&&!queue.length)store.set('state',S)
  if(paint)render()
  if(parent()&&native)scheduleNative()
}
async function sync(a,paint=true){
  const session=token
  const r=await api({...a,pid:a.pid||p?.id})
  if(session!==token)return r
  accept(r,paint)
  return r
}
async function refresh(){
  if(!token||!S||joining||busy||modal.open||document.hidden)return
  busy=true
  try{
    while(queue.length){
      await api(queue[0]);queue.shift();store.set('queue',queue)
    }
    if(!modal.open){const session=token,rev=S;const j=await api({op:'state'});if(!modal.open&&session===token&&rev===S)accept(j)}
  }catch(e){if(S){online=false;if(!modal.open)render()}}
  finally{busy=false}
}
async function log(a){
  a={...a,id:id(),when:now(),pid:p.id}
  try{
    if(queue.length&&parent())throw Error('Queue first')
    await sync(a)
  }
  catch(e){
    if(e.response||!parent()||local)throw e
    if(!store.set('queue',[...queue,a]))throw Error(T('Could not save','सेव नहीं हुआ'))
    queue.push(a)
    if(a.op==='action'){
      const d=dose(a.key);d.events=d.events??[];Dawa.action(p,a,'receiver',now())
    }
    if(a.op==='fired')dose(a.key).fired=a.when
    online=false;store.set('state',S);scheduleNative();render()
  }
}
const language=()=>btn('lang',lang==='hi'?'English':'हिन्दी','bare')
function entry(join=false,otp=''){
  document.documentElement.lang=lang
  document.body.className=join?'receiver':''
  const joinForm=form('resolve',field('code',T('Family code','परिवार का कोड'),joinCode,'text','required inputmode="numeric" pattern="[0-9]{6}" maxlength="6"')+submit(T('Continue','आगे बढ़ें')))
  const login=otp?form('login',field('code',T('Enter verification code','पुष्टि कोड डालें'),'','text','required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}"')+(config.demo?'<small>Local test code · '+esc(otp)+'</small>':'')+submit(T('Sign in','साइन इन करें'))):
    form('otp',field('phone',T('Caregiver phone with country code','देश कोड सहित फ़ोन नंबर'),'','tel','required placeholder="+1…"')+field('name',T('Family name','परिवार का नाम'),familyName)+field('invite',T('Co-caregiver code (optional)','अन्य देखभालकर्ता का कोड (वैकल्पिक)'),new URLSearchParams(location.hash.slice(1)).get('care')||'')+submit(T('Send code','कोड भेजें')))
  root.innerHTML=`<div class="entry stack ${join?'parent':''}"><div class="row">${brand}${language()}</div>
    <section class="hero">${scene}<h1>${join?T('Join your family','परिवार से जुड़ें'):T('Care across distances','दूर रहकर भी साथ')}</h1><p>${join?T('Use the six digits from your family.','परिवार से मिला छह अंकों का कोड डालें।'):T('Stay close to the people you care for.','अपनों की दवाओं का ध्यान रखें।')}</p></section>
    <div class="stack card">${join?joinForm:local?'':login}
    ${join?btn('back',T('Caregiver sign-in','परिवार का साइन इन'),'light'):btn('join','परिवार से जुड़ें · Join with code','soft')}
    ${config.demo&&!join?btn('demo',T('Explore sample family','उदाहरण देखें'),'light'):''}
    ${config.demo?'<small>'+T('Demo only · Use fictional details.','केवल परीक्षण के लिए। काल्पनिक जानकारी डालें।')+'</small>':''}</div><footer>${notice()}</footer></div>`
}
function consent(){
  root.innerHTML=`<section class="parent stack"><div class="row">${brand}${language()}</div><div class="card stack">
  <h2>${T('Share with','परिवार के साथ साझा करें')} · ${esc(familyName)}</h2>
  <p>${T('Your family will see your medicines, whether and when you took them, and your reminder settings. They can change reminders and get alerts if you do not respond. You can pause sharing or leave at any time.','आपका परिवार आपकी दवाएँ, आपने दवा ली या नहीं, समय और रिमाइंडर की सेटिंग देख सकेगा। वे समय बदल सकेंगे और जवाब न मिलने पर सूचना पाएँगे। आप कभी भी जानकारी साझा करना रोक सकते हैं या परिवार से अलग हो सकते हैं।')}</p>
  ${deviceHelp()}<p>${notice()}</p>${btn('agree',T('I agree','मैं सहमत हूँ'))}${btn('back',T('Cancel','रद्द करें'),'light')}</div></section>`
}
function deviceHelp(){
  return `<div class="stack">${native?btn('permission',T('Allow notifications','सूचनाएँ चालू करें'),'soft'):'<small>'+T('In this preview, reminders work while the page is open.','इस पूर्वावलोकन में पेज खुला रहने पर ही याद दिलाया जाएगा।')+'</small>'}
  ${android?btn('alarmSettings',T('Alarm permission','अलार्म की अनुमति'),'soft')+btn('battery',T('Battery settings','बैटरी सेटिंग'),'light'):''}
  <details><summary>${T('Phone setup help','फ़ोन की सेटिंग में मदद')}</summary>${T('Enable notifications and alarms. Under app battery settings choose unrestricted use. On Xiaomi, allow autostart. On Samsung, add to Never sleeping apps. On Vivo or Oppo, allow background activity and auto launch.','सूचनाएँ और अलार्म चालू करें। बैटरी सेटिंग में ऐप पर रोक हटाएँ। शाओमी में अपने आप शुरू करने की अनुमति दें। सैमसंग में ऐप को हमेशा चालू रखें। वीवो और ओप्पो में पृष्ठभूमि में चलने की अनुमति दें।')}</details></div>`
}
const labels=()=>({taken:T('Taken','ले ली'),late:T('Taken late','देर से ली'),pending:T('Upcoming','आने वाली'),missed:T('Missed','छूट गई'),skipped:T('Skipped','छोड़ दी'),snoozed:T('Snoozed','बाद में'),wait:T('No response','जवाब नहीं'),due:T('Due now','अभी')})
function badge(d){
  const state=d.status==='pending'&&d.at<=now()?now()>=d.first?'wait':'due':d.status
  return `<span class="chip ${state}">${taken(d)?icon('check',15):''}${labels()[state]}</span>`
}
const active=()=>p.meds.filter(m=>!m.removed)
const rowsToday=()=>p.doses.filter(d=>d.local.startsWith(today()))
const detail=d=>[d.dose,d.note].filter(Boolean).map(esc).join(' · ')
function currentRows(){
  const rows=rowsToday()
  return rows.map(d=>`<div class="item"><span class="time">${clock(d.local.slice(11))}</span>
    ${tile(p.meds.findIndex(m=>m.id===d.med))}<div class="grow"><strong>${esc(d.name)}</strong>
    <small>${detail(d)}</small>${d.adjusted?'<small>'+T('DST adjusted','समय बदला')+'</small>':''}</div>
    ${badge(d)}</div>`).join('')||'<p class="muted">'+T('No reminders scheduled today.','आज कोई रिमाइंडर नहीं है।')+'</p>'
}
function chart(){
  const s=stats(p,7,now())
  return `<div class="card"><div class="row"><h2>${T('Last 7 days','पिछले ७ दिन')}</h2>${btn('reports',icon('chart')+' '+T('Report','रिपोर्ट'),'bare small')}</div>
  <div class="flex"><span class="big">${s.percent??'–'}%</span><small>${T('of due doses taken','दवाएँ ली गईं')}</small></div>
  <div class="chart">${s.daily.map(r=>`<div class="col" aria-label="${r.done}/${r.count}" title="${r.done}/${r.count}"><div class="bar"><i style="height:${r.count?100*r.done/r.count:0}%"></i></div>${new Date(r.dt).toLocaleDateString(lang==='hi'?'hi':'en',{weekday:'short',timeZone:'UTC'})}</div>`).join('')}</div>
  <div class="flex rule">${icon('sun')}${T(s.streak+' day streak',s.streak+' दिन लगातार')}</div></div>`
}
function alertCards(){
  return S.alerts.filter(a=>a.pid===p.id&&['primary','secondary','weekly'].includes(a.kind)).map(a=>{
    const d=dose(a.key)
    if(!d)return `<div class="card stack">${T('Your weekly report is ready','साप्ताहिक रिपोर्ट तैयार है')}${btn('reports',T('View report','रिपोर्ट देखें'))}${btn('ack',T('Dismiss','हटाएँ'),'light',a.id)}</div>`
    return `<div class="warn"><div class="flex">${icon('bell',22)}<h3>${T('No response yet','अभी जवाब नहीं मिला')}</h3></div>
      <p>${esc(p.name)} · ${esc(d.name)} · ${clock(d.local.slice(11))} · ${pretty(d.local.slice(0,10))}</p>
      <div class="flex wrapline">${p.phone?`<a class="btn" href="tel:${esc(p.phone)}">${icon('phone',16)}${T('Call','फ़ोन करें')} ${esc(p.name)}</a>`:''}
      ${admin()?btn('confirmCall',T('Confirmed by phone','फ़ोन पर पुष्टि की'),'',a.key):''}
      ${btn('ack',T('Acknowledge','देख लिया'),'bare',a.id)}${btn('mute',T('Mute today','आज बंद करें'),'bare')}</div></div>`
  }).join('')
}
function health(){
  const d=p.device,bad=[]
  if(!d||now()-d.seen>day)bad.push(T('No check-in for 24 hours or device not connected.','फ़ोन से संपर्क नहीं हुआ।'))
  if(d){
    if(!d.notifications)bad.push(T('Notifications off','सूचनाएँ बंद हैं'))
    if(!d.battery)bad.push(T('Battery limits enabled','बैटरी की रोक हटाएँ'))
    if(!d.exact)bad.push(T('Exact alarms disabled','अलार्म की अनुमति दें'))
    if(!d.full)bad.push(T('Full-screen alerts unavailable','पूरे स्क्रीन पर सूचना बंद है'))
    if(Math.abs(d.clock)>5)bad.push(T('Check phone time','फ़ोन का समय जाँचें'))
  }
  return `<div class="card stack"><div class="flex">${icon('shield',24)}<h3>${T('Reminder health','रिमाइंडर की स्थिति')}</h3></div>
    ${bad.length?'<p>'+bad.join(' · ')+'</p>'+deviceHelp():'<div>'+T('Permissions enabled','अनुमतियाँ चालू हैं')+'<small>'+esc(d.model)+' · '+esc(d.os)+' · '+T('Last seen','आखिरी संपर्क')+' '+pretty(date(d.seen,p.zone))+' '+clock(wall(d.seen,p.zone).slice(11))+'</small></div>'}
    ${p.test?'':'<small>'+T('Waiting for a test confirmation','परीक्षण की पुष्टि बाकी है')+'</small>'}</div>`
}
function overview(){
  if(!p.consent)return `<div class="card stack"><h2>${T('Waiting for','जुड़ने की प्रतीक्षा है')} ${esc(p.name)}</h2><p>${T('You can set up medicines now. Activity will appear after consent.','अभी दवाएँ जोड़ सकते हैं। सहमति के बाद जानकारी दिखेगी।')}</p>${admin()?btn('invite',T('Create invite','कोड बनाएँ'))+btn('meds',T('Manage medicines','दवाएँ देखें'),'soft'):''}</div>`
  const rows=rowsToday(),done=rows.filter(taken).length
  const next=rows.find(d=>pending(d)&&d.at>now())
  const low=active().filter(m=>m.stock!=null&&stock(p,m)<=5)
  return `<div class="grid"><div class="stack"><div class="hero">${scene}<div class="eyebrow">${T('Today’s progress','आज की स्थिति')}</div>
    <h1>${T(done+' of '+rows.length+' taken',rows.length+' में से '+done+' लीं')}</h1>
    <div class="progress">${rows.map(d=>'<i class="'+(taken(d)?'yes':'')+'"></i>').join('')}</div>
    <p>${next?T('Next up','अगली दवा')+' · '+esc(next.name)+'<br><b>'+clock(next.local.slice(11))+'</b>':rows.length&&rows.every(taken)?T('All done for today','आज की सभी दवाएँ ले लीं'):T('No more scheduled today','आज और कोई दवा तय नहीं है')}</p></div>
    <div class="mobileAlerts stack">${alertCards()}</div><section class="card"><div class="row" style="margin-bottom:13px"><h2>${T('Today’s schedule','आज की दवाएँ')}</h2>${btn('meds',T('Manage','बदलें')+icon('arrow',16),'bare small')}</div>${currentRows()}</section>
    </div><aside class="stack"><div class="wideAlerts stack">${alertCards()}</div>${chart()}
    ${low.length&&S.premium?'<div class="card"><h3>'+T('Refills due','दवा फिर से लाएँ')+'</h3>'+low.map(m=>`<div class="item"><div class="grow"><strong>${esc(m.name)}</strong><small>${stock(p,m)} ${T('remaining','बाकी')}</small></div>${admin()?btn('refill',T('Refill','भरें'),'soft small',m.id):''}</div>`).join('')+'</div>':''}
    ${p.travel?`<div class="card stack">${T('New time zone. Reminders now follow the local clock.','नया समय क्षेत्र। रिमाइंडर स्थानीय समय पर हैं।')} ${esc(p.zone)}${admin()?btn('travel',T('Keep local times','स्थानीय समय रखें'))+btn('meds',T('Edit times','समय बदलें'),'light'):''}</div>`:''}
    ${health()}</aside></div>`
}
const weekday=i=>new Date(Date.UTC(2023,0,1+i)).toLocaleDateString(lang==='hi'?'hi':'en',{timeZone:'UTC',weekday:'short'})
const ruleText=m=>m.rule==='daily'?T('Daily','रोज़'):m.rule==='every'?T('Every '+m.every+' days','हर '+m.every+' दिन'):m.days.map(weekday).join(', ')
function medicines(){
  return `<section class="stack">${active().map((m,i)=>`<article class="card stack"><div class="flex">${tile(i)}<div class="grow"><h2>${esc(m.name)}</h2><p>${detail(m)}</p></div>
    ${m.pause?'<span class="chip wait">'+T('Paused','रुकी हुई')+'</span>':m.important?'<span class="chip wait">'+T('Important','ज़रूरी')+'</span>':''}</div>
    <div>${ruleText(m)} · ${m.times.map(clock).join(', ')}<small>${m.start} – ${m.end||T('Ongoing','जारी')}${m.stock!=null?' · '+stock(p,m)+' '+T('left','बाकी'):''}</small></div>
    ${admin()?`<div class="flex wrapline">${btn('edit',icon('edit',16)+T('Edit','बदलें'),'soft small',m.id)}${btn('pause',m.pause?T('Resume','शुरू करें'):T('Pause','रोकें'),'light small',m.id)}
    ${btn('refill',T('Refill','भरें'),'light small',m.id)}${btn('remove',T('Remove','हटाएँ'),'bare small',m.id)}</div>`:''}</article>`).join('')||'<div class="card">'+T('Add a medicine to get started.','पहली दवा जोड़ें।')+'</div>'}
    ${admin()?btn('profile',T('Edit family member','सदस्य की जानकारी बदलें'),'light')+btn('quiet',icon('clock')+T('Sleep window','सोने का समय'),'light'):''}</section>`
}
function report(){
  const s=stats(p,days,now()), past=s.rows.filter(d=>d.at+minute<=now())
  const onTime=past.filter(d=>d.fired&&Math.abs(d.fired-d.at)<=minute).length
  const missing=s.missed.reduce((out,d)=>{const k=d.local.slice(11);out[k]=(out[k]||0)+1;return out},{})
  const periods=[7,30,90]
  const telemetry=Dawa.reliability(p,S.receipts||[],days,now()).reverse().filter(r=>r.due||r.alerts)
  return `<section class="stack"><div class="row wrapline noprint"><div class="flex">${periods.map(n=>btn('days',n+T(' days',' दिन'),days===n?'small':'small light',n)).join('')}</div>
    ${btn('print',icon('download',17)+T('Doctor PDF','डॉक्टर की पीडीएफ़'),'soft small')}</div>
    <div class="card stack"><h2>${esc(p.name)} · ${days} ${T('days','दिन')}</h2><small>${shift(today(),1-days)} – ${today()} · ${esc(p.zone)}</small>
    <div class="big">${s.percent??'–'}%</div><p>${s.done} / ${s.total} ${T('due doses taken','दवाएँ लीं')} · ${s.streak} ${T('day streak','दिन लगातार')}</p>
    <div>${p.meds.filter(m=>!m.removed||s.rows.some(d=>d.med===m.id)).map(m=>{
      const values=periods.map(n=>stats(p,n,now(),m.id))
      return `<div class="item"><div class="grow"><strong>${esc(m.name)}</strong> · ${detail(m)}<small>${ruleText(m)} · ${m.times.map(clock).join(', ')}</small>
      <small>${values.map((x,i)=>periods[i]+T('d',' दिन')+' '+(x.percent??'–')+'%').join(' · ')}</small></div>
      <b>${values[periods.indexOf(days)].done} / ${values[periods.indexOf(days)].total}</b></div>`
    }).join('')}</div></div>
    <div class="card stack"><h2>${T('Missed doses','छूटी दवाएँ')} · ${s.missed.length}</h2>
    <p>${Object.entries(missing).map(([k,n])=>clock(k)+' × '+n).join(' · ')}</p>
    ${s.missed.slice().reverse().map(d=>`<div class="row rule"><div>${esc(d.name)}<small>${pretty(d.local.slice(0,10))} · ${clock(d.local.slice(11))}</small></div>${admin()?btn('confirmCall',T('Confirm by phone','पुष्टि करें'),'soft small noprint',d.id):''}</div>`).join('')}</div>
    <div class="card stack noprint"><h3>${T('Reminder telemetry','रिमाइंडर की जानकारी')}</h3><p>${onTime} / ${past.length} ${T('with a recorded signal within 60 seconds','में ६० सेकंड के अंदर संकेत दर्ज हुआ')}</p>
    <small>${T('Missing signals include offline and unverified deliveries. A signal does not prove the user heard the reminder.','ऑफ़लाइन फ़ोन से जानकारी देर से आ सकती है। संकेत से यह साबित नहीं होता कि आवाज़ सुनी गई।')}</small>
    <details><summary>${T('Daily breakdown','हर दिन की जानकारी')}</summary>
    <small>${T('On time / due · alerts received / sent / triggered · receipt latency p95','समय पर / कुल · सूचना मिली / भेजी / बनी · मिलने की देरी')}</small>
    ${telemetry.map(r=>`<div class="row rule"><small>${pretty(r.dt)}</small><small>${r.ok}/${r.due} · ${r.receipts}/${r.sent}/${r.alerts} · ${r.p95==null?'—':r.p95+'s'}</small></div>`).join('')}</details></div></section>`
}
function settings(){
  const u=S.me
  return `<div class="grid"><div class="stack"><div class="card stack"><h2>${esc(S.name)}</h2>
  ${S.people.map(x=>btn('pick',esc(x.name)+' · '+(x.private?T('Private','निजी'):x.consent?T('Connected','जुड़े हैं'):T('Waiting','प्रतीक्षा')),'soft',x.id)).join('')}
  ${admin()?btn('person',icon('plus')+T('Add family member','सदस्य जोड़ें'),'light')+btn('co',T('Invite a caregiver','देखभालकर्ता जोड़ें'),'light'):''}
  <small>${S.demo?T('Sample family','उदाहरण परिवार'):S.premium?T('Family trial','परिवार परीक्षण'):T('Free plan','निःशुल्क योजना')}</small></div>
  <div class="card stack"><h2>${T('Notifications','सूचनाएँ')}</h2>${deviceHelp()}${btn('prefs',T('Alert settings','सूचना सेटिंग'),'soft')}${u.mute>now()?btn('unmute',T('Unmute','चालू करें'),'light'):''}</div></div>
  <div class="card stack"><h2>${T('Account','खाता')}</h2>${language()}${btn('export',T('Export data · JSON','जानकारी डाउनलोड करें'),'light')}${btn('logout',T('Sign out','साइन आउट'),'soft')}${btn('delete',S.owner?T('Delete family and account','परिवार और खाता हटाएँ'):T('Delete account','खाता हटाएँ'),'danger')}<small>${notice()}</small></div></div>`
}
function parentPage(){
  const due=p.doses.filter(d=>pending(d)&&d.at<=now()&&!(d.until>now()))
  const more=p.doses.filter(d=>!due.includes(d)&&(d.local.startsWith(today())||d.status==='snoozed'||d.status==='missed'&&now()-d.at<day))
  const test=!p.test
  return `<section class="parent stack"><div class="row">${brand}${btn('mine',icon('settings',24)+T('Settings','सेटिंग'),'bare')}</div>
    <h2>${test?T('Test reminder','रिमाइंडर की जाँच'):T('Hello, ','नमस्ते, ')+esc(p.name)}</h2>
    ${p.privateUntil>now()?'<div class="warn">'+T('Private mode on','निजी मोड चालू है')+'</div>':''}
    ${!online?'<div class="warn">'+T('Offline · saved on this phone','ऑफ़लाइन · फ़ोन पर सुरक्षित')+'</div>':''}
    ${test?`<div class="card stack center">${icon('bell',38)}<p>${T('Practice only. Tap the green button. No medicine is due for this test.','यह केवल अभ्यास है। हरा बटन दबाएँ। इस जाँच के लिए कोई दवा नहीं लेनी है।')}</p>${btn('test',icon('check',30)+T('Taken','दवा ले ली'),'primary')}</div>`:
    due.map(d=>`<div class="card stack"><div class="flex">${tile(p.meds.findIndex(m=>m.id===d.med))}${clock(d.local.slice(11))} · ${pretty(d.local.slice(0,10))}</div>
    <h1>${esc(d.name)}</h1><p>${detail(d)}</p>${btn('taken',icon('check',32)+T('Taken','दवा ले ली'),'primary',d.id)}
    <div class="two">${[10,30].map(n=>btn('snooze',T(n+' min later',n+' मिनट बाद'),'soft',d.id+'|'+n)).join('')}</div>
    <div class="row">${btn('late',T('Edit time','समय बदलें'),'bare',d.id)}${btn('skip',T('Skip','छोड़ें'),'bare',d.id)}</div></div>`).join('')}
    ${!test?`<div class="card stack"><h2>${T('Today','आज')} · ${pretty(today())}</h2>
    ${more.map(d=>`<div class="item"><div class="grow"><strong>${esc(d.name)}</strong><small>${clock(d.local.slice(11))}${d.status==='snoozed'?' → '+clock(wall(d.until,p.zone).slice(11)):''}</small></div>${badge(d)}
    ${d.at<=now()?btn('late',taken(d)?T('Edit time','समय बदलें'):T('Taken late','देर से ली'),'light',d.id):''}</div>`).join('')||T('Nothing else scheduled','और कोई दवा नहीं है')}</div>`:''}
    <footer>${notice()}</footer></section>`
}
function render(){
  if(!S)return
  document.documentElement.lang=lang
  document.body.className=parent()?'receiver':''
  const demo=local?`<div class="demo"><b>${T('Sample family','उदाहरण परिवार')}</b>${btn('switch',parent()?T('Caregiver view','परिवार का दृश्य'):T('Parent view','माता-पिता का दृश्य'),' ',parent()?'':p?.id)}${btn('step','+10 '+T('min','मिनट'))}${btn('demo',T('Reset','रीसेट'))}</div>`:config.demo?'<div class="demo">'+T('Local test · fictional data only','केवल परीक्षण के लिए')+'</div>':''
  if(parent()){root.innerHTML=demo+parentPage();return}
  const tabs={today:[T('Today','आज'),'home'],meds:[T('Medicines','दवाएँ'),'pill'],reports:[T('Reports','रिपोर्ट'),'chart'],settings:[T('Settings','सेटिंग'),'settings']}
  const add=admin()&&p&&!p.private&&['today','meds'].includes(tab)
  const heading=tab==='settings'?tabs.settings[0]:!p?T('Your family','आपका परिवार'):tab==='today'?T(esc(p.name)+'’s day',esc(p.name)+' की दिनचर्या'):tabs[tab][0]+' · '+esc(p.name)
  root.innerHTML=demo+`<header><div class="wrap top row">${brand}<nav>${Object.entries(tabs).map(([key,[label,ic]])=>btn(key,icon(ic)+label,key===tab?'on':'')).join('')}</nav>
    ${btn('family',icon('heart',18)+' '+(p?esc(p.name):T('Family','परिवार'))+icon('down',15),'soft small')}</div></header>
    <main><div class="heading"><div><h1>${heading}</h1>${p&&tab!=='settings'?'<div class="sub">'+pretty(today(),true)+' · '+clock(wall(now(),p.zone).slice(11))+' · '+esc(p.zone.split('/').pop().replace(/_/g,' '))+'</div>':''}</div>
    ${add?btn('edit',icon('plus',18)+T('Add medicine','दवा जोड़ें')):''}</div>
    ${!online?'<p class="warn">'+T('Offline · showing last update','ऑफ़लाइन · पिछली जानकारी')+'</p>':''}
    ${tab==='settings'?settings():!p?`<div class="hero">${scene}<h2>${T('Who are you caring for?','किसका ध्यान रख रहे हैं?')}</h2><div>${admin()?btn('person',T('Add a family member','सदस्य जोड़ें')):''}</div></div>`:
    p.private?'<div class="card">'+T('Private mode on','निजी मोड चालू है')+'</div>':tab==='meds'?medicines():tab==='reports'&&p.consent?report():overview()}
    <footer>${notice()}</footer></main>`
}
const saveLabel=()=>T('Save','सेव करें')
function medicineForm(mid){
  const m=medication(mid)||{times:['08:00'],days:[],rule:'daily',start:today(),every:2}
  popup(mid?T('Edit medicine','दवा बदलें'):T('Add medicine','दवा जोड़ें'),form('medicine',
    `<input type="hidden" name="med" value="${esc(mid)}">`+
    field('name',T('Medicine name','दवा का नाम'),m.name,'text','required maxlength="80"')+
    field('dose',T('Dose as written','लिखी हुई खुराक'),m.dose,'text','required maxlength="160"')+
    field('note',T('Food note (optional)','खाने का निर्देश (वैकल्पिक)'),m.note)+
    `<div class="stack" id="times">${m.times.map((t,i)=>timeInput(t,i)).join('')}</div>`+
    btn('addTime',T('+ Another time','और समय जोड़ें'),'light')+
    select('rule',T('Repeat','दोहराएँ'),[['daily',T('Daily','रोज़')],['days',T('Choose weekdays','दिन चुनें')],['every',T('Every N days','कुछ दिनों के अंतर पर')]],m.rule)+
    `<div id="week" class="days" ${m.rule==='days'?'':'hidden'}>${[1,2,3,4,5,6,0].map(i=>check('day'+i,weekday(i),m.days.includes(i))).join('')}</div>
    <div id="interval" ${m.rule==='every'?'':'hidden'}>${field('every',T('Days between','दिनों का अंतर'),m.every,'number','min="1" max="365"')}</div>
    <div class="two">${field('start',T('Start','शुरू'),m.start,'date','required')}${field('end',T('End (optional)','अंत (वैकल्पिक)'),m.end,'date')}</div>`+
    field('stock',T('Units left (optional, 1 per log)','बाकी संख्या (हर बार एक कम)'),mid?stock(p,m)??'':'','number','min="0"')+
    check('important',T('Important · faster alerts','ज़रूरी · जल्दी सूचना'),m.important)+
    `<details><summary>${T('Alert timing','सूचना का समय')}</summary>
    <small>${T('Minutes from scheduled time. Reminders, then primary, secondary and missed.','तय समय से मिनट। पहले रिमाइंडर, फिर पहला और दूसरा सदस्य, फिर छूटी हुई।')}</small>
    ${field('ladder',T('Minutes','मिनट'),(m.ladder||defaults(false)).join(', '))}</details>`+
    submit(saveLabel())))
}
const timeInput=(v,i)=>`<div class="flex"><div class="grow">${field('time',T('Local time','स्थानीय समय'),v,'time','required')}</div>${i?btn('dropTime',T('Remove','हटाएँ'),'bare'):''}</div>`
document.addEventListener('change',e=>{
  const x=e.target
  if(x.name==='rule'){$('#week').hidden=x.value!=='days';$('#interval').hidden=x.value!=='every'}
  if(x.name==='important')x.form.elements.ladder.value=defaults(x.checked).join(', ')
})
function quietFields(q){
  return `<div class="two">${field('start',T('From','से'),q?.[0],'time')}${field('end',T('Until','तक'),q?.[1],'time')}</div><small>${T('Leave both blank to disable. Important reminders bypass quiet hours.','बंद करने के लिए दोनों खाली रखें। ज़रूरी दवाओं पर लागू नहीं।')}</small>`
}
function showCode(code,co=false){
  const link=local?code:(config.url||location.origin)+'/#'+(co?'care':'join')+'='+code
  const qr=new QR(0,0);qr.addData(link);qr.make()
  const n=qr.getModuleCount()
  let path=''
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+x+' '+y+'h1v1h-1Z'
  popup(T('Family invite','परिवार का निमंत्रण'),`<div class="center stack"><div class="code">${code}</div>
    <svg width="195" style="margin:auto;background:white" viewBox="-4 -4 ${n+8} ${n+8}" shape-rendering="crispEdges"><path d="${path}"/></svg>
    <small>${local?T('For this demo only.','केवल इस परीक्षण के लिए।'):T('One use · expires in 30 minutes. Share privately.','एक बार उपयोग · ३० मिनट के लिए। निजी रूप से भेजें।')}</small>
    ${local?btn('tryJoin',T('Join as parent','माता-पिता के रूप में जुड़ें'),'',code):
      `<a class="btn" href="https://wa.me/?text=${encodeURIComponent('Dawa Saathi · '+code+' '+link)}" rel="noreferrer" target="_blank">WhatsApp</a><small style="overflow-wrap:anywhere">${esc(link)}</small>`}
    </div>`)
}
function confirmBox(title,op,v='',detail=''){
  popup(title,`<div class="stack">${detail?'<p>'+detail+'</p>':''}${btn(op,T('Confirm','पुष्टि करें'),'',v)}${btn('close',T('Cancel','रद्द करें'),'light')}</div>`)
}
let signup={},joining=false,agreeing=false
function error(e){
  const el=modal.open?$('#err'):$('.error')
  const msg=lang==='hi'?T('','जानकारी और इंटरनेट जाँचें और दोबारा कोशिश करें।'):e.response||local?e.message:'Check your connection and try again.'
  if(el)el.textContent=msg;else toast(msg)
}
async function apply(a){
  const j=await sync(a);modal.close();return j
}
async function submitForm(type,x,data){
  switch(type){
    case 'otp':{
      signup={phone:x.phone,name:x.name,invite:x.invite,zone:deviceZone()}
      const j=await api({op:'otp',phone:x.phone})
      entry(false,j.code||'sent');return
    }
    case 'login':accept(await api({op:'login',...signup,code:x.code}));tell('status');return
    case 'resolve':{
      joinCode=x.code
      const r=await api({op:'resolve',code:joinCode})
      lang=r.lang;familyName=r.family;agreeing=true;consent();return
    }
    case 'person':{
      await apply({op:'add',...x})
      selected=S.people[S.people.length-1].id;p=S.people[S.people.length-1];tab='today';render()
      showCode((await sync({op:'invite'})).code);return
    }
    case 'medicine':
      await apply({...x,op:'save',times:data.getAll('time'),important:!!x.important,days:[0,1,2,3,4,5,6].filter(i=>x['day'+i]),every:+x.every,stock:x.stock===''?null:+x.stock,ladder:x.ladder.split(',').map(Number)})
      tab='meds';render();return
    case 'profile':await apply({...x,op:type});return
    case 'refill':await apply({op:type,med:x.med,count:+x.count});return
    case 'pause':await apply({op:type,med:x.med,resume:x.resume});return
    case 'prefs':case 'quiet':
      await apply({op:type,zone:x.zone,lang,push:!!x.push,quiet:x.start||x.end?[x.start,x.end]:[]});return
    case 'private':await apply({op:type,hours:+x.hours});return
    case 'late':case 'skip':
      await log({op:'action',key:x.key,status:type==='late'?'late':'skipped',at:type==='late'?instant(x.at,dose(x.key).zone):null,reason:x.reason})
      modal.close();return
  }
}
function hidden(k,v){return '<input type="hidden" name="'+k+'" value="'+esc(v)+'">'}
async function click(a,v,el){
  if(['today','meds','reports','settings'].includes(a)){tab=a;modal.close();render();scrollTo(0,0);return}
  switch(a){
    case 'close':modal.close();return
    case 'join':case 'tryJoin':case 'back':
      joining=a!=='back';agreeing=false;lang=joining?'hi':'en';joinCode=v;modal.close()
      if(local&&S&&!joining)render()
      else entry(joining)
      return
    case 'lang':
      lang=lang==='hi'?'en':'hi'
      if(!S||joining){if(agreeing)consent();else entry(joining)}
      else await apply(parent()?{op:'language',lang}:{op:'prefs',lang,zone:S.me.zone,push:S.me.push,quiet:S.me.quiet})
      return
    case 'agree':
      if(!native)sound(true)
      accept(await api({op:'join',code:joinCode,consent:true,lang}));joining=agreeing=false;tab='today'
      tell('status');if(native)tell('test',{hi:lang==='hi'});return
    case 'test':await apply({op:'test'});return
    case 'switch':
      if(!parent()&&!p){toast('Add a family member first');return}
      if(v&&p&&!p.consent){showCode((await sync({op:'invite'})).code);return}
      tab='today';accept(await api({op:'switch',pid:v}));return
    case 'step':await sync({op:'step',n:10});return
    case 'demo':tab='today';selected='';accept(await api({op:'demo'}));return
    case 'family':
      popup(T('Your family','आपका परिवार'),'<div class="stack">'+S.people.map(x=>btn('pick',esc(x.name),'soft',x.id)).join('')+(admin()?btn('person',T('Add family member','सदस्य जोड़ें')):'')+'</div>');return
    case 'pick':selected=v;p=S.people.find(x=>x.id===v);tab='today';modal.close();render();return
    case 'person':
      popup(T('Add family member','सदस्य जोड़ें'),form('person',
        field('name',T('Name','नाम'),'','text','required')+field('relation',T('Relationship','रिश्ता'))+
        field('phone',T('Phone with country code','देश कोड सहित फ़ोन नंबर'),'','tel','placeholder="+91…"')+
        select('lang',T('Language','भाषा'),[['hi','हिन्दी'],['en','English']],'hi')+
        field('zone',T('Time zone','समय क्षेत्र'),'Asia/Kolkata','text','required list="zones"')+zones()+submit(T('Create invite','कोड बनाएँ'))));return
    case 'profile':
      popup(T('Edit family member','सदस्य की जानकारी बदलें'),form('profile',field('name',T('Name','नाम'),p.name,'text','required')+field('relation',T('Relationship','रिश्ता'),p.relation)+field('phone',T('Phone with country code','देश कोड सहित फ़ोन नंबर'),p.phone,'tel')+submit(saveLabel())));return
    case 'co':popup(T('Choose access','अधिकार चुनें'),'<div class="stack">'+btn('coInvite',T('Viewer · read and acknowledge','देखें और पुष्टि करें'),'soft','viewer')+btn('coInvite',T('Admin · edit and confirm','व्यवस्थापक'),'','admin')+'</div>');return
    case 'coInvite':case 'invite':showCode((await sync({op:'invite',role:v||'receiver'})).code,!!v);return
    case 'edit':medicineForm(v);return
    case 'addTime':if($('#times').children.length<12)$('#times').insertAdjacentHTML('beforeend',timeInput('',1));return
    case 'dropTime':el.parentElement.remove();return
    case 'refill':popup(T('Refill','दवा भरें'),form(a,hidden('med',v)+field('count',T('New total','नई कुल संख्या'),'','number','min="1" required')+submit(saveLabel())));return
    case 'pause':
      if(medication(v).pause)await apply({op:a,med:v})
      else popup(T('Pause reminders','रिमाइंडर रोकें'),form(a,hidden('med',v)+field('resume',T('Resume on (optional)','फिर से शुरू (वैकल्पिक)'),'','date','min="'+shift(today(),1)+'"')+submit(T('Pause','रोकें'))));return
    case 'remove':confirmBox(T('Remove this medicine?','यह दवा हटाएँ?'),'removed',v);return
    case 'removed':await apply({op:'remove',med:v});return
    case 'quiet':popup(T('Sleep window','सोने का समय'),form(a,quietFields(p.quiet)+submit(saveLabel())));return
    case 'prefs':popup(T('Your alerts','आपकी सूचनाएँ'),form(a,field('zone',T('Your time zone','आपका समय क्षेत्र'),S.me.zone,'text','list="zones" required')+zones()+check('push',T('Push notifications','सूचनाएँ'),S.me.push)+quietFields(S.me.quiet)+submit(saveLabel())));return
    case 'days':days=+v;render();return
    case 'print':
      if(!S.premium){toast(T('Family plan required','परिवार योजना चाहिए'));return}
      if(native)tell('print');else window.print();return
    case 'confirmCall':confirmBox(T('Confirmed taken by phone?','फ़ोन पर दवा लेने की पुष्टि हुई?'),'override',v,esc(dose(v).name));return
    case 'override':case 'taken':case 'snooze':{
      const [key,n]=v.split('|')
      await log({op:'action',key,status:n?'snoozed':'taken',minutes:+n||0})
      modal.close();toast(n?T('Snoozed','बाद में याद दिलाएँगे'):T('Saved','दर्ज हो गया'));return
    }
    case 'skip':popup(T('Skip this dose?','यह दवा छोड़ें?'),form(a,hidden('key',v)+field('reason',T('Reason (optional)','कारण (वैकल्पिक)'))+submit(T('Confirm skip','छोड़ने की पुष्टि करें'))));return
    case 'late':popup(T('When did you take it?','दवा कब ली?'),form(a,hidden('key',v)+field('at',T('Time taken','दवा लेने का समय'),wall(now(),dose(v).zone),'datetime-local','required')+submit(saveLabel())));return
    case 'ack':case 'mute':case 'unmute':case 'travel':await apply({op:a==='unmute'?'mute':a,alert:v,off:a==='unmute'});return
    case 'mine':
      popup(T('Settings','सेटिंग'),`<div class="stack">${language()}${deviceHelp()}
      ${btn('voice',T('Hindi voice','हिंदी में आवाज़')+' · '+(store.read('voice')?T('On','चालू'):T('Off','बंद')),'soft')}
      <p>${T('Your family sees dose status, times and phone health.','परिवार को दवा की स्थिति, समय और फ़ोन की सेटिंग दिखती हैं।')}</p>
      ${form('private',select('hours',T('Pause sharing','जानकारी रोकें'),[[0,T('Share again','फिर साझा करें')],[1,T('1 hour','१ घंटा')],[8,T('8 hours','८ घंटे')],[24,T('1 day','१ दिन')],[168,T('7 days','७ दिन')]],p.privateUntil>now()?0:1)+submit(saveLabel()))}
      ${btn('export',T('Export data','जानकारी डाउनलोड करें'),'light')}${btn('leave',T('Leave and erase my data','अलग हों और जानकारी मिटाएँ'),'danger')}<small>${notice()}</small></div>`);return
    case 'voice':store.set('voice',!store.read('voice'));scheduleNative();if(store.read('voice'))sound(true);modal.close();return
    case 'permission':case 'alarmSettings':case 'battery':tell(a);return
    case 'export':{
      const data=JSON.stringify((await api({op:'export'})).state,null,2)
      if(native)tell('export',{data})
      else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download='Dawa-Saathi.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
      return
    }
    case 'delete':case 'leave':confirmBox(T('Permanently erase data?','हमेशा के लिए जानकारी मिटाएँ?'),'erase',a,T('This cannot be undone.','इसे वापस नहीं ला सकते।'));return
    case 'logout':case 'erase':await api({op:v||a,pid:p?.id});clear();return
  }
}
const zones=()=>'<datalist id="zones">'+(Intl.supportedValuesOf?.('timeZone')||['Asia/Kolkata','America/Los_Angeles']).map(z=>'<option>'+esc(z)+'</option>').join('')+'</datalist>'
async function handle(el,fn){
  if(el.disabled)return
  el.disabled=true
  try{await fn()}catch(e){error(e)}finally{el.disabled=false}
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]')
  if(el)handle(el,()=>click(el.dataset.a,el.dataset.v||'',el))
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const data=new FormData(e.target)
  handle(e.submitter||e.target,()=>submitForm(e.target.dataset.form,Object.fromEntries(data),data))
})
function sound(test=false){
  try{
    navigator.vibrate?.([300,120,300])
    const ctx=new AudioContext(),o=ctx.createOscillator(),g=ctx.createGain()
    o.frequency.value=720;g.gain.value=.15;g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.95)
    o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+1);o.onended=()=>ctx.close()
  }catch{}
  if(store.read('voice')&&window.speechSynthesis){
    const text=new SpeechSynthesisUtterance(test?'यह केवल जाँच है':'आपकी दवा का समय हो गया है')
    text.lang='hi-IN';speechSynthesis.speak(text)
  }
}
function alarms(){
  return p.doses.flatMap(d=>reminderTimes(d).map(at=>({key:d.id,at,silent:d.silent,voice:!!store.read('voice'),hi:lang==='hi'}))).sort((a,b)=>a.at-b.at)
}
let scheduled=''
function scheduleNative(){
  if(!native||!parent())return
  const list=alarms().filter(x=>x.at>now()).slice(0,apple?60:400)
  const next=JSON.stringify(list)
  if(scheduled!==next){scheduled=next;tell('alarms',{list})}
}
let bridgeQueue=Promise.resolve()
window.fromNative=m=>{bridgeQueue=bridgeQueue.then(()=>receiveNative(m)).catch(error)}
async function receiveNative(m){
  if(!S)return
  try{
    if(m.type==='device'&&parent())await sync({...m,op:'device',clock:Date.now(),zone:deviceZone()})
    if(m.type==='register')await sync({op:'register',token:m.token,platform:m.platform})
    if(m.type==='receipt')await sync({op:'receipt',alert:m.aid})
    if(m.type==='fired'&&parent()){
      const a={op:'fired',pid:p.id,key:m.key,when:m.when}
      try{await sync(a)}catch(e){if(!e.response){queue.push(a);store.set('queue',queue)}}
    }
  }catch(e){error(e)}
}
async function start(){
  if(!local&&token&&store.read('state')){
    S=store.read('state');p=S.people[0];lang=p.lang;online=false;render();scheduleNative()
  }
  try{config=await api({op:'config'})}catch{}
  if(local){accept(await api({op:'state'}));return}
  if(token){
    try{
      if(queue.length&&S)await refresh()
      else await sync({op:'state'})
      tell('status');return
    }
    catch(e){if(!e.response&&store.read('state')){S=store.read('state');p=S.people[0];lang=p.lang;online=false;render();scheduleNative();return}}
  }
  joinCode=new URLSearchParams(location.hash.slice(1)).get('join')||''
  joining=!!joinCode;if(joining)lang='hi'
  entry(joining)
}
setInterval(refresh,20000)
setInterval(()=>{if(native&&parent()&&!document.hidden&&!modal.open)tell('status')},15*minute)
setInterval(()=>{
  if(!parent()||!p.test)return
  for(const r of alarms()){
    if(now()<r.at||now()-r.at>minute||lastAlarm===r.key+r.at)continue
    const seen=store.read('rings')||[]
    if(seen.includes(r.key+r.at))continue
    lastAlarm=r.key+r.at;store.set('rings',[...seen.slice(-100),lastAlarm])
    render()
    if(!native&&!r.silent)sound()
    if(!native)log({op:'fired',key:r.key}).catch(error)
  }
},2000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();tell('status')}})
window.addEventListener('online',refresh)
start()
