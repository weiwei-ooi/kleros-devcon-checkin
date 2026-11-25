(function () {
  var CFG = window.KLEROS_BOOTH_CONFIG || {}, ENDPOINT = CFG.endpoint || '';
  var PHASE = CFG.phase === 'open' || CFG.phase === 'upcoming' ? CFG.phase : 'closed';
  var K_SELF = 'kleros_devcon_self', K_QUEUE = 'kleros_devcon_connect_queue';
  // Answers that will never succeed on a retry: the item is dropped.
  var PERMANENT_ERRORS = ['bad request', 'invalid check-in', 'invalid email', 'kiosk unauthorised', 'invalid request'];
  var TOPICS = ['Using Kleros in My Product', 'A Pilot or Test Case', 'Partnership', 'Speaking, Research or Media', 'Something Else'];
  var TIMING = ['Ready Now', 'In the Next 3 Months', 'Just Exploring'];
  var REACH = ['Email', 'Telegram', 'A Call'];
  var MET_OTHER = 'Someone Else', MET_NONE = 'Didn’t Talk to Anyone Yet';
  var SMOOTH = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  function $(id) { return document.getElementById(id); }
  function store(k, v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; }
  }
  function fill(s) {
    var v = { edition: CFG.edition, city: CFG.city, dates: (CFG.dates || {}).label, deleteBy: (CFG.privacy || {}).deleteBy, contact: (CFG.privacy || {}).contact };
    return String(s || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
  }
  document.body.className = 'phase-' + PHASE;

  // Same notice as the check-in page.
  ((CFG.privacy || {}).notice || []).forEach(function (n) {
    var p = document.createElement('p'), b = document.createElement('b');
    b.textContent = n[0] + ':';
    p.appendChild(b); p.appendChild(document.createTextNode(' ' + fill(n[1])));
    $('privacy').appendChild(p);
  });

  function showClosed() {
    var blk = (PHASE === 'upcoming' ? CFG.upcoming : CFG.closed) || {}, luma = CFG.luma || {};
    $('closed-kicker').textContent = 'Kleros · ' + (CFG.edition || 'Devcon');
    $('closed-text').textContent = fill(blk.text);
    $('luma-cta').href = luma.url || 'https://kleros.io';
    $('luma-label').textContent = luma.label || '';
    $('luma-name').textContent = luma.name || '';
    $('socials-title').textContent = blk.socialsTitle || 'Find Kleros online';
    $('socials').innerHTML = '';
    (CFG.socials || []).forEach(function (s) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = s.label;
      li.appendChild(a); $('socials').appendChild(li);
    });
    $('back').textContent = 'Back to ' + (String(CFG.siteUrl || '').replace(/^https?:\/\//, '').replace(/\/$/, '') || 'devcon.kleros.io') + ' →';
    $('form-card').hidden = true; $('done-card').hidden = true; $('closed-card').hidden = false;
  }
  if (PHASE !== 'open') { showClosed(); return; }
  $('form-card').hidden = false;
  if (CFG.edition) $('kicker').textContent = 'Kleros team · ' + CFG.edition + (CFG.city ? ' ' + CFG.city : '');

  // Chips: multi toggles any number, otherwise one at a time (tap again to clear).
  function chips(box, list, multi) {
    list.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = t; b.setAttribute('aria-pressed', 'false');
      b.onclick = function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        if (!multi) box.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (box.id === 'topics' || box.id === 'timing') setInvalid(box.id, false);
      };
      box.appendChild(b);
    });
  }
  function picked(box) { return [].slice.call(box.querySelectorAll('.chip[aria-pressed="true"]')).map(function (c) { return c.textContent; }); }
  chips($('topics'), TOPICS, true); chips($('timing'), TIMING, false); chips($('reach'), REACH, false);

  function options(sel, list) {
    list.forEach(function (t) { var o = document.createElement('option'); o.textContent = t; sel.appendChild(o); });
  }
  options($('position'), ROLE_OPTIONS);
  // A staff list in config.js turns "Who did you talk to?" into a dropdown.
  var STAFF = (CFG.staff || []).filter(Boolean);
  if (STAFF.length) {
    var met = document.createElement('select');
    met.id = 'met'; met.innerHTML = '<option value="">Choose One</option>';
    options(met, STAFF.concat([MET_OTHER, MET_NONE]));
    $('met').parentNode.replaceChild(met, $('met'));
  }

  // Already checked in on this phone, at this event: start from what they gave us there.
  var me = store(K_SELF);
  if (!me || me.event !== CFG.event) me = null;
  // From a booth tablet: no prefill from this device, and the way back keeps kiosk mode.
  if (/[?&]kiosk=1\b/.test(location.search)) { me = null; $('back').href = $('done-link').href = './?kiosk=1'; }
  if (me && me.email) {
    var tg = me.telegram || (me.merch && me.merch.tgUser) || '';
    $('name').value = me.name || ''; $('company').value = me.company || me.university || '';
    if (ROLE_OPTIONS.indexOf(me.position) >= 0) $('position').value = me.position;
    $('email').value = me.email || ''; $('telegram').value = tg ? '@' + String(tg).replace(/^@/, '') : ''; $('linkedin').value = me.linkedin || '';
    $('prefill').hidden = false;
    $('back').textContent = 'Back to your ticket →';
  }

  function setInvalid(f, on, msg) {
    var box = document.querySelector('[data-f="' + f + '"]'), ctls = f === 'topics' || f === 'timing' ? $(f).querySelectorAll('.chip') : [$(f)];
    if (msg) $(f + '-error').textContent = msg;
    box.classList.toggle('invalid', on);
    Array.prototype.forEach.call(ctls, function (ctl) {
      if (on) { ctl.setAttribute('aria-invalid', 'true'); ctl.setAttribute('aria-describedby', f + '-error'); }
      else { ctl.removeAttribute('aria-invalid'); ctl.removeAttribute('aria-describedby'); }
    });
  }
  ['name', 'company', 'email', 'linkedin', 'project', 'link'].forEach(function (f) { $(f).addEventListener('input', function () { setInvalid(f, false); }); });

  // "Did you mean …?" for common domain typos. Never blocks sending.
  function suggest() {
    var s = emailSuggest($('email').value.trim()), btn = $('email-suggest');
    btn.hidden = !s;
    if (!s) return;
    btn.textContent = 'Did you mean ';
    var b = document.createElement('b'); b.textContent = s;
    btn.appendChild(b); btn.appendChild(document.createTextNode('?'));
    btn.setAttribute('data-v', s);
    $('form-status').textContent = 'Did you mean ' + s + '?';
  }
  $('email').addEventListener('change', suggest);
  $('email').addEventListener('input', function () { $('email-suggest').hidden = true; });
  $('email-suggest').onclick = function () {
    $('email').value = this.getAttribute('data-v'); this.hidden = true; setInvalid('email', false); $('email').focus();
  };
  var EMAIL_ERRORS = {
    format: 'That email looks off. Mind checking it?',
    tld: 'Check the ending of your email.',
    domain: 'That address can’t receive email. Use your real one.'
  };

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  // Offline-safe like the check-in: requests wait on the phone until the backend confirms them.
  // index.html sends this queue too, so items keep exactly the payload shape.
  var busy = false, net = '';
  function drop(rid) { store(K_QUEUE, (store(K_QUEUE) || []).filter(function (x) { return x.rid !== rid; })); }
  function flush() {
    var q = store(K_QUEUE) || [], closed = false;
    if (!ENDPOINT || busy || !q.length) return Promise.resolve(q.length);
    busy = true; net = '';
    return q.reduce(function (p, d) {
      return p.then(function () {
        return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), keepalive: true })
          .then(function (r) {
            return r.json().then(function (res) {
              res = res || {};
              if (res.ok || PERMANENT_ERRORS.indexOf(res.error) >= 0) drop(d.rid);
              if (res.closed) closed = true;
              else if (!res.ok) net = PERMANENT_ERRORS.indexOf(res.error) >= 0 ? 'rejected' : 'server';
            }, function () { net = 'server'; });
          }, function () { net = 'offline'; });
      });
    }, Promise.resolve()).then(function () {
      busy = false;
      if (closed) { showClosed(); $('closed-title').focus({ preventScroll: true }); }
      return (store(K_QUEUE) || []).length;
    });
  }
  function showStatus(left) {
    $('status').textContent = !ENDPOINT ? 'Demo mode: saved on this device only.'
      : net === 'rejected' ? 'Couldn’t send this. Please show this screen to the Kleros team.'
      : !left ? 'Sent.'
      : net === 'offline' ? 'Saved on your phone. It sends as soon as you’re online.'
      : net === 'server' ? 'Sending is taking longer than usual. We’ll keep trying.' : 'Sending…';
  }
  // Requests left from another event never go to this year's backend.
  store(K_QUEUE, (store(K_QUEUE) || []).filter(function (x) { return x.event === CFG.event; }));
  window.addEventListener('online', function () { flush().then(showStatus); });
  setInterval(function () { flush().then(showStatus); }, 20000);
  flush();

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var slug = linkedinSlug($('linkedin').value);
    var d = {
      action: 'connect', rid: uid(), event: CFG.event || '',
      name: $('name').value.trim(), company: $('company').value.trim(), position: $('position').value,
      email: $('email').value.trim().toLowerCase(),
      telegram: $('telegram').value.trim().replace(/^(https?:\/\/)?(www\.)?(t|telegram)\.me\//i, '').replace(/^@/, '').split(/[\/?#\s]/)[0],
      linkedin: slug ? linkedinUrl(slug) : '',
      topics: picked($('topics')), project: $('project').value.trim(), link: $('link').value.trim(),
      timing: picked($('timing'))[0] || '', reach: picked($('reach'))[0] || '', met: $('met').value.trim(),
      checkin: me && me.id || '', ticket: me && me.ticket || ''
    };
    var first = null, check = function (f, bad, msg) { setInvalid(f, bad, msg); if (bad && !first) first = f; };
    var ep = d.email ? emailProblem(d.email) : 'empty';
    check('name', !d.name); check('company', !d.company);
    check('email', !!ep, EMAIL_ERRORS[ep] || 'Please add your email.');
    if (ep === 'tld') suggest();
    check('linkedin', slug === null);
    check('topics', !d.topics.length); check('project', !d.project);
    check('link', !/\./.test(d.link) || /\s/.test(d.link) || d.link.length > 300);
    check('timing', !d.timing);
    if (first) {
      $('form-status').textContent = $(first + '-error').textContent;
      var box = document.querySelector('[data-f="' + first + '"]'), ctl = box.querySelector('input, textarea, select, .chip');
      box.scrollIntoView({ behavior: SMOOTH, block: 'center' });
      if (ctl) ctl.focus({ preventScroll: true });
      return;
    }

    $('send').disabled = true; $('send').textContent = 'Sending…';
    var q = store(K_QUEUE) || []; q.push(d); store(K_QUEUE, q);
    var talked = d.met && d.met !== MET_OTHER && d.met !== MET_NONE ? d.met : '';
    $('done-title').textContent = 'Thanks, ' + d.name.split(/\s+/)[0] + '!';
    $('done-text').textContent = 'It’s with the Kleros team. ' + (talked ? talked + ' or someone else from the team' : 'Someone from the team') +
      ' will reach out' + (d.reach === 'Telegram' && d.telegram ? ' on Telegram' : d.reach === 'A Call' ? ' to set up a call' : ' by email') + ' after Devcon.';
    if (me && me.ticket) { $('done-link').textContent = 'Back to your ticket →'; }
    $('form-card').hidden = true; $('done-card').hidden = false;
    window.scrollTo({ top: 0, behavior: SMOOTH });
    $('done-title').focus({ preventScroll: true });
    $('status').textContent = 'Sending…';
    flush().then(showStatus);
  });
})();
