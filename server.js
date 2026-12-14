'use strict';
const http=require('http'),crypto=require('crypto'),path=require('path'),fs=require('fs');
// Minimal built-in router (no npm dependencies)
const routes=[];let staticDir=null;
function add(method,pattern,handlers){const keys=[];const rx=new RegExp('^'+pattern.replace(/:[^/]+/g,m=>{keys.push(m.slice(1));return'([^/]+)'})+'$');routes.push({method,rx,keys,handlers})}
const _app={disable(){},use(fn){if(typeof fn==='string')staticDir=fn;else _app._mw=fn},
 get:(p,...h)=>add('GET',p,h),post:(p,...h)=>add('POST',p,h),delete:(p,...h)=>add('DELETE',p,h),
 listen(port,cb){http.createServer(async(req,res)=>{const u=new URL(req.url,'http://x');req.path=u.pathname;req.ip=req.socket.remoteAddress;req.params={};
  res.set=(o,v)=>{if(typeof o==='string')res.setHeader(o,v);else for(const k in o)res.setHeader(k,o[k]);return res};res.status=c=>{res.statusCode=c;return res};
  res.json=o=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(o))};
  res.send=b=>{res.setHeader('Content-Type','text/html');res.end(b)};
  res.sendFile=f=>{res.setHeader('Content-Type','text/html');res.end(fs.readFileSync(f))};
  if(_app._mw)_app._mw(req,res,()=>{});
  let body='';for await(const ch of req)body+=ch;try{req.body=body?JSON.parse(body):{}}catch(e){req.body={}}
  for(const r of routes){if(r.method!==req.method)continue;const m=u.pathname.match(r.rx);if(!m)continue;
   r.keys.forEach((k,i)=>req.params[k]=decodeURIComponent(m[i+1]));
   let i=0;const next=()=>{const h=r.handlers[i++];if(h)h(req,res,next)};return next()}
  if(req.method==='GET'&&staticDir){const f=path.join(staticDir,u.pathname==='/'?'index.html':u.pathname);
   if(f.startsWith(staticDir)&&fs.existsSync(f)&&fs.statSync(f).isFile()){
    res.setHeader('Content-Type',{'.html':'text/html','.css':'text/css','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream');
    return res.end(fs.readFileSync(f))}}
  res.statusCode=404;res.end('Not found')}).listen(port,cb)}};
