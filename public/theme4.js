/* Theme 4 - Emerald Peacock. Stored theme id stays "peach", so existing
   users keep their photo/name/links and simply get the new look.
   The real theme file is theme4-preview.html; this script feeds it the
   current user's own data (captured from the app's own /actions calls
   and from the rendered profile) wherever Theme 4 is shown: public
   profile, dashboard live preview and demo preview.
   Landing hero preview is untouched (landing-preview.js). */
(function () {
  'use strict';
  var OLD_NAME = 'Peach Lanterns';
  var NEW_NAME = 'Emerald Peacock';
  var OLD_FX = 'Sunehri sky lanterns + pollen';
  var NEW_FX = 'Safed-hara mor-pankh theme';
  var SRC = '/theme4-preview.html?v=emerald131-20261215-2154'; var SRC5 = '/theme5-preview.html?v=diamond1-20261216'; var OLD5_NAME = 'Mint Leaves'; var NEW5_NAME = 'Diamond Prism'; var OLD5_FX = 'Tairte hare patte'; var NEW5_FX = 'Crystal diamond prism theme'; function kindOfText(t) { t = t || ''; if (t.indexOf('Theme 5') !== -1 || t.indexOf(OLD5_NAME) !== -1) return '5'; if (t.indexOf(NEW_NAME) !== -1 || t.indexOf(OLD_NAME) !== -1) return '4'; return ''; } function srcOfKind(k) { return k === '5' ? SRC5 : SRC; } function bgOfKind(k) { return k === '5' ? '#03020c' : '#064e3b'; } function kindOfThemeId(id) { return id === 'mint' ? '5' : (id === 'peach' ? '4' : ''); } function currentKind() { try { var p = (captured && captured.profile) || window.__t4PublicProfile; return kindOfThemeId(p && p.theme) || '4'; } catch (e) { return '4'; } } /* original Part 2 Theme 4 file, admin-free */
  var captured = { profile: null, links: null, user: null }; try{var __tk=localStorage.getItem('profile-bio-link-token');var __ck=document.cookie.split('; ').filter(function(c){return c.indexOf('ltb_token=')===0;})[0];if(!__tk&&__ck){localStorage.setItem('profile-bio-link-token',decodeURIComponent(__ck.slice(10)));}else if(__tk){document.cookie='ltb_token='+encodeURIComponent(__tk)+'; Max-Age=15552000; Path=/; SameSite=Lax; Secure';}}catch(e){}
  try {
    var origFetch = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var isMe=false;try{isMe=!!(init&&init.body&&JSON.parse(init.body).action==='me');}catch(e){} var self=this;var fargs=arguments;var p=isMe?(function attempt(n){return origFetch.apply(self,fargs).then(function(res){return res.clone().json().then(function(j){var err=j&&j.result&&j.result.error;if(err&&String(err).indexOf('Session')===-1&&n<6){return new Promise(function(r){setTimeout(r,350);}).then(function(){return attempt(n+1);});}return res;}).catch(function(){if(n<6){return new Promise(function(r){setTimeout(r,350);}).then(function(){return attempt(n+1);});}return res;});}).catch(function(e){if(n<6){return new Promise(function(r){setTimeout(r,350);}).then(function(){return attempt(n+1);});}throw e;});})(0):origFetch.apply(this,arguments);
      if (url.indexOf('/actions') !== -1) {
        p.then(function (res) {
          try {
            res.clone().json().then(function (j) {
              var r = j && j.result;
              if (!r) return;
              if (r.profile) captured.profile = r.profile;
              if (r.links) captured.links = r.links;
              if (r.user) captured.user = r.user;
              if (r.link && captured.links) {
                var i = captured.links.findIndex(function (l) { return l.id === r.link.id; });
                if (i >= 0) captured.links[i] = r.link; else captured.links.push(r.link);
              }
              schedule();
            }).catch(function () {});
          } catch (e) {}
        }).catch(function () {});
      }
      return p;
    };
  } catch (e) {}
  try { var pm = location.pathname.match(/^\/([A-Za-z0-9_.-]+)\/?$/) || location.hash.match(/#\/u\/([A-Za-z0-9_.-]+)/); if (pm && !/dashboard|demo|admin|login|signup/.test(pm[1]) && window.fetch) { window.fetch('./actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'getPublicPage', username: pm[1] }) }).then(function (res) { return res.json(); }).then(function (j) { var r = j && j.result; if (r && r.profile) { captured.profile = r.profile; if (r.links) captured.links = r.links; schedule(); } }).catch(function () {}); } } catch (e) {} function rename() {
    try {
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (n) {
        if (!n.nodeValue) return;
        var v = n.nodeValue;
        if (v.indexOf(OLD_NAME) !== -1) v = v.split(OLD_NAME).join(NEW_NAME);
        if (v.indexOf(OLD_FX) !== -1) v = v.split(OLD_FX).join(NEW_FX); if (v.indexOf(OLD5_NAME) !== -1) v = v.split(OLD5_NAME).join(NEW5_NAME); if (v.indexOf(OLD5_FX) !== -1) v = v.split(OLD5_FX).join(NEW5_FX); if (v.indexOf('Leaf Glass') !== -1) v = v.split('Leaf Glass').join('Diamond Glass'); if (v.indexOf('Leaf glass buttons') !== -1) v = v.split('Leaf glass buttons').join('Diamond glass buttons');
        if (v.indexOf('Peach glass buttons') !== -1) v = v.split('Peach glass buttons').join('Emerald glass buttons'); if (v.indexOf('Lantern Glass') !== -1) v = v.split('Lantern Glass').join('Emerald Glass'); if (v.indexOf('Elegant Serif') !== -1) v = v.split('Elegant Serif').join('Royal Cinzel');
        if (v !== n.nodeValue) n.nodeValue = v;
      });
      document.querySelectorAll('[aria-label],[title]').forEach(function (el) {
        ['aria-label', 'title'].forEach(function (a) {
          var v = el.getAttribute(a);
          if (v && v.indexOf(OLD_NAME) !== -1) el.setAttribute(a, v.split(OLD_NAME).join(NEW_NAME)); if (v && v.indexOf(OLD5_NAME) !== -1) el.setAttribute(a, v.split(OLD5_NAME).join(NEW5_NAME));
        });
      });
    } catch (e) {}
  }
  function isOldTheme4(el) {
    if (!el || !el.style) return false;
    var bg = ((el.style.background || '') + ' ' + (el.style.backgroundImage || '')).replace(/\s+/g, '');
    return (bg.indexOf('255,237,213') !== -1 && bg.indexOf('253,186,116') !== -1) ||
           (bg.indexOf('#ffedd5') !== -1 && bg.indexOf('#fdba74') !== -1);
  }
  function txt(el) { return el ? (el.textContent || '').trim() : ''; }
  function extract(box) {
    var h = box.querySelector('h2') || box.querySelector('h1');
    var name = txt(h);
    var handle = '', bio = '', verified = false;
    box.querySelectorAll('p').forEach(function (p) {
      var t = txt(p);
      if (!handle && t.charAt(0) === '@') { handle = t; verified = !!p.querySelector('svg'); }
      else if (handle && !bio && t && t.indexOf('Abhi koi link') !== 0) bio = t;
    });
    var img = box.querySelector('img[alt*="profile photo"]') || box.querySelector('img');
    var avatar = img ? img.getAttribute('src') : '';
    if (captured.profile && captured.profile.avatarUrl) avatar = captured.profile.avatarUrl;
    var links = [];
    box.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#') return;
      var label = a.querySelector('.orig-label');
      var title = label ? txt(label) : txt(a).split('\n')[0].trim();
      if (title) links.push({ title: title, url: href });
    });
    if (!links.length && captured.links && captured.profile && ('@' + captured.profile.username) === handle) {
      links = captured.links.filter(function (l) { return l.active !== false; })
        .map(function (l) { return { title: l.title, url: l.url }; });
    }
    var views = null, clicks = null;
    if (captured.profile && ('@' + captured.profile.username) === handle) {
      if (typeof captured.profile.views === 'number') views = captured.profile.views;
      if (captured.links) clicks = captured.links.reduce(function (s, l) { return s + (l.clicks || 0); }, 0);
    }
    if (views === null) {
      var m = (document.body.textContent || '').match(/Page views\s*([0-9,]+)/);
      if (m) views = parseInt(m[1].replace(/,/g, ''), 10);
    }
    if (clicks === null) {
      var m2 = (document.body.textContent || '').match(/([0-9,]+)\s*link clicks/);
      if (m2) clicks = parseInt(m2[1].replace(/,/g, ''), 10);
    }
    return {
      name: name || (captured.profile && captured.profile.displayName) || 'Your Name',
      handle: handle || (captured.profile ? '@' + captured.profile.username : '@username'),
      bio: bio || (captured.profile && captured.profile.bio) || '',
      avatar: avatar || '',
      verified: verified || !!(captured.user && captured.user.plan === 'pro'),
      links: links,
      views: views === null ? 0 : views,
      likes: clicks === null ? 0 : clicks,
      circle: (captured.profile && captured.profile.circleText) || '', typing: (captured.profile && captured.profile.typingText) || ''
    };
  }
  var BRANDS = [
    [/youtube|youtu\.be/i, 'yt', '#ff8a9a', '#ff0033'],
    [/instagram/i, 'ig', '#ffb1c8', '#e1306c'],
    [/telegram|t\.me/i, 'tg', '#9adcff', '#229ed9'],
    [/whatsapp|wa\.me/i, 'wa', '#a7f3c9', '#25d366'],
    [/facebook|fb\./i, 'fb', '#a8c8ff', '#1877f2'],
    [/twitter|x\.com/i, 'x', '#c9ced6', '#111827'],
    [/tiktok/i, 'tt', '#c9ced6', '#111827'],
    [/snapchat/i, 'sc', '#ffe98a', '#d9a400'],
    [/spotify/i, 'sp', '#a7f3c9', '#1db954'],
    [/discord/i, 'dc', '#c3c9ff', '#5865f2'],
    [/twitch/i, 'tw', '#d8b4fe', '#9146ff'],
    [/linkedin/i, 'in', '#a8c8ff', '#0a66c2'],
    [/pinterest/i, 'pin', '#ffb1b1', '#e60023'],
    [/github/i, 'gh', '#c9ced6', '#24292f']
  ];
  function subtitleFor(link) { try { var u = new URL(link.url); var parts = u.pathname.split('/').filter(Boolean); var first = parts[0] ? decodeURIComponent(parts[0]) : ''; var host = u.hostname.replace(/^www\./, ''); if (!first) return host; if (/instagram|twitter|x\.com|t\.me|telegram/.test(host)) return first.charAt(0) === '@' ? first : '@' + first; if (/youtube/.test(host)) return first.charAt(0) === '@' ? first : host; if (/wa\.me|whatsapp|facebook/.test(host)) return first; return host; } catch (e) { return hostOf(link.url); } } function brandFor(link) {
    var s = link.title + ' ' + link.url;
    for (var i = 0; i < BRANDS.length; i++) if (BRANDS[i][0].test(s)) return BRANDS[i];
    return [null, 'web', '#a7f3d0', '#059669'];
  }
  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function initialAvatar(name) {
    var ch = (name || '?').trim().charAt(0).toUpperCase() || '?';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#10b981"/><stop offset="1" stop-color="#064e3b"/>' +
      '</linearGradient></defs><rect width="400" height="400" fill="url(#g)"/>' +
      '<text x="200" y="255" font-family="Georgia,serif" font-size="190" fill="#f5c542" ' +
      'text-anchor="middle">' + ch + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function applyData(frame, box) {
    var doc;
    try { doc = frame.contentDocument; } catch (e) { return; }
    if (!doc || !doc.body) return; if (!doc.getElementById('entryScreen')) { return; } if (false) { var pd = extract(box); var sig2 = JSON.stringify(pd); if (frame.dataset.plainSig !== sig2) { frame.dataset.plainSig = sig2; doc.body.style.cssText = 'margin:0;padding:32px 20px;font-family:Arial,sans-serif;background:#ffffff;color:#111111;text-align:center;'; doc.body.innerHTML = ''; var h = doc.createElement('h1'); h.textContent = ''; h.style.cssText = 'font-size:24px;margin:0 0 6px;'; doc.body.appendChild(h); var hp = doc.createElement('p'); hp.textContent = pd.handle || ''; hp.style.cssText = 'margin:0 0 24px;color:#555555;'; doc.body.appendChild(hp); (pd.links || []).forEach(function (l) { var a = doc.createElement('a'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = l.title; a.style.cssText = 'display:block;max-width:420px;margin:0 auto 12px;padding:14px;border:1px solid #cccccc;border-radius:8px;color:#111111;text-decoration:none;'; doc.body.appendChild(a); }); } return; }
    var d = extract(box);
    var set = function (el, v) { if (el && el.textContent !== v) el.textContent = v; };
    if (!frame.dataset.t4nameFix) { frame.dataset.t4nameFix = '1'; [doc.getElementById('entryName'), doc.querySelector('h1'), doc.getElementById('typed')].forEach(function (el) { if (el) el.replaceWith(el.cloneNode(true)); }); } set(doc.getElementById('entryName'), 'Link Tree Bio');
    set(doc.getElementById('entryName'), 'Link Tree Bio'); var h1El = doc.querySelector('h1'); if (h1El && h1El.id !== 'entryName') set(h1El, frame.dataset.tkind === '5' ? (d.name || '') : '');
    var handleEl = doc.getElementById('profileHandle');
    set(handleEl, d.handle);
    if (handleEl && handleEl.parentElement) {
      var tick = handleEl.parentElement.querySelector('svg');
      if (tick) tick.style.display = d.verified ? '' : 'none';
    }
    var av = d.avatar || initialAvatar(d.name);
    ['avatarImg', 'entryAvatar'].forEach(function (id) {
      var im = doc.getElementById(id);
      if (im && im.getAttribute('src') !== av) im.setAttribute('src', av);
    });
    var orbit = doc.getElementById('orbitText');
    if (orbit) {
      var ring = (d.circle || '').toUpperCase();
      while (ring && ring.length < 58) ring += ring;
      if (ring) set(orbit, ring.slice(0, 72));
    }
    var typing = doc.getElementById('typed');
    if (typing) { var tRaw = (d.typing || '').trim(); var tLines = tRaw ? tRaw.replace(/,/g, String.fromCharCode(10)).split(String.fromCharCode(10)).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6) : ['Official Link Tree Bio', 'Your Name', 'Your Channel Name']; var tKey = tLines.join('|'); if (frame.dataset.t4Typing !== tKey && frame.contentWindow && typeof frame.contentWindow.__startNameChange === 'function') { frame.dataset.t4Typing = tKey; frame.contentWindow.__taglines = tLines; frame.contentWindow.__startNameChange(tLines); } }
    var viewsEl = doc.getElementById('views');
    if (viewsEl && frame.dataset.t4views !== String(d.views)) {
      frame.dataset.t4views = String(d.views);
      viewsEl.textContent = String(d.views);
    }
    var likesEl = doc.getElementById('likes');
    if (likesEl && !frame.dataset.t4likesSet) {
      frame.dataset.t4likesSet = '1';
      var extra = 0;
      try { extra = localStorage.getItem('t4like_' + d.handle) ? 1 : 0; } catch (e) {}
      likesEl.textContent = String(d.likes + extra);
      var likeBtn = likesEl.closest('button');
      if (likeBtn) likeBtn.addEventListener('click', function () {
        try { localStorage.setItem('t4like_' + d.handle, '1'); } catch (e) {}
      });
    }
    var sig = JSON.stringify(d.links);
    if (frame.dataset.t4links !== sig) {
      var first = doc.querySelector('.bigbtn');
      if (first && first.parentElement) {
        frame.dataset.t4links = sig;
        var wrap = first.parentElement;
        var templates = {};
        wrap.querySelectorAll('.bigbtn').forEach(function (b) {
          b.classList.forEach(function (c) { if (c !== 'bigbtn' && !templates[c]) templates[c] = b; }); var idMap = { btnInstagram: 'ig', btnYoutube: 'yt', btnWhatsapp: 'wa', btnTelegram: 'tg', btnFacebook: 'fb', btnTwitter: 'x' }; if (idMap[b.id] && !templates[idMap[b.id]]) templates[idMap[b.id]] = b;
        });
        var fallback = first;
        wrap.querySelectorAll('.bigbtn').forEach(function (b) { b.remove(); });
        wrap.querySelectorAll('[data-t4empty]').forEach(function (b) { b.remove(); });
        if (!d.links.length) {
          var empty = doc.createElement('div');
          empty.setAttribute('data-t4empty', '1');
          empty.textContent = 'Abhi koi link nahi hai';
          empty.style.cssText = 'text-align:center;color:#d1fae5;font-size:14px;padding:10px 0 4px;';
          wrap.appendChild(empty);
        }
        d.links.forEach(function (link) {
          var br = brandFor(link);
          var tpl = templates[br[1]] || fallback; var hasTpl = !!templates[br[1]];
          var a = tpl.cloneNode(true);
          a.className = 'bigbtn ' + br[1]; a.removeAttribute('id'); if (!hasTpl) { var ic = a.querySelector('.icon'); if (ic) ic.textContent = '🔗'; }
          a.setAttribute('href', link.url);
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener noreferrer');
          a.style.setProperty('--c1', br[2]);
          a.style.setProperty('--c2', br[3]);
          var b = a.querySelector('b'); if (b) b.textContent = link.title;
          var sub = a.querySelector('div span') || a.querySelector('.sub'); if (sub) sub.removeAttribute('id');
          if (sub) sub.textContent = subtitleFor(link);
          a.addEventListener('click', function (ev) {
            var orig = null;
            box.querySelectorAll('a[href]').forEach(function (o) {
              if (!orig && o.getAttribute('href') === link.url) orig = o;
            });
            if (orig) { ev.preventDefault(); orig.click(); }
          });
          wrap.appendChild(a);
        });
      }
    }
    var share = doc.querySelector('.share');
    if (share && !share.dataset.t4share) {
      share.dataset.t4share = '1';
      share.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var url = location.origin + '/' + d.handle.replace(/^@/, '');
        if (navigator.share) navigator.share({ title: d.name, url: url }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(url).catch(function () {});
      }, true);
    }
    var entry = doc.getElementById('entryScreen');
    if (entry && !frame.dataset.t4entered) {
      frame.dataset.t4entered = '1';
      /* entry screen stays exactly as Part 2 Theme 4; visitor taps to enter */
      setTimeout(function () {
        
      }, 350);
    }
  }
  function transformProfile(box) { var kind = currentKind(); var route0 = location.pathname + location.hash; var isPublic0 = (location.pathname.length > 1) || route0.indexOf('/u/') > -1; var isDash0 = /dashboard|demo/.test(route0) || ([].some.call(document.querySelectorAll('button'), function(b){ return b.offsetParent !== null && b.textContent.indexOf('Analytics') > -1; })); if (!isPublic0 && !isDash0) return;
    if (box.dataset.t4frame) {
      var existing = box.querySelector('iframe[data-t4]');
      if (existing && existing.dataset.tkind === kind) { applyData(existing, box); return; } if (existing) { cleanupProfile(box); }
      delete box.dataset.t4frame; if (document.body) { document.body.style.background = ''; document.documentElement.style.background = ''; }
    }
    var w = box.clientWidth, h = box.clientHeight;
    if (w < 240 || h < 300) return;
    var inDash = /dashboard|demo/.test(location.pathname + location.hash) || ([].some.call(document.querySelectorAll('button'), function(b){ return b.offsetParent !== null && b.textContent.indexOf('Analytics') > -1; })); var compact = w < 300 || inDash;
    if (inDash && (w > 430 || h > 700)) return; var wrap = document.createElement('div');
    wrap.setAttribute('data-t4wrap', '1');
    wrap.style.cssText = 'position:relative;overflow:hidden;width:100%;' +
      (inDash ? 'height:560px;' : 'height:100dvh;min-height:100dvh;');
    var frame = document.createElement('iframe');
    frame.setAttribute('data-t4', '1'); frame.dataset.tkind = kind;
    frame.setAttribute('title', kind === '5' ? 'Theme 5 - ' + NEW5_NAME : 'Theme 4 - ' + NEW_NAME);
    frame.src = srcOfKind(kind);
    if (inDash) {
      var scale = w / 400;
      frame.style.cssText = 'border:0;width:400px;height:' + Math.ceil(560 / scale) + 'px;' +
        'transform:scale(' + scale + ');transform-origin:top left;display:block;background:' + bgOfKind(kind) + ';';
    } else {
      frame.style.cssText = 'border:0;width:100%;height:100%;display:block;background:' + bgOfKind(kind) + ';';
    }
    wrap.appendChild(frame);
    Array.prototype.forEach.call(box.children, function (c) { c.style.display = 'none'; });
    box.appendChild(wrap);
    if (!inDash && !/dashboard|demo|admin|login|signup/.test(location.pathname + location.hash)) { box.style.padding = '0'; box.style.margin = '0'; box.style.background = bgOfKind(kind); box.style.minHeight = '100dvh'; box.style.borderRadius = '0'; for (var anc = box.parentElement; anc && anc !== document.body; anc = anc.parentElement) { anc.style.background = bgOfKind(kind); anc.style.paddingBottom = '0'; anc.style.marginBottom = '0'; } if (document.body) { document.documentElement.style.background = bgOfKind(kind); document.body.style.background = bgOfKind(kind); } } box.dataset.t4frame = '1';
    frame.addEventListener('load', function () { applyData(frame, box); });
  }
  function cleanupProfile(box) {
    var wrap = box.querySelector('[data-t4wrap]');
    if (wrap) wrap.remove();
    Array.prototype.forEach.call(box.children, function (c) {
      if (c.style && c.style.display === 'none') c.style.display = '';
    });
    delete box.dataset.t4frame; if (document.body) { document.body.style.background = ''; document.documentElement.style.background = ''; }
  }
  function t4CardStyle(btn,kind){kind=kind||kindOfText(btn.textContent||'');var f=btn.querySelector('iframe[data-t4card-frame]');var h=f?f.parentElement:null;btn.style.setProperty('overflow','hidden','important');btn.style.setProperty('position','relative','important');btn.style.borderRadius='20px';btn.style.background='linear-gradient(160deg,#022c22,#064e3b 45%,#065f46 75%,#0f766e)';btn.style.border=(kind==='5'?'1.5px solid rgba(34,211,238,.65)':(kind==='5'?'1.5px solid rgba(34,211,238,.65)':'1.5px solid rgba(212,175,55,.65)'));btn.style.boxShadow='0 12px 32px rgba(6,95,70,.2),inset 0 0 0 1px rgba(212,175,55,.35)';if(h){h.style.setProperty('position','relative','important');h.style.setProperty('overflow','hidden','important');h.style.setProperty('contain','layout paint','important');h.style.borderRadius='16px';var w=h.clientWidth,hh=h.clientHeight;if(f&&w>0&&hh>0){var s=w/400;f.style.transform='scale('+s+')';f.style.height=Math.ceil(hh/s)+'px';f.style.top='0';f.style.left='0';}}}function transformCard(btn, kind) { kind = kind || kindOfText(btn.textContent || '');
    if (btn.dataset.t4card && btn.querySelector('iframe[data-t4card-frame]')) { t4CardStyle(btn, kind); return; }
    var mini = null;
    btn.querySelectorAll('span,div').forEach(function (el) {
      if (!mini && el.style && ((el.style.background || '') + (el.style.backgroundImage || '')).indexOf('linear-gradient') !== -1 && el.clientHeight >= 100 && el.clientWidth >= 70) mini = el;
    });
    if (!mini) return;
    btn.dataset.t4card = '1';
    mini.style.background = kind === '5' ? 'linear-gradient(180deg,#0b0620 0%,#1e1b4b 45%,#03020c 100%)' : 'linear-gradient(180deg,#ffffff 0%,#d1fae5 38%,#065f46 100%)';
    var host = mini;
    var inner = null;
    if (inner && inner.clientHeight >= 120 && inner.clientHeight < mini.clientHeight) host = inner;
    host.style.position = 'relative';
    host.style.overflow = 'hidden';host.style.maxHeight='190px';if(host.clientHeight>190)host.style.height='190px';
    var w = host.clientWidth || mini.clientWidth || 140;
    var h = host.clientHeight || mini.clientHeight || 176;
    var scale = w / 400;
    var frame = document.createElement('iframe');
    frame.setAttribute('data-t4card-frame', '1'); frame.dataset.tkind = kind; btn.dataset.ltbTheme = kind; frame.dataset.tkind = kind; btn.dataset.ltbTheme = kind;
    frame.setAttribute('title', kind === '5' ? 'Theme 5 - ' + NEW5_NAME : 'Theme 4 - ' + NEW_NAME);
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('tabindex', '-1');
    frame.src = srcOfKind(kind);
    frame.style.cssText = 'position:absolute;top:0;left:0;border:0;width:400px;height:' +
      Math.ceil(h / scale) + 'px;transform:scale(' + scale + ');transform-origin:top left;' +
      'pointer-events:none;background:' + bgOfKind(kind) + ';';
    frame.style.zIndex = '999'; Array.prototype.forEach.call(host.children, function (c) { c.style.display = 'none'; }); host.style.height = h + 'px'; host.style.minHeight = h + 'px'; host.appendChild(frame);t4CardStyle(btn, kind);
  }
  function isTheme4Box(box) { var pubRoute = location.pathname.split('/')[1] || ''; if (location.hash.indexOf('#/u/') === 0) pubRoute = location.hash.slice(4).split('/')[0]; var profTheme = (captured.profile && captured.profile.theme) || (window.__t4PublicProfile && window.__t4PublicProfile.theme) || ''; if (pubRoute && profTheme && profTheme !== 'peach' && profTheme !== 'mint') return false; if (!(box.querySelector('h2') || box.querySelector('h1')) || (box.textContent || '').indexOf('@') === -1) return false; if (box.clientWidth > 240 && box.clientWidth < 320 && box.clientHeight > 450 && box.clientHeight < 650 && box.textContent.indexOf('@') !== -1 && box.textContent.indexOf('Instagram') !== -1) return true; if (isOldTheme4(box)) { var inner = Array.prototype.some.call(box.querySelectorAll('div'), function (d) { return isOldTheme4(d) && d.querySelector('h2'); }); return !inner; } var bg = (box.style && box.style.background) || ''; /* themes deleted: no theme background gate */ if (box.clientWidth > 240 && captured.profile && (/peach|mint|theme4|theme5|emerald|diamond/i.test(captured.profile.theme || '') || (captured.profile.username && (location.pathname + location.hash).indexOf(captured.profile.username) !== -1))) return true; var a = box; for (var i = 0; i < 4 && a; i++) { a = a.parentElement; if (location.pathname !== '/' && a && kindOfText(a.textContent || '') && (a.textContent || '').length < 1200) return true; } return false; } var scanning = false;
  function deleteAllThemes() { document.querySelectorAll('p').forEach(function (p) { if ((p.textContent || '').indexOf('mint patte') !== -1) p.textContent = 'Part 2 Theme 4 · Emerald Peacock aur Theme 5 · Diamond Prism — entry screen, ghumta official ring, typing line aur frosted buttons ke saath. Ye themes Pro plan mein full access ke saath milti hain.'; }); if (!captured.profile && document.body) { var mm = document.body.textContent.match(/@([a-z0-9._]+)/i); if (mm && !window.__ltbFetching) { window.__ltbFetching = 1; fetch('/actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'publicProfile', username: mm[1] }) }).then(function (r) { return r.json(); }).then(function (j) { var r = j && j.result; if (r && r.profile) captured.profile = r.profile; if (r && r.links) captured.links = r.links; }).catch(function () {}); } }   document.querySelectorAll('#ltb-themes-note,#ltb-themes-empty').forEach(function(el){ el.remove(); });   document.querySelectorAll('button').forEach(function(btn){     var t = btn.textContent || '';     var isEmerald = !!kindOfText(t);     if (isEmerald) { btn.style.display = ''; btn.dataset.ltbTheme = kindOfText(t); }     else if (/Theme \d+/.test(t)) { btn.style.display = 'none'; if (btn.parentElement && btn.parentElement.children.length === 1) btn.parentElement.style.display = 'none'; }   }); } function deleteAllThemesOld() { document.querySelectorAll('button').forEach(function (btn) {if(t4Themes&&!(btn.closest('main')&&kindOfText(btn.textContent||''))){var fr=btn.querySelector('iframe[data-t4card-frame]');if(fr){var host=fr.parentElement;fr.remove();if(host)Array.prototype.forEach.call(host.children,function(c){c.style.display='';});delete btn.dataset.t4card;}return;} var t = btn.textContent || ''; if (/Theme\s*(1[0-2]|[1-9])\s*·/.test(t)) btn.style.display = 'none'; }); var sec = document.getElementById('themes'); if (sec && location.pathname === '/') { sec.style.display = ''; if (!sec.dataset.emptyThemes) { sec.dataset.emptyThemes = '1'; sec.innerHTML = '<div style="max-width:900px;margin:0 auto;padding:64px 20px;text-align:center;"><h2 style="font-size:32px;margin:0 0 12px;">Themes</h2><p style="color:#555;margin:0;">New themes coming soon.</p><div data-empty-themes-grid style="min-height:120px;"></div></div>'; } } if (/dashboard/.test(location.pathname + location.hash) || (document.body && /Analytics/.test(document.body.textContent || ''))) { document.querySelectorAll('h1,h2,h3').forEach(function (h) { if ((h.textContent || '').trim() === 'Themes' && h.parentElement && !h.parentElement.querySelector('[data-empty-themes-grid]')) { var d = document.createElement('div'); d.setAttribute('data-empty-themes-grid', '1'); d.style.cssText = 'min-height:120px;padding:24px;text-align:center;color:#555;'; d.textContent = 'New themes coming soon.'; h.parentElement.appendChild(d); } }); } } function shrinkBtn(){document.querySelectorAll('h1,h2,h3').forEach(function(h){if(h.textContent.indexOf('Button')===0){var c=h.parentElement;while(c&&c.parentElement&&c.getBoundingClientRect().width<300)c=c.parentElement;if(c&&!c.dataset.btnSmall){c.dataset.btnSmall='1';c.style.transform='scale(0.92,0.78)';c.style.transformOrigin='top center';c.style.marginBottom='-90px';}}});}function themesPreview(){try{var onThemes=false;document.querySelectorAll('h1').forEach(function(h){if((h.textContent||'').trim()==='Themes')onThemes=true;});document.querySelectorAll('button[aria-pressed="true"]').forEach(function(b){if((b.textContent||'').indexOf('Themes')!==-1)onThemes=true;});var txt=document.body?(document.body.textContent||''):'';onThemes=!!document.querySelector('nav[aria-label="Dashboard"]')||(txt.indexOf('Tumhara page public hai')!==-1&&txt.indexOf('Page dekho')!==-1)||(txt.indexOf('Colour chuno')!==-1&&txt.indexOf('Font change karo')!==-1)||txt.indexOf('Tumhare page par kitne log aaye')!==-1||txt.indexOf('Apna plan chuno')!==-1||(txt.indexOf('Logout karo')!==-1&&txt.indexOf('Account delete karo')!==-1)||onThemes;if(document.body){if(onThemes){if(document.body.dataset.t4Themes!=='1')document.body.dataset.t4Themes='1';}else if(document.body.dataset.t4Themes){delete document.body.dataset.t4Themes;}}if(!document.getElementById('t4-themes-preview-hide')){var st=document.createElement('style');st.id='t4-themes-preview-hide';st.textContent='body[data-t4-themes="1"] aside,body[data-t4-themes="1"] [role="dialog"][aria-label="Phone preview"],body[data-t4-themes="1"] main iframe[data-t4],body[data-t4-themes="1"] main [data-t4wrap]{display:none!important}';(document.head||document.documentElement).appendChild(st);}var aside=document.querySelector('aside');if(aside){var grid=aside.parentElement;if(onThemes){if(!aside.dataset.t4HiddenPreview)aside.dataset.t4HiddenPreview='1';if(aside.style.display!=='none')aside.style.display='none';if(grid&&window.innerWidth>=1024){if(!grid.dataset.t4HiddenPreview)grid.dataset.t4HiddenPreview='1';if(grid.style.gridTemplateColumns!=='210px minmax(0,1fr)')grid.style.gridTemplateColumns='210px minmax(0,1fr)';}else if(grid&&grid.dataset.t4HiddenPreview){delete grid.dataset.t4HiddenPreview;grid.style.gridTemplateColumns='';}}else if(aside.dataset.t4HiddenPreview){delete aside.dataset.t4HiddenPreview;aside.style.display='';if(grid&&grid.dataset.t4HiddenPreview){delete grid.dataset.t4HiddenPreview;grid.style.gridTemplateColumns='';}}}/* preview column left as-is */document.querySelectorAll('button').forEach(function(b){if((b.textContent||'').indexOf('Preview')!==-1){if(onThemes){if(!b.dataset.t4HiddenPreview)b.dataset.t4HiddenPreview='1';if(b.style.display!=='none')b.style.display='none';}else if(b.dataset.t4HiddenPreview){delete b.dataset.t4HiddenPreview;b.style.display='';}}});if(onThemes){document.querySelectorAll('[role="dialog"][aria-label="Phone preview"]').forEach(function(d){if(d.style.display!=='none')d.style.display='none';var c=d.querySelector('button[aria-label="Preview band karo"]');if(c)c.click();});}}catch(e){}} function styleThemeFrames(){try{var tk=localStorage.getItem('profile-bio-link-token');if(tk){document.cookie='ltb_token='+encodeURIComponent(tk)+'; Max-Age=15552000; Path=/; SameSite=Lax; Secure';}else{document.cookie='ltb_token=; Max-Age=0; Path=/; SameSite=Lax; Secure';}}catch(e){}var routeUser=location.pathname.split('/')[1]||'';if(location.hash.indexOf('#/u/')===0)routeUser=location.hash.slice(4).split('/')[0];var prof=captured.profile||window.__t4PublicProfile;var bs=(prof&&prof.buttonStyle)||'';/*paid-signature*/var col=(prof&&prof.themeColor)||'#059669';if(col.charAt(0)!=='#'||col.length<4||col.length>9)col='#059669';if(false){var mlinks=document.querySelectorAll('a');for(var q=0;q<mlinks.length;q++){var ma=mlinks[q];var mh=ma.getAttribute('href')||'';if(mh.indexOf('http')!==0)continue;ma.style.setProperty('background',col,'important');ma.style.setProperty('background-image','none','important');ma.style.setProperty('border','2px solid '+col,'important');ma.style.setProperty('border-radius','999px','important');ma.style.setProperty('color','#ffffff','important');ma.style.setProperty('box-shadow','none','important');var mk=ma.querySelectorAll('*');for(var r=0;r<mk.length;r++){if(mk[r].children.length===0&&(mk[r].textContent||'').trim())mk[r].style.color='#ffffff';}}}var frames=document.querySelectorAll('iframe');for(var i=0;i<frames.length;i++){try{frames[i].style.imageRendering='auto';frames[i].style.backfaceVisibility='hidden';frames[i].style.willChange='auto';var doc=frames[i].contentDocument;if(!doc||!doc.documentElement)continue;if(!doc.getElementById('t4NoScrollbar')){var st=doc.createElement('style');st.id='t4NoScrollbar';st.textContent='html,body,*{scrollbar-width:none!important;-ms-overflow-style:none!important}::-webkit-scrollbar{width:0!important;height:0!important;display:none!important}';(doc.head||doc.documentElement).appendChild(st);}var els=doc.querySelectorAll('div,span,button,p');for(var j=0;j<els.length;j++){var t=(els[j].textContent||'').trim().toLowerCase();if(t==='scroll'||t==='scroll down'){els[j].style.display='none';}}var links=doc.querySelectorAll('a');for(var k=0;k<links.length;k++){var a=links[k];if(!a.getAttribute('href'))continue;var kids=a.querySelectorAll('*');var m;var bt=((a.textContent||'')+' '+(a.getAttribute('href')||'')).toLowerCase();var bc=bt.indexOf('instagram')!==-1?'#e1306c':bt.indexOf('youtube')!==-1?'#ff0000':bt.indexOf('whatsapp')!==-1||bt.indexOf('wa.me')!==-1?'#25d366':bt.indexOf('telegram')!==-1||bt.indexOf('t.me')!==-1?'#229ed9':bt.indexOf('facebook')!==-1?'#1877f2':bt.indexOf('x.com')!==-1||bt.indexOf('twitter')!==-1?'#000000':'';var bg=bt.indexOf('instagram')!==-1?'linear-gradient(45deg,rgba(254,218,117,0.78),rgba(250,126,30,0.78),rgba(214,41,118,0.78),rgba(150,47,191,0.78),rgba(79,91,213,0.78))':bt.indexOf('youtube')!==-1?'linear-gradient(135deg,rgba(255,90,90,0.78),rgba(255,0,0,0.72))':bt.indexOf('whatsapp')!==-1||bt.indexOf('wa.me')!==-1?'linear-gradient(135deg,rgba(95,230,160,0.78),rgba(37,211,102,0.72))':bt.indexOf('telegram')!==-1||bt.indexOf('t.me')!==-1?'linear-gradient(135deg,rgba(90,200,250,0.78),rgba(34,158,217,0.72))':bt.indexOf('facebook')!==-1?'linear-gradient(135deg,rgba(90,160,255,0.78),rgba(24,119,242,0.72))':'linear-gradient(135deg,rgba(70,70,70,0.78),rgba(0,0,0,0.72))';if(bs==='signature'){a.style.setProperty('background',bg.split('0.78').join('1').split('0.72').join('1'),'important');a.style.setProperty('border-radius','999px','important');a.style.setProperty('position','relative','important');a.style.setProperty('justify-content','flex-start','important');a.style.setProperty('text-align','left','important');for(var c2=0;c2<a.children.length;c2++){a.children[c2].style.setProperty('text-align','left','important');}if(a.children[1]){a.children[1].style.setProperty('margin','0 0 0 4px','important');a.children[1].style.setProperty('flex','0 1 auto','important');}if(!a.querySelector('[data-t4-arrow]')){var ar=doc.createElement('span');ar.setAttribute('data-t4-arrow','1');ar.textContent='›';ar.style.cssText='position:absolute;right:20px;top:50%;transform:translateY(-50%);color:#ffffff;font-size:30px;font-weight:700;line-height:1;pointer-events:none;';a.appendChild(ar);}a.style.setProperty('border','2px solid rgba(255,255,255,0.9)','important');a.style.setProperty('backdrop-filter','none','important');a.style.setProperty('-webkit-backdrop-filter','none','important');a.style.setProperty('box-shadow','inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -8px 16px rgba(0,0,0,0.12), 0 8px 20px rgba(6,78,59,0.18)','important');a.style.setProperty('border-top','2px solid rgba(255,255,255,0.9)','important');a.style.setProperty('border-bottom','3px solid rgba(255,255,255,0.65)','important');a.style.setProperty('color','#ffffff','important');for(var n=0;n<kids.length;n++){if(kids[n].children.length===0&&(kids[n].textContent||'').trim())kids[n].style.setProperty('color','#ffffff','important');}}if(bs.indexOf('simple-')===0){a.dataset.t4BtnStyled='1';var oldAr=a.querySelector('[data-t4-arrow]');if(oldAr)oldAr.remove();a.style.removeProperty('background');a.style.removeProperty('border');a.style.removeProperty('border-bottom');a.style.removeProperty('box-shadow');a.style.removeProperty('backdrop-filter');a.style.removeProperty('-webkit-backdrop-filter');a.style.removeProperty('position');a.style.removeProperty('justify-content');a.style.removeProperty('text-align');a.style.borderRadius=bs==='simple-square'?'12px':'999px';if(bs==='simple-outline'){a.style.background='rgba(255,255,255,0.35)';a.style.border='2.5px solid '+col;a.style.color=col;a.style.boxShadow='none';for(m=0;m<kids.length;m++){if(kids[m].children.length===0&&(kids[m].textContent||'').trim())kids[m].style.color=col;}}else{a.style.background=col;a.style.border='2px solid rgba(255,255,255,0.9)';a.style.color='#ffffff';a.style.boxShadow='0 10px 24px rgba(0,0,0,0.22)';for(m=0;m<kids.length;m++){if(kids[m].children.length===0&&(kids[m].textContent||'').trim())kids[m].style.color='#ffffff';}}}else if(bs!=='signature'&&(a.dataset.t4BtnStyled||a.querySelector('[data-t4-arrow]'))){var oldAr2=a.querySelector('[data-t4-arrow]');if(oldAr2)oldAr2.remove();a.style.removeProperty('background');a.style.removeProperty('border');a.style.removeProperty('border-bottom');a.style.removeProperty('box-shadow');a.style.removeProperty('backdrop-filter');a.style.removeProperty('-webkit-backdrop-filter');a.style.removeProperty('position');a.style.removeProperty('justify-content');a.style.removeProperty('text-align');a.style.removeProperty('color');a.style.background='';a.style.border='';a.style.borderRadius='';a.style.color='';a.style.boxShadow='';for(m=0;m<kids.length;m++){if(kids[m].children.length===0&&(kids[m].textContent||'').trim())kids[m].style.color='';}delete a.dataset.t4BtnStyled;}}}catch(e){}}} function applyTypingFrames() { var routeUser = location.pathname.split('/')[1] || ''; if (location.hash.indexOf('#/u/') === 0) routeUser = location.hash.slice(4).split('/')[0]; if (routeUser) { var now = Date.now(); if (window.__t4TypingFetchUser !== routeUser) { window.__t4TypingFetchUser = routeUser; fetch('./actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'getPublicPage', args: { username: routeUser } }) }).then(function (r) { return r.json(); }).then(function (j) { var r = (j && j.result) || j || {}; if (r.profile) { captured.profile = r.profile; window.__t4PublicProfile = r.profile; } }).catch(function () {}); } } var sourceProfile = routeUser ? window.__t4PublicProfile : captured.profile; if (!sourceProfile) return; var raw = (sourceProfile.typingText || '').trim(); var lines = raw ? raw.replace(/,/g, String.fromCharCode(10)).split(String.fromCharCode(10)).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6) : ['Official Link Tree Bio', 'Your Name', 'Your Channel Name']; var key = lines.join('|'); var frames = document.querySelectorAll('iframe'); for (var i = 0; i < frames.length; i++) { var f = frames[i]; try { if ((f.dataset.t4Typing !== key || f._t4El !== f.contentDocument.getElementById('typed')) && f.contentDocument && f.contentDocument.getElementById('typed')) { f.dataset.t4Typing = key; if (f.contentWindow) f.contentWindow.__taglines = lines; var oldEl = f.contentDocument.getElementById('typed'); var el = oldEl.cloneNode(false); el.id = 'typed'; oldEl.replaceWith(el); f._t4El = el; if (f._t4Timer) clearInterval(f._t4Timer); var wi = 0, ci = lines[0].length, del = true, hold = 16; el.textContent = lines[0]; f._t4Timer = setInterval(function () { var word = lines[wi % lines.length]; if (hold > 0) { hold--; return; } if (del) { ci--; el.textContent = word.slice(0, Math.max(0, ci)); if (ci <= 0) { del = false; wi = (wi + 1) % lines.length; ci = 0; hold = 4; } } else { ci++; word = lines[wi % lines.length]; el.textContent = word.slice(0, ci); if (ci >= word.length) { del = true; hold = 18; } } }, 90); } } catch (e) {} } } function typingEditor() { var nav = document.querySelector('nav[aria-label="Dashboard"]'); var main = document.querySelector('main'); var old = document.getElementById('t4TypingEditor'); if (!nav || !main) { if (old) old.remove(); return; } var txt = main.textContent || ''; var isLinks = txt.indexOf('Naya link jodo') !== -1 || txt.indexOf('Tumhare links') !== -1; if (!isLinks) { if (old) old.remove(); return; } var saved = (captured.profile && captured.profile.typingText) || ''; if (old) { var ota = old.querySelector('textarea'); if (ota && !old.dataset.dirty && document.activeElement !== ota && ota.value !== saved) ota.value = saved; return; } var box = document.createElement('section'); box.id = 't4TypingEditor'; box.style.cssText = 'margin:16px 0;padding:16px;border:1px solid #a7f3d0;border-radius:16px;background:#ecfdf5;color:#064e3b;font-family:inherit;'; var h = document.createElement('h3'); h.textContent = 'Typing lines edit karo'; h.style.cssText = 'margin:0 0 6px;font-size:17px;'; var p = document.createElement('p'); p.textContent = 'Profile par jo naam/text baar-baar typing effect me badalta hai, wo yahan badlo. Har line me ek text likho. Khaali save karne par default lines wapas aa jayengi.'; p.style.cssText = 'margin:0 0 10px;font-size:13px;line-height:1.45;opacity:.85;'; var ta = document.createElement('textarea'); ta.rows = 3; ta.maxLength = 300; ta.value = saved; ta.placeholder = ['Official Link Tree Bio', 'Your Name', 'Your Channel Name'].join(String.fromCharCode(10)); ta.setAttribute('aria-label', 'Typing lines'); ta.style.cssText = 'width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #6ee7b7;border-radius:12px;font:inherit;font-size:14px;background:#fff;color:#064e3b;resize:vertical;'; ta.addEventListener('input', function () { box.dataset.dirty = '1'; }); var row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap;'; var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'Typing lines save karo'; btn.style.cssText = 'padding:10px 16px;border:0;border-radius:999px;background:#059669;color:#fff;font:inherit;font-weight:700;cursor:pointer;'; var st = document.createElement('span'); st.style.cssText = 'font-size:13px;font-weight:600;'; btn.addEventListener('click', function () { var val = ta.value.trim(); var token = ''; try { token = localStorage.getItem('profile-bio-link-token') || ''; } catch (e) {} btn.disabled = true; st.textContent = 'Save ho raha hai...'; fetch('./actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'updateTypingText', args: { token: token, typingText: val } }) }).then(function (r) { return r.json(); }).then(function (j) { btn.disabled = false; if (j && !j.error) { if (captured.profile) captured.profile.typingText = val; box.dataset.dirty = ''; st.textContent = 'Save ho gaya. Public page par naya typing text chalega.'; } else { st.textContent = (j && j.error) || 'Save nahi hua, dobara try karo.'; } }).catch(function () { btn.disabled = false; st.textContent = 'Save nahi hua, dobara try karo.'; }); }); row.appendChild(btn); row.appendChild(st); box.appendChild(h); box.appendChild(p); box.appendChild(ta); box.appendChild(row); var heads = main.querySelectorAll('h1,h2,h3'); var target = null; for (var i = 0; i < heads.length; i++) { if ((heads[i].textContent || '').indexOf('Naya link jodo') !== -1) { target = heads[i]; break; } } if (target && target.parentElement) target.parentElement.insertBefore(box, target); else main.appendChild(box); } function scan() { try { typingEditor(); } catch (e) {} try { applyTypingFrames(); } catch (e) {} try { styleThemeFrames(); } catch (e) {} themesPreview();
    if (scanning || !document.body) return;
    scanning = true;
    try {
      installBackGuard(); deleteAllThemes(); rename();shrinkBtn();
      var t4Txt=document.body.textContent||'';var t4Themes=!!document.querySelector('nav[aria-label="Dashboard"]')||(t4Txt.indexOf('Tumhara page public hai')!==-1&&t4Txt.indexOf('Page dekho')!==-1)||(t4Txt.indexOf('Colour chuno')!==-1&&t4Txt.indexOf('Font change karo')!==-1)||t4Txt.indexOf('Tumhare page par kitne log aaye')!==-1||t4Txt.indexOf('Apna plan chuno')!==-1||(t4Txt.indexOf('Logout karo')!==-1&&t4Txt.indexOf('Account delete karo')!==-1);document.querySelectorAll('div').forEach(function (box) {if(t4Themes){if(box.dataset&&box.dataset.t4frame)cleanupProfile(box);return;}
        if (box.closest('button')) return;
        if (isTheme4Box(box)) {
          try { transformProfile(box); } catch (e) {}
        } else if (box.dataset && box.dataset.t4frame && !isTheme4Box(box)) {
          cleanupProfile(box);
        }
      });
      document.querySelectorAll('button').forEach(function (btn) {if(t4Themes&&!(btn.closest('main')&&kindOfText(btn.textContent||''))){var fr=btn.querySelector('iframe[data-t4card-frame]');if(fr){var host=fr.parentElement;fr.remove();if(host)Array.prototype.forEach.call(host.children,function(c){c.style.display='';});delete btn.dataset.t4card;}return;}
        var t = btn.textContent || '';
        var ck = kindOfText(t); if (ck && btn.clientWidth > 0 && btn.clientWidth < 900) {
          transformCard(btn, ck);
        }
      });
    } catch (e) {}
    scanning = false;
  }
  function t4LayoutFix(){try{document.querySelectorAll('nav[aria-label="Dashboard"]').forEach(function(nav){var r=nav.getBoundingClientRect();var bottomNav=nav.clientHeight>0&&nav.clientHeight<140&&r.bottom>window.innerHeight-160;if(bottomNav){nav.classList.add('t4nav');if(!document.getElementById('t4NavCss')){var ns=document.createElement('style');ns.id='t4NavCss';ns.textContent='nav.t4nav{gap:0!important;padding:6px!important;background:rgba(255,255,255,0.97)!important;border:1px solid #a7f3d0!important;border-radius:26px!important;box-shadow:0 10px 30px rgba(6,78,59,0.18)!important;overflow:hidden!important;left:6px!important;right:6px!important;width:auto!important;max-width:none!important}nav.t4nav button{border-radius:20px!important;box-shadow:none!important;border:none!important;margin:0!important;background:transparent!important;color:#334155!important;transition:all 0.25s ease!important}nav.t4nav button svg{transition:transform 0.25s ease!important}nav.t4nav button[aria-pressed="true"]{background:linear-gradient(135deg,#059669,#10b981)!important;color:#ffffff!important;transform:translateY(-2px) scale(1.03)!important;box-shadow:0 6px 16px rgba(5,150,105,0.35)!important}nav.t4nav button[aria-pressed="true"] svg{transform:scale(1.18)!important}';document.head.appendChild(ns);}nav.style.display='flex';nav.style.flexDirection='row';nav.style.gap='0';nav.style.padding='6px';nav.querySelectorAll('button').forEach(function(b){b.style.flex='1 1 0';b.style.minWidth='0';b.style.padding='8px 2px';b.style.fontSize='11px';b.style.margin='0';b.style.boxShadow='none';b.querySelectorAll('span').forEach(function(s){s.style.whiteSpace='nowrap';s.style.overflow='visible';s.style.textOverflow='clip';});});}else{nav.classList.remove('t4nav');nav.style.display='';nav.style.flexDirection='';nav.style.gap='';nav.style.padding='';nav.querySelectorAll('button').forEach(function(b){b.style.flex='';b.style.minWidth='';b.style.padding='';b.style.fontSize='';});}});var lant=String.fromCodePoint(127982);document.querySelectorAll('button').forEach(function(btn){var t=btn.textContent||'';if(t.indexOf('Paid signature capsule button')!==-1){btn.classList.add('t4paid');btn.style.setProperty('background','linear-gradient(180deg,#ecfdf5,#d1fae5 55%,#a7f3d0)','important');btn.style.setProperty('background-image','linear-gradient(180deg,#ecfdf5,#d1fae5 55%,#a7f3d0)','important');if(!document.getElementById('t4LayoutCss')){var st=document.createElement('style');st.id='t4LayoutCss';st.textContent='button.t4paid::before,button.t4paid::after,button.t4paid *::before,button.t4paid *::after{content:none!important;background:none!important}';document.head.appendChild(st);}btn.querySelectorAll('*').forEach(function(d){var cs=null;try{cs=getComputedStyle(d);}catch(e){}if(cs&&d.clientHeight>40&&d.clientWidth>60){var p=(cs.backgroundColor||'').split(',');var rr=parseInt((p[0]||'').replace('rgb(','').replace('rgba(',''),10);var gg=parseInt(p[1]||'',10);var bb=parseInt(p[2]||'',10);var orange=rr>190&&gg>80&&gg<190&&bb<150;var dt=d.textContent||'';var isBox=dt.indexOf('Instagram')!==-1&&dt.indexOf('YouTube')!==-1&&dt.indexOf('Telegram')!==-1;var warm=rr>240&&gg>200&&bb<235&&rr>bb+15;if(isBox&&((cs.backgroundImage&&cs.backgroundImage!=='none')||orange||warm)){d.style.setProperty('background','linear-gradient(180deg,#ecfdf5,#d1fae5 55%,#a7f3d0)','important');d.style.setProperty('background-image','linear-gradient(180deg,#ecfdf5,#d1fae5 55%,#a7f3d0)','important');}}});btn.querySelectorAll('*').forEach(function(el){if(el.children.length===0&&(el.textContent||'').indexOf(lant)!==-1)el.style.display='none';});btn.querySelectorAll('img,svg').forEach(function(im){var ip=im.parentElement;var inBtn=false;while(ip&&ip!==btn){var it=ip.textContent||'';var c=(it.indexOf('Instagram')!==-1?1:0)+(it.indexOf('YouTube')!==-1?1:0)+(it.indexOf('Telegram')!==-1?1:0);if(c===1){inBtn=true;break;}ip=ip.parentElement;}if(!inBtn||im.clientHeight>44)im.style.display='none';});btn.querySelectorAll('*').forEach(function(el){var cs2=null;try{cs2=getComputedStyle(el);}catch(e){}if(cs2&&el.clientWidth>=18&&el.clientHeight>36&&(el.textContent||'').trim()===''&&!el.querySelector('img,svg')&&(cs2.position==='absolute'||(cs2.backgroundImage&&cs2.backgroundImage.indexOf('url(')!==-1)))el.style.display='none';});}});var opts=[];document.querySelectorAll('button').forEach(function(b){var al=b.getAttribute('aria-label')||'';if(al==='Gol button lagao'||al==='Outline button lagao'||al==='Chaukor button lagao'||al==='Paid signature button lagao')opts.push(b);});if(opts.length===4){var row=document.getElementById('t4ButtonRow');if(!row){row=document.createElement('div');row.id='t4ButtonRow';opts[0].parentElement.parentElement.insertBefore(row,opts[0].parentElement);}row.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:stretch;margin:76px 0 10px;position:static;clear:both;width:100%';opts.forEach(function(b,i){if(b.parentElement!==row)row.appendChild(b);b.classList.add('t4compact');b.dataset.t4label=['Gol','Outline','Chaukor','Paid signature'][i];var paidOpt=i===3;b.style.flex=paidOpt?'1 1 100%':'1 1 30%';b.style.minWidth='0';b.style.height=paidOpt?'224px':'146px';b.style.maxHeight=paidOpt?'224px':'146px';b.style.padding='8px 4px 24px';b.style.overflow='hidden';b.style.position='relative';Array.prototype.forEach.call(b.children,function(ch){ch.style.transform=paidOpt?'scale(0.98)':'scale(0.75)';ch.style.transformOrigin='top center';ch.style.pointerEvents='none';});});if(!document.getElementById('t4CompactCss')){var cs3=document.createElement('style');cs3.id='t4CompactCss';cs3.textContent='button.t4compact::after{content:attr(data-t4label);position:absolute;left:0;right:0;bottom:6px;text-align:center;font-size:12px;font-weight:700}';document.head.appendChild(cs3);}}document.querySelectorAll('span,div,p').forEach(function(el){var tx=(el.textContent||'').trim();if(tx==='Instagram'&&el.clientWidth>0&&el.clientWidth<64){el.style.fontSize='9px';el.style.letterSpacing='-0.3px';el.style.overflow='visible';el.style.textOverflow='clip';el.style.whiteSpace='nowrap';if(el.parentElement){el.parentElement.style.paddingLeft='4px';el.parentElement.style.paddingRight='4px';}}if(tx.indexOf('Signature button laga hai')===0&&!el.children.length){var pill=el;while(pill.parentElement&&(pill.parentElement.textContent||'').trim()===tx)pill=pill.parentElement;pill.style.setProperty('display','none','important');if(!window.__t4fn||Date.now()-window.__t4fn>600){window.__t4fn=Date.now();var fns=document.querySelectorAll('*');for(var fni=0;fni<fns.length;fni++){var fnel=fns[fni];var fnt=(fnel.textContent||'').trim();if(false&&fnt.length<60){var fr2=fnel;while(fr2.parentElement&&(fr2.parentElement.textContent||'').trim().length<80&&(fr2.parentElement.textContent||'').indexOf('har plan mein chalega')>-1)fr2=fr2.parentElement;fr2.style.setProperty('position','relative','important');fr2.style.setProperty('transform','translateY(0px)','important');fr2.style.setProperty('display','block','important');fr2.style.setProperty('margin','0','important');var frow2=document.getElementById('t4ButtonRow');if(frow2)frow2.style.setProperty('margin-top','92px','important');}}}}if(!window.__t4fn||Date.now()-window.__t4fn>600){window.__t4fn=Date.now();var fns=document.querySelectorAll('*');for(var fni=0;fni<fns.length;fni++){var fnel=fns[fni];var fnt=(fnel.textContent||'').trim();if(false&&fnt.length<60){var fr2=fnel;while(fr2.parentElement&&(fr2.parentElement.textContent||'').indexOf('har plan mein chalega')>-1&&(fr2.parentElement.textContent||'').indexOf('Button chuno')<0)fr2=fr2.parentElement;fr2.style.setProperty('position','relative','important');fr2.style.setProperty('transform','translateY(0px)','important');fr2.style.setProperty('display','block','important');fr2.style.setProperty('margin','0','important');var frow2=document.getElementById('t4ButtonRow');if(frow2)frow2.style.setProperty('margin-top','92px','important');}}}if(tx.indexOf('Free buttons')===0&&tx.length<60&&!el.children.length){var fr=el;while(fr.parentElement&&(fr.parentElement.textContent||'').indexOf('har plan mein chalega')>-1&&(fr.parentElement.textContent||'').indexOf('Button chuno')<0)fr=fr.parentElement;fr.style.setProperty('position','static','important');fr.style.setProperty('top','auto','important');fr.style.setProperty('left','auto','important');fr.style.setProperty('position','relative','important');fr.style.setProperty('transform','translateY(0px)','important');fr.style.setProperty('display','block','important');fr.style.setProperty('margin','0','important');fr.style.setProperty('font-size','13px','important');var frow=document.getElementById('t4ButtonRow');if(frow)frow.style.setProperty('margin-top','92px','important');var fa=fr.parentElement;for(var fi=0;fi<3&&fa;fi++){try{var fcs=getComputedStyle(fa);if((fcs.position==='absolute'||fcs.position==='fixed')&&(fa.textContent||'').indexOf('Button chuno')<0){fa.style.setProperty('position','static','important');fa.style.setProperty('top','auto','important');fa.style.setProperty('left','auto','important');fa.style.setProperty('transform','none','important');}}catch(e){}fa=fa.parentElement;}}if(tx.indexOf('Save ho gaya')===0){var now=Date.now();if(!el.dataset.t4toast)el.dataset.t4toast=now;if(now-(+el.dataset.t4toast)>2500)el.style.display='none';}});}catch(e){}}var timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; scan(); }, 250);
  }
  var backGuard = false; function installBackGuard() { if (backGuard) return; var isAuth = !!document.querySelector('input[type="password"]') && /Welcome back|Join Link Tree Bio/.test(document.body ? document.body.textContent : ''); var isPublic = /^\/[A-Za-z0-9_.-]+\/?$/.test(location.pathname) || /^#\/u\//.test(location.hash); if (!isAuth && !isPublic) { backGuard = false; return; } var hasToken = false; try { hasToken = !!localStorage.getItem('profile-bio-link-token'); } catch (e) {} if (isPublic && hasToken) { backGuard = true; return; } backGuard = true; try { history.pushState({ ltbBack: 1 }, '', location.href); } catch (e) {} window.addEventListener('popstate', function () { var hh = location.hash || ''; if (hh.indexOf('#/u/') !== 0 && hh.indexOf('#/login') !== 0 && hh.indexOf('#/signup') !== 0) return; var fd = 0; try { fd = +sessionStorage.getItem('ltbFromDash') || 0; sessionStorage.removeItem('ltbFromDash'); } catch (e) {} if (fd && Date.now() - fd < 600000) return; try { if (localStorage.getItem('profile-bio-link-token')) return; } catch (e) {} location.href = '/'; }); } function start() {
    scan();
    try {
      new MutationObserver(schedule).observe(document.body, {
        childList: true, subtree: true, characterData: true
      });
    } catch (e) {}
    setInterval(scan, 3000); setInterval(t4LayoutFix, 2500); t4LayoutFix();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else start();
})();

/* No admin panel: dashboard edits are the only way to change photo,
   name and links in Theme 4 (same as every other theme). Strip any
   admin element from the theme frame and make photo taps, triple
   taps and long-press do nothing. */
(function () {
  function guard() {
    document.querySelectorAll('iframe[data-t4],iframe[data-t4card-frame]').forEach(function (frame) {
      var doc;
      try { doc = frame.contentDocument; } catch (e) { return; }
      if (!doc || !doc.body) return;
      doc.querySelectorAll('[id*="admin" i],[class*="admin" i]' + (frame.dataset.tkind === '5' ? ',#overlay' : '')).forEach(function (el) { el.remove(); });
      if (doc.documentElement.dataset.t4noadmin) return;
      doc.documentElement.dataset.t4noadmin = '1';
      var block = function (ev) {
        var t = ev.target;
        if (t && t.closest && !t.closest('#entryScreen') && t.closest('#avatarImg,.avatar,.avatar-wrap,#avatarWrap,.avatar-box')) {
          if (frame.dataset.t4entered || frame.hasAttribute('data-t4card-frame')) {
            ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
          }
        }
      };
      ['click', 'dblclick', 'contextmenu', 'touchstart', 'mousedown'].forEach(function (type) {
        doc.addEventListener(type, block, true);
      });
    });
  }
  setInterval(guard, 700);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', guard);
  else guard();(function(){try{var cache={},innerFetch=window.fetch;window.fetch=function(input,init){var url=typeof input==='string'?input:(input&&input.url)||'';var act='',user='';try{var b=init&&init.body?JSON.parse(init.body):null;if(b){act=b.action||'';user=b.username||(b.args&&b.args.username)||'';}}catch(e){}if(url.indexOf('/actions')!==-1&&act==='getPublicPage'&&user){var c=cache[String(user).toLowerCase()];if(c&&Date.now()-c.t<120000)return Promise.resolve(new Response(c.text,{status:200,headers:{'Content-Type':'application/json'}}));}var p;if(act==='me'){try{var mc=JSON.parse(localStorage.getItem('ltbMeCache')||'null');var tok=(b&&b.args&&b.args.token)||'';if(mc&&mc.tok===tok&&Date.now()-mc.t<300000){innerFetch.apply(this,arguments).then(function(res){res.clone().text().then(function(text){try{var jj=JSON.parse(text);if(jj&&jj.result)localStorage.setItem('ltbMeCache',JSON.stringify({t:Date.now(),tok:tok,text:text}));}catch(e){}}).catch(function(){});}).catch(function(){});return Promise.resolve(new Response(mc.text,{status:200,headers:{'Content-Type':'application/json'}}));}}catch(e){}}p=innerFetch.apply(this,arguments);if(url.indexOf('/actions')!==-1&&act){p.then(function(res){try{res.clone().text().then(function(text){if(act==='getPublicPage'&&user)cache[String(user).toLowerCase()]={t:Date.now(),text:text};if(act==='me'){try{var jj2=JSON.parse(text);if(jj2&&jj2.result)localStorage.setItem('ltbMeCache',JSON.stringify({t:Date.now(),tok:(b&&b.args&&b.args.token)||'',text:text}));}catch(e){}}if(/^(create|update|delete|save|set|remove|upload|add|edit|change|toggle|reorder|move)/i.test(act)){cache={};try{localStorage.removeItem('ltbMeCache');}catch(e){}}}).catch(function(){});}catch(e){}}).catch(function(){});}return p;};document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('a,button'):null;if(t&&/View page/.test(t.textContent||'')){try{sessionStorage.setItem('ltbFromDash',String(Date.now()));}catch(err){}}},true);var st=document.createElement('style');st.textContent='.ltb-stats-line{min-height:1.5rem;display:flex;align-items:center;justify-content:center}@media(max-width:640px){.ltb-stats-line{min-height:2.75rem}}';(document.head||document.documentElement).appendChild(st);function tagLine(){var ps=document.querySelectorAll('p');for(var i=0;i<ps.length;i++){var tx=(ps[i].textContent||'').trim();if(tx.indexOf('Free ₹0/month')===0||tx.indexOf('creators ·')!==-1)ps[i].classList.add('ltb-stats-line');}}setInterval(tagLine,300);tagLine();window.addEventListener('pageshow',function(e){if(e.persisted){try{location.reload();}catch(err){}}});var hasTok=false;try{hasTok=!!localStorage.getItem('profile-bio-link-token')||document.cookie.indexOf('ltb_token=')!==-1;}catch(e){}if(hasTok&&(!location.hash||location.hash==='#/'||location.hash.indexOf('#/login')===0)){var ov=document.createElement('div');ov.id='ltb-wait';ov.textContent='Dashboard khul raha hai…';ov.setAttribute('style','position:fixed;inset:0;z-index:99999;background:#f6f4ef;color:#12352a;display:flex;align-items:center;justify-content:center;font:600 16px system-ui,sans-serif');var addOv=function(){if(document.body&&!document.getElementById('ltb-wait'))document.body.appendChild(ov);};if(document.body)addOv();else document.addEventListener('DOMContentLoaded',addOv);var ovT=setInterval(function(){var tx=document.body?document.body.innerText:'';if(tx.indexOf('Tumhare links')!==-1||tx.indexOf('Themes chuno')!==-1){ov.remove();clearInterval(ovT);}},150);setTimeout(function(){ov.remove();clearInterval(ovT);},6000);}document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('a,button'):null;if(!t)return;var tx=(t.textContent||'').trim();if(tx==='View page'||tx.indexOf('Page dekho')!==-1){var m=(document.body.innerText||'').match(/linktreebio\.onrender\.com\/([A-Za-z0-9_.-]+)/);var u=m?m[1]:'';if(u){e.preventDefault();e.stopPropagation();try{sessionStorage.setItem('ltbFromDash',String(Date.now()));}catch(err){}location.hash='#/u/'+u;}}},true);}catch(e){}})();
})();
/* Instant colour/theme preview + smooth scroll (2026-12-16): profile saves update the UI immediately, the real save runs in the background (queued, latest tap wins). */
(function(){try{
var inner=window.fetch;if(!inner||window.__ltbInstant)return;window.__ltbInstant=1;
var busy=false,pending=null;
function cacheObj(){try{var c=JSON.parse(localStorage.getItem('ltbMeCache')||'null');if(!c||!c.text)return null;var j=JSON.parse(c.text);return (j&&j.result&&j.result.profile)?{c:c,j:j}:null}catch(e){return null}}
function sendReal(input,init,args,retry){
 busy=true;
 inner.call(window,input,init).then(function(res){
  return res.clone().text().then(function(t){
   var ok=false;try{var j=JSON.parse(t);ok=!!(j&&j.result&&j.result.profile)}catch(e){}
   if(ok){setTimeout(function(){try{localStorage.setItem('ltbMeCache',JSON.stringify({t:Date.now(),tok:args.token||'',text:t}))}catch(e){}},80);busy=false;if(pending){var p=pending;pending=null;sendReal(p[0],p[1],p[2],0)}}
   else if(!retry){setTimeout(function(){sendReal(input,init,args,1)},900)}
   else{busy=false;if(pending){var p2=pending;pending=null;sendReal(p2[0],p2[1],p2[2],0)}}
  })
 }).catch(function(){if(!retry){setTimeout(function(){sendReal(input,init,args,1)},900)}else{busy=false;if(pending){var p3=pending;pending=null;sendReal(p3[0],p3[1],p3[2],0)}}});
}
window.fetch=function(input,init){
 try{
  var url=typeof input==='string'?input:(input&&input.url)||'';
  if(url.indexOf('/actions')!==-1&&init&&typeof init.body==='string'){
   var b=JSON.parse(init.body);
   if(b&&b.action==='updateProfile'&&b.args){
    var co=cacheObj();
    if(co){
     var prof={},src=co.j.result.profile,k;
     for(k in src)prof[k]=src[k];
     for(k in b.args){if(k!=='token')prof[k]=b.args[k]}
     var result={profile:prof,links:co.j.result.links||[]};
     if(co.j.result.user)result.user=co.j.result.user;
     var text=JSON.stringify({result:result});
     try{localStorage.setItem('ltbMeCache',JSON.stringify({t:Date.now(),tok:b.args.token||co.c.tok||'',text:text}))}catch(e){}
     if(busy){pending=[input,init,b.args]}else{sendReal(input,init,b.args,0)}
     return Promise.resolve(new Response(text,{status:200,headers:{'Content-Type':'application/json'}}));
    }
   }
  }
 }catch(e){}
 return inner.apply(this,arguments);
};
var st2=null;
window.addEventListener('scroll',function(){try{document.documentElement.classList.add('ltb-scrolling');clearTimeout(st2);st2=setTimeout(function(){document.documentElement.classList.remove('ltb-scrolling')},160)}catch(e){}},{passive:true});
}catch(e){}})();

