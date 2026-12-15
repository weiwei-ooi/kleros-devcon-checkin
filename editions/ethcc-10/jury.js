/* EthCC [10] "Le Jury": entry form → Sélection officielle pass (baguette) → talk to the jury + stay in touch →
   Prix du Jury (marinière or béret), handed over with one hold on the pass. Same backend actions as the Devcon site:
   check-in (no action), verify, connect, redeem. With no endpoint in config.js it runs as a preview on this device. */
(function () {
  var CFG = window.KLEROS_BOOTH_CONFIG || {}, ENDPOINT = CFG.endpoint || '', DEMO = !ENDPOINT;
  var K = 'kleros_ethcc_entry';
  var DISPUTES = ['We decide ourselves', 'An oracle (UMA, Chainlink…)', 'A multisig or admins', 'Nobody yet', 'Not relevant to us'];
  var REACH = ['Email', 'Telegram', 'A Call'];
  var TIMING = ['Ready Now', 'In the Next 3 Months', 'Just Exploring'];
  var CATS = (window.KLEROS_USE_CASES || []).filter(function (u) { return u.focus && u.card; }).map(function (u) { return u.card; });
  CATS.push({ label: 'Just Exploring', title: 'Just exploring', sub: 'Curious what Kleros does' });
  function $(id) { return document.getElementById(id); }
  function load() { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } }
  function save(r) { try { localStorage.setItem(K, JSON.stringify(r)); } catch (e) {} }
  function post(body) {
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  function uid() {
    var a = new Uint8Array(12); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
    return 'e-' + Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function ticket() {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 6; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
    return 'K-' + s;
  }

  /* Event line, laurels, lists */
  var line = (CFG.edition || 'EthCC') + (CFG.dates && CFG.dates.label ? ' · ' + CFG.dates.label : ' · ' + (CFG.city || 'Cannes'));
  $('dateline').textContent = $('dateline2').textContent = line;
  $('p-event').textContent = (CFG.edition || 'EthCC') + ' · ' + (CFG.city || 'Cannes');
  document.querySelectorAll('.leaves').forEach(function (g) {
    // Leaves in pairs along the two stems drawn in the SVG, each pair splayed either side of the stem's direction.
    var out = '';
    for (var i = 0; i < 11; i++) {
      var t = 0.1 + i * 0.088;
      [-1, 1].forEach(function (side) {
        var x = 130 + side * 92 * Math.pow(t, 0.9), y = 112 - 82 * Math.pow(t, 1.35);
        var dx = side * 92 * 0.9 * Math.pow(t, -0.1), dy = -82 * 1.35 * Math.pow(t, 0.35);
        var ang = Math.atan2(dy, dx) * 180 / Math.PI;
        [-32, 32].forEach(function (off) {
          var a = ang + off, r = a * Math.PI / 180, cx = x + Math.cos(r) * 9, cy = y + Math.sin(r) * 9;
          out += '<ellipse cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="10" ry="4" transform="rotate(' + a.toFixed(1) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')"/>';
        });
      });
    }
    g.innerHTML = out;
  });
  (window.ROLE_OPTIONS || []).forEach(function (r) { var o = document.createElement('option'); o.value = o.textContent = r; $('position').appendChild(o); });
  function chips(box, list, multi) {
    list.forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = v; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        if (!multi) box.querySelectorAll('.chip').forEach(function (c) { if (c !== b) c.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        var f = box.closest('.field'); if (f) f.classList.remove('bad');
      });
      box.appendChild(b);
    });
  }
  function picked(box) { return Array.prototype.filter.call(box.querySelectorAll('[aria-pressed=true]'), function () { return true; }).map(function (b) { return b.getAttribute('data-v') || b.textContent; }); }
  CATS.forEach(function (c) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cat'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('data-v', c.label);
    var t = document.createElement('b'); t.textContent = c.title; var s = document.createElement('span'); s.textContent = c.sub;
    b.appendChild(t); b.appendChild(s);
    b.addEventListener('click', function () {
      $('cats').querySelectorAll('.cat').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      $('cats').closest('.field').classList.remove('bad');
    });
    $('cats').appendChild(b);
  });
  chips($('disputes'), DISPUTES, false); chips($('reach'), REACH, false); chips($('timing'), TIMING, false);
  (CFG.staff || []).forEach(function (n) { var o = document.createElement('option'); o.value = n; $('staff').appendChild(o); });
  var P = CFG.privacy || {};
  (P.notice || []).forEach(function (row) {
    var dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = row[0];
    dd.textContent = String(row[1]).replace('{deleteBy}', P.deleteBy || '').replace('{contact}', P.contact || '');
    $('privacy').appendChild(dt); $('privacy').appendChild(dd);
  });
  $('demo').hidden = !DEMO;
  ['name', 'email', 'company', 'position', 'building'].forEach(function (f) {
    $(f).addEventListener('input', function () { this.closest('.field').classList.remove('bad'); });
  });

  /* Entry */
  function bad(f, on) { var el = document.querySelector('[data-f="' + f + '"]'); if (el) el.classList.toggle('bad', !!on); return !!on; }
  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = {
      name: $('name').value.trim(), email: $('email').value.trim(), company: $('company').value.trim(), position: $('position').value,
      building: $('building').value.trim(), url: $('url').value.trim(), focus: picked($('cats'))[0] || '', disputes: picked($('disputes'))[0] || ''
    };
    var miss = [bad('name', !v.name), bad('email', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)), bad('company', !v.company),
      bad('position', !v.position), bad('focus', !v.focus), bad('building', v.building.length < 3)];
    if (miss.some(Boolean)) { var first = document.querySelector('.entry .field.bad'); if (first) first.scrollIntoView({ block: 'center' }); return; }
    var rec = { id: uid(), ticket: ticket(), name: v.name, email: v.email, company: v.company, position: v.position, focus: v.focus,
      building: v.building, url: v.url, level: 'selection', given: false, talked: false, at: Date.now() };
    var body = { id: rec.id, ts: new Date().toISOString(), ticket: rec.ticket, name: v.name, email: v.email, company: v.company,
      position: v.position, url: v.url, focus: v.focus, building: v.building, newsletter: $('newsletter').checked,
      interests: v.disputes ? ['Disputes today: ' + v.disputes] : [] };
    $('submit').disabled = true; $('formerr').hidden = true;
    (DEMO ? Promise.resolve({ ok: true, ticket: rec.ticket, claimed: '' }) : post(body)).then(function (res) {
      if (!res || !res.ok) throw new Error(res && res.error || 'failed');
      rec.ticket = res.ticket || rec.ticket;
      rec.again = !!res.claimed && res.claimed !== 'review';   // '' new, 'review' staff look, else a repeat entry
      save(rec); show(rec, true);
    }).catch(function () {
      $('formerr').textContent = 'That didn’t go through. Check your connection and try again, or show this screen at the booth.';
      $('formerr').hidden = false;
    }).then(function () { $('submit').disabled = false; });
  });

  /* Pass */
  var clockT;
  function tick() {
    var d = new Date();
    $('clock').textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    clockT = setTimeout(tick, 1000 - d.getMilliseconds());
  }
  function show(rec, jump) {
    document.querySelectorAll('#poster,#awards,#entry').forEach(function (el) { el.hidden = true; });
    $('pass-sec').hidden = false;
    $('p-name').textContent = rec.name;
    $('p-what').textContent = rec.company;
    $('p-cat').hidden = !rec.focus; $('p-cat').textContent = (CATS.filter(function (c) { return c.label === rec.focus; })[0] || {}).title || rec.focus;
    $('p-code').textContent = rec.ticket;
    var pass = $('pass');
    if (rec.given) {
      pass.setAttribute('data-level', 'awarded');
      $('p-award').textContent = 'Le Jury a tranché';
      $('p-award-sub').textContent = 'Prix du Jury: awarded. Wear it well around Cannes.';
      $('p-note').textContent = 'When a market or an agent needs a fair verdict, Kleros has the jury.';
      $('hold').hidden = true; $('next').hidden = true;
    } else if (rec.talked) {
      pass.setAttribute('data-level', 'prix');
      $('p-award').textContent = 'Prix du Jury';
      $('p-award-sub').textContent = 'A Kleros marinière or béret, plus your baguette.';
      $('p-note').textContent = 'Show this pass at the booth to collect it.';
      $('hold').hidden = false; $('next').hidden = true;
    } else {
      pass.setAttribute('data-level', 'selection');
      $('p-award').textContent = 'Sélection officielle';
      $('p-award-sub').textContent = rec.again ? 'You’re already in the selection: welcome back!' : 'Your squishy baguette is waiting at the booth.';
      $('p-note').textContent = 'Show this pass at the Kleros booth.';
      $('hold').hidden = true; $('next').hidden = false;
    }
    clearTimeout(clockT); tick();
    if (jump) window.scrollTo({ top: 0 });
  }

  /* Stay in touch: after a real conversation, the visitor leaves their details (Connect, pre-filled from the entry). */
  $('talked').addEventListener('click', function () { $('stay').hidden = false; this.hidden = true; $('telegram').focus(); });
  $('stay').addEventListener('submit', function (e) {
    e.preventDefault();
    var rec = load(); if (!rec) return;
    var timing = picked($('timing'))[0] || '';
    if (bad('timing', !timing)) return;
    var link = rec.url && rec.url.indexOf('.') >= 0 ? rec.url : (rec.email.split('@')[1] || 'n/a.none');
    var body = { action: 'connect', rid: uid(), checkin: rec.id, ticket: rec.ticket, name: rec.name, company: rec.company, position: rec.position,
      email: rec.email, project: rec.building, link: link, timing: timing, reach: picked($('reach'))[0] || '',
      telegram: $('telegram').value.trim(), met: $('met').value.trim(), topics: rec.focus ? [rec.focus] : [] };
    $('stay-go').disabled = true; $('stayerr').hidden = true;
    (DEMO ? Promise.resolve({ ok: true }) : post(body)).then(function (res) {
      if (!res || !res.ok) throw new Error('failed');
      rec.talked = true; save(rec); show(rec, true);
    }).catch(function () {
      $('stayerr').textContent = 'Not sent. Check your connection and try again.'; $('stayerr').hidden = false;
    }).then(function () { $('stay-go').disabled = false; });
  });

  /* Hold to award: the team holds it as they hand over the marinière or béret. Pressing it yourself only spends your own prize. */
  var holdT, busy = false;
  function holdStart(e) {
    if (busy || $('hold').hidden) return; if (e && e.preventDefault) e.preventDefault();
    $('hold').classList.add('holding'); $('hold-l').textContent = 'Keep holding…';
    holdT = setTimeout(award, 1200);
  }
  function holdEnd() { if (busy) return; clearTimeout(holdT); $('hold').classList.remove('holding'); $('hold-l').textContent = 'Jury: hold to award'; }
  function award() {
    var rec = load(); if (!rec) return;
    busy = true; $('hold-l').textContent = 'Saving…';
    (DEMO ? Promise.resolve({ ok: true, given: true }) : post({ action: 'redeem', id: rec.id })).then(function (res) {
      if (!res || !res.ok) throw new Error(res && res.error || 'failed');
      rec.given = true; save(rec); show(rec);
    }).catch(function (err) {
      $('hold-l').textContent = /Already claimed/.test(String(err && err.message)) ? 'Already awarded on another entry' : 'Not saved: hold again';
    }).then(function () { busy = false; $('hold').classList.remove('holding'); });
  }
  $('hold').addEventListener('pointerdown', holdStart);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { $('hold').addEventListener(ev, holdEnd); });
  $('hold').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('hold').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) holdStart(e); });
  $('hold').addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') holdEnd(); });

  $('reset').addEventListener('click', function () {
    try { localStorage.removeItem(K); } catch (e) {}
    location.hash = ''; location.reload();
  });

  /* On load: a saved entry shows its pass, refreshed from the backend (another phone may have awarded it). */
  var me = load();
  if (me) {
    show(me);
    if (!DEMO) post({ action: 'verify', id: me.id }).then(function (res) {
      if (!res || !res.ok) return;
      var steps = res.steps || {};
      me.given = !!res.given; me.talked = me.talked || !!steps.connect; save(me); show(me);
    }).catch(function () {});
  }
})();
