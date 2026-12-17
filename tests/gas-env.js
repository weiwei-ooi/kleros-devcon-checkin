// A fake Apps Script world for the backend tests (backend.test.js, parity.js). Sheets keep real cells, so code
// that finds columns by header name, sizes tabs or reads past the last row behaves as it would live.
// Every call (doPost, doGet, setup, a trigger) is one execution: the bundle is re-run from the top, so globals
// and per-execution memos start fresh while Sheets, Script properties, cache, triggers and locks persist.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// config.js + matching.js + docs-packs.js + Code.gs, the way scripts/apps-script-bundle.sh joins them. `override` is JS run right
// after config.js (for example another merch ladder or edition), before anything reads the config.
// KLEROS_CODE_GS=path runs the tests against another Code.gs (a draft, or a deliberately broken copy).
function bundle(override, code) {
  const gs = process.env.KLEROS_CODE_GS ? fs.readFileSync(process.env.KLEROS_CODE_GS, 'utf8') : read('apps-script/Code.gs');
  return [read('site/config.js'), override || '', read('site/matching.js'), read('site/docs-packs.js'), code || gs].join('\n;\n');
}

// Any method we don't model is a no-op that returns its object, so formatting chains never break a test.
function lenient(obj) {
  return new Proxy(obj, {
    get(t, k) {
      if (k in t || typeof k === 'symbol' || k === 'then' || k === 'toJSON') return t[k];
      return function () { return lenient(t); };
    },
  });
}
const enumOf = () => new Proxy({}, { get: (t, k) => typeof k === 'symbol' ? undefined : String(k) });