/* Speed v2 (2026-12-16): first tap and first View page instant too. Persistent profile cache (never cleared by save responses) feeds optimistic saves and instant public-page data; real requests still run in the background. Keep-alive ping while the tab is open so the free server does not sleep mid-session. */
(function(){try{
var inner=window.fetch;if(!inner||window.__ltbSpeed2)return;window.__ltbSpeed2=1;
function readCache(){
 try{var p=JSON.parse(localStorage.getItem('ltbProfileCache')||'null');if(p&&p.profile)return p}catch(e){}
 try{var c=JSON.parse(localStorage.getItem('ltbMeCache')||'null');if(c&&c.text){var j=JSON.parse(c.text);if(j&&j.result&&j.result.profile)return{profile:j.result.profile,links:j.result.links||[],user:j.result.user||null}}}catch(e){}
 return null;
}
function writeCache(result){
 try{if(result&&result.profile)localStorage.setItem('ltbProfileCache',JSON.stringify({t:Date.now(),profile:result.profile,links:result.links||[],user:result.user||null}))}catch(e){}
}
function merged(args){
 var base=readCache();if(!base)return null;
 var prof={},k;for(k in base.profile)prof[k]=base.profile[k];
 for(k in args){if(k!=='token')prof[k]=args[k]}
 var result={profile:prof,links:base.links||[]};if(base.user)result.user=base.user;
 return result;
}
window.fetch=function(input,init){
 var self=this,args=arguments;
 try{
  var url=typeof input==='string'?input:(input&&input.url)||'';
  if(url.indexOf('/actions')!==-1&&init&&typeof init.body==='string'){
   var b=JSON.parse(init.body);
   if(b&&b.action==='updateProfile'&&b.args){
    var result=merged(b.args);
    if(result){
     writeCache(result);
     var text=JSON.stringify({result:result});
     try{localStorage.setItem('ltbMeCache',JSON.stringify({t:Date.now(),tok:b.args.token||'',text:text}))}catch(e){}
     inner.apply(self,args).then(function(res){try{res.clone().json().then(function(j){if(j&&j.result&&j.result.profile){writeCache(j.result);try{localStorage.setItem('ltbMeCache',JSON.stringify({t:Date.now(),tok:b.args.token||'',text:JSON.stringify(j)}))}catch(e){}}}).catch(function(){})}catch(e){}}).catch(function(){});
     return Promise.resolve(new Response(text,{status:200,headers:{'Content-Type':'application/json'}}));
    }
   }
   if(b&&b.action==='getPublicPage'){
    var base=readCache();
    var uname=(b.args&&b.args.username)||b.username||'';
    if(base&&base.profile&&uname&&base.profile.username===uname&&base.profile.isPublic!==false&&base.profile.public!==false&&base.profile.isPrivate!==true){
     var pub={found:true,published:base.profile.published!==false,profile:base.profile,links:base.links||[]};
     var ptext=JSON.stringify({result:pub});
     inner.apply(self,args).then(function(res){try{res.clone().json().then(function(j){if(j&&j.result&&j.result.profile)writeCache(j.result)}).catch(function(){})}catch(e){}}).catch(function(){});
     return Promise.resolve(new Response(ptext,{status:200,headers:{'Content-Type':'application/json'}}));
    }
   }
  }
 }catch(e){}
 var p=inner.apply(self,args);
 try{p.then(function(res){try{res.clone().json().then(function(j){if(j&&j.result&&j.result.profile)writeCache(j.result)}).catch(function(){})}catch(e){}}).catch(function(){})}catch(e){}
 return p;
};
try{setInterval(function(){if(document.visibilityState==='visible'){inner.call(window,'/robots.txt',{cache:'no-store'}).catch(function(){})}},240000)}catch(e){}
}catch(e){}})();

