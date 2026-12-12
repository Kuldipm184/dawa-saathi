import {readFileSync} from 'node:fs'
import {sign} from 'node:crypto'
import {connect} from 'node:http2'
const env=process.env
const b64=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url')
function jwt(header,payload,key){
  const value=b64(header)+'.'+b64(payload)
  return value+'.'+sign('sha256',Buffer.from(value),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')
}
async function post(url,headers,body){
  const res=await fetch(url,{method:'POST',headers,body,signal:AbortSignal.timeout(9000)})
  if(!res.ok)throw Error('Provider request failed')
  return res.json()
}
export async function verify(phone,code){
  const body=new URLSearchParams({To:phone,...(code?{Code:code}:{Channel:'sms'})})
  const r=await post('https://verify.twilio.com/v2/Services/'+env.VERIFY_SID+(code?'/VerificationCheck':'/Verifications'),{
    Authorization:'Basic '+Buffer.from(env.TWILIO_SID+':'+env.TWILIO_TOKEN).toString('base64')
  },body)
  return r.status===(code?'approved':'pending')
}
let oauth
async function firebase(token,title,body,aid){
  const credentials=JSON.parse(readFileSync(env.FCM_FILE,'utf8'))
  const now=Math.floor(Date.now()/1000)
  if(!oauth||oauth.until<now){
    const assertion=jwt({alg:'RS256',typ:'JWT'},{iss:credentials.client_email,scope:'https://www.googleapis.com/auth/firebase.messaging',
      aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600},credentials.private_key)
    const r=await post('https://oauth2.googleapis.com/token',{},new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}))
    oauth={token:r.access_token,until:now+3300}
  }
  return post('https://fcm.googleapis.com/v1/projects/'+credentials.project_id+'/messages:send',
    {Authorization:'Bearer '+oauth.token,'Content-Type':'application/json'},
    JSON.stringify({message:{token,android:{priority:'HIGH',ttl:'90s'},data:{title,body,aid}}}))
}
function apple(token,title,body,aid){
  const auth=jwt({alg:'ES256',kid:env.APNS_KEY_ID},{iss:env.APNS_TEAM,iat:Math.floor(Date.now()/1000)},readFileSync(env.APNS_FILE))
  return new Promise((resolve,reject)=>{
    const client=connect('https://api.'+(env.APNS_SANDBOX==='1'?'sandbox.':'')+'push.apple.com')
    const fail=()=>{client.destroy();reject(Error('APNs failed'))}
    client.on('error',fail)
    client.setTimeout(9000,fail)
    const req=client.request({':method':'POST',':path':'/3/device/'+token,authorization:'bearer '+auth,
      'apns-topic':env.APNS_BUNDLE,'apns-push-type':'alert','apns-expiration':String(Math.floor(Date.now()/1000)+90)})
    req.on('error',fail).on('response',h=>{if(h[':status']===200)resolve();else fail();client.close()})
    req.resume()
    req.end(JSON.stringify({aps:{alert:{title,body},sound:'default'},aid}))
  })
}
export async function push(device,a,hi){
  const messages={backup:['Check your reminder','अपना रिमाइंडर देखें'],primary:['No response yet. Check in with your family.','अभी जवाब नहीं मिला। परिवार से बात करें।'],secondary:['Your family may need a check-in','परिवार से बात करें'],weekly:['Your weekly report is ready','साप्ताहिक रिपोर्ट तैयार है'],refill:['Review supplies','दवा की गिनती देखें']}
  return (device.platform==='ios'?apple:firebase)(device.token,'Dawa Saathi',messages[a.kind][+hi],a.id)
}