function letters(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function colNum(s) { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n; }

function newState(opts) {
  return Object.assign({
    now: Date.now(), tick: 15000, exec: 0, seq: 0,
    props: {}, propReads: { one: 0, all: 0 }, cache: {},
    spreadsheets: {}, active: null, files: {}, folders: {}, triggers: [],
    lock: null, lockBusy: false, lockLeaks: 0,
    logs: [], alerts: [], fetches: [], menus: [],
    tg: { updates: [], members: {}, sent: [], calls: [], notAdmin: false, down: false },
  }, opts || {});
}

/* ---------------------------------------------------------------- Sheets */

function newSheetModel(name) {
  return { name, cells: [], formulas: {}, raw: {}, maxRows: 1000, maxCols: 26, cf: [], writes: 0 };
}

function newSpreadsheet(state, name, folderId) {
  const id = 'sheet-' + (++state.seq) + '-' + crypto.randomBytes(3).toString('hex');
  const ss = { id, name, tz: 'Etc/GMT', sheets: [newSheetModel('Sheet1')], activeIndex: 0 };
  state.spreadsheets[id] = ss;
  state.files[id] = { id, name, parents: [folderId || 'root'] };
  return ss;
}

function valueAt(sh, r, c) { const row = sh.cells[r - 1]; const v = row ? row[c - 1] : undefined; return v === undefined || v === null ? '' : v; }
function hasContent(sh, r, c) { return valueAt(sh, r, c) !== '' || (r + ',' + c) in sh.formulas; }

function store(sh, r, c, v) {
  sh.cells[r - 1] = sh.cells[r - 1] || [];
  const key = r + ',' + c;
  delete sh.formulas[key];
  sh.raw[key] = v;
  if (typeof v === 'string' && v[0] === "'") v = v.slice(1);                      // the "plain text" apostrophe
  else if (typeof v === 'string' && v[0] === '=' && v.length > 1) { sh.formulas[key] = v; v = ''; }   // Sheets runs it
  sh.cells[r - 1][c - 1] = v;
}

function lastRow(sh) { for (let r = sh.cells.length; r >= 1; r--) for (let c = 1; c <= sh.maxCols; c++) if (hasContent(sh, r, c)) return r; return Math.max(0, ...Object.keys(sh.formulas).map(k => +k.split(',')[0])); }
function lastCol(sh) { let m = 0; sh.cells.forEach(row => row && row.forEach((v, i) => { if (v !== '' && v !== undefined && v !== null) m = Math.max(m, i + 1); })); return m; }

function rangeApi(state, ss, sh, r, c, nr, nc) {
  if (!(nr >= 1) || !(nc >= 1)) throw new Error('The number of rows or columns in the range must be at least 1.');
  // Live Sheets grow a tab's rows for a range below the last row, but a column past the last one is an error.
  if (r < 1 || c < 1 || c + nc - 1 > sh.maxCols) throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
  if (r + nr - 1 > sh.maxRows) sh.maxRows = r + nr - 1;
  const grid = f => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => f(r + i, c + j)));
  let self;
  const api = {
    getRow: () => r, getColumn: () => c, getNumRows: () => nr, getNumColumns: () => nc,
    getLastRow: () => r + nr - 1, getLastColumn: () => c + nc - 1,
    getA1Notation: () => letters(c) + r + (nr > 1 || nc > 1 ? ':' + letters(c + nc - 1) + (r + nr - 1) : ''),
    getSheet: () => sheetApi(state, ss, sh),
    getValues: () => grid((y, x) => valueAt(sh, y, x)),
    getValue: () => valueAt(sh, r, c),
    getDisplayValues: () => grid((y, x) => String(valueAt(sh, y, x))),
    getDisplayValue: () => String(valueAt(sh, r, c)),
    getFormulas: () => grid((y, x) => sh.formulas[y + ',' + x] || ''),
    getFormula: () => sh.formulas[r + ',' + c] || '',
    setValues(vs) {
      if (!Array.isArray(vs) || vs.length !== nr) throw new Error('The number of rows in the data does not match the number of rows in the range. The data has ' + (vs && vs.length) + ' but the range has ' + nr + '.');
      vs.forEach((row, i) => {
        if (row.length !== nc) throw new Error('The number of columns in the data does not match the number of columns in the range. The data has ' + row.length + ' but the range has ' + nc + '.');
        row.forEach((v, j) => store(sh, r + i, c + j, v));
      });
      sh.writes++; return self;
    },
    setValue(v) { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) store(sh, r + i, c + j, v); sh.writes++; return self; },
    setFormula(f) { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { store(sh, r + i, c + j, ''); sh.formulas[(r + i) + ',' + (c + j)] = f; } sh.writes++; return self; },
    setFormulas(fs2) { fs2.forEach((row, i) => row.forEach((f, j) => { store(sh, r + i, c + j, ''); if (f) sh.formulas[(r + i) + ',' + (c + j)] = f; })); sh.writes++; return self; },
    clearContent() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { if (sh.cells[r + i - 1]) sh.cells[r + i - 1][c + j - 1] = ''; delete sh.formulas[(r + i) + ',' + (c + j)]; } return self; },
    clear() { return self.clearContent(); },
    // Unchecked checkboxes hold FALSE, which is why getLastRow counts every pre-formatted row.
    insertCheckboxes() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (valueAt(sh, r + i, c + j) === '') store(sh, r + i, c + j, false); return self; },
    getNextDataCell(dir) {
      let y = r;
      if (dir === 'UP' || dir === 'up') { y = r - 1; while (y > 1 && !hasContent(sh, y, c)) y--; y = Math.max(1, y); }
      else if (dir === 'DOWN' || dir === 'down') { y = r + 1; while (y < sh.maxRows && !hasContent(sh, y, c)) y++; }
      return rangeApi(state, ss, sh, y, c, 1, 1);
    },
    offset(dr, dc, nr2, nc2) { return rangeApi(state, ss, sh, r + dr, c + dc, nr2 || nr, nc2 || nc); },
  };
  self = lenient(api);
  return self;
}

function parseA1(a1) {
  const m = /^(?:'?([^'!]+)'?!)?([A-Z]+)(\d*)(?::([A-Z]+)(\d*))?$/i.exec(String(a1).trim());
  if (!m) throw new Error('Range not found: ' + a1);
  return { c1: colNum(m[2]), r1: m[3] ? +m[3] : 1, c2: m[4] ? colNum(m[4]) : null, r2: m[5] ? +m[5] : null, openRows: !!m[4] && !m[5], single: !m[4] };
}

