// Browser driver. Use only with the local test server and synthetic data.
(async()=>{
  const q=s=>document.querySelector(s),pause=ms=>new Promise(r=>setTimeout(r,ms))
  const wait=async s=>{
    for(let n=0;n<90;n++){
      const el=q(s)
      if(el)return el
      await pause(35)
    }
    throw Error(s+' not found. '+document.body.innerText.slice(-600))
  }
  const type=async(k,v)=>{
    const x=await wait('[name="'+k+'"]');x.value=v
    x.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const click=async a=>(await wait('[data-a="'+a+'"]')).click()
  const send=async a=>(await wait('[data-form="'+a+'"] [type=submit]')).click()
  const check=(x,msg)=>{if(!x)throw Error(msg)}
  const phone='+12025550101'
  await type('phone',phone);await type('name','Test household');await send('otp')
  const code=(await wait('[data-form=login] small')).textContent.match(/[0-9]{6}/)[0]
  await type('code',code);await send('login')
  await click('person')
  await type('name','परीक्षण');await type('relation','Demo')
  await send('person')
  const join=(await wait('.code')).textContent
  check(q('dialog svg[viewBox^="-4"]'),'QR missing')
  await click('close')
  await click('edit')
  await type('name','परीक्षण की दवा');await type('dose','केवल परीक्षण')
  await type('time',Dawa.wall(Date.now()+120000,'Asia/Kolkata').slice(11))
  await type('stock','8');await send('medicine')
  await wait('[data-a=pause]')
  const ownerToken=JSON.parse(localStorage.session)
  await click('settings');await click('logout')
  await wait('[name=phone]')
  await click('join')
  await type('code',join);await send('resolve')
  await click('agree')
  await click('test')
  await wait('.parent .item')
  check(document.documentElement.lang==='hi','Hindi missing')
  check(document.documentElement.scrollWidth<=innerWidth+1,'Parent view overflow')
  const realDate=Date.now,realFetch=window.fetch
  const token=JSON.parse(localStorage.session)
  const schedule=JSON.parse(localStorage.state).people[0]
  const target=schedule.doses[0]
  try{
    Date.now=()=>target.at+100
    window.fetch=async()=>{throw TypeError('Simulated offline')}
    await window.refresh()
    await click('taken')
    await wait('.chip.taken')
    check(JSON.parse(localStorage.queue).some(a=>a.status==='taken'),'Offline queue missing')
  }finally{Date.now=realDate;window.fetch=realFetch}
  // Emulated time is ahead of the real server. Reconcile with test clock when available.
  if(window.advanceTest){
    await window.advanceTest(target.at+5000)
    await window.refresh()
    check(!JSON.parse(localStorage.queue).length,'Queue not drained')
    check(JSON.parse(localStorage.state).people[0].doses[0].status==='taken','Not synced')
  }
  const sendAPI=async(tok,a)=>(await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json',authorization:'Bearer '+tok},body:JSON.stringify(a)})).json()
  const caregiver=(await sendAPI(ownerToken,{op:'login',phone,zone:'UTC',code:(await sendAPI('',{op:'otp',phone})).code})).token
  if(window.advanceTest){
    const state=(await sendAPI(caregiver,{op:'state'})).state
    check(state.people[0].doses[0].status==='taken','Caregiver cannot see confirmation')
  }
  await click('mine')
  await type('hours','8');await send('private')
  await pause(350)
  check((await sendAPI(caregiver,{op:'state'})).state.people[0].private,'Private mode not visible')
  check((await sendAPI(token,{op:'state'})).state.people[0].meds.length===1,'Parent data missing')
  return 'PASS · OTP → QR → schedule → Hindi consent → test → offline Taken → '+(window.advanceTest?'sync → ':'')+'private mode'
})()
