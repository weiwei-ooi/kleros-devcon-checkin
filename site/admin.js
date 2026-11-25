(function () {
  var CFG = window.KLEROS_BOOTH_CONFIG || {};
  var ENDPOINT = (CFG.endpoint || '').trim();
  var K_KEY = 'kleros_devcon_dashboard_key', K_OLD_KEY = 'kleros_devcon_admin_key';
  var K_DEMO = 'kleros_devcon_demo_leads', K_DEMO_MERCH = 'kleros_devcon_demo_merch', K_DEMO_HOT = 'kleros_devcon_demo_hot';
  var TIERS = (CFG.merch && CFG.merch.tiers) || [];
  var STAFF = (CFG.staff || []).filter(Boolean);
  var SHOW_MAX = 300;
  var leads = [], openId = null, sortKey = 'ts', sortDir = -1, hotBy = '', hotBusy = '';

  function $(id) { return document.getElementById(id); }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  // The dashboard key lives only for this tab (sessionStorage), never in localStorage or a URL.
  var memKey = '';
  function key(v) {
    if (v !== undefined) memKey = v;
    try { if (v === undefined) return sessionStorage.getItem(K_KEY) || memKey; if (v) sessionStorage.setItem(K_KEY, v); else sessionStorage.removeItem(K_KEY); } catch (e) { return memKey; }
  }
  try { localStorage.removeItem(K_OLD_KEY); } catch (e) {}
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function post(body) {
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  function find(id) { return leads.filter(function (l) { return l.id === id; })[0]; }

  var title = (CFG.edition ? CFG.edition + ' ' : '') + 'booth leads';
  $('title').textContent = title;
  document.title = 'Kleros ' + title;

  // Local tier from the step columns, same rule as the backend (merchTier in matching.js).
  function tierOf(l) {
    var i = merchTier({ checkin: l.claim === 'Claimed', telegram: l.tgCheck === 'Joined', x: l.followedX === 'Tapped',
      linkedin: l.followedLi === 'Tapped', quiz: l.quiz === 'Passed', connect: l.wantsCall === 'Yes' }, TIERS);
    return i ? TIERS[i - 1].name : '';
  }

  // A Sheet row (live), by header name. Older Sheets have Seniority, Other interest and Kleros use case idea.
  function fromRow(r) {
    function g(h) { return r[h] == null ? '' : r[h]; }
    return {
      id: String(g('Client ID') || g('Ticket')), ts: g('Checked in at'), ticket: String(g('Ticket')), name: g('Name'), company: g('Company'),
      student: g('Student') === 'Yes' || g('Role') === 'Student', gradYear: g('Graduation year'),
      position: g('Role'), teamSize: g('Team size'), seniority: g('Seniority'),
      email: g('Email'), website: g('Website'), workDomain: g('Work domain'), telegram: g('Telegram'), linkedin: g('LinkedIn'), x: g('X'),
      focus: g('Main focus'), interests: g('Interests'), otherInterest: g('Other interest'), klerosUse: g('Kleros use case idea'),
      building: g('Working on'), newsletter: g('Newsletter'), wantsCall: g('Wants call'),
      pipeline: g('Pipeline'), level: g('Level'), primary: g('Primary use case'), secondary: g('Secondary use case'), fitScore: Number(g('Fit score')) || 0,
      priority: g('Priority'), product: g('Suggested product'), owner: g('Owner'), nextStep: g('Next step'), reasons: g('Match reasons'),
      merch: g('Merch given') === true || String(g('Merch given')).toUpperCase() === 'TRUE',
      returning: g('Returning visitor'), notes: g('Team notes'), status: g('Status'), assigned: g('Assigned to'),
      researchStatus: g('Research status'), flags: g('Flags'), flagType: g('Flag type'), relevance: g('Relevance to Kleros'),
      tier: g('Tier'), claim: g('Claim'), claimReason: g('Claim reason'), duplicateOf: g('Duplicate of'),
      tgCheck: g('Telegram check'), followedX: g('Followed X'), followedLi: g('Followed LinkedIn'), quiz: g('Kleros 101')
    };
  }

  // A raw check-in (demo mode): matched here, the way the backend would.
  function fromRaw(d, merchSet, hotSet) {
    var student = !!d.student || d.position === 'Student', by = hotSet[d.id] || '', steps = ' ' + (d.steps || '') + ' ';
    var org = student ? d.university || d.company || '' : d.company || '';
    var m = matchLead({ company: org, position: student ? 'Student' : d.position, teamSize: d.teamSize, seniority: d.seniority, student: student,
      email: d.email, url: d.url, interests: d.interests || [], focus: d.focus, building: d.building,
      otherInterest: d.otherInterest, klerosUse: d.klerosUse, wantsCall: !!by });
    return {
      id: d.id, ts: d.ts, ticket: d.ticket, name: d.name, company: org, student: student, gradYear: d.gradYear || '',
      position: student ? 'Student' : d.position, teamSize: d.teamSize || '', seniority: d.seniority || '',
      email: d.email, website: d.url || '', workDomain: m.workDomain || '',
      telegram: d.telegram ? '@' + String(d.telegram).replace(/^@/, '') : '', linkedin: d.linkedin || '', x: d.x ? '@' + String(d.x).replace(/^@/, '') : '',
      focus: d.focus || '', interests: (d.interests || []).join(', '), otherInterest: d.otherInterest || '', klerosUse: d.klerosUse || '',
      building: d.building || '', newsletter: d.newsletter ? 'Yes' : 'No', wantsCall: by ? 'Yes' : 'No',
      pipeline: m.pipeline, level: m.level, primary: m.primary, secondary: m.secondary, fitScore: m.fitScore, priority: m.priority, product: m.product,
      owner: m.owner, nextStep: m.nextStep, reasons: m.reasons, merch: !!merchSet[d.id],
      status: 'New', assigned: by, notes: by ? 'Flagged at booth by ' + by + '. ' : '', returning: '',
      researchStatus: student ? 'Skip' : 'Pending', flags: '', flagType: '', relevance: '',
      tgCheck: steps.indexOf(' telegram ') >= 0 ? 'Joined' : '', followedX: steps.indexOf(' x ') >= 0 ? 'Tapped' : '',
      followedLi: steps.indexOf(' linkedin ') >= 0 ? 'Tapped' : '', quiz: steps.indexOf(' quiz ') >= 0 ? 'Passed' : '',
      keys: identityKeys({ email: d.email, x: d.x, linkedin: d.linkedin, name: d.name, company: d.company, university: d.university, student: student })
    };
  }
  // Demo version of the backend's duplicate check: earlier Claimed or Check-at-booth rows, oldest first.
  function demoClaims(list) {
    var seen = {}, KIND = { e: 'email', x: 'x', l: 'linkedin' };
    list.slice().sort(function (a, b) { return a.ts > b.ts ? 1 : a.ts < b.ts ? -1 : 0; }).forEach(function (l) {
      var hit = null, nameHit = '';
      l.keys.forEach(function (k) {
        if (!seen[k]) return;
        if (k.charAt(0) === 'n') nameHit = nameHit || seen[k];
        else if (!hit) hit = { reason: KIND[k.charAt(0)], ticket: seen[k] };
      });
      if (hit) { l.claim = 'Already claimed'; l.claimReason = hit.reason; l.duplicateOf = hit.ticket; l.researchStatus = 'Skip'; }
      else if (nameHit && !l.merch) { l.claim = 'Check at booth'; l.claimReason = 'name'; l.duplicateOf = nameHit; }
      else { l.claim = 'Claimed'; l.claimReason = ''; l.duplicateOf = nameHit; }
      l.returning = hit || nameHit ? 'Yes' : '';
      l.tier = tierOf(l);
      if (l.claim !== 'Already claimed') l.keys.forEach(function (k) { if (!seen[k]) seen[k] = l.ticket; });
    });
    return list;
  }

  // Fictional people and companies only.
  function sampleLeads() {
    var year = Number(String((CFG.dates || {}).start || '').slice(0, 4)) || new Date().getFullYear();
    var people = [
      // name, company or university, role, team size, main focus, also into, what they're building, work domain, merch steps
      ['Aria Menon', 'Agentra Labs (example)', 'Founder / Co-founder', '2–10', 'Disputes for AI Agents', [], 'Settling failed jobs between agents', '', ''],
      ['Kenji Sato', 'Oddsline Markets (example)', 'Engineer / Developer', '11+', 'Prediction Market Resolution', [], 'Resolution infra for sports and election markets', 'oddsline.example.com', 'telegram x linkedin'],
      ['Lina Shah', 'PayNova (example)', 'Product Manager', '11+', 'Enterprise & Customer Disputes', [], 'Chargebacks for our card users', 'paynova.example.com', ''],
      ['Kai Tanaka', 'Northfield University (example)', 'Student', '', 'Others', ['Becoming a Juror', 'Research & Academia'], 'Thesis on onchain voting', '', 'telegram x linkedin quiz'],
      ['Maya Cohen', 'Commons Grants DAO (example)', 'Business Development / Partnerships', '2–10', 'Others', ['DAOs & Governance', 'Proof of Humanity'], 'Sybil defence for grants rounds', '', 'telegram'],
      ['Jonas Weber', 'Weber Partners Law (example)', 'Legal / Compliance', '11+', 'Others', ['Legal & Arbitration'], 'Crypto regulation practice', 'weberlaw.example.com', ''],
      ['Sofia Alvarez', 'ChainLens Explorer (example)', 'Product Manager', '2–10', 'DeFi Curation & Token Lists', [], 'Address tags in the explorer', '', 'telegram x linkedin quiz'],
      ['Tom Becker', 'Becker Builds (example)', 'Engineer / Developer', 'Just Me', 'Others', ['Running an AI Juror Agent'], 'Local LLM agents', '', ''],
      ['Aria Menon', 'Agentra Labs (example)', 'Founder / Co-founder', '2–10', 'Disputes for AI Agents', [], 'An agent-to-agent services marketplace that needs a way to settle failed jobs', 'agentra.example.com', 'telegram x linkedin quiz'],
      ['Lina Shah', 'PayNova (example)', 'Product Manager', '11+', 'Enterprise & Customer Disputes', [], 'Chargeback disputes for crypto card users', 'paynova.example.com', 'telegram x linkedin'],
      ['Neha Joshi', 'Moatline Wallet (example)', 'Founder / Co-founder', 'Just Me', 'DeFi Curation & Token Lists', [], 'Scam token warnings', '', 'telegram'],
      ['Ishaan Kapoor', 'Railpay Agents (example)', 'Founder / Co-founder', '2–10', 'Disputes for AI Agents', ['Prediction Market Resolution'], 'Payment rails for AI agents', 'railpay.example.com', 'telegram x linkedin quiz'],
      ['Ines Duarte', 'Office of Digital Services (example)', 'Government / Public Sector', '11+', 'Others', ['Legal & Arbitration'], 'Online dispute resolution for consumer complaints', 'digital-services.example.com', ''],
      ['Omar Rizvi', 'ListGuard Wallet (example)', 'Engineer / Developer', '11+', 'DeFi Curation & Token Lists', ['Proof of Humanity'], 'Community-curated scam address list', '', 'x linkedin']
    ];
    var now = Date.now(), ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return people.map(function (p, i) {
      var first = p[0].split(' ')[0].toLowerCase(), student = p[2] === 'Student';
      return { id: 'demo' + i, ticket: 'K-EXMP' + ALPHA.charAt(i * 5 % 32) + ALPHA.charAt(i * 11 % 32), ts: new Date(now - i * 47 * 60000).toISOString(),
        event: CFG.event, student: student, name: p[0], company: student ? '' : p[1], university: student ? p[1] : '', gradYear: student ? String(year + 2) : '',
        position: p[2], teamSize: p[3], focus: p[4], interests: [p[4]].concat(p[5]), building: p[6],
        email: p[7] ? first + '@' + p[7] : first + '.example@gmail.com', url: p[7] && i % 2 ? p[7] : '',
        linkedin: i % 3 ? '' : 'https://www.linkedin.com/in/example-' + p[0].toLowerCase().replace(/\s+/g, '-'),
        newsletter: i % 3 !== 0, steps: p[8] };
    });
  }

  function showVersion(server) {
    var warn = [];
    if (server && server.matchingVersion && server.matchingVersion !== MATCHING_VERSION) warn.push('page has matching v' + MATCHING_VERSION + ': paste the new backend bundle');
    if (server && server.event && server.event !== CFG.event) warn.push('Sheet is for ' + server.event + ', config.js says ' + CFG.event);
    if (server && server.tiers && server.tiers.join('|') !== TIERS.map(function (t) { return t.name; }).join('|')) warn.push('backend tiers: ' + server.tiers.join(', '));
    $('ver').className = 'mode' + (warn.length ? ' warn' : '');
    $('ver').textContent = 'matching v' + (server ? server.matchingVersion || '?' : MATCHING_VERSION) + (warn.length ? ' · ' + warn.join(' · ') : '');
  }

  function load() {
    if (!ENDPOINT) {
      var own = ls(K_DEMO) || [], merchSet = ls(K_DEMO_MERCH) || {}, hotSet = ls(K_DEMO_HOT) || {};
      leads = demoClaims((own.length ? own : sampleLeads()).map(function (d) { return fromRaw(d, merchSet, hotSet); }));
      $('mode').innerHTML = own.length ? '<b>Demo mode</b>: check-ins from this device' : '<b>Demo mode</b>: sample data. Set endpoint in config.js to go live.';
      showVersion(null);
      render(); return;
    }
    if (!key()) { $('keypanel').hidden = false; return; }
    $('mode').textContent = 'Live · syncing…';
    post({ action: 'leads', key: key() })
      .then(function (res) {
        if (!res.ok) throw new Error(res.error || 'failed');
        $('keypanel').hidden = true;
        leads = (res.rows || []).filter(function (r) { return r['Ticket']; }).map(fromRow);
        $('mode').innerHTML = '<b>Live</b>' + (res.status && res.status !== 'open' ? ' · check-in ' + esc(res.status) : '') +
          ' · updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        showVersion(res);
        render();
      })
      .catch(function (e) {
        if (/unauthor/.test(e.message)) return askKey();
        $('mode').textContent = leads.length ? 'Offline: showing last data' : 'Offline: could not load leads';
      });
  }
  function askKey() {
    key(''); $('keypanel').hidden = false; $('keyerr').textContent = 'That key was not accepted.'; $('mode').textContent = '';
  }
  function failed(err) { if (/unauthor/.test(err)) askKey(); else alert(err || 'Not saved. Try again.'); }

  function bars(el, counts, cls, onClick, active) {
    var entries = Object.keys(counts).map(function (k) { return [k, counts[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    var max = entries.length ? entries[0][1] : 1;
    el.innerHTML = entries.length ? entries.map(function (e) {
      return '<div class="bar ' + cls + (active === e[0] ? ' active' : '') + '" data-k="' + esc(e[0]) + '"><span class="name">' + esc(e[0]) + '</span><span class="v">' + e[1] +
        '</span><div class="track"><div class="fill" style="width:' + (e[1] / max * 100).toFixed(1) + '%"></div></div></div>';
    }).join('') : '<div class="note">No check-ins yet.</div>';
    if (onClick) el.querySelectorAll('.bar').forEach(function (b) { b.onclick = function () { onClick(b.getAttribute('data-k')); }; });
  }

  function fillSelect(sel, values) {
    var cur = sel.value, first = sel.options[0].outerHTML;
    sel.innerHTML = first + values.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('');
    sel.value = values.indexOf(cur) >= 0 ? cur : '';
  }

  function filtered() {
    var q = $('q').value.trim().toLowerCase(), p = $('f-pri').value, u = $('f-uc').value, o = $('f-owner').value, pp = $('f-pipe').value, lv = $('f-level').value;
    return leads.filter(function (l) {
      if (pp && l.pipeline !== pp) return false;
      if (lv && l.level !== lv) return false;
      if (p && l.priority !== p) return false;
      if (u && l.primary !== u) return false;
      if (o && l.owner !== o) return false;
      if (!q) return true;
      return [l.name, l.company, l.email, l.telegram, l.linkedin, l.x, l.ticket, l.building, l.position, l.focus, l.website, l.workDomain, l.otherInterest, l.klerosUse]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) {
      var x = a[sortKey], y = b[sortKey];
      if (sortKey === 'priority') { var r = { Hot: 3, Warm: 2, Nurture: 1 }; x = r[x] || 0; y = r[y] || 0; }
      return (x > y ? 1 : x < y ? -1 : 0) * sortDir;
    });
  }

  // Visitor-supplied URLs: only http(s) becomes a link (a "javascript:" one would run here, where the key is stored).
  function webLink(u, text) {
    u = String(u || '').trim();
    var href = /^https?:\/\//i.test(u) ? u : /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(\/\S*)?$/i.test(u) ? 'https://' + u : '';
    return href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(text || u) + '</a>' : esc(u);
  }
  function contactLinks(l) {
    var out = [];
    if (l.email) out.push('<a href="mailto:' + esc(l.email) + '">' + esc(l.email) + '</a>');
    if (l.telegram) out.push('<a href="https://t.me/' + esc(String(l.telegram).replace(/^@/, '')) + '" target="_blank" rel="noopener">' + esc(l.telegram) + '</a>');
    if (l.linkedin) out.push(/^https?:\/\//i.test(l.linkedin) ? webLink(l.linkedin, 'LinkedIn') : esc(l.linkedin));
    if (l.x) out.push('<a href="https://x.com/' + esc(String(l.x).replace(/^@/, '')) + '" target="_blank" rel="noopener">' + esc(l.x) + '</a>');
    if (l.website) out.push(webLink(l.website));
    return out.join(' · ') || '<span class="note">none</span>';
  }

  function timeStr(ts) {
    var d = new Date(ts); if (isNaN(d)) return '';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // Merch tier and claim, as the merch desk and the lead detail show them.
  var REASON = { email: 'email', x: 'X account', linkedin: 'LinkedIn profile', telegram: 'Telegram account' };
  function tierPill(name) {
    if (!name) return '<span class="pill none">No tier</span>';
    var t = TIERS.filter(function (x) { return x.name === name; })[0], c = t && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : '';
    return '<span class="pill tier"' + (c ? ' style="background:' + c + '"' : '') + '>' + esc(name) + '</span>';
  }
  function claimText(l) {
    if (l.claim === 'Already claimed') {
      return '<span class="bad">Already claimed' + (l.duplicateOf ? ': same ' + esc(REASON[l.claimReason] || 'details') + ' as ' + esc(l.duplicateOf) : '') + '</span>';
    }
    if (l.claim === 'Check at booth') return '<span class="chk">Same name and company as ' + esc(l.duplicateOf || 'another check-in') + ': check before giving</span>';
    return esc(l.claim);
  }

  function hotBox(l) {
    var field = STAFF.length
      ? '<select id="hot-by"><option value="">Choose One</option>' + STAFF.map(function (s) { return '<option' + (s === hotBy ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>'
      : '<input id="hot-by" placeholder="Who talked to them" value="' + esc(hotBy) + '">';
    var busy = hotBusy === l.id;
    return '<div><div class="k">Talked to them at the booth?</div><div class="hotrow">' + field +
      '<button class="pri" data-hot="' + esc(l.id) + '"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Saving…' : 'Hot Lead') + '</button></div>' +
      (l.wantsCall === 'Yes' ? '<div class="sub" style="margin-top:4px">Asked to connect ✓</div>' : '') + '<div class="err" id="hot-err"></div></div>';
  }

  var PIPES = KLEROS_USE_CASES.filter(function (u) { return u.focus; });
  function renderPipes() {
    var cur = $('f-pipe').value;
    $('pipes').innerHTML = PIPES.map(function (u) {
      var mine = leads.filter(function (l) { return l.pipeline === u.short; });
      var hot = mine.filter(function (l) { return l.priority === 'Hot'; }).length;
      var calls = mine.filter(function (l) { return l.wantsCall === 'Yes'; }).length;
      return '<button class="panel pipe' + (cur === u.short ? ' on' : '') + '" data-p="' + esc(u.short) + '"><div class="t">' + esc(u.short) + '</div>' +
        '<div class="n">' + mine.length + '</div><div class="s"><b>' + hot + ' hot</b> · ' + calls + ' asked to connect</div></button>';
    }).join('');
    $('pipes').querySelectorAll('.pipe').forEach(function (b) {
      b.onclick = function () { var p = b.getAttribute('data-p'); $('f-pipe').value = $('f-pipe').value === p ? '' : p; render(); };
    });
  }

  function render() {
    $('k-total').textContent = leads.length;
    $('k-hot').textContent = leads.filter(function (l) { return l.priority === 'Hot'; }).length;
    $('k-call').textContent = leads.filter(function (l) { return l.wantsCall === 'Yes'; }).length;
    renderPipes();
    $('k-merch').textContent = leads.filter(function (l) { return l.merch; }).length;

    var uc = {}, role = {}, owners = {};
    leads.forEach(function (l) { uc[l.primary] = (uc[l.primary] || 0) + 1; role[l.position] = (role[l.position] || 0) + 1; if (l.owner) owners[l.owner] = 1; });
    bars($('by-uc'), uc, '', function (k) { $('f-uc').value = $('f-uc').value === k ? '' : k; render(); }, $('f-uc').value);
    bars($('by-role'), role, 'role');
    fillSelect($('f-uc'), KLEROS_USE_CASES.map(function (u) { return u.label; }));
    fillSelect($('f-owner'), Object.keys(owners).sort());
    fillSelect($('f-pipe'), KLEROS_USE_CASES.map(function (u) { return u.short; }).concat(['Other']));

    var all = filtered();
    // With thousands of leads, render the best SHOW_MAX rows; search or filter to narrow down.
    var list = all.slice(0, SHOW_MAX);
    $('count').textContent = (all.length > SHOW_MAX ? 'Top ' + SHOW_MAX + ' of ' + all.length + ' matching · ' : all.length + ' of ') + leads.length + (all.length > SHOW_MAX ? ' total' : '');
    $('rows').innerHTML = list.length ? list.map(function (l) {
      var sub = l.student ? (l.gradYear ? 'Graduating ' + esc(l.gradYear) : '') : l.teamSize ? 'Team ' + esc(l.teamSize) : esc(l.seniority);
      var row = '<tr class="lead" data-t="' + esc(l.id) + '"><td><b>' + esc(l.name) + '</b>' + (l.student ? ' <span class="pill stu">Student</span>' : '') +
        (l.returning ? ' <span class="note">(returning)</span>' : '') +
        '<div class="sub">' + esc(l.company) + ' · <span class="nowrap">' + esc(l.ticket) + '</span>' + (l.workDomain ? ' <span class="pill dom">' + esc(l.workDomain) + '</span>' : '') +
        (l.merch ? ' · <span class="given">merch ✓</span>' : '') + (l.claim === 'Already claimed' ? ' <span class="pill dup">duplicate</span>' : l.claim === 'Check at booth' ? ' <span class="pill check">check</span>' : '') +
        (l.flags ? ' <span class="pill Warm">flag</span>' : '') + '</div></td>' +
        '<td class="hide-sm">' + esc(l.position) + '<div class="sub">' + sub + (l.level ? (sub ? ' · ' : '') + '<b>' + esc(l.level) + '</b>' : '') + '</div></td>' +
        '<td class="uc">' + esc(l.primary) + (l.secondary ? '<div class="sub">+ ' + esc(l.secondary) + '</div>' : '') + '</td>' +
        '<td class="score">' + esc(l.fitScore) + '</td>' +
        '<td class="nowrap"><span class="pill ' + esc(l.priority) + '">' + esc(l.priority) + '</span>' + (l.wantsCall === 'Yes' ? '<span class="pill call">connect</span>' : '') + '</td>' +
        '<td class="hide-sm sub nowrap">' + timeStr(l.ts) + '</td></tr>';
      if (openId === l.id) {
        row += '<tr class="detail"><td colspan="6"><div class="dgrid">' +
          '<div><div class="k">Next step</div>' + esc(l.nextStep) + '<div class="sub" style="margin-top:4px">Owner: ' + esc(l.owner) + (l.assigned ? ' · assigned to ' + esc(l.assigned) : '') + '</div></div>' +
          '<div><div class="k">Pitch: ' + esc(l.product) + '</div>' + esc((KLEROS_USE_CASES.filter(function (u) { return u.label === l.primary; })[0] || {}).pitch || '') + '</div>' +
          '<div><div class="k">Contact</div>' + contactLinks(l) + '<div class="sub" style="margin-top:4px">Newsletter: ' + esc(l.newsletter) + '</div></div>' +
          '<div><div class="k">They said</div>' + (esc(l.building) || '<span class="note">nothing</span>') +
          (l.focus ? '<div class="sub" style="margin-top:4px">Main focus: ' + esc(l.focus) + '</div>' : '') +
          '<div class="sub" style="margin-top:4px">Interests: ' + (esc(l.interests) || 'none picked') + (l.otherInterest ? '; other: ' + esc(l.otherInterest) : '') + '</div></div>' +
          (l.klerosUse ? '<div><div class="k">Would use Kleros for</div>' + esc(l.klerosUse) + '</div>' : '') +
          '<div><div class="k">Background research</div>' + esc(l.researchStatus || 'Pending') + (l.relevance ? '<div class="sub" style="margin-top:4px">' + esc(l.relevance) + '</div>' : '') + (l.flags ? '<div style="margin-top:4px"><span class="pill Warm">' + esc(l.flagType || 'Flag') + '</span> ' + esc(l.flags) + '</div>' : '') + '</div>' +
          '<div><div class="k">Why this match</div><span class="sub">' + esc(l.reasons) + '</span></div>' +
          '<div><div class="k">Merch</div>' + tierPill(l.tier) + ' ' + claimText(l) + (l.merch ? '<div class="given" style="margin-top:4px">Given ✓</div>' : '') + '</div>' +
          (l.notes ? '<div><div class="k">Team notes</div>' + esc(l.notes) + '</div>' : '') +
          hotBox(l) +
          '</div></td></tr>';
      }
      return row;
    }).join('') : '<tr><td colspan="6" class="empty">No leads match these filters.</td></tr>';
    document.querySelectorAll('tr.lead').forEach(function (tr) {
      tr.onclick = function () { var t = tr.getAttribute('data-t'); openId = openId === t ? null : t; render(); };
    });
    var hb = $('hot-by');
    if (hb) hb.oninput = hb.onchange = function () { hotBy = hb.value; };
    document.querySelectorAll('[data-hot]').forEach(function (b) { b.onclick = function () { setHot(b.getAttribute('data-hot')); }; });
    merchSearch();
  }

  // Staff flag someone they talked to: Wants call = Yes and a note, on the server.
  function setHot(id) {
    var lead = find(id), by = ($('hot-by').value || '').trim();
    if (!lead) return;
    if (!by) { $('hot-err').textContent = STAFF.length ? 'Choose who talked to them.' : 'Add who talked to them.'; return; }
    hotBy = by;
    if (!ENDPOINT) { var h = ls(K_DEMO_HOT) || {}; h[id] = by; ls(K_DEMO_HOT, h); load(); return; }
    hotBusy = id; render();
    post({ action: 'hot', key: key(), id: id, ticket: lead.ticket, by: by })
      .then(function (r) { hotBusy = ''; if (r.ok) return load(); render(); failed(r.error); })
      .catch(function () { hotBusy = ''; render(); alert('Offline: not saved. Try again when connected.'); });
  }

  // Merch desk. Codes are K- plus 6 characters; "kq2m7a", "K Q2M7A" and "K-Q2M7A" all find K-Q2M7A.
  function merchSearch() {
    var raw = $('ticket').value.trim().toUpperCase(), code = raw.replace(/[\s-]/g, '');
    var el = $('merch-res');
    if (!raw) { el.innerHTML = '<div class="note">Type the code from the visitor\'s screen to find them and mark merch as given.</div>'; return; }
    function norm(l) { return String(l.ticket).toUpperCase().replace(/-/g, ''); }
    // Names are matched on what was typed, so "Kenji" still finds Kenji. Several hits: pick by name.
    var hits = leads.filter(function (l) {
      var t = norm(l);
      return (code && (t.indexOf(code) === 0 || t.indexOf('K' + code) === 0)) || String(l.name).toUpperCase().indexOf(raw) >= 0;
    }).sort(function (a, b) {
      var ea = norm(a) === code || norm(a) === 'K' + code, eb = norm(b) === code || norm(b) === 'K' + code;
      return ea === eb ? 0 : ea ? -1 : 1;
    }).slice(0, 5);
    el.innerHTML = hits.length ? hits.map(function (l) {
      var action = l.merch ? '<span class="given">Given ✓</span> <button data-undo="' + esc(l.id) + '">Undo</button>'
        : l.claim === 'Already claimed' ? '' : '<button class="pri" data-give="' + esc(l.id) + '">Give merch</button>';
      return '<div class="hit"><div class="who"><b>' + esc(l.name) + '</b><small>' + esc(l.ticket) + ' · ' + esc(l.company) + '</small>' +
        '<span class="conf">' + tierPill(l.tier) + ' ' + claimText(l) + '</span></div>' + action + '</div>';
    }).join('') : '<div class="note">No match. Ask them to show their check-in screen, or check them in now.</div>';
    el.querySelectorAll('[data-give],[data-undo]').forEach(function (b) {
      b.onclick = function () { setMerch(b.getAttribute('data-give') || b.getAttribute('data-undo'), !!b.getAttribute('data-give')); };
    });
  }
  // By the visitor's unique id, not the ticket code, so two people can never be marked by mistake.
  // Giving to "Check at booth" means staff checked: the backend marks the row Claimed and recomputes the tier.
  function setMerch(id, value) {
    var lead = find(id);
    if (!lead) return;
    var before = { merch: lead.merch, claim: lead.claim, tier: lead.tier };
    function undo() { lead.merch = before.merch; lead.claim = before.claim; lead.tier = before.tier; render(); }
    lead.merch = value;
    if (value && lead.claim === 'Check at booth') { lead.claim = 'Claimed'; lead.tier = tierOf(lead); }
    render();
    if (!ENDPOINT) { var s = ls(K_DEMO_MERCH) || {}; s[id] = value; ls(K_DEMO_MERCH, s); return; }
    post({ action: 'merch', key: key(), id: id, ticket: lead.ticket, value: value })
      .then(function (r) { if (!r.ok) { undo(); failed(r.error); } })
      .catch(function () { undo(); alert('Offline: merch status not saved. Try again when connected.'); });
  }

  function csv() {
    var cols = ['ts', 'ticket', 'name', 'company', 'student', 'gradYear', 'position', 'teamSize', 'level', 'email', 'website', 'workDomain', 'telegram', 'linkedin', 'x',
      'focus', 'interests', 'building', 'wantsCall', 'newsletter', 'pipeline', 'primary', 'secondary', 'fitScore', 'priority', 'researchStatus', 'flagType', 'flags',
      'product', 'owner', 'nextStep', 'reasons', 'merch', 'tier', 'claim', 'claimReason', 'duplicateOf', 'status', 'assigned', 'notes'];
    // Columns from older Sheets, only when there is something in them.
    ['seniority', 'otherInterest', 'klerosUse'].forEach(function (c) { if (leads.some(function (l) { return l[c]; })) cols.push(c); });
    var lines = [cols.join(',')].concat(filtered().map(function (l) {
      return cols.map(function (c) {
        var v = l[c] == null ? '' : typeof l[c] === 'boolean' ? (l[c] ? 'Yes' : 'No') : String(l[c]);
        if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;   // visitor text must never open as a formula in Excel or Sheets
        return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(',');
    }));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' }));
    a.download = 'kleros-' + String(CFG.event || 'devcon').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-leads-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  fillSelect($('f-level'), LEVELS.slice().reverse());
  document.querySelectorAll('th[data-sort]').forEach(function (th) {
    th.onclick = function () { var k = th.getAttribute('data-sort'); sortDir = sortKey === k ? -sortDir : -1; sortKey = k; render(); };
  });
  ['q', 'f-pri', 'f-uc', 'f-owner', 'f-pipe', 'f-level'].forEach(function (id) { $(id).addEventListener('input', render); });
  $('ticket').addEventListener('input', merchSearch);
  $('refresh').onclick = load;
  $('csv').onclick = csv;
  $('savekey').onclick = function () { key($('key').value.trim()); $('key').value = ''; $('keyerr').textContent = ''; load(); };
  $('key').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('savekey').click(); });

  load();
  // Refresh every minute while the dashboard is visible; skip while the tab is in the background or someone is typing a name.
  function idle() { return !document.hidden && !(document.activeElement && document.activeElement.id === 'hot-by'); }
  setInterval(function () { if (idle()) load(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (idle()) load(); });
})();