function sheetApi(state, ss, sh) {
  let self;
  const api = {
    getName: () => sh.name, setName(n) { sh.name = n; return self; },
    getSheetId: () => ss.sheets.indexOf(sh) + 1, getIndex: () => ss.sheets.indexOf(sh) + 1,
    getParent: () => spreadsheetApi(state, ss),
    getRange(a, b, nr, nc) {
      if (typeof a === 'string') {
        const p = parseA1(a);
        if (p.single) return rangeApi(state, ss, sh, p.r1, p.c1, 1, 1);
        const r2 = p.openRows ? sh.maxRows : p.r2;
        return rangeApi(state, ss, sh, p.r1, p.c1, r2 - p.r1 + 1, p.c2 - p.c1 + 1);
      }
      return rangeApi(state, ss, sh, a, b, nr === undefined ? 1 : nr, nc === undefined ? 1 : nc);
    },
    getDataRange: () => rangeApi(state, ss, sh, 1, 1, Math.max(1, lastRow(sh)), Math.max(1, lastCol(sh))),
    getLastRow: () => lastRow(sh), getLastColumn: () => lastCol(sh),
    getMaxRows: () => sh.maxRows, getMaxColumns: () => sh.maxCols,
    insertRowsAfter(after, n) { sh.cells.splice(after, 0, ...Array.from({ length: n }, () => [])); shiftFormulas(sh, after, n); sh.maxRows += n; return self; },
    insertRowsBefore(before, n) { return self.insertRowsAfter(before - 1, n); },
    insertColumnsAfter(after, n) { sh.cells.forEach(row => row && row.splice(after, 0, ...Array(n).fill(''))); sh.maxCols += n; return self; },
    insertColumnsBefore(before, n) { return self.insertColumnsAfter(before - 1, n); },
    deleteRow(r) { return self.deleteRows(r, 1); },
    deleteRows(r, n) { sh.cells.splice(r - 1, n); shiftFormulas(sh, r - 1, -n); sh.maxRows -= n; return self; },
    deleteColumns(c, n) { sh.cells.forEach(row => row && row.splice(c - 1, n)); sh.maxCols -= n; return self; },
    deleteColumn(c) { return self.deleteColumns(c, 1); },
    appendRow(row) {
      const r = lastRow(sh) + 1;
      if (r > sh.maxRows) sh.maxRows = r;
      if (row.length > sh.maxCols) sh.maxCols = row.length;
      row.forEach((v, j) => store(sh, r, j + 1, v)); sh.writes++; return self;
    },
    clear() { sh.cells = []; sh.formulas = {}; sh.raw = {}; return self; },
    clearContents() { return self.clear(); },
    setConditionalFormatRules(rules) { sh.cf = rules.slice(); return self; },
    getConditionalFormatRules: () => sh.cf.slice(),
  };
  self = lenient(api);
  return self;
}

function shiftFormulas(sh, after, n) {
  const next = {};
  Object.keys(sh.formulas).forEach(k => { const [r, c] = k.split(',').map(Number); if (n < 0 && r > after && r <= after - n) return; next[(r > after ? r + n : r) + ',' + c] = sh.formulas[k]; });
  sh.formulas = next;
}

