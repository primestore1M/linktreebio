const $=id=>document.getElementById(id);let me=null,cfg={},myLinks=[];
const api=async(u,o={})=>{const r=await fetch(u,{headers:{'Content-Type':'application/json'},...o});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Error');return d};
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* 12 themes, har ek ka alag animated effect */
const THEMES=[
 {id:'diamond',name:'Diamond Prism',desc:'Crystal shards',icon:'💎',chars:'◆◇✦',anim:'floatUp'},
 {id:'sakura',name:'Pink Sakura',desc:'Falling petals',icon:'🌸',chars:'🌸✿❀',anim:'fallDown'},
 {id:'sky',name:'Sky Bubbles',desc:'Bubbles + rainbow',icon:'🫧',chars:'○◌🌈',anim:'floatUp'},
 {id:'peach',name:'Peach Lanterns',desc:'Floating lanterns',icon:'🏮',chars:'🏮✨',anim:'floatUp'},
 {id:'lavender',name:'Lavender Lanterns',desc:'Violet lanterns',icon:'💜',chars:'🏮✦',anim:'floatUp'},
 {id:'mint',name:'Mint Leaves',desc:'Green leaves',icon:'🍃',chars:'🍃🌿',anim:'fallDown'},
 {id:'snow',name:'Snowfall',desc:'Snow + frost',icon:'❄️',chars:'❄✻•',anim:'fallDown'},
 {id:'galaxy',name:'Galaxy',desc:'Nebula stars',icon:'🌌',chars:'★✦✧',anim:'twinkle'},
 {id:'confetti',name:'Confetti Party',desc:'Confetti rain',icon:'🎉',chars:'🎊✦●',anim:'fallDown'},
 {id:'fireflies',name:'Fireflies',desc:'Glowing jugnu',icon:'✨',chars:'✦•✧',anim:'drift'},
 {id:'midnight',name:'Midnight Neon',desc:'Neon grid',icon:'🌃',chars:'✦◆',anim:'twinkle'},
 {id:'lime',name:'Lime Pop',desc:'Citrus slices',icon:'🍋',chars:'🍋🍊',anim:'floatUp'}];
function fxHTML(t){let h='';for(let i=0;i<14;i++){const ch=[...t.chars][i%[...t.chars].length];
 h+=`<i style="left:${(i*37)%92}%;${t.anim==='fallDown'?'top:-8%':'bottom:-6%'};font-size:${11+(i%4)*5}px;opacity:${.45+(i%5)*.11};animation-name:${t.anim};animation-duration:${4+(i%6)}s;animation-delay:${-(i%7)*.8}s">${ch}</i>`}return `<div class="fx">${h}</div>`}
function themeCard(t,clickable){return `<div class="theme-card ${t.id}" ${clickable?`onclick="pickTheme('${t.id}')" style="cursor:pointer"`:''} data-theme="${t.id}">${fxHTML(t)}<div class="mini-avatar">${t.icon}</div><h4>${t.name}</h4><p>${t.desc}</p><div class="mini-btn">▶ YouTube</div></div>`}
$('themeGrid').innerHTML=THEMES.map(t=>themeCard(t,false)).join('');
$('dashThemeGrid').innerHTML=THEMES.map(t=>themeCard(t,true)).join('')+
 `<div class="theme-card simple" onclick="pickTheme('simple')" style="cursor:pointer" data-theme="simple"><div class="mini-avatar">⚪</div><h4>Simple</h4><p>Free theme</p><div class="mini-btn">▶ YouTube</div></div>`;
function pickTheme(id){
 if(me&&me.plan==='free'&&id!=='simple'){alert('Free plan mein simple theme hai. Saari themes ke liye Pro $5/month lo.');location.hash='plans';return}
 $('theme').value=id;document.querySelectorAll('#dashThemeGrid .theme-card').forEach(c=>c.classList.toggle('sel',c.dataset.theme===id))}

/* Demo: sirf 2 baar per browser */
const DEMO_KEY='pbl_demo_views';
const demoViews=()=>parseInt(localStorage.getItem(DEMO_KEY)||'0',10)||0;
function refreshDemoBtn(){const n=demoViews(),b=$('demoBtn');
 if(n>=2){b.disabled=true;b.textContent='Demo khatam — 2 baar dekh liya';$('demoNote').textContent='Demo khatam. Free account banao, phir sab chalega.'}
 else{b.disabled=false;b.textContent='Andar ka interface dekho — Demo kholo';$('demoNote').textContent=n===1?'Demo: aakhri mauka — sirf 1 baar bacha hai.':'Demo sirf 2 baar dekh sakte ho.'}}
function openDemo(){const n=demoViews();if(n>=2){refreshDemoBtn();return}
 localStorage.setItem(DEMO_KEY,String(n+1));refreshDemoBtn();
 $('demoBanner').textContent=n+1>=2?'Ye demo ka aakhri mauka hai — band karne ke baad demo dobara nahi khulega. Free account banao.':'Ye demo hai — sirf dekhne ke liye. Asli public link ke liye free account banao.';
 $('demo').hidden=false;$('demo').scrollIntoView({behavior:'smooth'})}
function closeDemo(){$('demo').hidden=true;refreshDemoBtn()}
refreshDemoBtn();

function getStarted(){const n=$('claimName').value.trim().toLowerCase().replace(/[^a-z0-9_]/g,'');if(n)$('username').value=n;showAuth()}
function visitPage(){const n=$('visitName').value.trim().toLowerCase().replace(/^@/,'');if(!n){alert('Username daalo');return}location.href='/u/'+encodeURIComponent(n)}
/* Auth */
function showAuth(){$('msg').textContent='';$('auth').showModal()}
$('authBtn').onclick=()=>{if(me){$('dash').scrollIntoView({behavior:'smooth'})}else showAuth()};
async function doSignup(){try{const d=await api('/api/signup',{method:'POST',body:JSON.stringify({username:$('username').value,email:$('email').value,password:$('password').value,name:$('username').value})});me=d.user;$('auth').close();render()}catch(e){$('msg').textContent=e.message}}
async function doLogin(){try{const d=await api('/api/login',{method:'POST',body:JSON.stringify({id:$('username').value||$('email').value,password:$('password').value})});me=d.user;$('auth').close();render()}catch(e){$('msg').textContent=e.message}}
async function googleCb(r){try{const d=await api('/api/google',{method:'POST',body:JSON.stringify({credential:r.credential,username:$('username').value})});me=d.user;$('auth').close();render()}catch(e){$('msg').textContent=e.message}}
async function logout(){await api('/api/logout',{method:'POST'});location.reload()}

/* Dashboard */
function switchTab(btn){document.querySelectorAll('#dash .tab').forEach(t=>t.classList.toggle('active',t===btn));
 document.querySelectorAll('.tab-panel').forEach(p=>p.hidden=p.id!==btn.dataset.tab)}
async function render(){try{const d=await api('/api/me');me=d.user;myLinks=d.links;
 $('dash').hidden=false;$('authBtn').textContent='Dashboard';if($('loginBtn'))$('loginBtn').hidden=true;
 $('who').textContent=`@${me.username} · ${me.plan.toUpperCase()} plan`;
 $('name').value=me.name||'';$('bio').value=me.bio||'';$('published').checked=!!me.published;
 $('theme').value=(me.plan==='free'?'simple':(me.theme||'simple'));pickThemeSilent($('theme').value);
 $('publicLink').innerHTML=me.published?`Public link: <a href="/u/${esc(me.username)}" target="_blank" rel="noopener">${location.origin}/u/${esc(me.username)}</a>`:'Page abhi private hai — publish on karke save karo, phir public link milega.';
 $('themeNote').textContent=me.plan==='free'?'Free plan: simple theme. Saari 12 effect themes Pro $5/month mein.':me.plan==='normal'?'Normal plan: simple theme + colour. Saari themes Pro mein.':'Pro plan: saari 12 effect themes khuli hain.';
 $('links').innerHTML=myLinks.map(l=>`<li><span><b>${esc(l.title)}</b><br>${esc(l.url)}</span><button onclick="delLink(${l.id})">Delete</button></li>`).join('')||'<li>Abhi koi link nahi — upar se add karo</li>';
 const exp=me.plan_exp&&me.plan_exp>Date.now()?new Date(me.plan_exp).toLocaleDateString('en-IN'):'—';
 $('analytics').innerHTML=`<div class="stat"><b>${myLinks.length}</b><span>Total links</span></div><div class="stat"><b>${me.published?'Public':'Private'}</b><span>Page status</span></div><div class="stat"><b>${esc(me.plan.toUpperCase())}</b><span>Plan</span></div><div class="stat"><b>${esc(me.theme||'simple')}</b><span>Theme</span></div>`;
 $('accountInfo').innerHTML=`<div class="stat"><b>@${esc(me.username)}</b><span>Username</span></div><div class="stat"><b>${esc(me.plan.toUpperCase())}</b><span>Plan</span></div><div class="stat"><b>${exp}</b><span>Plan expiry</span></div>`;
 checkAdmin();
 }catch(e){me=null}}
function pickThemeSilent(id){document.querySelectorAll('#dashThemeGrid .theme-card').forEach(c=>c.classList.toggle('sel',c.dataset.theme===id))}
async function saveProfile(){try{const d=await api('/api/profile',{method:'POST',body:JSON.stringify({name:$('name').value,bio:$('bio').value,theme:$('theme').value||'simple',published:$('published').checked})});me=d.user;alert('Save ho gaya');render()}catch(e){alert(e.message)}}
async function addLink(){try{await api('/api/links',{method:'POST',body:JSON.stringify({title:$('lt').value,url:$('lu').value})});$('lt').value='';$('lu').value='';render()}catch(e){alert(e.message)}}
async function delLink(id){await api('/api/links/'+id,{method:'DELETE'});render()}
async function buy(plan){if(!me){showAuth();return}try{const d=await api('/api/pay/order',{method:'POST',body:JSON.stringify({plan})});
 new Razorpay({key:d.keyId,order_id:d.order.id,amount:d.order.amount,currency:'USD',name:'Profile Bio link',handler:async r=>{await api('/api/pay/verify',{method:'POST',body:JSON.stringify(r)});alert('Plan active ho gaya!');render()}}).open()}catch(e){alert(e.message)}}

/* Admin: owner-only button + logo 5 taps, fingerprint only */
async function checkAdmin(){try{await api('/api/admin/status');$('adminBtn').hidden=false}catch(e){$('adminBtn').hidden=true}}
async function openAdmin(){try{const s=await api('/api/admin/status');$('admin').hidden=false;$('admin').scrollIntoView({behavior:'smooth'});
 $('adminBody').innerHTML=s.unlocked?'<button onclick="showUsers()">Users dekho</button>':s.enrolled?'<p>Fingerprint se Admin kholo:</p><button onclick="unlock()">👆 Fingerprint lagao</button>':'<p>Pehli baar: Admin password daal kar fingerprint add karo. Uske baad Admin sirf fingerprint se khulega.</p><input id="ap" type="password" placeholder="Admin password"><button onclick="enroll()">Fingerprint add karo</button>'}
 catch(e){alert('Ye section sirf website owner ke liye hai')}}
let taps=0;$('logo').onclick=()=>{if(++taps<5)return;taps=0;openAdmin()};
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
function prep(o){o.challenge=unb64(o.challenge);if(o.user)o.user.id=unb64(o.user.id);(o.excludeCredentials||o.allowCredentials||[]).forEach(c=>c.id=unb64(c.id));return o}
function ser(c){return{id:c.id,rawId:b64u(c.rawId),type:c.type,response:Object.fromEntries(Object.entries(c.response).map(([k,v])=>[k,v instanceof ArrayBuffer?b64u(v):v])),clientExtensionResults:c.getClientExtensionResults()}}
async function enroll(){try{const ap=$('ap').value;const o=prep(await api('/api/admin/enroll/options',{method:'POST',body:JSON.stringify({adminPassword:ap})}));
 const c=await navigator.credentials.create({publicKey:o});await api('/api/admin/enroll/verify',{method:'POST',body:JSON.stringify({adminPassword:ap,response:ser(c)})});showUsers()}catch(e){alert('Fingerprint add nahi hua: '+e.message+' — website ko Chrome mein seedha khol kar try karo.')}}
async function unlock(){try{const o=prep(await api('/api/admin/unlock/options',{method:'POST',body:'{}'}));
 const c=await navigator.credentials.get({publicKey:o});await api('/api/admin/unlock/verify',{method:'POST',body:JSON.stringify({response:ser(c)})});showUsers()}catch(e){alert('Fingerprint unlock nahi hua: '+e.message)}}
async function showUsers(){try{const d=await api('/api/admin/users');
 $('adminBody').innerHTML='<p>Total users: <b>'+d.users.length+'</b></p>'+d.users.map(u=>`<div class="stat" style="text-align:left;margin:8px 0"><b>${esc(u.name||u.username)}</b>@${esc(u.username)} · ${esc(u.email||'')}<br>Plan: ${esc(u.plan)}${u.plan_exp&&u.plan_exp>Date.now()?' (expiry '+new Date(u.plan_exp).toLocaleDateString('en-IN')+')':''} · Page: ${u.published?'Public':'Private'}<br>Joined: ${u.created?new Date(u.created).toLocaleDateString('en-IN'):'—'} · Last login: ${u.last_login?new Date(u.last_login).toLocaleString('en-IN'):'—'}</div>`).join('')}
 catch(e){alert(e.message)}}

/* Init: Google button /api/config se */
(async()=>{try{cfg=await api('/api/config')}catch(e){}
 const tryGoogle=()=>{if(cfg.googleClientId&&window.google&&google.accounts){google.accounts.id.initialize({client_id:cfg.googleClientId,callback:googleCb});google.accounts.id.renderButton($('gbtn'),{text:'continue_with',width:320});return true}return false};
 if(!tryGoogle()){let n=0;const iv=setInterval(()=>{if(tryGoogle()||++n>20){clearInterval(iv);if(!cfg.googleClientId)$('gNote').textContent='Google login setup ho raha hai — abhi username/password se login karo.'}},400)}
 render()})();