/* Theme card signup Back fix: card tap opens signup without a history entry, so Back was stuck. Add one and return to #themes on popstate. */
(function(){try{var pending=false;document.addEventListener('click',function(e){try{var b=e.target&&e.target.closest?e.target.closest('section#themes button'):null;if(b&&!localStorage.getItem('profile-bio-link-token')){pending=true;setTimeout(function(){try{history.pushState({ltbThemeSignup:1},'',location.pathname+'#/signup')}catch(x){}},60)}}catch(x){}},true);window.addEventListener('popstate',function(){try{if(pending&&/Join Link Tree Bio/.test(document.body.innerText||'')){pending=false;var logo=document.querySelector('button[aria-label="Link Tree Bio home"]');if(logo)logo.click();setTimeout(function(){try{location.hash='#themes';var s=document.getElementById('themes');if(s)s.scrollIntoView()}catch(x){}},120)}}catch(x){}},true)}catch(e){}})();

(function(){try{var p2=false;document.addEventListener('click',function(e){try{var b=e.target&&e.target.closest?e.target.closest('section#themes button'):null;if(b&&!localStorage.getItem('profile-bio-link-token'))p2=true}catch(x){}},true);window.addEventListener('popstate',function(){try{if(p2){p2=false;[250,600,1100].forEach(function(ms){setTimeout(function(){try{if(!/Join Link Tree Bio/.test(document.body.innerText||'')){if(location.hash!=='#themes')history.replaceState(null,'',location.pathname+'#themes');var s=document.getElementById('themes');if(s)s.scrollIntoView()}}catch(x){}},ms)})}}catch(x){}},true)}catch(e){}})();