function spreadsheetApi(state, ss) {
  const find = name => ss.sheets.find(s => s.name === name);
  let self;
  const api = {
    getId: () => ss.id, getUrl: () => 'https://docs.google.com/spreadsheets/d/' + ss.id + '/edit',
    getName: () => ss.name, rename(n) { ss.name = n; state.files[ss.id].name = n; return self; },
    getSheetByName: n => (find(n) ? sheetApi(state, ss, find(n)) : null),
    getSheets: () => ss.sheets.map(s => sheetApi(state, ss, s)),
    insertSheet(name, index) {
      if (typeof name !== 'string') { index = name; name = 'Sheet' + (ss.sheets.length + 1); }
      if (find(name)) throw new Error('A sheet with the name "' + name + '" already exists. Please enter another name.');
      const sh = newSheetModel(name);
      if (typeof index === 'number') ss.sheets.splice(index, 0, sh); else ss.sheets.push(sh);
      return sheetApi(state, ss, sh);
    },
    deleteSheet(s) {
      if (ss.sheets.length < 2) throw new Error('You can\'t remove all the sheets in a document.');
      const i = ss.sheets.findIndex(x => x.name === s.getName());
      if (i >= 0) ss.sheets.splice(i, 1);
    },
    setActiveSheet(s) { ss.activeIndex = ss.sheets.findIndex(x => x.name === s.getName()); return s; },
    getActiveSheet: () => sheetApi(state, ss, ss.sheets[ss.activeIndex] || ss.sheets[0]),
    moveActiveSheet(pos) { const [sh] = ss.sheets.splice(ss.activeIndex, 1); ss.sheets.splice(pos - 1, 0, sh); ss.activeIndex = pos - 1; },
    setSpreadsheetTimeZone(tz) { ss.tz = tz; }, getSpreadsheetTimeZone: () => ss.tz,
  };
  self = lenient(api);
  return self;
}

function ruleBuilder() {
  const rule = {};
  const b = new Proxy({}, {
    get(t, k) {
      if (k === 'build') return () => Object.assign({ getRanges: () => rule.ranges || [] }, rule);
      if (typeof k === 'symbol') return undefined;
      return function (v) {
        if (k === 'whenTextEqualTo') rule.text = v;
        if (k === 'setBackground') rule.background = v;
        if (k === 'setFontColor') rule.fontColor = v;
        if (k === 'whenFormulaSatisfied') rule.formula = v;
        if (k === 'setRanges') rule.ranges = v;
        if (k === 'requireValueInList') rule.list = v;
        return b;
      };
    },
  });
  return b;
}

/* -------------------------------------------------------------- services */

function telegram(state, url, opts) {
  const tg = state.tg;
  if (tg.down) throw new Error('Address unavailable: ' + url);
  const method = url.split('/').pop(), p = JSON.parse((opts && opts.payload) || '{}');
  tg.calls.push({ method, payload: p, lockHeld: state.lock !== null, exec: state.exec });
  if (method === 'getUpdates') return { ok: true, result: tg.updates.filter(u => u.update_id >= (p.offset || 0)).slice(0, p.limit || 100) };
  if (method === 'getChatMember') {
    if (tg.notAdmin) return { ok: false, description: 'Bad Request: member list is inaccessible' };
    return { ok: true, result: { status: tg.members[p.user_id] || 'left', user: { id: p.user_id } } };
  }
  if (method === 'getMe') return { ok: true, result: { id: 1, username: 'TestBot', is_bot: true } };
  if (method === 'getChatAdministrators') return { ok: true, result: [] };
  if (method === 'sendMessage') { tg.sent.push({ chat: p.chat_id, text: p.text, buttons: !!p.reply_markup, lockHeld: state.lock !== null }); return { ok: true, result: {} }; }
  return { ok: true, result: true };
}

