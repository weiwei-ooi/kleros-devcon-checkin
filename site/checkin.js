(function () {
  var CFG = window.KLEROS_BOOTH_CONFIG || {};
  var ENDPOINT = String(CFG.endpoint || '').trim();
  var PHASE = CFG.phase === 'open' || CFG.phase === 'upcoming' ? CFG.phase : 'closed';
  var KIOSK = PHASE === 'open' && /[?&]kiosk=1\b/.test(location.search);
  var K_SELF = 'kleros_devcon_self', K_QUEUE = 'kleros_devcon_queue', K_BLOG = 'kleros_devcon_blog_queue';
  var K_CONNECT = 'kleros_devcon_connect_queue', K_DEMO = 'kleros_devcon_demo_leads', K_KIOSK = 'kleros_devcon_kiosk_key';
  // Answers that will never succeed on a retry: the item is dropped.
  var PERMANENT_ERRORS = ['bad request', 'invalid check-in', 'invalid email', 'kiosk unauthorised', 'invalid request'];
  var SMOOTH = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  var MERCH = CFG.merch || {}, TIERS = MERCH.tiers || [];
  var TG = CFG.telegram || {}, FOLLOW = CFG.follow || {}, QUIZ = window.KLEROS_QUIZ || [];
  var DOCS = 'https://docs.kleros.io';

  function $(id) { return document.getElementById(id); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function fill(s) {
    var v = { edition: CFG.edition, city: CFG.city, dates: (CFG.dates || {}).label, deleteBy: (CFG.privacy || {}).deleteBy, contact: (CFG.privacy || {}).contact };
    return String(s || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
  }
  function social(id) { return (CFG.socials || []).filter(function (s) { return s.id === id; })[0] || null; }
  function listText(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function announce(t) { $('status').textContent = t; }

  // Year-specific bits come from config.js and matching.js, so a new Devcon only needs settings changes.
  document.body.className = 'phase-' + PHASE;
  if (CFG.meta) {
    if (CFG.meta.title) document.title = CFG.meta.title;
    var desc = document.querySelector('meta[name=description]');
    if (desc && CFG.meta.description) desc.setAttribute('content', CFG.meta.description);
  }
  if (CFG.edition) {
    $('edition-badge').textContent = CFG.edition + (CFG.city ? ' · ' + CFG.city : '');
    $('ticket-kicker').textContent = 'Kleros · ' + CFG.edition;
  }
  if ((CFG.tagline || []).length) {
    var tl = $('tagline');
    tl.textContent = '';
    CFG.tagline.forEach(function (w, i) {
      if (i) { var dot = document.createElement('i'); dot.textContent = '·'; tl.appendChild(dot); }
      if (i === CFG.tagline.length - 1) { var b = document.createElement('b'); b.textContent = w; tl.appendChild(b); }
      else tl.appendChild(document.createTextNode(w));
    });
  }

  // ---- Closed or upcoming: thank-you page with Luma and the socials. No form, no network calls. ----
  var timers = [];
  function showPhase(phase, moved) {
    var blk = (phase === 'upcoming' ? CFG.upcoming : CFG.closed) || {}, luma = CFG.luma || {};
    timers.forEach(function (t) { clearInterval(t); clearTimeout(t); });
    clearTimeout(resetTimer); clearTimeout(statusTimer); clearInterval(clockTimer); doneRec = null;
    document.body.className = 'phase-' + phase;
    $('phase-kicker').textContent = blk.kicker || '';
    $('hero-title').textContent = fill(blk.title);
    $('hero-lede').textContent = fill(blk.text);
    if (luma.url) $('luma-cta').href = luma.url;
    $('luma-label').textContent = luma.label || '';
    $('luma-name').textContent = luma.name || '';
    $('socials-title').textContent = blk.socialsTitle || 'Find Kleros online';
    $('socials').textContent = '';
    (CFG.socials || []).forEach(function (s) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = s.label;
      li.appendChild(a); $('socials').appendChild(li);
    });
    $('form-view').hidden = true; $('done').hidden = true; $('kiosk-gate').hidden = true;
    $('phase-view').hidden = false;
    if (moved) { window.scrollTo({ top: 0 }); $('hero-title').focus({ preventScroll: true }); }
  }
  if (PHASE !== 'open') { showPhase(PHASE); return; }

  // ---- Open: the check-in ----
  // Records and queue items from another event never reach this year's backend.
  (function () {
    var me = store(K_SELF);
    if (me && me.event !== CFG.event) store(K_SELF, null);
    [K_QUEUE, K_BLOG, K_CONNECT].forEach(function (k) {
      var q = store(k) || [];
      if (q.length) store(k, q.filter(function (x) { return x && x.event === CFG.event; }));
    });
  })();

  if (CFG.slogan) $('slogan').textContent = CFG.slogan;
  if (CFG.hero && CFG.hero.lede) {
    var lede = $('lede');
    lede.textContent = CFG.hero.lede + ' ';
    if (CFG.hero.ledeEm) { var em = document.createElement('em'); em.textContent = CFG.hero.ledeEm; lede.appendChild(em); }
  }
  KLEROS_USE_CASES.filter(function (u) { return u.focus; }).forEach(function (u) {
    var li = document.createElement('li'); li.textContent = u.short; $('lanes').appendChild(li);
  });
  ((CFG.privacy || {}).notice || []).forEach(function (n) {
    var p = document.createElement('p'), b = document.createElement('b');
    b.textContent = n[0] + ':';
    p.appendChild(b); p.appendChild(document.createTextNode(' ' + fill(n[1])));
    $('privacy').appendChild(p);
  });

  function options(sel, list) {
    list.forEach(function (t) { var o = document.createElement('option'); o.value = o.textContent = String(t); sel.appendChild(o); });
  }
  options($('position'), ROLE_OPTIONS);
  options($('teamSize'), TEAM_SIZES);
  var y0 = parseInt(String((CFG.dates || {}).start || '').slice(0, 4), 10) || new Date().getFullYear(), years = [];
  for (var y = y0; y <= y0 + 6; y++) years.push(y);
  options($('gradYear'), years);

  function setStudent(on) {
    $('work-fields').hidden = on; $('student-fields').hidden = !on;
    ['company', 'position', 'teamSize', 'university', 'gradYear'].forEach(function (f) { setInvalid(f, false); });
  }
  $('student').addEventListener('change', function () { setStudent($('student').checked); });
  // A browser can restore the tick on reload or Back without a change event.
  setStudent($('student').checked);
  window.addEventListener('pageshow', function () { setStudent($('student').checked); });

  // The focus use cases get large cards (pick one, required); everything else in INTEREST_TO_USE_CASE becomes a chip.
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var CARDS = KLEROS_USE_CASES.filter(function (u) { return u.focus && u.card; }).map(function (u) { return u.card; });
  function pickFocus(b) {
    var on = b.getAttribute('aria-pressed') !== 'true';
    $('focus').querySelectorAll('.fcard').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    setInvalid('interests', false);
  }
  CARDS.concat([{ label: 'Others', title: 'Others', sub: 'Something else? Pick this one.', icon: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', wide: true }]).forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'fcard' + (c.wide ? ' wide' : ''); b.setAttribute('aria-pressed', 'false'); b.setAttribute('data-v', c.label);
    b.innerHTML = SVG + c.icon + '</svg>' + (c.wide ? '<div><b></b><span></span></div>' : '<b></b><span></span>');
    b.querySelector('b').textContent = c.title;
    b.querySelector('span').textContent = c.sub;
    b.onclick = function () { pickFocus(b); };
    $('focus').appendChild(b);
  });
  var cardLabels = CARDS.map(function (c) { return c.label; });
  Object.keys(INTEREST_TO_USE_CASE).forEach(function (label) {
    if (cardLabels.indexOf(label) >= 0) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = label; b.setAttribute('aria-pressed', 'false'); b.setAttribute('data-v', label);
    b.onclick = function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); };
    $('chips').appendChild(b);
  });

  // ---- Merch ladder above the form ----
  function tint(el, t) { el.className = (el.className ? el.className + ' ' : '') + 't-' + t.id; if (t.color) el.style.setProperty('--tc', t.color); }
  function short(t) { return t.short || t.reward; }
  function thumbs(imgs) {
    var box = document.createElement('div');
    box.className = 'thumbs';
    [].concat(imgs || []).slice(0, 3).forEach(function (src) {
      var im = document.createElement('img');
      im.src = src; im.alt = ''; im.width = im.height = 60;
      box.appendChild(im);
    });
    return box;
  }
  if (TIERS.length) {
    var rows = TIERS.map(function (t) { return { tier: t, name: t.name, reward: t.reward, how: t.how, img: t.img }; });
    if (MERCH.free) rows.unshift({ name: 'Everyone', reward: MERCH.free.reward, how: MERCH.free.how, img: MERCH.free.img });
    rows.forEach(function (r) {
      var li = document.createElement('li');
      if (r.tier) tint(li, r.tier); else li.className = 't-free';
      li.innerHTML = '<div><b><em></em> · <span></span></b><span class="how"></span></div>';
      li.insertBefore(thumbs(r.img), li.firstChild);
      li.querySelector('em').textContent = r.name;
      li.querySelector('b span').textContent = r.reward;
      li.querySelector('.how').textContent = r.how || '';
      $('tier-list').appendChild(li);
    });
    var later = TIERS.slice(1).map(function (t) { return t.name; });
    if (MERCH.title) $('tiers-title').textContent = MERCH.title;   // a conference can retitle the merch box (merch.title)
    if (MERCH.fine) $('tiers-fine').textContent = MERCH.fine;
    else $('tiers-fine').textContent = 'Check in below for ' + TIERS[0].name + '.' +
      (later.length ? ' ' + listText(later) + (later.length === 1 ? ' unlocks' : ' unlock') + ' on the next screen.' : '') +
      (MERCH.note ? ' ' + MERCH.note + '.' : '');
    $('tiers').hidden = false;
  }

  // ---- Validation (rules from matching.js) ----
  function clean(v) { return (v || '').trim().replace(/\s+/g, ' '); }
  function setInvalid(f, bad, msg) {
    var box = document.querySelector('[data-f="' + f + '"]'), base = f === 'email' ? 'email-hint' : '';   // the field's own hint stays
    var ctls = f === 'interests' ? $('focus').querySelectorAll('.fcard') : [$(f)];
    if (!box) return bad;
    if (msg) $(f + '-error').textContent = msg;
    box.classList.toggle('invalid', !!bad);
    Array.prototype.forEach.call(ctls, function (ctl) {
      if (!ctl) return;
      if (bad) { ctl.setAttribute('aria-invalid', 'true'); ctl.setAttribute('aria-describedby', (base ? base + ' ' : '') + f + '-error'); }
      else {
        ctl.removeAttribute('aria-invalid');
        if (base) ctl.setAttribute('aria-describedby', base); else ctl.removeAttribute('aria-describedby');
      }
    });
    return bad;
  }
  ['name', 'company', 'university', 'email', 'linkedin', 'x'].forEach(function (f) { $(f).addEventListener('input', function () { setInvalid(f, false); }); });
  ['position', 'teamSize', 'gradYear'].forEach(function (f) { $(f).addEventListener('change', function () { setInvalid(f, false); }); });
  var EMAIL_ERRORS = {
    format: 'That email looks off. Mind checking it?',
    tld: 'Check the ending of your email.',
    domain: 'That address can’t receive email. Use your real one.'
  };
  // "Did you mean …?" for common domain typos. Never blocks the check-in.
  function suggest() {
    var s = emailSuggest(clean($('email').value)), btn = $('email-suggest');
    btn.hidden = !s;
    if (s) { btn.querySelector('b').textContent = s; btn.setAttribute('data-v', s); announce('Did you mean ' + s + '?'); }
  }
  $('email').addEventListener('change', suggest);
  $('email').addEventListener('input', function () { $('email-suggest').hidden = true; });
  $('email-suggest').onclick = function () {
    $('email').value = this.getAttribute('data-v'); this.hidden = true; setInvalid('email', false); $('email').focus();
  };
  $('building').addEventListener('input', function () {
    var n = $('building').value.trim().length;
    $('building-hint').hidden = !(n > 0 && n < 40);
  });

  function validate(d) {
    var first = null;
    function check(f, bad, msg) { if (setInvalid(f, bad, msg) && !first) first = f; }
    var ep = d.email ? emailProblem(d.email) : 'empty';
    check('name', !d.name);
    if (d.student) {
      check('university', !d.university);
      check('gradYear', !d.gradYear);
    } else {
      check('company', companyProblem(d.company) !== '');
      check('position', !d.position);
      check('teamSize', !d.teamSize);
    }
    check('email', !!ep, EMAIL_ERRORS[ep] || 'Please add your email.');
    if (ep === 'tld') suggest();
    else if (!ep) suggest();
    check('linkedin', d.liSlug === null);
    check('x', d.xHandle === null);
    check('interests', !d.focus);
    if (first) {
      announce($(first + '-error').textContent);
      var el = document.querySelector('[data-f="' + first + '"]');
      el.scrollIntoView({ behavior: SMOOTH, block: 'center' });
      var input = el.querySelector('input,select,textarea,.fcard');
      if (input) setTimeout(function () { input.focus({ preventScroll: true }); }, 250);
    }
    return !first;
  }

  // 6 characters from 32 (about a billion codes). The server keeps it if unused, else picks its own.
  function ticketCode() {
    var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    var r = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint8Array(6)) : [0, 0, 0, 0, 0, 0].map(function () { return Math.random() * 256; });
    for (var i = 0; i < 6; i++) s += a[r[i] % a.length];
    return 'K-' + s;
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  // ---- Sending ----
  // Offline-first: every check-in goes to a local queue and leaves it once the backend answers for good
  // (saved, or refused in a way a retry can't fix). The server dedupes on `id`, so retries are safe.
  var inflight = null, net = '', closedNow = false;
  function unqueue(k, id, key) { store(k, (store(k) || []).filter(function (x) { return x[key] !== id; })); }
  function retryLater(id) {
    var q = store(K_QUEUE) || [];
    q.forEach(function (x) {
      if (x.id !== id) return;
      x.tries = (x.tries || 0) + 1;
      x.next = Date.now() + Math.min(600000, 20000 * Math.pow(2, x.tries));
    });
    store(K_QUEUE, q);
  }
  function post(body) {
    return fetch(ENDPOINT, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  }
  function payloadOf(item) {
    var o = {};
    Object.keys(item).forEach(function (k) { if (k !== 'tries' && k !== 'next') o[k] = item[k]; });
    o.kiosk = item.kiosk ? kioskKey() : '';
    return o;
  }
  // A refused check-in: the ticket on this phone says so, now and after a reload.
  function markRejected(id) {
    if (doneRec && doneRec.id === id) { doneRec.rejected = true; keep(doneRec); renderMerch(doneRec); return; }
    var me = !KIOSK && store(K_SELF);
    if (me && me.id === id) { me.rejected = true; store(K_SELF, me); }
  }
  function send(item) {
    if (item.kiosk && !kioskKey()) return Promise.resolve();   // waits in the queue until staff enter the key
    return post(payloadOf(item)).then(function (r) {
      return r.json().then(function (res) {
        res = res || {};
        if (res.closed) {
          unqueue(K_QUEUE, item.id, 'id'); closedNow = true;
          var me = store(K_SELF);
          if (me && me.id === item.id) store(K_SELF, null);   // never saved: a reload must not show it as a ticket
          return;
        }
        if (res.ok) { unqueue(K_QUEUE, item.id, 'id'); net = ''; savedAnswer(item, res); return; }
        // A new kiosk key: the check-in stays queued and goes out once staff enter it.
        if (res.error === 'kiosk unauthorised') { kioskLock(); return; }
        if (PERMANENT_ERRORS.indexOf(res.error) >= 0) { unqueue(K_QUEUE, item.id, 'id'); markRejected(item.id); return; }
        net = 'server'; retryLater(item.id);
      }, function () { net = 'server'; retryLater(item.id); });
    }, function () { net = 'offline'; retryLater(item.id); });
  }
  function flush(now) {
    if (inflight) return inflight;
    var q = store(K_QUEUE) || [];
    if (!q.length) return Promise.resolve(0);
    if (!ENDPOINT) { // demo mode: keep on device so admin.html can show them
      store(K_DEMO, (store(K_DEMO) || []).concat(q.map(payloadOf))); store(K_QUEUE, []); return Promise.resolve(0);
    }
    var due = q.filter(function (x) { return now || !x.next || x.next <= Date.now(); }), tried = due.map(function (x) { return x.id; });
    // One at a time, and one stuck item never blocks the ones behind it.
    inflight = due.reduce(function (p, item) { return p.then(function () { return send(item); }); }, Promise.resolve())
      .then(function () {
        inflight = null;
        if (closedNow) { showPhase('closed', true); return 0; }
        var left = store(K_QUEUE) || [];
        // Check-ins added while this pass was running go out straight away.
        return left.some(function (x) { return tried.indexOf(x.id) < 0 && !x.next; }) ? flush(now) : left.length;
      }, function () { inflight = null; return (store(K_QUEUE) || []).length; });
    return inflight;
  }
  // The Connect form's queue (same item format as connect.js), sent from here too while the ticket is open.
  var connectBusy = false;
  function flushConnect() {
    var q = store(K_CONNECT) || [];
    if (!ENDPOINT || connectBusy || !q.length) return;
    connectBusy = true;
    q.reduce(function (p, d) {
      return p.then(function () {
        return post(d).then(function (r) { return r.json(); }).then(function (res) {
          res = res || {};
          if (res.ok || res.closed || PERMANENT_ERRORS.indexOf(res.error) >= 0) unqueue(K_CONNECT, d.rid, 'rid');
        }, function () {});
      });
    }, Promise.resolve()).then(function () { connectBusy = false; });
  }
  // Blog box → Kleros blog (Ghost members API, which accepts sign-ups from other sites). Ghost emails the
  // visitor a confirm link, so nobody is subscribed without clicking it. Queued like check-ins, so bad wifi
  // only delays it. Skipped in demo mode so review copies never send real emails.
  var BLOG = CFG.blog && CFG.blog.url ? CFG.blog : null, blogBusy = false;
  function blogSignup(s) {
    var api = BLOG.url.replace(/\/$/, '') + '/members/api/';
    return fetch(api + 'integrity-token/')
      .then(function (r) { if (!r.ok) throw new Error('token ' + r.status); return r.text(); })
      .then(function (token) {
        return fetch(api + 'send-magic-link/', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: s.email, name: s.name, emailType: 'signup', labels: BLOG.label ? [BLOG.label] : [], integrityToken: token })
        });
      })
      .then(function (r) {
        // Sent, or refused for good (e.g. an address Ghost won't accept). Rate-limited (429) or down: try again later.
        if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) unqueue(K_BLOG, s.email, 'email');
      })
      .catch(function () {});
  }
  function flushBlog() {
    var q = store(K_BLOG) || [];
    if (!BLOG || !ENDPOINT || blogBusy || !q.length) return;
    blogBusy = true;
    q.reduce(function (p, s) { return p.then(function () { return blogSignup(s); }); }, Promise.resolve())
      .then(function () { blogBusy = false; });
  }
  function syncAll(now) { flushBlog(); flushConnect(); return flush(now); }

  window.addEventListener('online', function () { syncAll(true).then(syncLabel); });
  timers.push(setInterval(function () {
    syncAll().then(syncLabel);
    if (doneRec && doneRec.synced === false) syncStatus();   // a merch step that didn't reach the backend yet
  }, 20000));

  var lastSync = '';
  function syncLabel() {
    var s = $('sync'), rec = doneRec;
    if (!rec) return;
    var item = (store(K_QUEUE) || []).filter(function (x) { return x.id === rec.id; })[0];
    s.className = 'sync';
    if (!ENDPOINT) s.textContent = 'Demo mode: saved on this device';
    else if (rec.rejected) s.textContent = 'Couldn’t save this. Please show this screen to the Kleros team.';
    else if (!item) { s.textContent = '✓ Saved'; s.className = 'sync ok'; }
    else if ((item.tries || 0) >= 5) s.textContent = 'Couldn’t save yet. Please show this screen to the Kleros team.';
    else if (net === 'offline') s.textContent = 'Saved on this phone. Will sync when you’re online.';
    else if (net === 'server') s.textContent = 'Saving is taking longer than usual. We’ll keep trying.';
    else s.textContent = 'Saving…';
    if (s.textContent !== 'Saving…' && s.textContent !== lastSync) { lastSync = s.textContent; announce(lastSync); }
  }

  // ---- Final screen: what Kleros offers for this person, from their role, company, picks and own words ----
  function setGo(el, uc) { el.textContent = ((uc && uc.linkText) || 'Read the Kleros docs') + ' →'; el.href = (uc && uc.link) || DOCS; }
  function useCaseByLabel(label) { return KLEROS_USE_CASES.filter(function (u) { return u.label === label; })[0] || null; }
  function iconFor(id) {
    var uc = useCaseById(id);
    if (uc && uc.card) return uc.card.icon;
    var c = KLEROS_USE_CASES.filter(function (u) { return u.card && INTEREST_TO_USE_CASE[u.card.label] === id; })[0];
    return c ? c.card.icon : '';
  }
  // Always surface the headline areas; the visitor's own match is shown above, so skip it here.
  function renderShowcase(skip) {
    var box = $('also-list');
    box.querySelectorAll('.uc-row').forEach(function (r) { r.parentNode.removeChild(r); });
    KLEROS_USE_CASES.filter(function (u) { return u.showcase; }).forEach(function (uc) {
      if (skip.indexOf(uc.id) >= 0) return;
      var a = document.createElement('a');
      a.className = 'uc-row'; a.href = uc.link; a.target = '_blank'; a.rel = 'noopener';
      a.innerHTML = SVG + iconFor(uc.id) + '</svg><div><b></b><span></span></div><i aria-hidden="true">→</i>';
      a.querySelector('b').textContent = uc.label;
      a.querySelector('span').textContent = uc.tagline || uc.pitch;
      box.appendChild(a);
    });
    box.hidden = !box.querySelector('.uc-row');
  }
  function renderForYou(rec, m) {
    var noun = ROLE_NOUN[rec.position] || '', co = String((rec.student ? rec.university : rec.company) || '').trim();
    var at = co && !companyProblem(co) ? ' at ' + co : '';
    $('fy-intro').textContent = noun ? 'Here’s where Kleros fits for ' + noun + at + '.' : 'Here’s where Kleros fits for you' + at + '.';

    var top = useCaseById(m.primaryId);
    $('m-kicker').textContent = 'Best fit';
    $('m-title').textContent = m.primary;
    $('m-pitch').textContent = m.pitch;
    setGo($('m-go'), top);
    // Their own words, quoted back.
    $('m-said').hidden = !rec.building;
    if (rec.building) { $('m-said-label').textContent = 'You’re working on'; $('m-said-text').textContent = '“' + rec.building + '”'; }
    // Why this match, in plain words.
    var picked = (rec.interests || []).filter(function (i) { return INTEREST_TO_USE_CASE[i] === m.primaryId; });
    // Keyword hits, minus words that only came from their company name.
    var hits = ((/mentions ([^;]+)/.exec(m.reasons || '') || [])[1] || '').split(', ').filter(function (k) {
      return k && String(co).toLowerCase().indexOf(k) < 0;
    }).join(', ');
    var why = [];
    if (picked.length) why.push('You picked ' + picked.join(' and '));
    if (hits) why.push((why.length ? 'you' : 'You') + ' mentioned ' + hits);
    $('m-why').textContent = why.length ? why.join(' · ') + '.' : '';
    $('m-why').hidden = !why.length;

    // "Also relevant": another area they picked themselves comes first, then the engine's runner-up.
    var otherPick = (rec.interests || []).map(function (i) { return INTEREST_TO_USE_CASE[i]; }).filter(function (id) { return id && id !== m.primaryId; })[0];
    var second = otherPick ? useCaseById(otherPick) : m.secondary ? useCaseByLabel(m.secondary) : null;
    $('fy-second').hidden = !second;
    if (second) { $('s2-title').textContent = second.label; $('s2-pitch').textContent = second.pitch; setGo($('s2-go'), second); }

    var tip = ROLE_TIP[rec.position] || ROLE_TIP_DEFAULT;
    // Never the same link twice on one screen.
    var alt = tip.alt || { link: DOCS + '/products/overview', go: 'All Kleros products' };
    if (top && tip.link === top.link) tip = { kicker: tip.kicker, title: tip.title, text: tip.text, link: alt.link, go: alt.go };
    $('r-kicker').textContent = tip.kicker; $('r-title').textContent = tip.title; $('r-text').textContent = tip.text;
    $('r-go').textContent = tip.go + ' →'; $('r-go').href = tip.link;
    $('fy-role').hidden = false;

    $('foryou').hidden = false;
    renderShowcase([m.primaryId, second ? second.id : '']);
  }

  function renderHubs() {
    var h = CFG.hubs;
    if (!h || h.show === false || !(h.list || []).length) { $('session').hidden = true; return; }
    $('s-kicker').textContent = h.kicker || '';
    $('s-day').textContent = (CFG.dates || {}).label || '';
    $('s-title').textContent = h.title || '';
    var list = $('s-list');
    list.textContent = '';
    h.list.forEach(function (hub) {
      var li = document.createElement('li');
      var b = document.createElement('b'); b.textContent = hub.name;
      var d = document.createElement('span'); d.textContent = hub.about;
      li.appendChild(b); li.appendChild(d); list.appendChild(li);
    });
    var meta = $('s-meta');
    meta.textContent = '';
    var note = document.createElement('span'); note.className = 'tbc';
    note.textContent = [CFG.venue, h.note].filter(Boolean).join(' · ');
    meta.appendChild(note);
    $('session').hidden = false;
  }

  function renderBlog(rec) {
    if (!BLOG || !rec.newsletter) { $('blog').hidden = true; return; }
    $('blog-text').textContent = ENDPOINT ? 'Check your inbox: the Kleros blog sent you a link to confirm your subscription.'
      : 'Demo mode: no subscription email is sent.';
    $('blog-go').hidden = true;
    $('blog').hidden = false;
  }

  var sx = social('x'), stg = social('telegram'), sblog = social('blog');
  if (stg) $('link-telegram').href = stg.url;
  if (sx) $('link-x').href = sx.url;
  if (sblog) $('blog-link').href = sblog.url;

  // ---- Merch tiers ----
  // The ladder comes from config.js: each tier needs a set of steps (MERCH_STEPS). X and LinkedIn count on tap,
  // Telegram is checked by the bot, Kleros 101 on this page, Connect by the backend. The server's tier wins.
  function merchOf(rec) { return rec.merch || (rec.merch = { x: false, li: false, quiz: false, wrong: 0, tg: '', tgUser: '', tgSince: 0, connect: false, claimed: '', given: false, givenAt: 0 }); }
  function doneOf(m) { return { checkin: !m.claimed, telegram: m.tg === 'joined', x: !!m.x, linkedin: !!m.li, quiz: !!m.quiz, connect: !!m.connect }; }
  function tierOf(rec) {
    var m = merchOf(rec);
    if (m.claimed) return 0;
    if (typeof m.tierIndex === 'number' && rec.synced !== false) return Math.min(m.tierIndex, TIERS.length);
    return merchTier(doneOf(m), TIERS);
  }
  function keep(rec) { if (!KIOSK) store(K_SELF, rec); }
  function tgWaiting(m) { return m.tg !== 'joined' && m.tg !== 'offline' && !!m.tgSince && Date.now() - m.tgSince < 15 * 60000; }
  function tgText(m) {
    if (m.tg === 'joined') return 'Joined' + (m.tgUser ? ' as ' + m.tgUser : '');
    if (m.tg === 'offline') return 'The Telegram check isn’t switched on yet. Ask the Kleros team.';
    if (m.tg === 'error') return 'Couldn’t check the group just now. Tap Verify again in a minute.';
    if (m.tg === 'not_member') return 'Not in the group yet. Join it, then tap “I’ve joined” in the bot chat.';
    if (tgWaiting(m)) return 'Waiting for @' + (TG.bot || 'our bot') + '… Tap Start in Telegram, then come back here.';
    return 'Join the group, then verify: our bot checks it in seconds.';
  }
  // Each step above the first tier, in order, with the tier where it first counts.
  var STEPS = [], STEP_TIER = {};
  TIERS.forEach(function (t, i) {
    (t.needs || []).forEach(function (s) {
      if (s === 'checkin' || STEPS.indexOf(s) >= 0) return;
      STEPS.push(s); STEP_TIER[s] = t;
    });
  });
  var QUIZ_TIER = STEP_TIER.quiz || null;
  var TODO = {
    telegram: 'join the Telegram', x: 'follow Kleros on X', linkedin: 'follow Kleros on LinkedIn',
    quiz: 'get all ' + (QUIZ.length || 3) + ' Kleros 101 questions right', connect: ((MERCH.steps || {}).connect || {}).todo || 'tell the team what you’re building'
  };
  function handleOf(url, fallback) { var h = String(url || '').replace(/\/+$/, '').split('/').pop(); return h ? '@' + h.replace(/^@/, '') : fallback; }
  function btn(id, text, href, alt) {
    var a = document.createElement('a');
    a.className = 'btn' + (alt ? ' alt' : ''); a.id = id; a.textContent = text; a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function buildSteps() {
    var ol = $('steps');
    ol.textContent = '';
    var first = document.createElement('li');
    first.className = 'step done';
    first.innerHTML = '<span class="tick" aria-hidden="true"></span><div><b>Check in</b></div>';
    ol.appendChild(first);
    STEPS.forEach(function (s) {
      var li = document.createElement('li'), t = STEP_TIER[s], acts = document.createElement('div');
      var own = (MERCH.steps || {})[s] || {};   // a conference can reword a step in config.js (merch.steps)
      var title = own.title || { telegram: 'Join the Kleros Telegram', x: 'Follow Kleros on X', linkedin: 'Follow Kleros on LinkedIn', quiz: 'Kleros 101', connect: 'Tell the team what you’re building' }[s] || s;
      var sub = own.sub || { telegram: '', x: handleOf(FOLLOW.x, '@kleros_io'), linkedin: 'Kleros', quiz: '', connect: 'Building something? A few lines and the right person follows up.' }[s] || '';
      li.className = 'step' + (s === 'telegram' ? ' wide' : ''); li.id = 'st-' + s;
      tint(li, t);
      li.innerHTML = '<span class="tick" aria-hidden="true"></span><div><b></b><small></small></div>';
      li.querySelector('b').textContent = title;
      var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = t.name;
      li.querySelector('b').appendChild(tag);
      li.querySelector('small').textContent = sub;
      li.querySelector('small').id = s + '-status';
      acts.className = 'acts';
      if (s === 'telegram') {
        acts.appendChild(btn('tg-join', '1 · Join the group', TG.group || 'https://t.me/kleros', true));
        acts.appendChild(btn('tg-go', '2 · Verify with our bot', 'https://t.me/' + (TG.bot || '')));
      } else if (s === 'x') acts.appendChild(btn('x-go', 'Follow', FOLLOW.x || (sx && sx.url) || 'https://x.com'));
      else if (s === 'linkedin') acts.appendChild(btn('li-go', 'Follow', FOLLOW.linkedin || 'https://www.linkedin.com'));
      else if (s === 'quiz') acts.appendChild(btn('quiz-go', 'Start', '#quiz'));
      else if (s === 'connect') acts.appendChild(btn('connect-go', own.button || 'Connect', 'connect.html'));
      li.appendChild(acts);
      ol.appendChild(li);
    });
    $('ladder').textContent = '';
    TIERS.forEach(function (t) { var i = document.createElement('i'); tint(i, t); $('ladder').appendChild(i); });
    if ($('x-go')) $('x-go').addEventListener('click', function () { stepDone('x'); });
    if ($('li-go')) $('li-go').addEventListener('click', function () { stepDone('li'); });
    if ($('quiz-go')) $('quiz-go').addEventListener('click', function (e) { e.preventDefault(); $('quiz').scrollIntoView({ behavior: SMOOTH, block: 'start' }); });
    if ($('tg-go')) $('tg-go').addEventListener('click', function (e) {
      var rec = doneRec;
      if (!rec) return;
      var m = merchOf(rec);
      m.tgSince = Date.now(); keep(rec); renderMerch(rec);
      if (!ENDPOINT) {   // demo mode: no bot behind it
        e.preventDefault();
        setTimeout(function () { if (doneRec === rec) { m.tg = 'joined'; m.tgUser = '(demo)'; keep(rec); renderMerch(rec); renderQuiz(rec); } }, 1500);
        return;
      }
      clearTimeout(statusTimer); statusTimer = setTimeout(syncStatus, 2500);
    });
  }
  buildSteps();
  $('link-x').addEventListener('click', function () { stepDone('x'); });
  if (QUIZ_TIER) $('q-kicker').textContent = 'Kleros 101 · ' + QUIZ_TIER.name + ' tier';
  if (QUIZ.length) $('q-intro-text').textContent = QUIZ.length + ' quick questions on how Kleros settles disputes. ' +
    (QUIZ_TIER ? 'Get all ' + QUIZ.length + ' right for ' + QUIZ_TIER.name + '. ' : '') + 'Pick a wrong answer and we’ll explain why, then you try again.';
  $('q-dots').textContent = '';
  QUIZ.forEach(function () { $('q-dots').appendChild(document.createElement('i')); });

  var CLAIMED = {
    email: 'This email already checked in with us. Good to see you again!',
    x: 'This X account already checked in with us. Good to see you again!',
    linkedin: 'This LinkedIn profile already checked in with us. Good to see you again!',
    telegram: 'This Telegram account already unlocked merch on another check-in. Good to see you again!'
  };
  var doneRec = null, shownTier = 0, shownState = '';
  function renderMerch(rec) {
    var m = merchOf(rec), tier = tierOf(rec), t = $('ticket'), n = TIERS.length;
    var review = m.claimed === 'review', claimed = !!m.claimed && !review, rejected = !!rec.rejected;
    $('t-tier-row').hidden = !n;
    $('levelup').hidden = !n || !!m.claimed || rejected || KIOSK || !STEPS.length;
    $('quiz').hidden = !!m.claimed || rejected || KIOSK || !QUIZ.length;
    // a duplicate keeps the card (play for fun) but must not be promised merch
    $('game-cta').hidden = KIOSK || CFG.curate === false;   // a conference without the Curate game sets curate: false
    $('game-cta').querySelector('small').textContent = claimed ? 'Play the 90-second Curate game, just for fun: your merch went with your first check-in.' : 'Play the 90-second Curate game and win merch.';
    $('t-live').hidden = $('t-code').hidden = claimed;
    $('t-hint').hidden = review || rejected;
    t.style.removeProperty('--tc');
    if (!n) return;   // no tiers configured: the plain ticket
    if (rejected) {
      t.setAttribute('data-tier', 'review');
      $('t-img').hidden = true;
      $('t-tier').textContent = 'Not saved';
      $('t-reward').textContent = 'Please show this screen to the Kleros team.';
      if (shownState !== 'rejected') announce('Not saved. Please show this screen to the Kleros team.');
      shownState = 'rejected';
      return;
    }
    $('t-redeem').hidden = claimed || rejected || !!m.given || KIOSK || !ENDPOINT;   // Check at booth: staff look, then hold
    if (m.given) {
      t.setAttribute('data-tier', 'given');
      $('t-img').hidden = true;
      $('levelup').hidden = $('quiz').hidden = true;
      $('t-live').hidden = $('t-code').hidden = true;
      $('t-tier').textContent = (MERCH.collected || {}).title || 'Merch collected ✓';
      $('t-reward').textContent = m.givenAt ? 'Handed over at ' + new Date(m.givenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '. Enjoy!' : 'Handed over at the booth. Enjoy!';
      $('t-hint').hidden = false;
      $('t-hint').textContent = (MERCH.collected || {}).hint || 'Wear it well, and come back to talk to us any time.';
      if (shownState !== 'given') announce('Merch collected.');
      shownState = 'given';
      return;
    }
    if (claimed || review) {
      t.setAttribute('data-tier', claimed ? 'claimed' : 'review');
      $('t-img').hidden = true;
      $('t-tier').textContent = claimed ? (MERCH.again || {}).title || 'You’re already in!' : 'See the team at the booth';
      $('t-reward').textContent = claimed ? CLAIMED[m.claimed] || CLAIMED.email : 'We need a quick look before merch. Show this screen at the booth.';
      $('t-hint').textContent = (MERCH.again || {}).hint || 'Stay and talk to us: ask how Kleros settles disputes.';
      if (shownState !== m.claimed) announce(claimed ? $('t-tier').textContent + ' ' + $('t-reward').textContent : 'See the team at the booth before merch.');
      shownState = m.claimed;
      return;
    }
    var cur = TIERS[Math.max(tier, 1) - 1], pics = thumbs(cur.img);
    t.setAttribute('data-tier', cur.id);
    if (cur.color) t.style.setProperty('--tc', cur.color);
    pics.id = 't-img';
    $('t-img').parentNode.replaceChild(pics, $('t-img'));
    $('t-tier').textContent = tier ? cur.name + ' tier' : 'Checked in';
    $('t-reward').textContent = tier ? cur.reward : 'Level up below for ' + short(cur);
    $('t-hint').textContent = 'Show this screen at the booth to claim your merch';
    if (shownTier && tier > shownTier) { t.classList.remove('bump'); void t.offsetWidth; t.classList.add('bump'); announce(cur.name + ' tier unlocked: ' + cur.reward + '.'); }
    shownTier = tier; shownState = '';

    $('lu-count').textContent = 'Tier ' + tier + ' of ' + n;
    $('ladder').querySelectorAll('i').forEach(function (i, k) { i.classList.toggle('on', k < tier); });
    var next = $('lu-next'), d = doneOf(m), goal = TIERS[tier];
    function line(lead, bold, rest) {
      var b = document.createElement('b'); b.textContent = bold;
      next.textContent = ''; next.appendChild(document.createTextNode(lead)); next.appendChild(b); next.appendChild(document.createTextNode(rest));
    }
    if (!goal) line('Top tier! Show this screen for ', short(TIERS[n - 1]), '.');
    else {
      var todo = (goal.needs || []).filter(function (s) { return s !== 'checkin' && !d[s]; });
      if (todo.indexOf('x') >= 0 && todo.indexOf('linkedin') >= 0) todo.splice(todo.indexOf('x'), 2, 'xli');
      todo = todo.map(function (s) { return s === 'xli' ? 'follow Kleros on X and LinkedIn' : TODO[s] || s; });
      line(todo.length === 1 ? 'One more step to ' : 'Unlock ', goal.name + ' (' + short(goal) + ')', todo.length ? ': ' + listText(todo) + '.' : '.');
    }
    STEPS.forEach(function (s) { var li = $('st-' + s); if (li) li.classList.toggle('done', !!d[s]); });
    if ($('telegram-status')) $('telegram-status').textContent = tgText(m);
    if ($('quiz-status')) $('quiz-status').textContent = m.quiz ? 'Passed' : 'Get all ' + (QUIZ.length || 3) + ' questions right';
    if ($('connect-status') && m.connect) $('connect-status').textContent = 'Sent. The team will follow up.';
  }

  // Hold-to-redeem. The booth staff hold the button on the visitor's ticket for 1.2 s as they hand the merch over;
  // the backend marks Merch given, and every later look at this ticket (or a screenshot of the old one) shows it.
  var holdTimer = null, redeeming = false;
  function holdStart(e) {
    var b = $('t-redeem');
    if (redeeming || b.disabled || !doneRec) return;
    if (e && e.preventDefault) e.preventDefault();
    b.classList.add('holding');
    $('t-redeem-lbl').textContent = 'Keep holding…';
    holdTimer = setTimeout(redeemNow, 1200);
  }
  function holdEnd() {
    if (redeeming) return;
    clearTimeout(holdTimer);
    $('t-redeem').classList.remove('holding');
    $('t-redeem-lbl').textContent = 'Kleros team: hold to hand over';
  }
  function redeemNow() {
    var rec = doneRec, b = $('t-redeem');
    if (!rec) return;
    redeeming = true; b.disabled = true;
    $('t-redeem-lbl').textContent = 'Saving…';
    post({ action: 'redeem', id: rec.id })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.ok) throw new Error(res && res.error || 'failed');
        applyStatus(rec, res);
        var m = merchOf(rec);
        m.given = true; m.givenAt = m.givenAt || Date.now();
        keep(rec); renderMerch(rec);
      })
      .catch(function (err) {
        $('t-redeem-lbl').textContent = /Already claimed/.test(String(err && err.message)) ? 'Already claimed on another check-in' : 'Not saved: hold again';
        b.disabled = false;
      })
      .then(function () { redeeming = false; b.classList.remove('holding'); });
  }
  (function () {
    var b = $('t-redeem');
    if (!b) return;
    ['pointerdown'].forEach(function (ev) { b.addEventListener(ev, holdStart); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, holdEnd); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) holdStart(e); });
    b.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') holdEnd(); });
  })();

  // X and LinkedIn count on tap (can't be checked without paid APIs). Telegram is checked by the bot.
  function stepDone(k) {
    var rec = doneRec;
    if (!rec || merchOf(rec)[k] || KIOSK) return;
    merchOf(rec)[k] = true; rec.synced = false;
    keep(rec); renderMerch(rec); syncStatus();
  }

  // What the backend knows: the ticket, Telegram (from the bot), steps, the tier, or a claim.
  function applyStatus(rec, res) {
    var m = merchOf(rec), s = res.steps || {};
    if (res.ticket) rec.ticket = res.ticket;
    if (res.claimed !== undefined) m.claimed = res.claimed || '';
    if (res.given) { if (!m.given) m.givenAt = m.givenAt || Date.now(); m.given = true; }
    if (typeof res.tierIndex === 'number') m.tierIndex = res.tierIndex;
    if (res.telegram !== undefined) { m.tg = res.telegram || ''; m.tgUser = res.telegramUser || ''; }
    m.x = m.x || !!s.x; m.li = m.li || !!s.linkedin; m.quiz = m.quiz || !!s.quiz; m.connect = m.connect || !!s.connect;
    rec.synced = !res.steps || (!!s.x === !!m.x && !!s.linkedin === !!m.li && !!s.quiz === !!m.quiz);
  }
  function savedAnswer(item, res) {
    var rec = doneRec && doneRec.id === item.id ? doneRec : null;
    if (!rec) {
      var me = !KIOSK && store(K_SELF);
      if (!me || me.id !== item.id) return;
      applyStatus(me, res); keep(me);
      return;
    }
    applyStatus(rec, res);
    keep(rec);
    $('t-code').textContent = rec.ticket;
    renderMerch(rec); renderQuiz(rec);
  }
  // Sends this phone's steps and reads the status back. While the visitor is verifying on Telegram it keeps
  // polling (the backend then reads the bot's messages), for up to 15 minutes after they tapped Verify.
  var statusTimer = null, statusBusy = false;
  function syncStatus() {
    var rec = doneRec;
    if (!rec || !ENDPOINT || KIOSK || statusBusy || rec.rejected) return;
    var m = merchOf(rec);
    if ((m.claimed && m.claimed !== 'review') || m.given) return;
    clearTimeout(statusTimer); statusBusy = true;
    post({ action: 'verify', id: rec.id, tg: tgWaiting(m), steps: { x: !!m.x, linkedin: !!m.li, quiz: !!m.quiz, wrong: m.wrong || 0 } })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (doneRec !== rec || !res || !res.ok || res.closed || res.pending) return;
        applyStatus(rec, res);
        keep(rec); $('t-code').textContent = rec.ticket; renderMerch(rec); renderQuiz(rec);
      })
      .catch(function () {})
      .then(function () {
        statusBusy = false;
        if (doneRec === rec && !m.claimed && tgWaiting(m)) statusTimer = setTimeout(syncStatus, document.hidden ? 15000 : 4000);
      });
  }
  // Back from Telegram: check straight away.
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && doneRec && tgWaiting(merchOf(doneRec))) syncStatus();
  });

  // ---- Kleros 101 ----
  // One question at a time. A wrong pick is crossed out with the reason it's wrong; the right one explains why,
  // with a small diagram and a docs link. Progress is kept on the phone, so closing the page loses nothing.
  function quizOf(rec) { return rec.quizRun || (rec.quizRun = { i: 0, tried: [], solved: false, started: false }); }
  function renderQuiz(rec, picked) {
    var m = merchOf(rec), q = quizOf(rec), n = QUIZ.length;
    if (!n) return;
    $('q-dots').querySelectorAll('i').forEach(function (d, k) {
      d.className = m.quiz || k < q.i || (k === q.i && q.solved) ? 'on' : k === q.i && q.started ? 'now' : '';
    });
    $('q-intro').hidden = m.quiz || q.started;
    $('q-body').hidden = m.quiz || !q.started;
    $('q-done').hidden = !m.quiz;
    $('q-prog').textContent = m.quiz ? 'Passed' : q.started ? 'Question ' + (q.i + 1) + ' of ' + n : n + ' questions';
    if (m.quiz) {
      var reached = QUIZ_TIER && tierOf(rec) >= TIERS.indexOf(QUIZ_TIER) + 1;
      $('q-done-text').textContent = (m.wrong ? 'You got there with ' + m.wrong + (m.wrong === 1 ? ' retry. ' : ' retries. ') : 'All ' + n + ' on the first try. ') +
        (!QUIZ_TIER ? 'Thanks for playing!' : reached ? QUIZ_TIER.name + ' unlocked!' : 'Finish the steps above and ' + QUIZ_TIER.name + ' is yours.');
      return;
    }
    if (!q.started) return;
    var item = QUIZ[q.i], box = $('q-opts');
    $('q-text').textContent = item.q;
    box.textContent = '';
    item.options.forEach(function (o, k) {
      var b = document.createElement('button'), wrong = q.tried.indexOf(k) >= 0, right = q.solved && k === item.right;
      b.type = 'button'; b.className = 'q-opt' + (wrong ? ' wrong' + (k === picked ? ' shake' : '') : '') + (right ? ' right' : '');
      b.textContent = o[0];
      b.disabled = wrong || q.solved;
      b.onclick = function () { pickAnswer(k); };
      box.appendChild(b);
    });
    var ex = $('q-explain'), last = q.solved ? item.right : q.tried[q.tried.length - 1];
    ex.textContent = '';
    ex.hidden = last === undefined;
    if (last !== undefined) {
      var v = document.createElement('span'), p = document.createElement('p');
      ex.className = 'q-explain ' + (q.solved ? 'good' : 'bad');
      v.className = 'verdict'; v.textContent = q.solved ? 'Correct!' : 'Not quite. Pick again.';
      p.textContent = item.options[last][1];
      ex.appendChild(v); ex.appendChild(p);
      if (q.solved && item.art) ex.appendChild(quizArt(item.art));
      // "Want to know more?" first opens a short deeper explanation; the docs link only comes after it.
      if (q.solved && (item.deep || item.more)) {
        if (!q.open) {
          var more = document.createElement('button');
          more.type = 'button'; more.className = 'q-more'; more.textContent = 'Want to know more?';
          more.onclick = function () { q.open = true; keep(rec); renderQuiz(rec); };
          ex.appendChild(more);
        } else {
          var deep = document.createElement('div');
          deep.className = 'q-deep';
          if (Array.isArray(item.deep)) {
            var ol = document.createElement('ol');
            item.deep.forEach(function (s) { var li = document.createElement('li'); li.textContent = s; ol.appendChild(li); });
            deep.appendChild(ol);
          } else if (item.deep) {
            var dp = document.createElement('p'); dp.textContent = item.deep; deep.appendChild(dp);
          }
          if (item.more) {
            var a = document.createElement('a');
            a.className = 'go'; a.href = item.more[1]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = item.more[0] + ' →';
            deep.appendChild(a);
          }
          ex.appendChild(deep);
        }
      }
    }
    $('q-next').hidden = !q.solved;
    $('q-next').textContent = q.i < n - 1 ? 'Next question →' : 'Finish';
  }
  function pickAnswer(k) {
    var rec = doneRec;
    if (!rec) return;
    var q = quizOf(rec), item = QUIZ[q.i];
    if (q.solved || q.tried.indexOf(k) >= 0) return;
    if (k === item.right) q.solved = true;
    else { q.tried.push(k); merchOf(rec).wrong = (merchOf(rec).wrong || 0) + 1; }
    keep(rec); renderQuiz(rec, k);
    $('q-explain').scrollIntoView({ behavior: SMOOTH, block: 'nearest' });
  }
  $('q-start').onclick = function () {
    if (!doneRec) return;
    quizOf(doneRec).started = true; keep(doneRec); renderQuiz(doneRec);
  };
  $('q-next').onclick = function () {
    var rec = doneRec;
    if (!rec || !quizOf(rec).solved) return;
    var q = quizOf(rec), m = merchOf(rec);
    if (q.i < QUIZ.length - 1) { q.i++; q.tried = []; q.solved = false; q.open = false; }
    else { m.quiz = true; rec.synced = false; }
    keep(rec); renderQuiz(rec); renderMerch(rec);
    $('quiz').scrollIntoView({ behavior: SMOOTH, block: 'start' });
    if (m.quiz) syncStatus();
  };
  // The diagram under a right answer: jurors drawn from a pool, AI reads then human jurors, appeal rounds.
  function quizArt(kind) {
    var el = document.createElement('div'), cap = document.createElement('span'), i, k;
    el.className = 'q-art'; cap.className = 'cap';
    if (kind === 'draw') {
      var pool = document.createElement('div'), picks = [];
      pool.className = 'art-pool';
      while (picks.length < 3) { k = Math.floor(Math.random() * 24); if (picks.indexOf(k) < 0) picks.push(k); }
      for (i = 0; i < 24; i++) {
        var d = document.createElement('i'), at = picks.indexOf(i);
        if (at >= 0) { d.className = 'pick'; d.style.animationDelay = (0.3 + at * 0.4) + 's'; }
        pool.appendChild(d);
      }
      el.appendChild(pool); cap.textContent = '3 jurors drawn at random from the pool';
    } else if (kind === 'triage') {
      // Nine independent AI reads of one case: here they split, so it goes to human jurors.
      var reads = document.createElement('div'), split = [0, 0, 1, 0, 0, 1, 0, 0, 1];
      reads.className = 'art-reads';
      split.forEach(function (s, k) {
        var r = document.createElement('i');
        r.className = s ? 'other' : 'one'; r.style.animationDelay = (0.15 + k * 0.12) + 's';
        reads.appendChild(r);
      });
      var steps = document.createElement('div');
      steps.className = 'art-flow';
      ['Escrow holds it', '9 AI reads', 'Split? Human jurors', 'Refund or pay out'].forEach(function (s, k) {
        if (k) { var ar = document.createElement('i'); ar.textContent = '→'; ar.style.animationDelay = (1.3 + k * 0.35 - 0.2) + 's'; steps.appendChild(ar); }
        var sp = document.createElement('span');
        sp.textContent = s; sp.style.animationDelay = (1.3 + k * 0.35) + 's';
        if (k === 2) sp.className = 'key';
        steps.appendChild(sp);
      });
      el.appendChild(reads); el.appendChild(steps);
      cap.textContent = 'Reads agree: settled in minutes. Reads split: human jurors decide';
    } else if (kind === 'appeal') {
      var rounds = document.createElement('div');
      rounds.className = 'art-rounds';
      [['First round', 3], ['Appeal 1', 7], ['Appeal 2', 15], ['Appeal 3', 31]].forEach(function (rd, k) {
        var row = document.createElement('div'), lab = document.createElement('small'), dots = document.createElement('span');
        lab.textContent = rd[0] + ' · ' + rd[1];
        for (var j = 0; j < rd[1]; j++) { var dot = document.createElement('i'); dot.style.animationDelay = (k * 0.5 + j * 0.02) + 's'; dots.appendChild(dot); }
        row.appendChild(lab); row.appendChild(dots); rounds.appendChild(row);
      });
      el.appendChild(rounds); cap.textContent = 'Each appeal draws a bigger jury';
    }
    el.appendChild(cap);
    return el;
  }

  // A ticking clock on the ticket: a screenshot shown at the booth stops ticking.
  var clockTimer = null;
  function startClock() {
    var tick = function () { $('t-clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
    clearInterval(clockTimer); tick(); clockTimer = setInterval(tick, 1000); timers.push(clockTimer);
  }

  var resetTimer;
  function showDone(rec) {
    doneRec = rec; shownTier = 0; shownState = ''; lastSync = '';
    $('t-name').textContent = rec.name;
    $('t-org').textContent = rec.student ? 'Student · ' + rec.university : rec.position + ' · ' + rec.company;
    $('t-code').textContent = rec.ticket;
    if ($('tg-go') && TG.bot) $('tg-go').href = 'https://t.me/' + TG.bot + '?start=' + encodeURIComponent(rec.id);
    renderMerch(rec);
    renderQuiz(rec);
    startClock();
    var m = window.matchLead ? matchLead({ company: rec.student ? rec.university : rec.company, position: rec.position, teamSize: rec.teamSize,
      student: rec.student, email: rec.email, url: rec.url, interests: rec.interests, focus: rec.focus, building: rec.building }) : null;
    if (m) renderForYou(rec, m);
    renderBlog(rec);
    renderHubs();
    syncLabel();
    $('form-view').hidden = true; $('kiosk-gate').hidden = true; $('done').hidden = false;
    window.scrollTo({ top: 0, behavior: SMOOTH });
    $('t-name').focus({ preventScroll: true });
    var tier = tierOf(rec);
    if (!merchOf(rec).claimed) announce('Checked in.' + (tier && TIERS[tier - 1] ? ' ' + TIERS[tier - 1].name + ' tier.' : ''));
    if (KIOSK) { clearTimeout(resetTimer); resetTimer = setTimeout(reset, ((CFG.kiosk || {}).resetSeconds || 12) * 1000); }
  }

  function reset() {
    clearTimeout(resetTimer);
    doneRec = null; clearInterval(clockTimer); clearTimeout(statusTimer);
    if (!KIOSK) store(K_SELF, null);
    $('form').reset();
    setStudent(false);
    document.querySelectorAll('.chip,.fcard').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    ['name', 'company', 'position', 'teamSize', 'university', 'gradYear', 'email', 'linkedin', 'x', 'interests'].forEach(function (f) { setInvalid(f, false); });
    $('email-suggest').hidden = true; $('building-hint').hidden = true;
    $('foryou').hidden = true; $('also-list').hidden = true; $('blog').hidden = true; $('levelup').hidden = true; $('quiz').hidden = true;
    $('submit').disabled = false; $('submit').textContent = 'Check in';
    $('done').hidden = true;
    window.scrollTo({ top: 0 });
    if (KIOSK && !kioskKey()) { $('form-view').hidden = true; $('kiosk-gate').hidden = false; $('kiosk-key').focus(); }
    else { $('form-view').hidden = false; if (KIOSK) $('name').focus(); }
  }
  $('again').onclick = reset;
  // One check-in per phone: only a booth tablet (?kiosk=1) gets "Check in someone else".
  $('again').hidden = !KIOSK;

  // ---- Kiosk: a booth tablet needs the staff key first ----
  function kioskKey() { try { return sessionStorage.getItem(K_KIOSK) || ''; } catch (e) { return ''; } }
  function kioskLock() {
    try { sessionStorage.removeItem(K_KIOSK); } catch (e) {}
    if (!KIOSK) return;
    reset();   // clears the last visitor and the reset timer, and shows the gate
    $('kiosk-error').textContent = 'The kiosk key changed. Enter the new one.';
  }
  $('kiosk-save').onclick = function () {
    var key = $('kiosk-key').value.trim(), b = this;
    if (!key) { $('kiosk-error').textContent = 'Enter the kiosk key.'; return; }
    function accept() {
      try { sessionStorage.setItem(K_KIOSK, key); } catch (e) {}
      $('kiosk-key').value = ''; $('kiosk-error').textContent = '';
      $('kiosk-gate').hidden = true; $('form-view').hidden = false; $('name').focus();
      syncAll(true);   // check-ins that waited for the key
    }
    if (!ENDPOINT) { accept(); return; }   // demo mode: any key
    b.disabled = true; $('kiosk-error').textContent = '';
    post({ action: 'kiosk', key: key }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.closed) showPhase('closed', true);
      else if (res && res.ok) accept();
      else $('kiosk-error').textContent = 'That key didn’t work. Check it in the lead Sheet.';
    }, function () { $('kiosk-error').textContent = 'No connection. Try again.'; }).then(function () { b.disabled = false; });
  };
  $('kiosk-key').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('kiosk-save').click(); } });
  if (KIOSK) {
    // Connect keeps the tablet in kiosk mode on the way back.
    $('connect-cta').href = $('done-connect').href = 'connect.html?kiosk=1';
    $('form').setAttribute('autocomplete', 'off');
    $('form').querySelectorAll('input,select,textarea').forEach(function (el) { el.setAttribute('autocomplete', 'off'); });
  }

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var student = $('student').checked, focusCard = $('focus').querySelector('.fcard[aria-pressed=true]');
    var v = {
      student: student,
      name: clean($('name').value),
      company: student ? '' : clean($('company').value),
      university: student ? clean($('university').value) : '',
      gradYear: student ? $('gradYear').value : '',
      position: student ? 'Student' : $('position').value,
      teamSize: student ? '' : $('teamSize').value,
      url: student ? '' : clean($('url').value),
      email: clean($('email').value).toLowerCase(),
      liSlug: linkedinSlug(clean($('linkedin').value)),
      xHandle: xHandle(clean($('x').value)),
      focus: focusCard ? focusCard.getAttribute('data-v') : ''
    };
    if (!validate(v)) return;
    var chips = Array.prototype.map.call($('chips').querySelectorAll('.chip[aria-pressed=true]'), function (c) { return c.getAttribute('data-v'); });
    var d = {
      id: uid(), ts: new Date().toISOString(), event: CFG.event || '', ticket: ticketCode(),
      student: student, name: v.name, company: v.company, university: v.university, gradYear: v.gradYear,
      position: v.position, teamSize: v.teamSize, url: v.url, email: v.email,
      linkedin: v.liSlug ? linkedinUrl(v.liSlug) : '', x: v.xHandle || '',
      focus: v.focus, interests: [v.focus].concat(chips), building: clean($('building').value),
      newsletter: $('newsletter').checked, kiosk: KIOSK
    };

    $('submit').disabled = true; $('submit').textContent = 'Checking in…';
    var q = store(K_QUEUE) || []; q.push(d); store(K_QUEUE, q);
    if (BLOG && d.newsletter) { var bq = store(K_BLOG) || []; bq.push({ email: d.email, name: d.name, event: d.event }); store(K_BLOG, bq); }
    var rec = JSON.parse(JSON.stringify(d));
    delete rec.kiosk;
    rec.confirmed = true; rec.synced = false;
    merchOf(rec);
    keep(rec);
    net = '';
    $('sync').textContent = 'Saving…'; $('sync').className = 'sync';
    showDone(rec);
    syncAll(true).then(function () { syncLabel(); if (doneRec === rec) syncStatus(); });
  });

  // Returning visitor on their own phone: their ticket again, with a fresh status (the bot may have answered meanwhile).
  var me = !KIOSK && store(K_SELF);
  if (me && me.ticket) {
    me.confirmed = true;
    showDone(me); syncStatus();
    syncAll().then(syncLabel);
  } else {
    if (KIOSK && !kioskKey()) $('kiosk-gate').hidden = false;
    else $('form-view').hidden = false;
    syncAll();
  }
})();
