/**
 * LogSnap Embeddable Widget
 * Usage: <script src="https://your-logsnap.com/widget.js?slug=your-product-slug"></script>
 *
 * The widget reads its own <script> src to extract the slug and base URL,
 * then fetches the latest 5 changelog entries from the LogSnap API.
 * A floating button (bottom-right) opens a popup panel on click.
 */
(function () {
  'use strict';

  // ── Resolve slug + base URL from this script tag ─────────────────────────
  var scripts    = document.querySelectorAll('script[src*="widget.js"]');
  var scriptEl   = scripts[scripts.length - 1];
  if (!scriptEl) return;

  var src        = scriptEl.getAttribute('src');
  var slugMatch  = src.match(/[?&]slug=([^&]+)/);
  if (!slugMatch) return;

  var slug    = decodeURIComponent(slugMatch[1]);
  var baseUrl = src.replace(/\/widget\.js.*$/, '');

  // ── Inject styles ──────────────────────────────────────────────────────────
  var css = document.createElement('style');
  css.textContent = [
    '#ls-btn{position:fixed;bottom:24px;right:24px;width:52px;height:52px;',
    'background:linear-gradient(135deg,#7c3aed,#6d28d9);border-radius:50%;',
    'border:none;cursor:pointer;box-shadow:0 4px 24px rgba(109,40,217,.45);',
    'z-index:2147483646;display:flex;align-items:center;justify-content:center;',
    'transition:transform .2s,box-shadow .2s;padding:0;}',
    '#ls-btn:hover{transform:scale(1.12);box-shadow:0 6px 28px rgba(109,40,217,.65);}',
    '#ls-btn svg{width:22px;height:22px;pointer-events:none;}',

    /* Notification dot */
    '#ls-dot{position:absolute;top:0;right:0;width:12px;height:12px;',
    'background:#10b981;border-radius:50%;border:2px solid #0f172a;',
    'display:none;}',

    /* Panel */
    '#ls-panel{position:fixed;bottom:88px;right:24px;width:340px;max-height:460px;',
    'background:#1e293b;border:1px solid #334155;border-radius:18px;',
    'box-shadow:0 24px 60px rgba(0,0,0,.55);z-index:2147483645;',
    'display:none;flex-direction:column;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;',
    'overflow:hidden;animation:lsFadeUp .2s ease-out;}',
    '#ls-panel.ls-open{display:flex;}',

    '@keyframes lsFadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}',

    '.ls-hdr{padding:14px 18px;border-bottom:1px solid #334155;display:flex;',
    'align-items:center;justify-content:space-between;flex-shrink:0;}',
    '.ls-hdr-title{font-size:13px;font-weight:700;color:#f1f5f9;',
    'display:flex;align-items:center;gap:6px;}',
    '.ls-hdr-badge{font-size:11px;color:#64748b;background:#0f172a;',
    'padding:2px 8px;border-radius:20px;border:1px solid #1e293b;}',

    '.ls-entries{overflow-y:auto;flex:1;}',
    '.ls-entries::-webkit-scrollbar{width:4px;}',
    '.ls-entries::-webkit-scrollbar-thumb{background:#334155;border-radius:2px;}',

    '.ls-entry{padding:14px 18px;border-bottom:1px solid #0f172a;',
    'transition:background .15s;}',
    '.ls-entry:hover{background:#243046;}',
    '.ls-entry:last-child{border-bottom:none;}',

    '.ls-meta{display:flex;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap;}',

    '.ls-badge{font-size:10px;font-weight:700;text-transform:uppercase;',
    'padding:2px 8px;border-radius:20px;letter-spacing:.06em;}',
    '.ls-new        {background:rgba(16,185,129,.12);color:#10b981;border:1px solid rgba(16,185,129,.2);}',
    '.ls-improved   {background:rgba(59,130,246,.12); color:#3b82f6;border:1px solid rgba(59,130,246,.2);}',
    '.ls-fixed      {background:rgba(245,158,11,.12); color:#f59e0b;border:1px solid rgba(245,158,11,.2);}',
    '.ls-deprecated {background:rgba(239,68,68,.12);  color:#ef4444;border:1px solid rgba(239,68,68,.2);}',

    '.ls-ver{font-size:11px;color:#8b5cf6;font-weight:600;font-family:monospace;}',
    '.ls-title{font-size:13px;font-weight:600;color:#e2e8f0;margin:0;}',
    '.ls-date{font-size:11px;color:#475569;margin-top:3px;}',

    '.ls-footer{padding:10px 18px;border-top:1px solid #334155;text-align:center;flex-shrink:0;}',
    '.ls-footer a{font-size:12px;color:#8b5cf6;text-decoration:none;font-weight:600;}',
    '.ls-footer a:hover{color:#a78bfa;}',

    '.ls-loading{padding:32px;text-align:center;color:#475569;font-size:13px;}',
    '.ls-spinner{display:inline-block;width:18px;height:18px;border:2px solid #334155;',
    'border-top-color:#7c3aed;border-radius:50%;animation:lsSpin .7s linear infinite;margin-bottom:8px;}',
    '@keyframes lsSpin{to{transform:rotate(360deg)}}',
  ].join('');
  document.head.appendChild(css);

  // ── Build button ──────────────────────────────────────────────────────────
  var btn = document.createElement('button');
  btn.id  = 'ls-btn';
  btn.setAttribute('aria-label', 'Changelog');
  btn.setAttribute('title', 'View Changelog');
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>' +
      '<rect x="9" y="3" width="6" height="4" rx="1"/>' +
      '<line x1="9" y1="12" x2="15" y2="12"/>' +
      '<line x1="9" y1="16" x2="13" y2="16"/>' +
    '</svg>' +
    '<div id="ls-dot"></div>';
  document.body.appendChild(btn);

  // ── Build panel ───────────────────────────────────────────────────────────
  var panel = document.createElement('div');
  panel.id  = 'ls-panel';
  panel.innerHTML =
    '<div class="ls-hdr">' +
      '<span class="ls-hdr-title">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>' +
          '<rect x="9" y="3" width="6" height="4" rx="1"/>' +
        '</svg>' +
        "What's New" +
      '</span>' +
    '</div>' +
    '<div class="ls-loading"><div class="ls-spinner"></div><br>Loading...</div>';
  document.body.appendChild(panel);

  // ── State ─────────────────────────────────────────────────────────────────
  var isOpen  = false;
  var loaded  = false;

  // ── Helpers ───────────────────────────────────────────────────────────────
  function fmtDate(str) {
    var d = new Date(str);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function entryHtml(e) {
    return (
      '<div class="ls-entry">' +
        '<div class="ls-meta">' +
          '<span class="ls-badge ls-' + e.category + '">' + e.category + '</span>' +
          (e.version ? '<span class="ls-ver">' + e.version + '</span>' : '') +
        '</div>' +
        '<p class="ls-title">' + e.title + '</p>' +
        '<p class="ls-date">' + fmtDate(e.published_at) + '</p>' +
      '</div>'
    );
  }

  function loadEntries() {
    fetch(baseUrl + '/api/widget/' + encodeURIComponent(slug))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.entries || !data.entries.length) {
          panel.innerHTML =
            '<div class="ls-hdr"><span class="ls-hdr-title">📋 What\'s New</span></div>' +
            '<div class="ls-loading">No updates yet.</div>';
          return;
        }

        // Show notification dot
        document.getElementById('ls-dot').style.display = 'block';

        var entriesHtml = data.entries.map(entryHtml).join('');
        panel.innerHTML =
          '<div class="ls-hdr">' +
            '<span class="ls-hdr-title">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>' +
                '<rect x="9" y="3" width="6" height="4" rx="1"/>' +
              '</svg>' +
              "What's New" +
            '</span>' +
            '<span class="ls-hdr-badge">' + data.product + '</span>' +
          '</div>' +
          '<div class="ls-entries">' + entriesHtml + '</div>' +
          '<div class="ls-footer"><a href="' + baseUrl + '/changelog/' + slug + '" target="_blank" rel="noopener">View all updates →</a></div>';
      })
      .catch(function () {
        panel.innerHTML =
          '<div class="ls-hdr"><span class="ls-hdr-title">📋 What\'s New</span></div>' +
          '<div class="ls-loading">Could not load updates.</div>';
      });
  }

  // ── Toggle panel ──────────────────────────────────────────────────────────
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    isOpen = !isOpen;
    panel.classList.toggle('ls-open', isOpen);

    if (isOpen && !loaded) {
      loaded = true;
      loadEntries();
    }

    // Hide dot once opened
    if (isOpen) {
      document.getElementById('ls-dot').style.display = 'none';
    }
  });

  // ── Close on outside click ────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    if (isOpen && !panel.contains(e.target) && e.target !== btn) {
      isOpen = false;
      panel.classList.remove('ls-open');
    }
  });

  // ── Close on Escape ───────────────────────────────────────────────────────
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      isOpen = false;
      panel.classList.remove('ls-open');
    }
  });
})();