const express=()=>_app;express.json=()=>()=>{};express.static=d=>d;
let DatabaseSync; try{({DatabaseSync}=require('node:sqlite'))}catch(e){console.error('Node >=22.5 required for node:sqlite');process.exit(1)}
const app=express(),PORT=process.env.PORT||3000,BASE=(process.env.BASE_URL||`http://localhost:${PORT}`).replace(/\/$/,'');
const OWNER=(process.env.OWNER_USERNAME||'sahil').toLowerCase();
const ADMIN_HASH=process.env.ADMIN_PASSWORD_HASH||'559635f9b11fc6156e7d1759cb4197fa:ce15404a9e6da9405a244d256f07bd38839597b3190fae45f4d013834c7305a3';
const db=new DatabaseSync(path.join(__dirname,'data.db'));
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT UNIQUE,email TEXT UNIQUE,name TEXT,pass TEXT,google_sub TEXT,plan TEXT DEFAULT 'free',plan_exp INTEGER DEFAULT 0,theme TEXT DEFAULT 'sakura',bio TEXT DEFAULT '',photo TEXT DEFAULT '',published INTEGER DEFAULT 0,created INTEGER,last_login INTEGER);
CREATE TABLE IF NOT EXISTS links(id INTEGER PRIMARY KEY,user_id INTEGER,title TEXT,url TEXT,sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER,exp INTEGER,admin_exp INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY,user_id INTEGER,plan TEXT,order_id TEXT,payment_id TEXT,amount INTEGER,status TEXT,created INTEGER);
CREATE TABLE IF NOT EXISTS passkeys(id TEXT PRIMARY KEY,user_id INTEGER,public_key BLOB,counter INTEGER DEFAULT 0,transports TEXT);
CREATE TABLE IF NOT EXISTS challenges(user_id INTEGER,kind TEXT,challenge TEXT,exp INTEGER);`);
app.disable('x-powered-by');
app.use((req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'no-referrer','Permissions-Policy':'publickey-credentials-get=(self), publickey-credentials-create=(self)','Content-Security-Policy':"default-src 'self'; script-src 'self' https://accounts.google.com https://checkout.razorpay.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://accounts.google.com https://*.razorpay.com; frame-src https://accounts.google.com https://*.razorpay.com"});next()});
app.use(express.json({limit:'2mb'}));app.use(express.static(path.join(__dirname,'public')));
const hits=new Map();function rate(key,max,ms){const n=Date.now(),a=(hits.get(key)||[]).filter(t=>n-t<ms);a.push(n);hits.set(key,a);return a.length<=max}
const hash=p=>{const s=crypto.randomBytes(16).toString('hex');return s+':'+crypto.pbkdf2Sync(p,s,120000,32,'sha256').toString('hex')};
const verify=(p,h)=>{if(!h)return false;const[s,x]=h.split(':');return crypto.timingSafeEqual(Buffer.from(x,'hex'),crypto.pbkdf2Sync(p,s,120000,32,'sha256'))};
const DISPOSABLE=['mailinator.com','tempmail.com','temp-mail.org','guerrillamail.com','10minutemail.com','yopmail.com','throwaway.email','getnada.com','sharklasers.com','dispostable.com'];
const normEmail=e=>{e=e.trim().toLowerCase();let[l,d]=e.split('@');if(d==='googlemail.com')d='gmail.com';if(d==='gmail.com')l=l.split('+')[0].replace(/\./g,'');return l+'@'+d};
function userFromReq(req){const t=(req.headers.cookie||'').match(/sid=([a-f0-9]+)/)?.[1];if(!t)return null;const s=db.prepare('SELECT * FROM sessions WHERE token=? AND exp>?').get(t,Date.now());if(!s)return null;const u=db.prepare('SELECT * FROM users WHERE id=?').get(s.user_id);return u?{...u,_token:t,_admin_exp:s.admin_exp}:null}
function login(res,u){const t=crypto.randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?,0)').run(t,u.id,Date.now()+30*864e5);db.prepare('UPDATE users SET last_login=? WHERE id=?').run(Date.now(),u.id);res.set('Set-Cookie',`sid=${t}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30*86400}${BASE.startsWith('https')?'; Secure':''}`)}
const pub=u=>u&&({username:u.username,email:u.email,name:u.name,plan:u.plan_exp>Date.now()?u.plan:'free',plan_exp:u.plan_exp,theme:u.theme,bio:u.bio,photo:u.photo,published:!!u.published,isOwner:u.username===OWNER});
const needAuth=(req,res,next)=>{req.user=userFromReq(req);if(!req.user)return res.status(401).json({error:'Login karo'});next()};
app.get('/api/config',(req,res)=>res.json({googleClientId:process.env.GOOGLE_CLIENT_ID||'',razorpayKeyId:process.env.RAZORPAY_KEY_ID||''}));
app.post('/api/signup',(req,res)=>{if(!rate('su'+req.ip,10,36e5))return res.status(429).json({error:'Thoda ruk kar try karo'});
 let{username,email,name,password}=req.body||{};username=(username||'').trim().toLowerCase();email=normEmail(email||'');
 if(!/^[a-z0-9_.-]{3,30}$/.test(username)||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||!password||password.length<6)return res.status(400).json({error:'Username/email/password (min 6) sahi daalo'});
 if(DISPOSABLE.includes(email.split('@')[1]))return res.status(400).json({error:'Temporary email allowed nahi hai'});
 try{const r=db.prepare('INSERT INTO users(username,email,name,pass,created) VALUES(?,?,?,?,?)').run(username,email,name||username,hash(password),Date.now());
 const u=db.prepare('SELECT * FROM users WHERE id=?').get(r.lastInsertRowid);login(res,u);res.json({user:pub(u)})}catch(e){res.status(409).json({error:'Username ya email pehle se hai'})}});
app.post('/api/login',(req,res)=>{if(!rate('li'+req.ip,20,9e5))return res.status(429).json({error:'Bahut try ho gaya, 15 min ruko'});
 const id=(req.body?.id||'').trim().toLowerCase();const u=db.prepare('SELECT * FROM users WHERE username=? OR email=?').get(id,normEmail(id));
 if(!u||!verify(req.body?.password||'',u.pass))return res.status(401).json({error:'Galat username/email ya password'});
 login(res,u);res.json({user:pub(u)})});
app.post('/api/google',async(req,res)=>{const cid=process.env.GOOGLE_CLIENT_ID;if(!cid)return res.status(400).json({error:'Google login setup nahi hai'});
 const r=await fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(req.body?.credential||''));const d=await r.json();
 if(!r.ok||d.aud!==cid||d.email_verified!=='true')return res.status(401).json({error:'Google login fail'});
 const email=normEmail(d.email);if(DISPOSABLE.includes(email.split('@')[1]))return res.status(400).json({error:'Temporary email allowed nahi'});
 let u=db.prepare('SELECT * FROM users WHERE google_sub=? OR email=?').get(d.sub,email);
 if(!u){let un=(req.body.username||email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_.-]/g,'').slice(0,30);
  if(db.prepare('SELECT id FROM users WHERE username=?').get(un))return res.status(409).json({error:'Username chuno',needUsername:true});
  const x=db.prepare('INSERT INTO users(username,email,name,google_sub,created) VALUES(?,?,?,?,?)').run(un,email,d.name||un,d.sub,Date.now());u=db.prepare('SELECT * FROM users WHERE id=?').get(x.lastInsertRowid)}
 else if(!u.google_sub)db.prepare('UPDATE users SET google_sub=? WHERE id=?').run(d.sub,u.id);
 login(res,u);res.json({user:pub(u)})});
app.post('/api/logout',needAuth,(req,res)=>{db.prepare('DELETE FROM sessions WHERE token=?').run(req.user._token);res.set('Set-Cookie','sid=; Path=/; Max-Age=0');res.json({ok:true})});
app.get('/api/me',needAuth,(req,res)=>res.json({user:pub(req.user),links:db.prepare('SELECT * FROM links WHERE user_id=? ORDER BY sort,id').all(req.user.id)}));
app.post('/api/profile',needAuth,(req,res)=>{const{name,bio,theme,photo,published}=req.body||{};
 if(photo&&!/^data:image\/(png|jpeg|webp);base64,/.test(photo))return res.status(400).json({error:'Photo format galat'});
 const plan=req.user.plan_exp>Date.now()?req.user.plan:'free';
 if(plan==='free'&&theme&&!['simple'].includes(theme))return res.status(403).json({error:'Free plan mein simple theme hi hai'});
 db.prepare('UPDATE users SET name=?,bio=?,theme=?,photo=?,published=? WHERE id=?').run(name??req.user.name,bio??req.user.bio,theme||req.user.theme,photo??req.user.photo,published?1:0,req.user.id);
 res.json({user:pub(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))})});
app.post('/api/links',needAuth,(req,res)=>{let{title,url}=req.body||{};if(!title||!/^https?:\/\//i.test(url||''))return res.status(400).json({error:'Title aur http(s) link daalo'});
 const r=db.prepare('INSERT INTO links(user_id,title,url) VALUES(?,?,?)').run(req.user.id,title.slice(0,80),url);res.json({id:r.lastInsertRowid})});
app.delete('/api/links/:id',needAuth,(req,res)=>{db.prepare('DELETE FROM links WHERE id=? AND user_id=?').run(req.params.id,req.user.id);res.json({ok:true})});
// Razorpay
const PLANS={normal:{amount:200,label:'Normal $2/month'},pro:{amount:500,label:'Pro $5/month'}}; // cents
app.post('/api/pay/order',needAuth,async(req,res)=>{const plan=req.body?.plan;if(!PLANS[plan])return res.status(400).json({error:'Plan galat'});
 const{RAZORPAY_KEY_ID:k,RAZORPAY_KEY_SECRET:s}=process.env;if(!k||!s)return res.status(400).json({error:'Payment setup nahi hai (Razorpay keys env mein daalo)'});
 const r=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(k+':'+s).toString('base64')},
 body:JSON.stringify({amount:PLANS[plan].amount,currency:'USD',receipt:'u'+req.user.id+'_'+Date.now()})});const d=await r.json();
 if(!r.ok)return res.status(502).json({error:d.error?.description||'Razorpay error'});
 db.prepare('INSERT INTO payments(user_id,plan,order_id,amount,status,created) VALUES(?,?,?,?,?,?)').run(req.user.id,plan,d.id,PLANS[plan].amount,'created',Date.now());
 res.json({order:d,keyId:k,plan})});
app.post('/api/pay/verify',needAuth,(req,res)=>{const{razorpay_order_id:o,razorpay_payment_id:p,razorpay_signature:sig}=req.body||{};
 const expect=crypto.createHmac('sha256',process.env.RAZORPAY_KEY_SECRET||'').update(o+'|'+p).digest('hex');
 if(!sig||expect.length!==sig.length||!crypto.timingSafeEqual(Buffer.from(expect),Buffer.from(sig)))return res.status(400).json({error:'Payment verify fail'});
 const pay=db.prepare('SELECT * FROM payments WHERE order_id=? AND user_id=?').get(o,req.user.id);if(!pay)return res.status(404).json({error:'Order nahi mila'});
 db.prepare("UPDATE payments SET payment_id=?,status='paid' WHERE id=?").run(p,pay.id);
 db.prepare('UPDATE users SET plan=?,plan_exp=? WHERE id=?').run(pay.plan,Date.now()+30*864e5,req.user.id);
 res.json({ok:true,plan:pay.plan})});
// Admin: hidden, owner + fingerprint only (admin password only to enroll fingerprint)

// --- WebAuthn (built-in, ES256) ---
const b64u=b=>Buffer.from(b).toString('base64url');
function cbor(buf,off=0){const b=buf[off],mt=b>>5,ai=b&31;let v=ai,o=off+1;
 if(ai===24){v=buf[o++]}else if(ai===25){v=buf.readUInt16BE(o);o+=2}else if(ai===26){v=buf.readUInt32BE(o);o+=4}
 else if(ai===27){v=Number(buf.readBigUInt64BE(o));o+=8}
 if(mt===0)return[v,o];if(mt===1)return[-1-v,o];
 if(mt===2)return[buf.subarray(o,o+v),o+v];if(mt===3)return[buf.toString('utf8',o,o+v),o+v];
 if(mt===4){const a=[];for(let i=0;i<v;i++){const[x,n]=cbor(buf,o);a.push(x);o=n}return[a,o]}
 if(mt===5){const m=new Map();for(let i=0;i<v;i++){const[k,n]=cbor(buf,o);const[x,n2]=cbor(buf,n);m.set(k,x);o=n2}return[m,o]}
 if(mt===7)return[ai===20?false:ai===21?true:null,o];throw new Error('cbor')}
const WA={
 async generateRegistrationOptions(o){return{challenge:b64u(crypto.randomBytes(32)),rp:{name:o.rpName,id:o.rpID},user:{id:b64u(Buffer.from(o.userName)),name:o.userName,displayName:o.userName},pubKeyCredParams:[{type:'public-key',alg:-7}],authenticatorSelection:o.authenticatorSelection,timeout:60000,attestation:'none'}},
 async generateAuthenticationOptions(o){return{challenge:b64u(crypto.randomBytes(32)),rpId:o.rpID,userVerification:'required',allowCredentials:o.allowCredentials,timeout:60000}},
 async verifyRegistrationResponse({response,expectedChallenge,expectedOrigin,expectedRPID}){
  const cd=JSON.parse(Buffer.from(response.response.clientDataJSON,'base64url'));
  if(cd.type!=='webauthn.create'||cd.challenge!==expectedChallenge||cd.origin!==expectedOrigin)throw new Error('clientData');
  const[att]=cbor(Buffer.from(response.response.attestationObject,'base64url'));const auth=att.get('authData');
  if(!crypto.timingSafeEqual(auth.subarray(0,32),crypto.createHash('sha256').update(expectedRPID).digest()))throw new Error('rpId');
  if(!(auth[32]&4))throw new Error('user verification required');
  const credLen=auth.readUInt16BE(53),credId=auth.subarray(55,55+credLen);
  const[cose]=cbor(auth,55+credLen);
  const jwk={kty:'EC',crv:'P-256',x:b64u(cose.get(-2)),y:b64u(cose.get(-3))};
  return{verified:true,registrationInfo:{credential:{id:b64u(credId),publicKey:Buffer.from(JSON.stringify(jwk)),counter:auth.readUInt32BE(33),transports:response.response.transports||[]}}}},
 async verifyAuthenticationResponse({response,expectedChallenge,expectedOrigin,expectedRPID,credential}){
  const cdRaw=Buffer.from(response.response.clientDataJSON,'base64url'),cd=JSON.parse(cdRaw);
  if(cd.type!=='webauthn.get'||cd.challenge!==expectedChallenge||cd.origin!==expectedOrigin)throw new Error('clientData');
  const auth=Buffer.from(response.response.authenticatorData,'base64url');
  if(!crypto.timingSafeEqual(auth.subarray(0,32),crypto.createHash('sha256').update(expectedRPID).digest()))throw new Error('rpId');
  if(!(auth[32]&4))throw new Error('user verification required');
  const jwk=JSON.parse(Buffer.from(credential.publicKey).toString());
  const key=crypto.createPublicKey({key:jwk,format:'jwk'});
  const data=Buffer.concat([auth,crypto.createHash('sha256').update(cdRaw).digest()]);
  const ok=crypto.verify('sha256',data,key,Buffer.from(response.response.signature,'base64url'));
  return{verified:ok,authenticationInfo:{newCounter:auth.readUInt32BE(33)}}}
};

const rpID=()=>new URL(BASE).hostname;
function needAdmin(req,res,next){req.user=userFromReq(req);if(!req.user||req.user.username!==OWNER)return res.status(403).json({error:'Sirf owner'});
 if(req.user._admin_exp<Date.now())return res.status(403).json({error:'Fingerprint unlock karo'});next()}
app.get('/api/admin/status',needAuth,(req,res)=>{if(req.user.username!==OWNER)return res.status(403).json({error:'Sirf owner'});
 res.json({enrolled:!!db.prepare('SELECT id FROM passkeys WHERE user_id=?').get(req.user.id),unlocked:req.user._admin_exp>Date.now()})});
app.post('/api/admin/enroll/options',needAuth,async(req,res)=>{if(req.user.username!==OWNER||!verify(req.body?.adminPassword||'',ADMIN_HASH))return res.status(403).json({error:'Admin password galat'});
 const opts=await WA.generateRegistrationOptions({rpName:'Profile Bio link',rpID:rpID(),userName:req.user.username,authenticatorSelection:{residentKey:'preferred',userVerification:'required'}});
 db.prepare('DELETE FROM challenges WHERE user_id=?').run(req.user.id);db.prepare('INSERT INTO challenges VALUES(?,?,?,?)').run(req.user.id,'reg',opts.challenge,Date.now()+3e5);res.json(opts)});
app.post('/api/admin/enroll/verify',needAuth,async(req,res)=>{if(req.user.username!==OWNER||!verify(req.body?.adminPassword||'',ADMIN_HASH))return res.status(403).json({error:'Admin password galat'});
 const ch=db.prepare("SELECT * FROM challenges WHERE user_id=? AND kind='reg' AND exp>?").get(req.user.id,Date.now());if(!ch)return res.status(400).json({error:'Dobara try karo'});
 const v=await WA.verifyRegistrationResponse({response:req.body.response,expectedChallenge:ch.challenge,expectedOrigin:BASE,expectedRPID:rpID(),requireUserVerification:true});
 if(!v.verified)return res.status(400).json({error:'Fingerprint fail'});
 const c=v.registrationInfo.credential;db.prepare('INSERT OR REPLACE INTO passkeys VALUES(?,?,?,?,?)').run(c.id,req.user.id,Buffer.from(c.publicKey),c.counter,JSON.stringify(c.transports||[]));
 db.prepare('UPDATE sessions SET admin_exp=? WHERE token=?').run(Date.now()+6e5,req.user._token);res.json({ok:true})});
app.post('/api/admin/unlock/options',needAuth,async(req,res)=>{if(req.user.username!==OWNER)return res.status(403).json({error:'Sirf owner'});
 const creds=db.prepare('SELECT * FROM passkeys WHERE user_id=?').all(req.user.id);
 const opts=await WA.generateAuthenticationOptions({rpID:rpID(),userVerification:'required',allowCredentials:creds.map(c=>({id:c.id,transports:JSON.parse(c.transports||'[]')}))});
 db.prepare('DELETE FROM challenges WHERE user_id=?').run(req.user.id);db.prepare('INSERT INTO challenges VALUES(?,?,?,?)').run(req.user.id,'auth',opts.challenge,Date.now()+3e5);res.json(opts)});
app.post('/api/admin/unlock/verify',needAuth,async(req,res)=>{if(req.user.username!==OWNER)return res.status(403).json({error:'Sirf owner'});
 const ch=db.prepare("SELECT * FROM challenges WHERE user_id=? AND kind='auth' AND exp>?").get(req.user.id,Date.now());
 const cred=db.prepare('SELECT * FROM passkeys WHERE id=? AND user_id=?').get(req.body.response?.id,req.user.id);if(!ch||!cred)return res.status(400).json({error:'Fingerprint fail'});
 const v=await WA.verifyAuthenticationResponse({response:req.body.response,expectedChallenge:ch.challenge,expectedOrigin:BASE,expectedRPID:rpID(),requireUserVerification:true,
 credential:{id:cred.id,publicKey:new Uint8Array(cred.public_key),counter:cred.counter,transports:JSON.parse(cred.transports||'[]')}});
 if(!v.verified)return res.status(400).json({error:'Fingerprint fail'});
 db.prepare('UPDATE passkeys SET counter=? WHERE id=?').run(v.authenticationInfo.newCounter,cred.id);
 db.prepare('UPDATE sessions SET admin_exp=? WHERE token=?').run(Date.now()+6e5,req.user._token);res.json({ok:true})});
app.get('/api/admin/users',needAdmin,(req,res)=>res.json({users:db.prepare('SELECT username,email,name,plan,plan_exp,created,last_login,published FROM users ORDER BY created DESC').all()}));
// Public page
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
app.get('/u/:username',(req,res)=>{const u=db.prepare('SELECT * FROM users WHERE username=? AND published=1').get(req.params.username.toLowerCase());
 if(!u)return res.status(404).send('Page nahi mila ya private hai');
 const links=db.prepare('SELECT * FROM links WHERE user_id=? ORDER BY sort,id').all(u.id);
 res.send(`<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>${esc(u.name)} | Profile Bio link</title><link rel=stylesheet href=/style.css>
 <body class="theme-${esc(u.theme)}"><main class=card>${u.photo?`<img class=avatar src="${esc(u.photo)}">`:''}<h1>${esc(u.name)}</h1><p>${esc(u.bio)}</p>
 ${links.map(l=>`<a class="linkbtn" href="${esc(l.url)}" rel="noopener noreferrer">${esc(l.title)}</a>`).join('')}</main></body>`)});
app.listen(PORT,()=>console.log('Profile Bio link on',BASE));
