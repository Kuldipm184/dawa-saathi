(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const q=s=>document.querySelector(s)
  const tap=async name=>{
    const b=q('[data-a="'+name+'"]')
    if(!b)throw Error(name+' missing '+document.body.innerText.slice(0,300))
    b.click();await wait(90)
  }
  const check=(x,m)=>{if(!x)throw Error(m)}
  check(q('.warn'),'No initial alert')
  await tap('switch')
  check(q('.primary')?.innerText.includes('दवा'),'Hindi action missing')
  check(document.documentElement.scrollWidth<=innerWidth+1,'Width overflow')
  await tap('snooze');await tap('step');await tap('taken');await tap('switch')
  check(!q('.warn'),'Alert not closed')
  await tap('meds');await tap('pause')
  q('dialog [type=submit]').click();await wait(90)
  check(q('.chip.wait'),'Pause failed')
  await tap('pause');await tap('reports');await tap('days')
  check(q('#root').innerText.includes('Missed doses'),'Report failed')
  await tap('demo')
  for(let i=0;i<9;i++)await tap('step')
  check(q('.chip.missed'),'Did not automatically miss')
  await tap('reports');await tap('confirmCall');await tap('override')
  await tap('today')
  check(q('.chip.late'),'No late override')
  return 'PASS · alert → Hindi snooze → Taken → pause and resume → report → timeout → phone confirmation'
})()