function services(state) {
  const log = (...a) => { state.logs.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); };
  const store_ = (bag, counted) => ({
    getProperty(k) { if (counted) state.propReads.one++; return Object.prototype.hasOwnProperty.call(bag, k) ? bag[k] : null; },
    getProperties() { if (counted) state.propReads.all++; return Object.assign({}, bag); },
    getKeys: () => Object.keys(bag),
    setProperty(k, v) { bag[k] = String(v); return this; },
    setProperties(o, all) { if (all) Object.keys(bag).forEach(k => delete bag[k]); Object.keys(o).forEach(k => { bag[k] = String(o[k]); }); return this; },
    deleteProperty(k) { delete bag[k]; return this; },
    deleteAllProperties() { Object.keys(bag).forEach(k => delete bag[k]); return this; },
  });
  const userProps = {}, docProps = {};
  const cache = {
    get: k => { const e = state.cache[k]; return e && e.exp > state.now ? e.v : null; },
    getAll: ks => { const o = {}; ks.forEach(k => { const v = cache.get(k); if (v !== null) o[k] = v; }); return o; },
    put: (k, v, ttl) => { state.cache[k] = { v: String(v), exp: state.now + (ttl || 600) * 1000 }; },
    putAll: (o, ttl) => Object.keys(o).forEach(k => cache.put(k, o[k], ttl)),
    remove: k => { delete state.cache[k]; },
    removeAll: ks => ks.forEach(k => delete state.cache[k]),
  };
  const lock = () => {
    const exec = state.exec;
    const l = {
      tryLock() { if (state.lockBusy) return false; if (state.lock === null || state.lock === exec) { state.lock = exec; return true; } return false; },
      waitLock(ms) { if (!l.tryLock(ms)) throw new Error('Lock timeout: another process was holding the lock for too long.'); },
      releaseLock() { if (state.lock === exec) state.lock = null; },
      hasLock: () => state.lock === exec,
    };
    return l;
  };
  const trigger = t => ({
    getHandlerFunction: () => t.handler, getUniqueId: () => t.id, getTriggerSourceId: () => t.sourceId || null,
    getTriggerSource: () => (t.type === 'CLOCK' ? 'CLOCK' : 'SPREADSHEETS'), getEventType: () => t.type,
  });
  const triggerBuilder = handler => {
    const t = { handler, type: 'CLOCK', sourceId: null };
    const b = new Proxy({}, {
      get(o, k) {
        if (typeof k === 'symbol') return undefined;
        if (k === 'create') return () => { t.id = 'trigger-' + (++state.seq); state.triggers.push(t); return trigger(t); };
        return function (v) {
          if (k === 'forSpreadsheet') { t.sourceId = typeof v === 'string' ? v : v.getId(); t.type = 'ON_OPEN'; }
          if (k === 'onOpen') t.type = 'ON_OPEN';
          if (k === 'onEdit') t.type = 'ON_EDIT';
          if (k === 'timeBased') t.type = 'CLOCK';
          return b;
        };
      },
    });
    return b;
  };
  const iter = list => { let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] }; };
  const folder = id => { state.folders[id] = state.folders[id] || { id, name: 'Folder ' + id }; return lenient({ getId: () => id, getName: () => state.folders[id].name, getUrl: () => 'https://drive.google.com/drive/folders/' + id }); };
  const file = id => {
    const f = state.files[id] || (state.files[id] = { id, name: id, parents: ['root'] });
    return lenient({
      getId: () => id, getName: () => f.name, setName(n) { f.name = n; },
      getParents: () => iter(f.parents.map(folder)),
      moveTo(dest) { f.parents = [dest.getId()]; },
      getUrl: () => 'https://drive.google.com/file/d/' + id,
    });
  };
  const fmt2 = n => (n < 10 ? '0' : '') + n;
  return {
    ContentService: { createTextOutput: s => { const o = { s, getContent: () => s, setMimeType: () => o }; return o; }, MimeType: enumOf() },
    PropertiesService: { getScriptProperties: () => store_(state.props, true), getUserProperties: () => store_(userProps), getDocumentProperties: () => store_(docProps) },
    CacheService: { getScriptCache: () => cache, getUserCache: () => cache, getDocumentCache: () => cache },
    LockService: { getScriptLock: lock, getDocumentLock: lock, getUserLock: lock },
    SpreadsheetApp: lenient({
      getActiveSpreadsheet: () => (state.active ? spreadsheetApi(state, state.spreadsheets[state.active]) : null),
      getActive: () => (state.active ? spreadsheetApi(state, state.spreadsheets[state.active]) : null),
      openById(id) { if (!state.spreadsheets[id]) throw new Error('Unexpected error while getting the method or property openById on object SpreadsheetApp.'); return spreadsheetApi(state, state.spreadsheets[id]); },
      openByUrl(url) { return this.openById((/\/d\/([^/]+)/.exec(url) || [])[1]); },
      create: name => spreadsheetApi(state, newSpreadsheet(state, name)),
      flush() {},
      getUi: () => lenient({
        createMenu(name) { const m = { name, items: [] }; state.menus.push(m); const b = lenient({ addItem(t, fn) { m.items.push([t, fn]); return b; }, addSeparator: () => b, addSubMenu: () => b, addToUi() {} }); return b; },
        alert(a, b) { state.alerts.push([a, b].filter(x => typeof x === 'string').join('\n')); return 'OK'; },
        showModalDialog(h) { state.alerts.push(String(h && h.getContent ? h.getContent() : h)); },
        showModelessDialog(h) { state.alerts.push(String(h && h.getContent ? h.getContent() : h)); },
        ButtonSet: enumOf(), Button: enumOf(),
      }),
      newDataValidation: ruleBuilder, newConditionalFormatRule: ruleBuilder,
      Direction: { UP: 'UP', DOWN: 'DOWN', NEXT: 'NEXT', PREVIOUS: 'PREVIOUS' },
      BorderStyle: enumOf(), WrapStrategy: enumOf(), ProtectionType: enumOf(), DataValidationCriteria: enumOf(), BooleanCriteria: enumOf(),
    }),
    DriveApp: lenient({ getFileById: file, getFolderById: folder, getRootFolder: () => folder('root') }),
    ScriptApp: lenient({
      getProjectTriggers: () => state.triggers.map(trigger),
      newTrigger: triggerBuilder,
      deleteTrigger(t) { state.triggers = state.triggers.filter(x => x.id !== t.getUniqueId()); },
      getScriptId: () => 'script-file',
      getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' }),
      TriggerSource: { SPREADSHEETS: 'SPREADSHEETS', CLOCK: 'CLOCK' }, EventType: { ON_OPEN: 'ON_OPEN', CLOCK: 'CLOCK', ON_EDIT: 'ON_EDIT' }, AuthMode: enumOf(),
    }),
    UrlFetchApp: {
      fetch(url, opts) {
        state.fetches.push({ url, lockHeld: state.lock !== null });
        if (url.indexOf('https://api.telegram.org/') === 0) { const o = telegram(state, url, opts); return { getResponseCode: () => 200, getContentText: () => JSON.stringify(o) }; }
        throw new Error('unexpected fetch: ' + url.replace(/bot[^/]+/, 'bot<token>'));
      },
    },
    Utilities: lenient({
      getUuid: () => crypto.randomUUID(),
      sleep(ms) { state.now += ms || 0; },
      formatDate(d, tz, f) {
        const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz && tz !== 'GMT' ? tz : 'UTC', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
          .formatToParts(new Date(d)).forEach(x => { p[x.type] = x.value; });
        const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p.month - 1];
        return String(f).replace(/yyyy|MMM|MM|dd|HH|mm|ss|d/g, t => ({ yyyy: p.year, MMM: mon, MM: fmt2(+p.month), dd: fmt2(+p.day), d: String(+p.day), HH: p.hour, mm: p.minute, ss: p.second })[t]);
      },
      base64Encode: x => Buffer.from(typeof x === 'string' ? x : x).toString('base64'),
      base64EncodeWebSafe: x => Buffer.from(typeof x === 'string' ? x : x).toString('base64url'),
      base64Decode: s => [...Buffer.from(s, 'base64')],
      computeDigest: (alg, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map(b => (b > 127 ? b - 256 : b)),
      computeHmacSha256Signature: (v, k) => [...crypto.createHmac('sha256', String(k)).update(String(v)).digest()].map(b => (b > 127 ? b - 256 : b)),
      newBlob: s => ({ getBytes: () => [...Buffer.from(String(s))], getDataAsString: () => String(s) }),
      DigestAlgorithm: enumOf(), Charset: enumOf(),
    }),
    Session: lenient({ getScriptTimeZone: () => 'Etc/GMT', getActiveUser: () => ({ getEmail: () => '' }), getEffectiveUser: () => ({ getEmail: () => '' }) }),
    HtmlService: lenient({ createHtmlOutput: h => { const o = lenient({ getContent: () => String(h || ''), setWidth: () => o, setHeight: () => o, setTitle: () => o }); return o; } }),
    MailApp: lenient({ sendEmail() { throw new Error('the backend must not send email'); } }),
    Logger: { log(...a) { log(...a); return this; } },
    console: { log: log, info: log, warn: log, error: log },
  };
}

