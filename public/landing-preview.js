// Link Tree Bio - landing page preview only.
// Scoped overlay: paints the "Emerald Peacock" look inside the always-visible
// preview phone on the starting page. It does not change plans, login,
// dashboard, themes, payments or any user data. The overlay is appended as an
// extra node (React's own nodes are never edited), so typing in the username
// box or navigating away and back keeps working; a MutationObserver re-applies
// it whenever the landing page re-renders.
(function () {
  var STYLE_ID = 'ltb-emerald-preview-style';
  var OVERLAY_CLASS = 'ltb-emerald-preview';

  var css = [
    '.ltb-emerald-phone{position:relative!important}',
    '.ltb-emerald-preview{position:absolute;inset:0;z-index:20;overflow:hidden;border-radius:1.85rem;pointer-events:none;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:9px 11px 10px;color:#052e22;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:radial-gradient(circle at 88% 6%,rgba(52,211,153,.38),transparent 34%),radial-gradient(circle at 6% 74%,rgba(16,185,129,.30),transparent 38%),linear-gradient(180deg,#ffffff 0%,#ecfdf5 34%,#bbf7d0 68%,#6ee7b7 100%)}',
    '.ltb-emerald-preview *{box-sizing:border-box}',
    '.ep-tap{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:999px;background:linear-gradient(90deg,#047857,#10b981);color:#fff;font-size:8px;font-weight:800;letter-spacing:2px;box-shadow:0 4px 12px rgba(4,120,87,.35);animation:ep-pulse 2.2s ease-in-out infinite}',
    '.ep-profile{position:relative;width:96px;height:92px;margin-top:3px;flex:none}',
    '.ep-feather{position:absolute;top:-9px;left:50%;width:42px;height:64px;margin-left:3px;z-index:0;transform:rotate(29deg);transform-origin:50% 100%;filter:drop-shadow(0 3px 5px rgba(4,120,87,.35))}',
    '.ep-ring{position:absolute;inset:0;z-index:1;animation:ep-spin 16s linear infinite}',
    '.ep-ring text{font-size:7.2px;font-weight:800;letter-spacing:1.6px;fill:#047857}',
    '.ep-avatar{position:absolute;left:50%;top:50%;width:60px;height:60px;margin:-30px 0 0 -30px;z-index:2;display:flex;align-items:center;justify-content:center;border-radius:50%;font-size:30px;line-height:1;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.96),rgba(209,250,229,.55) 72%);border:2px solid rgba(255,255,255,.92);box-shadow:0 10px 22px rgba(4,120,87,.28),inset 0 0 0 1px rgba(16,185,129,.25);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:ep-bob 3.4s ease-in-out infinite}',
    '.ep-name{margin-top:1px;font-size:17px;font-weight:800;letter-spacing:-.02em;color:#064e3b;line-height:1.15}',
    '.ep-handle{display:flex;align-items:center;gap:4px;margin-top:1px;font-size:11px;font-weight:600;color:#047857}',
    '.ep-pills{display:flex;gap:6px;margin-top:6px}',
    '.ep-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.66);border:1px solid rgba(5,150,105,.28);box-shadow:0 3px 9px rgba(6,95,70,.10);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-size:9.5px;font-weight:700;color:#065f46}',
    '.ep-heart{color:#e11d48}',
    '.ep-links{width:100%;margin-top:7px;display:flex;flex-direction:column;gap:5px}',
    '.ep-btn{position:relative;height:31px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(255,255,255,.90),rgba(209,250,229,.60));border:1px solid rgba(5,150,105,.30);box-shadow:0 4px 12px rgba(6,95,70,.13);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-size:12px;font-weight:750;color:#064e3b}',
    '.ep-ic{position:absolute;left:7px;top:50%;width:23px;height:23px;margin-top:-11.5px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#fff;box-shadow:0 2px 6px rgba(6,95,70,.18);font-size:12px;line-height:1;overflow:hidden}',
    '.ep-ic svg{width:23px;height:23px;display:block}',
    '@keyframes ep-spin{to{transform:rotate(360deg)}}',
    '@keyframes ep-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}',
    '@keyframes ep-pulse{0%,100%{box-shadow:0 4px 12px rgba(4,120,87,.35)}50%{box-shadow:0 4px 18px rgba(16,185,129,.65)}}',
    '@media (prefers-reduced-motion:reduce){.ep-ring,.ep-avatar,.ep-tap{animation:none}}'
  ].join('\n');

  var feather =
    '<svg class="ep-feather" viewBox="0 0 60 90" aria-hidden="true">' +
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

  var ring =
    '<svg class="ep-ring" viewBox="0 0 96 96" aria-hidden="true">' +
    '<defs><path id="ep-circle-path" d="M48,8 a40,40 0 1,1 -0.01,0"/></defs>' +
    '<text><textPath href="#ep-circle-path" textLength="250" lengthAdjust="spacingAndGlyphs">OFFICIAL LINK TREE BIO \u2022 OFFICIAL LINK TREE BIO \u2022</textPath></text>' +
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

  var labels = ['Instagram', 'YouTube', 'Facebook', 'Telegram', 'WhatsApp', 'Twitter'];
  var buttons = labels.map(function (label) {
    return '<div class="ep-btn"><span class="ep-ic">' + icons[label] + '</span>' + label + '</div>';
  }).join('');

  var html =
    '<div class="ep-tap">\u2726 TAP TO ENTER</div>' +
    '<div class="ep-profile">' + feather + ring +
    '<div class="ep-avatar">\ud83d\udc51</div></div>' +
    '<div class="ep-name">Link Tree Bio</div>' +
    '<div class="ep-handle">@linktreebio ' + badge + '</div>' +
    '<div class="ep-pills">' +
    '<span class="ep-pill">\ud83d\udc41 Views 12.4K</span>' +
    '<span class="ep-pill"><span class="ep-heart">\u2665</span> Likes 8.2K</span>' +
    '</div>' +
    '<div class="ep-links">' + buttons + '</div>';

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
      overlay.setAttribute('aria-hidden', 'true');
      overlay.innerHTML = html;
      phone.appendChild(overlay);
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