(function(){try{document.addEventListener('click',function(e){try{var b=e.target&&e.target.closest?e.target.closest('section#themes button'):null;if(b&&!localStorage.getItem('profile-bio-link-token'))sessionStorage.setItem('ltbBackThemes','1')}catch(x){}},true);var n=0;var iv=setInterval(function(){try{n++;if(sessionStorage.getItem('ltbBackThemes')==='1'){var s=document.getElementById('themes');if(s&&!/Join Link Tree Bio/.test(document.body.innerText||'')){if(location.hash!=='#themes')history.replaceState(null,'',location.pathname+'#themes');s.scrollIntoView();if(n>6){sessionStorage.removeItem('ltbBackThemes');clearInterval(iv)}}}if(n>20)clearInterval(iv)}catch(x){}},300)}catch(e){}})();

/* Correct theme count text: only 2 pro themes exist. */
(function(){try{function fix(){try{var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);var n;while(n=w.nextNode()){var t=n.nodeValue;if(!t||t.indexOf('12')===-1)continue;var r=t.replace(/All 12 animated themes/g,'12 pro themes').replace(/12 animated themes/g,'12 pro themes').replace(/Saari 12 themes/g,'Dono pro themes').replace(/12 themes/g,'12 pro themes');if(r!==t)n.nodeValue=r}}catch(x){}}fix();setInterval(fix,900)}catch(e){}})();

