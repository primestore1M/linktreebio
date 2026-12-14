const $=id=>document.getElementById(id);let me=null,cfg={};
const api=async(u,o={})=>{const r=await fetch(u,{headers:{'Content-Type':'application/json'},...o});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Error');return d};
function showAuth(){$('auth').showModal()}
$('authBtn').onclick=showAuth;
async function doSignup(){try{const d=await api('/api/signup',{method:'POST',body:JSON.stringify({username:$('username').value,email:$('email').value,password:$('password').value,name:$('username').value})});me=d.user;$('auth').close();render()}catch(e){$('msg').textContent=e.message}}
async function doLogin(){try{const d=await api('/api/login',{method:'POST',body:JSON.stringify({id:$('username').value||$('email').value,password:$('password').value})});me=d.user;$('auth').close();render()}catch(e){$('msg').textContent=e.message}}
async function googleCb(r){try{const d=await api('/api/google',{method:'POST',body:JSON.stringify({credential:r.credential,username:$('username').value})});me=d.user;$('auth').close();render()}catch(e){$('msg').textContent=e.message}}
async function render(){try{const d=await api('/api/me');me=d.user;$('dash').hidden=false;$('who').textContent=`@${me.username} · ${me.plan} plan · /u/${me.username}`;
$('name').value=me.name;$('bio').value=me.bio;$('theme').value=me.theme;$('published').checked=me.published;
$('links').innerHTML=d.links.map(l=>`<li>${l.title} — ${l.url} <button onclick="delLink(${l.id})">Delete</button></li>`).join('')}catch(e){}}
async function saveProfile(){await api('/api/profile',{method:'POST',body:JSON.stringify({name:$('name').value,bio:$('bio').value,theme:$('theme').value,published:$('published').checked})});alert('Save ho gaya')}
async function addLink(){await api('/api/links',{method:'POST',body:JSON.stringify({title:$('lt').value,url:$('lu').value})});render()}
async function delLink(id){await api('/api/links/'+id,{method:'DELETE'});render()}
async function logout(){await api('/api/logout',{method:'POST'});location.reload()}
async function buy(plan){if(!me){showAuth();return}try{const d=await api('/api/pay/order',{method:'POST',body:JSON.stringify({plan})});
new Razorpay({key:d.keyId,order_id:d.order.id,amount:d.order.amount,currency:'USD',name:'Profile Bio link',handler:async r=>{await api('/api/pay/verify',{method:'POST',body:JSON.stringify(r)});alert('Plan active ho gaya!');render()}}).open()}catch(e){alert(e.message)}}
// Hidden admin: logo 5 taps, fingerprint only
let taps=0;$('logo').onclick=async()=>{if(++taps<5)return;taps=0;try{const s=await api('/api/admin/status');$('admin').hidden=false;
$('adminBody').innerHTML=s.enrolled?'<button onclick="unlock()">Fingerprint lagao</button>':'<input id="ap" type="password" placeholder="Admin password"><button onclick="enroll()">Fingerprint add karo</button>'}catch(e){}};
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
function prep(o){o.challenge=unb64(o.challenge);if(o.user)o.user.id=unb64(o.user.id);(o.excludeCredentials||o.allowCredentials||[]).forEach(c=>c.id=unb64(c.id));return o}
function ser(c){return{id:c.id,rawId:b64u(c.rawId),type:c.type,response:Object.fromEntries(Object.entries(c.response).map(([k,v])=>[k,v instanceof ArrayBuffer?b64u(v):v])),clientExtensionResults:c.getClientExtensionResults()}}
async function enroll(){const ap=$('ap').value;const o=prep(await api('/api/admin/enroll/options',{method:'POST',body:JSON.stringify({adminPassword:ap})}));
const c=await navigator.credentials.create({publicKey:o});await api('/api/admin/enroll/verify',{method:'POST',body:JSON.stringify({adminPassword:ap,response:ser(c)})});showUsers()}
async function unlock(){const o=prep(await api('/api/admin/unlock/options',{method:'POST',body:'{}'}));
const c=await navigator.credentials.get({publicKey:o});await api('/api/admin/unlock/verify',{method:'POST',body:JSON.stringify({response:ser(c)})});showUsers()}
async function showUsers(){const d=await api('/api/admin/users');$('adminBody').innerHTML='<pre>'+JSON.stringify(d.users,null,2)+'</pre>'}
(async()=>{cfg=await api('/api/config');if(cfg.googleClientId&&window.google){google.accounts.id.initialize({client_id:cfg.googleClientId,callback:googleCb});google.accounts.id.renderButton($('gbtn'),{text:'continue_with'})}render()})();
