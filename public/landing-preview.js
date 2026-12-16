// Link Tree Bio - landing page preview only.
// The preview phone on the starting page shows the REAL Part 2 Theme 4
// "Emerald Peacock" theme itself (public/theme4-preview.html, uploaded
// unchanged, only the song removed) inside an iframe, scaled to fit the
// phone screen. Entry screen, TAP TO ENTER, home screen, peacock-feather
// background effect, buttons and Likes all run exactly as in the theme.
// The iframe is rendered at 200% size and scaled down to 50%, so the theme
// gets a full mobile viewport (about 396x840) inside the small preview
// phone and the whole entry screen is visible. The phone's outer frame is
// unchanged and nothing else on the website is touched. The overlay is
// appended as an extra node (React's own nodes are never edited) and a
// MutationObserver re-applies it whenever the landing page re-renders.
(function () {
  var STYLE_ID = 'ltb-theme4-preview-style';
  var OVERLAY_CLASS = 'ltb-theme4-preview';

  var css = [
    '.ltb-theme4-phone{position:relative!important;animation:none!important;transform:none!important;isolation:isolate;contain:layout paint}',
    '.ltb-theme4-preview{position:absolute;inset:0;z-index:20;overflow:hidden;border-radius:1.85rem;background:#ecfdf5}',
    '.ltb-theme4-preview iframe{position:absolute;left:0;top:0;width:200%;height:200%;border:0;display:block;transform:scale(.5) translateZ(0);transform-origin:0 0;background:#ecfdf5;backface-visibility:hidden;will-change:transform}'
  ].join('\n');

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
      if (!phone.classList.contains('ltb-theme4-phone')) {
        phone.classList.add('ltb-theme4-phone');
      }
      if (phone.querySelector('.' + OVERLAY_CLASS)) return;
      ensureStyle();
      var overlay = document.createElement('div');
      overlay.className = OVERLAY_CLASS;
      var frame = document.createElement('iframe');
      frame.src = '/theme4-preview.html?v=noadmin1';
      frame.title = 'Emerald Peacock theme preview';
      frame.setAttribute('loading', 'eager');
      overlay.appendChild(frame);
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