/* Remove custom domain feature line from Plans. */
(function(){try{function hide(){try{var els=document.querySelectorAll('li,div,span,p');for(var i=0;i<els.length;i++){var el=els[i];var t=(el.innerText||'').trim();if(t&&t.length<90&&/custom domain/i.test(t)){var row=el.closest('li')||el;row.style.display='none'}}}catch(x){}}hide();setInterval(hide,900)}catch(e){}})();

/* Fix Button chuno heading shift and cut line in dashboard Themes. */
(function(){try{function fix(){try{var els=document.querySelectorAll('h1,h2,h3,p,div,span');for(var i=0;i<els.length;i++){var el=els[i];var t=(el.innerText||'').trim();if(t==='Button chuno'||t.indexOf('Free buttons aur Paid buttons')===0){el.style.setProperty('transform','none','important');el.style.setProperty('margin-left','0','important');el.style.setProperty('position','static','important');el.style.setProperty('white-space','normal','important');el.style.setProperty('overflow','visible','important');el.style.setProperty('text-align','left','important');el.style.setProperty('width','100%','important');el.style.setProperty('max-width','100%','important');var p=el.parentElement;if(p){p.style.setProperty('overflow','visible','important');p.style.setProperty('transform','none','important')}}}}catch(x){}}fix();setInterval(fix,700)}catch(e){}})();