/* ---------------------------------------------------------------- loader */

const EXPORTS = ['doPost', 'doGet', 'setup', 'newEdition', 'openEvent', 'closeEvent', 'rotateKeys', 'showKeys', 'onOpen',
  'telegramTick', 'telegramSetup', 'telegramStop', 'docFollowUps', 'DOCS_HEADERS', 'loadExamples', 'deleteExamples', 'rematchAll', 'rebuildViews',
  'HEADERS', 'HOT_HEADERS', 'KLEROS_BOOTH_CONFIG', 'MATCHING_VERSION'];

function load(src, state) {
  const names = Object.keys(services(state));
  const ret = '{' + EXPORTS.map(n => JSON.stringify(n) + ': typeof ' + n + " !== 'undefined' ? " + n + ' : undefined').join(', ') + '}';
  const factory = new Function(...names, src + '\n;return ' + ret + ';');
  const app = {
    state,
    // One execution of a global function (what a request, trigger or editor run does).
    run(fn, ...args) {
      state.exec++; state.now += state.tick;
      const s = services(state);
      const g = factory(...names.map(n => s[n]));
      if (typeof g[fn] !== 'function') throw new Error('the bundle has no function ' + fn);
      try { return g[fn](...args); }
      finally { if (state.lock === state.exec) { state.lockLeaks++; state.lock = null; } }
    },
    globals() { const s = services(state); return factory(...names.map(n => s[n])); },
    post(body, parameter) {
      const out = app.run('doPost', { postData: { contents: typeof body === 'string' ? body : JSON.stringify(body), type: 'text/plain' }, parameter: parameter || {} });
      return JSON.parse(out.getContent ? out.getContent() : out.s);
    },
    get(parameter) { const out = app.run('doGet', { parameter: parameter || {} }); return JSON.parse(out.getContent ? out.getContent() : out.s); },
    ss() { const id = state.props.SHEET_ID || state.active; return id ? state.spreadsheets[id] : null; },
    tab(name, ssId) { const ss = ssId ? state.spreadsheets[ssId] : app.ss(); return ss && ss.sheets.find(s => s.name === name); },
    // Leads by header name: [{header: value}] from row 3, and the raw text written into one cell.
    headers(name) { const sh = app.tab(name || 'Leads'); const hr = name && name !== 'Leads' ? 1 : 2; return sh ? Array.from({ length: sh.maxCols }, (_, i) => valueAt(sh, hr, i + 1)) : []; },
    rows(name) {
      const sh = app.tab(name || 'Leads'), hr = name && name !== 'Leads' ? 1 : 2, H = app.headers(name), out = [];
      if (!sh) return out;
      for (let r = hr + 1; r <= lastRow(sh); r++) {
        const o = { _row: r }; let any = false;
        H.forEach((h, i) => { if (h) { o[h] = valueAt(sh, r, i + 1); if (o[h] !== '' && o[h] !== false) any = true; } });
        if (any) out.push(o);
      }
      return out;
    },
    raw(name, row, header) { const sh = app.tab(name), i = app.headers(name).indexOf(header); return i < 0 ? undefined : sh.raw[row + ',' + (i + 1)]; },
  };
  return app;
}

module.exports = { ROOT, read, bundle, load, newState, newSpreadsheet, newSheetModel, store, valueAt, lastRow, letters };
