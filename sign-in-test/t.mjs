import fs from 'node:fs';import http from 'node:http';import crypto from 'node:crypto'
const F=new URL('./key.json',import.meta.url),b=x=>Buffer.from(x).toString('base64url')
if(process.argv[2]==='keygen'){const k=crypto.generateKeyPairSync('ec',{namedCurve:'P-256'});fs.writeFileSync(F,JSON.stringify(k.privateKey.export({format:'jwk'})),{mode:0o600});console.log(JSON.stringify({...k.publicKey.export({format:'jwk'}),kid:'test-1',alg:'ES256',use:'sig'}));process.exit()}
const CID=process.argv[2],ISS='https://nomadpoint.app/agent-auth',RES='https://nomadpoint.app/mcp-poppy',PORT=47811,CB=`http://127.0.0.1:${PORT}/cb`
const key=crypto.createPrivateKey({key:JSON.parse(fs.readFileSync(F)),format:'jwk'})
const jwt=()=>{const n=Math.floor(Date.now()/1000),s=b(JSON.stringify({alg:'ES256',kid:'test-1'}))+'.'+b(JSON.stringify({iss:CID,sub:CID,aud:ISS,iat:n,exp:n+120,jti:crypto.randomUUID()}));return s+'.'+crypto.sign('sha256',Buffer.from(s),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')}
const post=async(ep,p)=>{const r=await fetch(ISS+'/'+ep,{method:'POST',body:new URLSearchParams({client_assertion_type:'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',client_assertion:jwt(),...p})});const t=await r.text();let j={};try{j=JSON.parse(t)}catch{}return{s:r.status,j}}
const call=async(tok,name,args={})=>{const r=await fetch(RES,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tok},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})});const t=await r.text();let j={};try{j=JSON.parse(t)}catch{}return{s:r.status,j,w:r.headers.get('www-authenticate')??''}}
const say=(n,ok,x='')=>console.log(ok?'PASS':'FAIL',n,x)
const flows=new Map()
const srv=http.createServer(async(q,r)=>{const u=new URL(q.url,CB)
 if(u.pathname==='/start'){const v=crypto.randomBytes(32).toString('base64url'),st=crypto.randomUUID();flows.set(st,v)
  r.writeHead(302,{location:ISS+'/authorize?'+new URLSearchParams({response_type:'code',client_id:CID,redirect_uri:CB,scope:'trips:read',state:st,resource:RES,code_challenge:crypto.createHash('sha256').update(v).digest('base64url'),code_challenge_method:'S256'})});return r.end()}
 if(u.pathname!=='/cb'){r.writeHead(404);return r.end()}
 const v=flows.get(u.searchParams.get('state'));flows.delete(u.searchParams.get('state'));r.writeHead(200,{'content-type':'text/html'})
 if(!v){return r.end('Unknown request.')}
 say('issuer in redirect',u.searchParams.get('iss')===ISS)
 if(!u.searchParams.get('code')){console.log('DECLINED',u.searchParams.get('error'));r.end('Not connected. You can close this tab.');return}
 r.end('Test done. You can close this tab.')
 try{let t=await post('token',{grant_type:'authorization_code',code:u.searchParams.get('code'),redirect_uri:CB,code_verifier:v,resource:RES})
 say('code exchanged',t.s===200&&t.j.scope==='trips:read',`${t.s} ${t.j.error??''} ${t.j.error_description??''}`);if(t.s!==200)return
 let c=await call(t.j.access_token,'list_journeys');say('trips can be read',c.s===200&&!c.j.result?.isError,`${c.s} ${c.j.error?.message??''} ${c.j.result?.isError?JSON.stringify(c.j.result.content).slice(0,200):''}`)
 c=await call(t.j.access_token,'list_documents');say('documents refused',c.s===403&&/insufficient_scope/.test(c.w),c.s)
 c=await call(t.j.access_token,'delete_journey',{journey_id:'00000000-0000-0000-0000-000000000000'});say('delete refused',c.s===403&&/insufficient_scope/.test(c.w),c.s)
 const f=await post('token',{grant_type:'refresh_token',refresh_token:t.j.refresh_token,resource:RES});say('refresh',f.s===200,`${f.s} ${f.j.error??''}`)
 const e=await post('revoke',{token:f.j.refresh_token??t.j.refresh_token});say('disconnect',e.s===200,e.s)
 c=await call(f.j.access_token??t.j.access_token,'list_journeys');say('access gone after disconnect',c.s===401,c.s)
 console.log('FINISHED')}catch(e){console.log('ERROR',e.message)}
 srv.close();setTimeout(()=>process.exit(),500)})
srv.listen(PORT,'127.0.0.1',()=>console.log('LISTENING'))
setTimeout(()=>{console.log('TIMED OUT, nobody opened it');process.exit()},6*3600e3)
