/* Ask Kleros (docs.html): the question list, one pack per #id, and the hand-over QR.
   "On your phone" opens this page at the pack; "On Telegram" opens the conference's bot with /start doc-<id>, so the
   visitor gets the pack in Telegram and the backend logs the request and follows up a week later (Code.gs, docs). */
(function () {
  var CFG = window.KLEROS_BOOTH_CONFIG || {}, PACKS = window.KLEROS_DOC_PACKS || [];
  var BOT = ((CFG.telegram || {}).bot || '').replace(/^@/, '');
  // Where the QR sends people: Ask Kleros's own address (config docsUrl, e.g. https://ask.kleros.io, the same for every
  // event), else this conference site's /docs.
  var BASE = CFG.docsUrl ? CFG.docsUrl.replace(/\/+$/, '') : (CFG.siteUrl || location.origin).replace(/\/+$/, '') + '/docs';
  var mode = BOT ? 'tg' : 'page', cur = null;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function byId(id) { return PACKS.filter(function (p) { return p.id === id; })[0] || null; }
  function pageUrl(p) { return BASE + '#' + p.id; }
  function tgUrl(p) { return 'https://t.me/' + BOT + '?start=doc-' + p.id; }

  $('ev').textContent = CFG.edition ? 'Ask Kleros · ' + CFG.edition : 'Ask Kleros';
  if (BOT) { $('tab-tg').hidden = false; $('tg-note').hidden = false; }

  /* Index */
  PACKS.forEach(function (p, i) {
    var li = el('li'), a = el('a', 'q');
    a.href = '#' + p.id;
    a.appendChild(el('span', 'n', (i + 1) + ' · ' + p.segment));
    a.appendChild(el('span', 't', p.title));
    a.appendChild(el('span', 's', p.short));
    li.appendChild(a); $('qs').appendChild(li);
  });

  /* QR: drawn as SVG paths, so it stays sharp at any size and needs no image file. */
  function drawQr(text) {
    var q = qrcode(0, 'M'); q.addData(text); q.make();
    var n = q.getModuleCount(), pad = 2, size = n + pad * 2, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + pad) + ' ' + (r + pad) + 'h1v1h-1z';
    $('qr').innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="#1b003f" d="' + d + '"/></svg>';
    $('qr').setAttribute('aria-label', 'QR code for ' + text);
  }
  function setMode(m) {
    mode = BOT ? m : 'page';
    Array.prototype.forEach.call($('tabs').querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === mode ? 'true' : 'false'); });
    if (!cur) return;
    drawQr(mode === 'tg' ? tgUrl(cur) : pageUrl(cur));
    $('hand-p').textContent = mode === 'tg'
      ? 'Scan with your phone camera: Telegram opens and sends you this answer with its links.'
      : 'Scan to open this answer and its links on your phone.';
  }
  Array.prototype.forEach.call($('tabs').querySelectorAll('button'), function (b) {
    b.addEventListener('click', function () { setMode(b.getAttribute('data-k')); });
  });

  /* One pack */
  function show(p) {
    cur = p;
    $('index').hidden = !!p; $('pack').hidden = !p; $('back').hidden = !p;
    document.body.classList.toggle('in-pack', !!p);
    document.title = p ? p.short + ' · Ask Kleros' : 'Ask Kleros';
    if (!p) { window.scrollTo(0, 0); return; }
    $('p-seg').textContent = p.segment;
    $('p-title').textContent = p.title;
    $('p-ans').textContent = p.answer;
    $('p-prompt').hidden = !p.prompt;
    if (p.prompt) $('p-prompt-t').textContent = p.prompt;
    $('p-links').innerHTML = '';
    p.links.forEach(function (l) {
      var li = el('li'), a = el('a'), t = el('span');
      a.href = l.url; a.target = '_blank'; a.rel = 'noopener';
      t.appendChild(document.createTextNode(l.label));
      t.appendChild(el('small', null, l.url.replace(/^https?:\/\//, '').replace(/\/$/, '')));
      a.appendChild(t); a.appendChild(el('span', null, '↗'));
      li.appendChild(a); $('p-links').appendChild(li);
    });
    $('tg-link').hidden = !BOT; if (BOT) $('tg-link').href = tgUrl(p);
    $('more').innerHTML = '';
    PACKS.filter(function (o) { return o !== p; }).forEach(function (o) {
      var li = el('li'), a = el('a', null, o.short); a.href = '#' + o.id; li.appendChild(a); $('more').appendChild(li);
    });
    setMode(mode);
    window.scrollTo(0, 0);
  }
  // The jump link scrolls to the QR without touching the #pack in the address bar.
  $('jump').addEventListener('click', function (e) { e.preventDefault(); $('hand').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  function route() { show(byId(decodeURIComponent(location.hash.slice(1)))); }
  window.addEventListener('hashchange', route);
  route();

  function copy(text, btn, done) {
    var old = btn.textContent;
    var ok = function () { btn.textContent = done; setTimeout(function () { btn.textContent = old; }, 1600); };
    try { navigator.clipboard.writeText(text).then(ok, function () { btn.textContent = 'Select and copy it'; }); }
    catch (e) { btn.textContent = 'Select and copy it'; }
  }
  $('p-copy').addEventListener('click', function () { if (cur && cur.prompt) copy(cur.prompt, this, 'Copied'); });
  $('copy-link').addEventListener('click', function () { if (cur) copy(pageUrl(cur), this, 'Link copied'); });
})();