/* Make dashboard theme card names readable on dark cards. */
(function(){try{function fix(){try{var els=document.querySelectorAll('main span,main div');for(var i=0;i<els.length;i++){var el=els[i];var t=(el.innerText||'').trim();if(t==='Theme 4 · Emerald Peacock'||t==='Theme 5 · Diamond Prism'||t==='Safed-hara mor-pankh theme'||t==='Crystal diamond prism theme'){el.style.setProperty('color','#ffffff','important');el.style.setProperty('text-shadow','0 1px 6px rgba(0,0,0,.85)','important');if(t.indexOf('Theme ')===0)el.style.setProperty('font-weight','800','important')}}}catch(x){}}fix();setInterval(fix,700)}catch(e){}})();

/* Simple Theme gallery background photo UI. */
(function(){try{var BG=localStorage.getItem('ltbBgImage')||'';function token(){return localStorage.getItem('profile-bio-link-token')||''}function call(action,args){args=args||{};args.token=token();return fetch('/actions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:action,args:args})}).then(function(r){return r.json()})}function apply(){return;/*disabled: profile-only apply handles it*/return;/*disabled: profile-only apply handles it*/try{if(!BG)return;var els=document.querySelectorAll('main>div,body>div>div');for(var i=0;i<els.length;i++){var t=els[i].innerText||'';if(t.indexOf('@')!==-1&&t.length<3000){els[i].style.setProperty('background-image','linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.25)),url('+BG+')','important');els[i].style.setProperty('background-size','cover','important');els[i].style.setProperty('background-position','center','important')}}document.body.style.setProperty('background-image','url('+BG+')','important');document.body.style.setProperty('background-size','cover','important');document.body.style.setProperty('background-position','center','important');document.body.style.setProperty('background-attachment','fixed','important')}catch(e){}}function loadBg(){return;/*gallery feature removed*/return;/*gallery feature removed*/try{var m=location.hash.match(/u\/([^/?#]+)/);var u=m?m[1]:'';if(!u){var t=document.body.innerText||'';var mm=t.match(/linktreebio\.onrender\.com\/([A-Za-z0-9_.-]+)/);if(mm)u=mm[1]}if(u)call('getPublicPage',{username:u}).then(function(j){var p=j&&(j.result||j).profile;if(p&&p.bgImageUrl){BG=p.bgImageUrl;localStorage.setItem('ltbBgImage',BG);apply()}}).catch(function(){})}catch(e){}}function inject(){return;/*gallery feature removed*/return;/*gallery feature removed*/try{if(document.getElementById('ltb-gallery-bg'))return;var heads=document.querySelectorAll('h1,h2,h3,p,div');for(var i=0;i<heads.length;i++){if((heads[i].innerText||'').trim()==='Colour chuno'){var card=heads[i].parentElement;while(card&&card.innerText.length<80)card=card.parentElement;if(!card)return;var box=document.createElement('div');box.id='ltb-gallery-bg';box.style.cssText='margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center';box.innerHTML='<label style="cursor:pointer;background:#111827;color:#fff;padding:10px 16px;border-radius:999px;font-weight:700;font-size:14px">🖼️ Gallery se photo lagao<input type="file" accept="image/*" style="display:none"></label><button type="button" style="background:#fff;border:1px solid #ddd;padding:10px 14px;border-radius:999px;font-weight:700;font-size:14px">Photo hatao</button><span style="font-size:12px;color:#666">Background photo (Simple Theme)</span>';card.appendChild(box);var input=box.querySelector('input');input.addEventListener('change',function(){var f=input.files&&input.files[0];if(!f)return;var img=new Image();img.onload=function(){var c=document.createElement('canvas');var scale=Math.min(1,1080/Math.max(img.width,img.height));c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);BG=c.toDataURL('image/jpeg',0.82);localStorage.setItem('ltbBgImage',BG);apply();call('setBackgroundImage',{image:BG}).then(function(){alert('Background photo save ho gayi')}).catch(function(){alert('Photo save nahi hui, dobara try karo')})};img.src=URL.createObjectURL(f)});box.querySelector('button').addEventListener('click',function(){BG='';localStorage.removeItem('ltbBgImage');document.body.style.removeProperty('background-image');call('removeBackgroundImage',{}).then(function(){location.reload()})});return}}}catch(e){}}apply();loadBg();inject();setInterval(function(){inject();apply()},1200)}catch(e){}})();

/* Gallery photo only inside Simple Theme profile screen, never website/landing background. */
(function(){try{function fix(){try{document.body.style.removeProperty('background-image');document.body.style.removeProperty('background-attachment');var BG=localStorage.getItem('ltbBgImage')||'';if(!BG)return;var isPublic=location.hash.indexOf('/u/')!==-1||/^\/[A-Za-z0-9_.-]+$/.test(location.pathname);var els=document.querySelectorAll('main div,aside div');for(var i=0;i<els.length;i++){var el=els[i];var t=el.innerText||'';var r=el.getBoundingClientRect();if(t.indexOf('@')!==-1&&t.indexOf('Instagram')!==-1&&r.width>180&&r.width<700&&r.height>300){el.style.setProperty('background-image','linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.25)),url('+BG+')','important');el.style.setProperty('background-size','cover','important');el.style.setProperty('background-position','center','important')}}}catch(e){}}fix();setInterval(fix,900)}catch(e){}})();

/* Strict: gallery photo only in smallest Simple Theme profile box, clear everywhere else. */
(function(){try{function fix(){try{document.body.style.removeProperty('background-image');document.body.style.removeProperty('background-attachment');var BG=localStorage.getItem('ltbBgImage')||'';var best=null,bestArea=(location.hash.indexOf('#/u/')===0?0:1e18);var els=document.querySelectorAll('div');for(var i=0;i<els.length;i++){var el=els[i],t=el.innerText||'';if(t.indexOf('@')===-1||t.indexOf('Instagram')===-1)continue;if(/Colour chuno|Button chuno|Tumhare links|Pro Themes|Gallery se photo/.test(t))continue;var r=el.getBoundingClientRect();if(r.width<100||r.width>700||r.height<200)continue;var a=r.width*r.height;if(location.hash.indexOf('#/u/')===0?a>bestArea:a<bestArea){bestArea=a;best=el}}var all=document.querySelectorAll('body *');for(var j=0;j<all.length;j++){var e2=all[j];if(e2!==best&&location.hash.indexOf('#/u/')!==0&&e2.style&&e2.style.backgroundImage&&e2.style.backgroundImage.indexOf('data:image')!==-1){e2.style.removeProperty('background-image');e2.style.removeProperty('background-size');e2.style.removeProperty('background-position')}}if(BG&&best){best.style.setProperty('background-image','linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.25)),url('+BG+')','important');best.style.setProperty('background-size','cover','important');best.style.setProperty('background-position','center','important')}}catch(e){}}fix();setInterval(fix,250)}catch(e){}})();

/* Public profile: photo fills every profile layer inside the column, never body. */
(function(){try{function fix(){try{if(location.hash.indexOf('#/u/')!==0)return;var BG=localStorage.getItem('ltbBgImage')||'';if(!BG)return;var els=document.querySelectorAll('div');for(var i=0;i<els.length;i++){var el=els[i],t=el.innerText||'';if(t.indexOf('@')===-1||t.indexOf('Instagram')===-1)continue;var r=el.getBoundingClientRect();if(r.width<100||r.width>700||r.height<200)continue;el.style.setProperty('background-image','linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.25)),url('+BG+')','important');el.style.setProperty('background-size','cover','important');el.style.setProperty('background-position','center','important')}}catch(e){}}fix();setInterval(fix,400)}catch(e){}})();

/* Button chuno: small buttons in one line, no text overlap. */
(function(){try{function fix(){try{var btns=document.querySelectorAll('main button');var gol=null;for(var i=0;i<btns.length;i++){if((btns[i].getAttribute('aria-label')||'')==='Gol button lagao')gol=btns[i]}for(var k=0;k<btns.length;k++){var al=btns[k].getAttribute('aria-label')||'';if(al==='Gol button lagao'||al==='Outline button lagao'||al==='Chaukor button lagao')btns[k].classList.add('ltb-free-btn')}var els=document.querySelectorAll('main div,main span,main p');for(var j=0;j<els.length;j++){var el=els[j],t=(el.innerText||'').trim();if(t.indexOf('Free buttons')===0&&t.indexOf('har plan')!==-1&&t.length<90){el.classList.add('ltb-free-line')}if(t==='Simple button laga hai'||t==='Paid signature laga hai'){el.classList.add('ltb-btn-tag')}}}catch(e){}}fix();setInterval(fix,700)}catch(e){}})();

/* Gallery background feature removed: clear saved photo, stable colour background. */
(function(){try{function clean(){try{localStorage.removeItem('ltbBgImage');var g=document.getElementById('ltb-gallery-bg');if(g)g.remove();document.body.style.removeProperty('background-image');var all=document.querySelectorAll('body *');for(var i=0;i<all.length;i++){var e=all[i];if(e.style&&e.style.backgroundImage&&e.style.backgroundImage.indexOf('data:image')!==-1)e.style.removeProperty('background-image')}}catch(e){}}clean();setInterval(clean,800);try{var tok=localStorage.getItem('profile-bio-link-token')||'';if(tok&&!sessionStorage.getItem('ltbBgCleared')){sessionStorage.setItem('ltbBgCleared','1');fetch('/actions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'removeBackgroundImage',args:{token:tok}})}).catch(function(){})}}catch(e){}}catch(e){}})();

/* Phone: Gol Outline Chaukor small in ONE line, no overlap. */
(function(){try{function S(el,p,v){try{el.style.setProperty(p,v,'important')}catch(e){}}function fix(){try{var btns=document.querySelectorAll('main button'),free=[];for(var i=0;i<btns.length;i++){var al=btns[i].getAttribute('aria-label')||'';if(al==='Gol button lagao'||al==='Outline button lagao'||al==='Chaukor button lagao')free.push(btns[i])}if(free.length===3){var par=free[0].parentElement;if(par){var hasHead=(par.innerText||'').indexOf('Button chuno')!==-1;if(hasHead){S(par,'display','block');S(par,'flex-wrap','wrap');for(var c=0;c<par.children.length;c++){var ch=par.children[c];S(ch,'order',String(c));S(ch,'transform','none');S(ch,'order',String(c));S(ch,'transform','none');if(free.indexOf(ch)!==-1){S(ch,'flex','0 0 calc(33.333% - 6px)');S(ch,'width','auto')}else{S(ch,'flex','0 0 100%');S(ch,'width','100%')}}}else{S(par,'display','grid');S(par,'grid-template-columns','repeat(3,1fr)');S(par,'gap','6px')}}for(var f=0;f<free.length;f++){S(free[f],'padding','6px 2px');S(free[f],'margin','0 0 6px');S(free[f],'min-height','0');S(free[f],'box-sizing','border-box')}}var els=document.querySelectorAll('main div,main span,main p');for(var j=0;j<els.length;j++){var el=els[j],t=(el.innerText||'').trim();if(t.indexOf('Free buttons')===0&&t.indexOf('har plan')!==-1&&t.length<90){S(el,'position','static');S(el,'transform','none');S(el,'display','block');S(el,'margin','10px 0 8px');S(el,'white-space','normal');S(el,'overflow','visible')}if(t==='Simple button laga hai'||t==='Paid signature laga hai'){S(el,'position','static');S(el,'transform','none');S(el,'display','inline-block');S(el,'margin','6px 0')}}}catch(e){}}fix();setInterval(fix,4000)}catch(e){}})();

/* Clear old shift on Button chuno heading and free line. */
(function(){try{function fix(){try{var els=document.querySelectorAll('main h2,main div,main span,main p');for(var i=0;i<els.length;i++){var el=els[i],t=(el.innerText||'').trim();if(t==='Button chuno'||(t.indexOf('Free buttons')===0&&t.indexOf('har plan')!==-1&&t.length<90)){var n=el;for(var k=0;k<4&&n;k++){n.style.setProperty('transform','none','important');n.style.setProperty('position','static','important');n=n.parentElement}el.style.setProperty('margin-top','10px','important')}}}catch(e){}}fix();setInterval(fix,4000)}catch(e){}})();

/* Block layout: free buttons inline one line, heading/line in DOM order. */
(function(){try{function S(el,p,v){try{el.style.setProperty(p,v,'important')}catch(e){}}function fix(){try{var btns=document.querySelectorAll('main button'),free=[];for(var i=0;i<btns.length;i++){var al=btns[i].getAttribute('aria-label')||'';if(al==='Gol button lagao'||al==='Outline button lagao'||al==='Chaukor button lagao')free.push(btns[i])}if(free.length!==3)return;var par=free[0].parentElement;if(!par)return;S(par,'display','block');for(var c=0;c<par.children.length;c++){var ch=par.children[c];S(ch,'order','0');S(ch,'transform','none');S(ch,'position','static');if(free.indexOf(ch)!==-1){S(ch,'display','inline-block');S(ch,'width','calc(33.333% - 8px)');S(ch,'vertical-align','top');S(ch,'margin','0 4px 8px 0')}else if(ch.tagName==='H2'||ch.tagName==='P'||ch.tagName==='DIV'){S(ch,'display','block');S(ch,'width','100%')}}}catch(e){}}fix();setInterval(fix,4000)}catch(e){}})();

/* Space between free line and Button chuno heading. */
(function(){try{function fix(){try{var els=document.querySelectorAll('main h2,main div,main span,main p');for(var i=0;i<els.length;i++){var el=els[i],t=(el.innerText||'').trim();if(t==='Button chuno'){el.style.setProperty('margin-top','26px','important');el.style.setProperty('line-height','1.3','important')}if(t.indexOf('Free buttons')===0&&t.indexOf('har plan')!==-1&&t.length<90){el.style.setProperty('margin-bottom','6px','important');el.style.setProperty('line-height','1.4','important')}}}catch(e){}}fix();setInterval(fix,4000)}catch(e){}})();

/* Themes region full width on phone. */
(function(){try{function fix(){try{var btns=document.querySelectorAll('main button');for(var i=0;i<btns.length;i++){if((btns[i].getAttribute('aria-label')||'')==='Gol button lagao'){var par=btns[i].parentElement;if(par){par.style.setProperty('width','100%','important');par.style.setProperty('box-sizing','border-box','important');par.style.setProperty('flex','0 0 100%','important')}}}}catch(e){}}fix();setInterval(fix,4000)}catch(e){}})();
