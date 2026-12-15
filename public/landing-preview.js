// Link Tree Bio - landing page preview only.
// Exact Part 2 Theme 4 "Emerald Peacock" look inside the always-visible
// preview phone on the starting page, like the theme video: first the entry
// screen (white-to-emerald background, crown glass-circle photo with a small
// Krishna-mukut peacock feather behind it, "Link Tree Bio" name, emerald-gold
// TAP TO ENTER pill), and tapping it opens the home screen inside the phone
// (same photo, rotating white OFFICIAL LINK TREE BIO circle text, typing line,
// @linktreebio with blue tick, Views/Likes pills, big pink heart pop on Likes,
// six white-mint glass social buttons with a thin brand line and logo circle,
// no arrows). Nothing else on the website is changed: plans, login, dashboard,
// themes, payment and data are untouched. The overlay is appended as an extra
// node (React's own nodes are never edited) and a MutationObserver re-applies
// it whenever the landing page re-renders.
(function () {
  var STYLE_ID = 'ltb-emerald-preview-style';
  var OVERLAY_CLASS = 'ltb-emerald-preview';
  var PHOTO = 'https://images.unsplash.com/photo-1550546094-9835463f9f71?auto=format&fit=crop&crop=faces&w=320&h=320&q=80';

  var css = [
    '.ltb-emerald-phone{position:relative!important}',
    '.ltb-emerald-preview{position:absolute;inset:0;z-index:20;overflow:hidden;border-radius:1.85rem;box-sizing:border-box;color:#052e22;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
    '.ltb-emerald-preview *{box-sizing:border-box}',
    '.ep-screen{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;transition:opacity .55s ease,transform .55s ease}',
    '.ep-entry{justify-content:center;padding:16px 14px;background:radial-gradient(circle at 88% 8%,rgba(52,211,153,.40),transparent 36%),radial-gradient(circle at 8% 82%,rgba(16,185,129,.34),transparent 40%),linear-gradient(180deg,#ffffff 0%,#ecfdf5 36%,#a7f3d0 72%,#34d399 100%)}',
    '.ep-home{padding:11px 11px 9px;background:radial-gradient(circle at 90% 4%,rgba(52,211,153,.45),transparent 34%),radial-gradient(circle at 4% 78%,rgba(5,150,105,.40),transparent 40%),linear-gradient(180deg,#f0fdf4 0%,#bbf7d0 34%,#6ee7b7 70%,#10b981 100%);opacity:0;transform:scale(1.06);pointer-events:none}',
    '.ltb-emerald-preview.ep-entered .ep-entry{opacity:0;transform:scale(.94);pointer-events:none}',
    '.ltb-emerald-preview.ep-entered .ep-home{opacity:1;transform:scale(1);pointer-events:auto}',
    '.ep-entry-profile{position:relative;width:132px;height:132px;flex:none}',
    '.ep-home-profile{position:relative;width:104px;height:104px;flex:none}',
    '.ep-disc{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 34% 28%,#34d399,#059669 68%,#047857);box-shadow:0 12px 26px rgba(4,120,87,.38),inset 0 0 0 2px rgba(255,255,255,.35)}',
    '.ep-feather{position:absolute;left:50%;z-index:0;transform-origin:50% 100%;filter:drop-shadow(0 0 7px rgba(16,185,129,.65));animation:ep-sway 3.6s ease-in-out infinite alternate}',
    '.ep-feather-lg{top:-20px;width:54px;height:82px;margin-left:16px}',
    '.ep-feather-sm{top:-13px;width:40px;height:60px;margin-left:13px}',
    '.ep-ring{position:absolute;inset:0;z-index:1;animation:ep-spin 16s linear infinite;filter:drop-shadow(0 1px 3px rgba(4,60,40,.45))}',
    '.ep-ring text{font-size:7.4px;font-weight:800;letter-spacing:1.7px;fill:#ffffff}',
    '.ep-photo{position:absolute;left:50%;top:50%;z-index:2;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,.88);box-shadow:0 12px 26px rgba(4,120,87,.34),0 0 0 2px rgba(212,160,23,.55);background:rgba(255,255,255,.55)}',
    '.ep-photo-lg{width:98px;height:98px;margin:-49px 0 0 -49px}',
    '.ep-photo-sm{width:62px;height:62px;margin:-31px 0 0 -31px}',
    '.ep-crown{position:absolute;left:50%;z-index:3;filter:drop-shadow(0 3px 5px rgba(120,72,0,.4));animation:ep-crownbob 3.2s ease-in-out infinite}',
    '.ep-crown-lg{top:-7px;width:46px;margin-left:-23px}',
    '.ep-crown-sm{top:3px;width:31px;margin-left:-15.5px}',
    '.ep-entry-name{margin-top:14px;font-size:23px;font-weight:800;letter-spacing:-.02em;color:#064e3b;line-height:1.15;text-shadow:0 1px 0 rgba(255,255,255,.7)}',
    '.ep-enter{margin-top:20px;border:0;cursor:pointer;padding:10px 22px;border-radius:999px;background:linear-gradient(90deg,#047857,#10b981 55%,#d4a017);color:#fff;font-family:inherit;font-size:11px;font-weight:800;letter-spacing:2.4px;box-shadow:0 8px 20px rgba(4,120,87,.42);animation:ep-pulse 2.2s ease-in-out infinite}',
    '.ep-enter:active{transform:scale(.96)}',
    '.ep-typing{margin-top:6px;height:18px;font-size:13px;font-weight:750;color:#064e3b;line-height:18px;white-space:nowrap}',
    '.ep-cursor{color:#047857;font-weight:800;animation:ep-blink 1s steps(1) infinite}',
    '.ep-handle{display:flex;align-items:center;gap:4px;margin-top:1px;font-size:11px;font-weight:650;color:#065f46}',
    '.ep-pills{display:flex;gap:6px;margin-top:6px}',
    '.ep-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.72);border:1px solid rgba(5,150,105,.30);box-shadow:0 3px 9px rgba(6,95,70,.12);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:inherit;font-size:9.5px;font-weight:750;color:#065f46}',
    'button.ep-pill{cursor:pointer}',
    'button.ep-pill:active{transform:scale(.94)}',
    '.ep-heart{color:#e11d48}',
    '.ep-links{width:100%;margin-top:8px;display:flex;flex-direction:column;gap:5px}',
    '.ep-btn{position:relative;overflow:hidden;height:31px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(255,255,255,.92),rgba(209,250,229,.62));border:1px solid rgba(5,150,105,.30);box-shadow:0 4px 12px rgba(6,95,70,.14);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-size:12px;font-weight:750;color:#064e3b}',
    '.ep-btn::before{content:"";position:absolute;left:0;top:7px;bottom:7px;width:3px;border-radius:0 3px 3px 0;background:var(--brand)}',
    '.ep-btn::after{content:"";position:absolute;top:0;bottom:0;left:-45%;width:38%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.85),transparent);transform:skewX(-18deg);animation:ep-shine 4.2s ease-in-out infinite}',
    '.ep-btn:nth-child(2)::after{animation-delay:.35s}.ep-btn:nth-child(3)::after{animation-delay:.7s}.ep-btn:nth-child(4)::after{animation-delay:1.05s}.ep-btn:nth-child(5)::after{animation-delay:1.4s}.ep-btn:nth-child(6)::after{animation-delay:1.75s}',
    '.ep-ic{position:absolute;left:8px;top:50%;width:23px;height:23px;margin-top:-11.5px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#fff;box-shadow:0 2px 6px rgba(6,95,70,.20);font-size:12px;line-height:1;overflow:hidden;z-index:1}',
    '.ep-ic svg{width:23px;height:23px;display:block}',
    '.ep-spark{position:absolute;z-index:3;font-size:12px;line-height:1;color:#059669;text-shadow:0 0 8px rgba(16,185,129,.85);animation:ep-twinkle 2.4s ease-in-out infinite}',
    '.ep-burst{position:absolute;inset:0;z-index:30;pointer-events:none;overflow:hidden}',
    '.ep-burst-big{position:absolute;left:50%;top:44%;font-size:52px;line-height:1;margin:-26px 0 0 -26px;filter:drop-shadow(0 8px 16px rgba(225,29,72,.5));animation:ep-burstbig 1.5s ease-in-out forwards}',
    '.ep-burst-mini{position:absolute;left:50%;top:46%;font-size:16px;line-height:1;color:#f43f5e;animation:ep-burstmini 1.4s ease-out forwards}',
    '@keyframes ep-spin{to{transform:rotate(360deg)}}',
    '@keyframes ep-sway{from{transform:rotate(22deg)}to{transform:rotate(34deg)}}',
    '@keyframes ep-crownbob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-3px) rotate(3deg)}}',
    '@keyframes ep-pulse{0%,100%{box-shadow:0 8px 20px rgba(4,120,87,.42),0 0 0 0 rgba(16,185,129,.45)}50%{box-shadow:0 8px 24px rgba(4,120,87,.5),0 0 0 8px rgba(16,185,129,0)}}',
    '@keyframes ep-shine{0%,55%{left:-45%}85%,100%{left:115%}}',
    '@keyframes ep-twinkle{0%,100%{opacity:.15;transform:scale(.6) rotate(0deg)}50%{opacity:1;transform:scale(1.25) rotate(35deg)}}',
    '@keyframes ep-blink{0%,49%{opacity:1}50%,100%{opacity:0}}',
    '@keyframes ep-burstbig{0%{opacity:0;transform:scale(.3) translateY(14px)}24%{opacity:1;transform:scale(1.4) translateY(0)}42%{opacity:1;transform:scale(1) translateY(-5px)}78%{opacity:1;transform:scale(1.08) translateY(-26px)}100%{opacity:0;transform:scale(1.12) translateY(-44px)}}',
    '@keyframes ep-burstmini{0%{opacity:0;transform:translate(0,0) scale(.5)}18%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.15)}}',
    '@media (prefers-reduced-motion:reduce){.ep-ring,.ep-crown,.ep-enter,.ep-feather,.ep-spark,.ep-btn::after{animation:none}}'
  ].join('\n');

  function feather(cls) {
    return '<svg class="ep-feather ' + cls + '" viewBox="0 0 60 90" aria-hidden="true">' +
      '<g stroke="#059669" stroke-width="1.7" stroke-linecap="round" opacity="0.55">' +
      '<path d="M30 80 L13 60"/><path d="M30 72 L11 50"/><path d="M30 64 L12 40"/><path d="M30 56 L15 31"/>' +
      '<path d="M30 80 L47 60"/><path d="M30 72 L49 50"/><path d="M30 64 L48 40"/><path d="M30 56 L45 31"/>' +
      '</g>' +
      '<path d="M30 88 C28 62 28 38 30 20" fill="none" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="30" cy="23" rx="14" ry="19" fill="#059669"/>' +
      '<ellipse cx="30" cy="24" rx="10.5" ry="14.5" fill="#0d9488"/>' +
      '<ellipse cx="30" cy="25" rx="7.5" ry="10.5" fill="#d4a017"/>' +
      '<ellipse cx="30" cy="26" rx="5" ry="7.5" fill="#2563eb"/>' +
      '<ellipse cx="30" cy="27" rx="2.8" ry="4.6" fill="#1e3a8a"/>' +
      '</svg>';
  }

  function crown(cls) {
    return '<svg class="ep-crown ' + cls + '" viewBox="0 0 24 18" aria-hidden="true">' +
      '<defs><linearGradient id="ep-crown-g-' + cls + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fde68a"/><stop offset=".55" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/>' +
      '</linearGradient></defs>' +
      '<path d="M3 15.5 L1.6 5.5 L8 9.6 L12 2.6 L16 9.6 L22.4 5.5 L21 15.5 Z" fill="url(#ep-crown-g-' + cls + ')" stroke="#92400e" stroke-width=".7" stroke-linejoin="round"/>' +
      '<circle cx="1.8" cy="4.6" r="1.5" fill="#fbbf24" stroke="#92400e" stroke-width=".5"/>' +
      '<circle cx="12" cy="1.8" r="1.7" fill="#fbbf24" stroke="#92400e" stroke-width=".5"/>' +
      '<circle cx="22.2" cy="4.6" r="1.5" fill="#fbbf24" stroke="#92400e" stroke-width=".5"/>' +
      '<circle cx="12" cy="12.4" r="1.7" fill="#059669"/>' +
      '<rect x="3" y="15.2" width="18" height="2" rx="1" fill="#b45309"/>' +
      '</svg>';
  }

  var ring =
    '<svg class="ep-ring" viewBox="0 0 104 104" aria-hidden="true">' +
    '<defs><path id="ep-circle-path" d="M52,9 a43,43 0 1,1 -0.01,0"/></defs>' +
    '<text><textPath href="#ep-circle-path" textLength="269" lengthAdjust="spacingAndGlyphs">OFFICIAL LINK TREE BIO \u2022 OFFICIAL LINK TREE BIO \u2022</textPath></text>' +
    '</svg>';

  var badge =
    '<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">' +
    '<circle cx="8" cy="8" r="7" fill="#1d9bf0"/>' +
    '<path d="M5.2 8.3 L7.1 10.2 L10.9 5.9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  var icons = {
    Instagram: '<svg viewBox="0 0 24 24"><defs><linearGradient id="ep-ig-g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset=".5" stop-color="#d62976"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="url(#ep-ig-g)" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="url(#ep-ig-g)" stroke-width="2"/><circle cx="17.1" cy="6.9" r="1.3" fill="#d62976"/></svg>',
    YouTube: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="#ff0000"/><polygon points="10,8.8 15.8,12 10,15.2" fill="#fff"/></svg>',
    Facebook: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#1877f2"/><text x="12" y="17.5" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" font-family="Arial,sans-serif">f</text></svg>',
    Telegram: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#229ed9"/><polygon points="5.5,11.8 18.8,5.6 15.2,18.6 11.4,14.2" fill="#fff"/></svg>',
    WhatsApp: '<svg viewBox="0 0 24 24"><path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5z" fill="#25d366"/><text x="12" y="16" text-anchor="middle" font-size="10" fill="#fff">\u260e</text></svg>',
    Twitter: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e8f5fe" stroke="#1da1f2" stroke-width="1.4"/><text x="12" y="17" text-anchor="middle" font-size="13">\ud83d\udc26</text></svg>'
  };

  var links = [
    ['Instagram', '#d62976'], ['YouTube', '#ff0000'], ['Facebook', '#1877f2'],
    ['Telegram', '#229ed9'], ['WhatsApp', '#25d366'], ['Twitter', '#1da1f2']
  ];
  var buttons = links.map(function (item) {
    return '<div class="ep-btn" style="--brand:' + item[1] + '"><span class="ep-ic">' + icons[item[0]] + '</span>' + item[0] + '</div>';
  }).join('');

  var sparkles =
    '<span class="ep-spark" style="left:26px;top:64px">\u2726</span>' +
    '<span class="ep-spark" style="right:24px;top:96px;animation-delay:.7s;color:#d4a017">\u2726</span>' +
    '<span class="ep-spark" style="left:20px;top:150px;animation-delay:1.3s">\u2726</span>' +
    '<span class="ep-spark" style="right:30px;top:44px;animation-delay:1.8s;font-size:9px">\u2726</span>';

  var html =
    '<div class="ep-screen ep-entry">' + sparkles +
    '<div class="ep-entry-profile">' + feather('ep-feather-lg') +
    '<img class="ep-photo ep-photo-lg" src="' + PHOTO + '" alt="">' + crown('ep-crown-lg') + '</div>' +
    '<div class="ep-entry-name">Link Tree Bio</div>' +
    '<button class="ep-enter" type="button">TAP TO ENTER</button>' +
    '</div>' +
    '<div class="ep-screen ep-home">' +
    '<div class="ep-home-profile"><div class="ep-disc"></div>' + feather('ep-feather-sm') + ring +
    '<img class="ep-photo ep-photo-sm" src="' + PHOTO + '" alt="">' + crown('ep-crown-sm') + '</div>' +
    '<div class="ep-typing"><span class="ep-typed"></span><span class="ep-cursor">|</span></div>' +
    '<div class="ep-handle">@linktreebio ' + badge + '</div>' +
    '<div class="ep-pills">' +
    '<span class="ep-pill">\ud83d\udc41 Views 12.4K</span>' +
    '<button class="ep-pill ep-like" type="button"><span class="ep-heart">\u2665</span> Likes 8.2K</button>' +
    '</div>' +
    '<div class="ep-links">' + buttons + '</div>' +
    '<div class="ep-burst"></div>' +
    '</div>';

  function heartBurst(overlay) {
    var box = overlay.querySelector('.ep-burst');
    if (!box) return;
    var big = document.createElement('span');
    big.className = 'ep-burst-big';
    big.textContent = '\ud83d\udc97';
    box.appendChild(big);
    var offsets = [[-58,-52],[-34,-78],[0,-88],[36,-76],[60,-48],[-66,-8],[68,-6],[-44,26],[48,28]];
    offsets.forEach(function (pair, i) {
      var mini = document.createElement('span');
      mini.className = 'ep-burst-mini';
      mini.textContent = '\u2665';
      mini.style.setProperty('--dx', pair[0] + 'px');
      mini.style.setProperty('--dy', pair[1] + 'px');
      mini.style.animationDelay = (i * 45) + 'ms';
      if (i % 3 === 0) mini.style.color = '#ec4899';
      box.appendChild(mini);
    });
    setTimeout(function () { box.innerHTML = ''; }, 1750);
  }

  function startTyping(overlay) {
    var target = overlay.querySelector('.ep-typed');
    if (!target || overlay.dataset.typing) return;
    overlay.dataset.typing = '1';
    var phrases = ['Official Link Tree Bio', 'Your Name', 'Your Channel Name'];
    var phrase = 0, chars = 0, deleting = false;
    (function tick() {
      if (!overlay.isConnected) return;
      var text = phrases[phrase];
      chars += deleting ? -1 : 1;
      target.textContent = text.slice(0, chars);
      var delay = deleting ? 34 : 68;
      if (!deleting && chars === text.length) { delay = 1450; deleting = true; }
      else if (deleting && chars === 0) { deleting = false; phrase = (phrase + 1) % phrases.length; delay = 320; }
      setTimeout(tick, delay);
    })();
  }

  function wire(overlay) {
    var enter = overlay.querySelector('.ep-enter');
    var like = overlay.querySelector('.ep-like');
    if (enter) enter.addEventListener('click', function () {
      overlay.classList.add('ep-entered');
      startTyping(overlay);
      setTimeout(function () { heartBurst(overlay); }, 750);
    });
    if (like) like.addEventListener('click', function () { heartBurst(overlay); });
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function apply() {
    var phones = document.querySelectorAll('.floaty');
    for (var i = 0; i < phones.length; i++) {
      var phone = phones[i];
      // Only the always-visible landing preview phone (the "Priya Creates" one).
      if (phone.textContent.indexOf('Priya Creates') === -1) continue;
      if (!phone.classList.contains('ltb-emerald-phone')) {
        phone.classList.add('ltb-emerald-phone');
      }
      if (phone.querySelector('.' + OVERLAY_CLASS)) return;
      ensureStyle();
      var overlay = document.createElement('div');
      overlay.className = OVERLAY_CLASS;
      overlay.innerHTML = html;
      phone.appendChild(overlay);
      wire(overlay);
      return;
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      apply();
    });
  }

  apply();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule);
  }
  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true,
    subtree: true
  });
})();
