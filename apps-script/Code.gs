/**
 * Kleros Devcon booth: lead database on Google Sheets.
 *
 * One Apps Script project: scripts/apps-script-bundle.sh prints site/config.js + site/matching.js + this file as one
 * paste. Edition, city, time zone and the merch ladder come from config.js (KLEROS_BOOTH_CONFIG).
 *
 * Setup (see README.md for the full walkthrough):
 *   1. A standalone Apps Script project; paste the bundle. Optional Script property FOLDER_ID: the Drive folder for the Sheet.
 *   2. Run `setup` once (authorise when asked). It creates the Sheet, builds every tab below, makes the keys
 *      (Sheet menu Kleros > Show keys) and opens check-ins.
 *   3. Deploy > New deployment > Web app: Execute as "Me", Access "Anyone". Put the /exec URL in config.js.
 *   Next Devcon: update config.js, paste the bundle, run `newEdition` (fresh Sheet, new keys). After the event: `closeEvent`.
 *
 * Script properties: SHEET_ID, SHEET_EVENT (event the Sheet was built for), FOLDER_ID, EVENT_STATUS ('open' or
 * 'closed'; missing = closed), DASHBOARD_KEY, AGENT_KEY, KIOSK_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_GROUP, TELEGRAM_OFFSET,
 * ALERT_CHAT_ID. Never log any of the keys or the token.
 *
 * Tabs built by setup():
 *   Read me          what everything means
 *   Leads            master table, one row per check-in (the only tab anyone writes to)
 *   Hot leads        "Connect with the Kleros team" requests (site/connect.html), for the team to follow up
 *   Priority queue   everyone, best leads first
 *   By pipeline      one block per Kleros track (focus pipelines first), then Other
 *   By level         Decision-maker / Influencer / Practitioner / Community
 *   Flags            leads where research found something worth acting on
 *   Research queue   leads still waiting for background research
 *   Dashboard        counts by pipeline x level, priority, research progress, merch
 *   Agent log        every write made by a research agent
 *
 * HTTP API: POST with a JSON body sent as text/plain. GET only answers { ok, service, status }.
 * Visitor actions answer { ok: true, closed: true } and write nothing unless EVENT_STATUS is open:
 *   {check-in payload}                          booth form check-in (kiosk: staff token)
 *   {action:'verify', id, tg, steps}            page polls: merch tier, Telegram, already claimed; records the page's steps
 *   {action:'connect', rid, name, company, …}   Connect page → Hot leads tab
 *   {action:'kiosk', key}                       checks a kiosk token
 * Keyed actions work any time:
 *   {action:'leads', key}                       all leads (DASHBOARD_KEY)
 *   {action:'redeem', id}                       the hold-to-redeem button on the visitor's ticket: merch given
 *   {action:'merch', key, id, value}            merch desk: merch given (DASHBOARD_KEY)
 *   {action:'hot', key, id, by}                 staff flag someone they talked to (DASHBOARD_KEY)
 *   {action:'queue', key, limit}                leads waiting for research (AGENT_KEY or DASHBOARD_KEY)
 *   {action:'enrich', key, ticket, agent, fields, note}   research agent write-back (AGENT_KEY)
 */

var C = KLEROS_BOOTH_CONFIG;

var LEADS = 'Leads';
var HOT = 'Hot leads';
var LOG = 'Agent log';
var DOCS = 'Doc requests';
// Pre-formatted rows in Leads. Devcon can bring up to ~10,000 check-ins; check-ins add more rows if this fills up.
var CAPACITY = 10000;
var SHEET_NAME = 'Kleros ' + C.edition + ' · Booth Leads Database';
var KEY_NAMES = ['DASHBOARD_KEY', 'AGENT_KEY', 'KIOSK_KEY'];

// Column groups of a new Sheet. Order here is the column order in the sheet. The code finds columns by their
// header in row 2, so a Sheet built with an older layout still reads; writes to columns it lacks are skipped.
var GROUPS = [
  { name: 'Who they are', color: '#4d00b4', cols: [
    'Ticket', 'Checked in at', 'Name', 'Company', 'Student', 'Graduation year', 'Role', 'Team size',
    'Email', 'Website', 'Telegram', 'LinkedIn', 'X'] },
  { name: 'What they told us', color: '#6b2fa8', cols: [
    'Main focus', 'Interests', 'Working on', 'Wants call', 'Newsletter'] },
  { name: 'Kleros fit (automatic)', color: '#9013fe', cols: [
    'Pipeline', 'Primary use case', 'Secondary use case', 'Level', 'Fit score', 'Priority',
    'Suggested product', 'Owner', 'Next step', 'Match reasons', 'Work domain'] },
  { name: 'Background research (agents)', color: '#0b6b5c', cols: [
    'Research status', 'Researched at', 'Researched by', 'Confidence',
    'Verified title', 'Company summary', 'Company stage', 'Funding & backers', 'Ecosystems',
    'Relevance to Kleros', 'Flag type', 'Flags', 'Sources'] },
  { name: 'Team follow-up', color: '#7a5200', cols: [
    'Status', 'Assigned to', 'Last contact', 'Team notes', 'Merch given', 'Returning visitor'] },
  { name: 'Merch tier', color: '#8a6200', cols: [
    'Tier', 'Claim', 'Claim reason', 'Duplicate of', 'Telegram check', 'Telegram account', 'Telegram ID',
    'Followed X', 'Followed LinkedIn', 'Kleros 101', 'Quiz wrong picks', 'Steps updated'] },
  // Last on purpose: for formulas and code, hidden.
  { name: 'System', color: '#55565a', cols: [
    'Priority rank', 'Level rank', 'Source', 'Event', 'Client ID', 'Client time', 'Identity keys', 'Matching version'] }
];

var HEADERS = [];
GROUPS.forEach(function (g) { HEADERS = HEADERS.concat(g.cols); });

function group_(name) { return GROUPS.filter(function (g) { return g.name === name; })[0]; }

// Only these columns may be written by research agents.
var RESEARCH_COLS = group_('Background research (agents)').cols;
var MERCH_COLS = group_('Merch tier').cols;

// Visitor text kept exactly as typed ("0012" or "3/11" never turn into numbers or dates). Not X or Telegram:
// they start with "@", which text_ guards with an apostrophe that a plain-text cell would show.
var TEXT_COLS = ['Name', 'Company', 'Graduation year', 'Role', 'Team size', 'Email', 'Website', 'LinkedIn', 'Main focus',
  'Interests', 'Working on', 'Duplicate of', 'Client ID', 'Identity keys', 'Matching version'];

var LISTS = {
  'Research status': ['Pending', 'In progress', 'Done', 'Needs human', 'Skip'],
  'Confidence': ['High', 'Medium', 'Low'],
  'Flag type': ['Partnership', 'Integration', 'Enterprise deal', 'Investor', 'Speaker / content', 'AI juror operator',
                'Hiring / talent', 'Media', 'Competitor', 'Risk', 'None'],
  'Status': ['New', 'Contacted', 'Call booked', 'In discussion', 'Integrating', 'Not a fit'],
  'Company stage': ['Idea / pre-seed', 'Seed', 'Series A+', 'Public / large enterprise', 'DAO / protocol',
                    'Government / institution', 'University / research', 'Independent', 'Unknown']
};

// "Connect with the Kleros team" (site/connect.html): people who want a real follow-up, not just merch. One row
// each in the Hot leads tab, for the team to work through. Request ID stays last.
var HOT_HEADERS = ['Sent at', 'Name', 'Company', 'Role', 'Email', 'Telegram', 'LinkedIn', 'Wants to talk about', 'Their project',
  'Project link', 'Timing', 'Reach them by', 'Talked to at the booth', 'Check-in ticket', 'Pipeline', 'Follow-up owner', 'Status',
  'Team notes', 'Event', 'Request ID'];

// "Ask Kleros" (site/docs.html): a visitor scans a question's Telegram code, the bot sends that doc pack and logs a
// row here; one follow-up message a week later (docFollowUps, daily). Packs live in site/docs-packs.js (DocPacks.gs).
var DOCS_HEADERS = ['Asked at', 'Telegram ID', 'Telegram', 'Name', 'Topic', 'Pack', 'Follow-up due', 'Follow-up', 'Event'];
var DOC_FOLLOW_DAYS = 7;

var TICKET_RE = /^K-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;

/* --------------------------------------------------------------- state */

// Read once per execution: Script properties, the spreadsheet (and whether this run created it) and each tab's
// columns. Public functions start afresh; they call each other through the inner functions (setup_, rotateKeys_).
var memo_ = { cols: {} };
function fresh_() { memo_ = { cols: {} }; }

function props_() {
  if (!memo_.props) memo_.props = PropertiesService.getScriptProperties().getProperties();
  return memo_.props;
}
function prop_(k) { return String(props_()[k] || '').trim(); }
function setProp_(k, v) { PropertiesService.getScriptProperties().setProperty(k, String(v)); props_()[k] = String(v); }
function delProp_(k) { PropertiesService.getScriptProperties().deleteProperty(k); delete props_()[k]; }

function eventStatus_() { return prop_('EVENT_STATUS') === 'open' ? 'open' : 'closed'; }

function newKey_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function keyOk_(key, names) {
  key = String(key || '');
  return !!key && names.some(function (n) { return key === prop_(n); });
}

// The database: the Sheet this script is bound to (or whose menu ran it), else SHEET_ID. Only setup and newEdition create one.
function ss_(create) {
  if (memo_.ss) return memo_.ss;
  var ss = SpreadsheetApp.getActiveSpreadsheet() || (prop_('SHEET_ID') ? SpreadsheetApp.openById(prop_('SHEET_ID')) : null);
  if (!ss) { require_(create, 'not set up'); ss = createSheet_(prop_('FOLDER_ID')); }
  return (memo_.ss = ss);
}

function createSheet_(folderId) {
  var ss = SpreadsheetApp.create(SHEET_NAME);
  if (folderId) DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(folderId));
  setProp_('SHEET_ID', ss.getId());
  memo_.created = ss.getId();
  return (memo_.ss = ss);
}

function sheet_(name) { return ss_().getSheetByName(name) || ss_().insertSheet(name); }

// Leads for a request: a missing or blank tab is an error (pages keep the request and retry), never a silent write.
function leadsSheet_() {
  var sh = ss_().getSheetByName(LEADS);
  require_(sh && col_(sh, 'Ticket') && col_(sh, 'Client ID'), 'not set up');
  return sh;
}

// A tab's columns by header: row 2 in Leads (row 1 holds the group bands), row 1 elsewhere.
function cols_(sh) {
  var name = sh.getName();
  if (!memo_.cols[name]) {
    var n = sh.getLastColumn(), c = { width: n, names: [], at: {} };
    if (n) c.names = sh.getRange(name === LEADS ? 2 : 1, 1, 1, n).getValues()[0].map(function (h) { return String(h).trim(); });
    c.names.forEach(function (h, i) { if (h && !c.at.hasOwnProperty(h)) c.at[h] = i + 1; });
    memo_.cols[name] = c;
  }
  return memo_.cols[name];
}
function col_(sh, h) { var at = cols_(sh).at; return at.hasOwnProperty(h) ? at[h] : 0; }

function letter_(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
function L_(h) { return letter_(col_(sheet_(LEADS), h)); }

// Last row holding a lead. Based on the Ticket column, because the Merch checkboxes make Google treat every
// pre-formatted row as "used". Ctrl+Up from the bottom of that column: one lookup however many rows are
// pre-formatted (reading the whole column took ~3 s per call with 10,000 rows).
function lastRow_(sh) {
  var bottom = sh.getRange(sh.getMaxRows(), col_(sh, 'Ticket') || 1);
  if (bottom.getValue() !== '') return bottom.getRow();   // table filled to the very last row
  return Math.max(2, bottom.getNextDataCell(SpreadsheetApp.Direction.UP).getRow());
}

// n values of one Leads column from row 3 down ('' each when the Sheet has no such column).
function colValues_(sh, h, n) {
  var c = col_(sh, h), out = [];
  if (n < 1) return out;
  if (c) return sh.getRange(3, c, n, 1).getValues().map(function (r) { return r[0]; });
  for (var i = 0; i < n; i++) out.push('');
  return out;
}

// First row (or with `latest`, the last one) whose `header` cell equals value.
function findRow_(sh, header, value, latest) {
  if (!col_(sh, header) || value == null || value === '') return -1;
  var vals = colValues_(sh, header, lastRow_(sh) - 2);
  for (var k = 0; k < vals.length; k++) {
    var i = latest ? vals.length - 1 - k : k;
    if (String(vals[i]) === String(value)) return i + 3;
  }
  return -1;
}

// Row of a check-in by client id. The row number is cached, and checked against Client ID before use.
function rowById_(sh, id) {
  id = String(id == null ? '' : id);
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return -1;
  var cache = CacheService.getScriptCache(), hit = Number(cache.get('row:' + id));
  if (hit >= 3 && hit <= sh.getMaxRows() && String(sh.getRange(hit, col_(sh, 'Client ID')).getValue()) === id) return hit;
  var row = findRow_(sh, 'Client ID', id);
  if (row > 0) cache.put('row:' + id, String(row), 21600);
  return row;
}

function rowObj_(sh, row) {
  var c = cols_(sh), vals = sh.getRange(row, 1, 1, c.width).getValues()[0], o = {};
  c.names.forEach(function (h, i) { if (h && !o.hasOwnProperty(h)) o[h] = vals[i]; });
  return o;
}

// Every Leads row from row 3 as { header: value }.
function table_(sh) {
  var last = lastRow_(sh), c = cols_(sh);
  if (last < 3 || !c.width) return [];
  return sh.getRange(3, 1, last - 2, c.width).getValues().map(function (r) {
    var o = {};
    c.names.forEach(function (h, k) { if (h && !o.hasOwnProperty(h)) o[h] = r[k]; });
    return o;
  });
}

// Writes rows of { header: value } (same keys in each) from `row` down: only the columns the sheet has,
// one call per run of neighbouring columns.
function writeBlock_(sh, row, objs) {
  if (!objs.length) return;
  var hs = Object.keys(objs[0]).filter(function (h) { return col_(sh, h); })
    .sort(function (a, b) { return col_(sh, a) - col_(sh, b); });
  for (var i = 0; i < hs.length; ) {
    var j = i;
    while (j + 1 < hs.length && col_(sh, hs[j + 1]) === col_(sh, hs[j]) + 1) j++;
    var run = hs.slice(i, j + 1);
    sh.getRange(row, col_(sh, hs[i]), objs.length, run.length)
      .setValues(objs.map(function (o) { return run.map(function (h) { return o[h]; }); }));
    i = j + 1;
  }
}
function writeCells_(sh, row, values) { writeBlock_(sh, row, [values]); }

function merge_(to, from) { Object.keys(from).forEach(function (k) { to[k] = from[k]; }); return to; }

// Runs fn under the script lock, waiting up to ms. With `soft`, gives up quietly instead (returns undefined).
function withLock_(ms, fn, soft) {
  var lock = LockService.getScriptLock();
  if (!soft) lock.waitLock(ms);   // a busy timeout throws: respond_ answers with it and the page retries
  else if (!lock.tryLock(ms)) return undefined;
  try { return fn(); } finally { lock.releaseLock(); }
}

/* --------------------------------------------------------------- setup */

/**
 * Builds or refreshes every tab. Never deletes a tab, except the empty default tab of a Sheet it just created, and
 * refuses a Leads tab built with other columns that holds data (that is an older edition: run newEdition).
 */
function setup() { fresh_(); setup_(); }

function setup_() {
  var ss = ss_(true), leads = ss.getSheetByName(LEADS), created = memo_.created === ss.getId();
  var built = prop_('SHEET_EVENT');
  if (!created && built && built !== C.event) {
    Logger.log('This Sheet is for ' + built + ': run newEdition() for ' + C.event + '. Nothing changed.');
    return;
  }
  if (leads && !sameLayout_(leads) && lastRow_(leads) >= 3) {
    Logger.log('Leads was built with other columns: run newEdition() for a new Sheet. Nothing changed.');
    return;
  }
  buildLeads_();
  timeZone_();
  buildHot_();
  buildViews_();
  buildDashboard_();
  buildLog_();
  buildReadme_();
  tidyDrive_();
  var order = ['Read me', LEADS, HOT, 'Priority queue', 'By pipeline', 'By level', 'Flags', 'Research queue', 'Dashboard', LOG];
  // Only the default empty tab of a spreadsheet made just now goes; every other tab stays (after these, in its order).
  if (created) ss.getSheets().forEach(function (sh) {
    if (order.indexOf(sh.getName()) < 0 && sh.getLastRow() === 0 && sh.getLastColumn() === 0) ss.deleteSheet(sh);
  });
  order.forEach(function (name, i) { ss.setActiveSheet(sheet_(name)); ss.moveActiveSheet(i + 1); });
  ss.setActiveSheet(sheet_(LEADS));
  // Standalone projects don't get onOpen for free; install it once per spreadsheet so the Kleros menu shows there.
  var hasOpen = ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === 'onOpen' && t.getTriggerSourceId() === ss.getId();
  });
  if (!hasOpen) ScriptApp.newTrigger('onOpen').forSpreadsheet(ss).onOpen().create();
  KEY_NAMES.forEach(function (k) { if (!prop_(k)) setProp_(k, newKey_()); });
  if (created) { setProp_('SHEET_EVENT', C.event); setProp_('EVENT_STATUS', 'open'); }
  Logger.log('Sheet ready for ' + C.event + ': ' + ss.getUrl() + ' (check-ins ' + eventStatus_() + '). Keys: Sheet menu Kleros › Show keys.');
}

// Does this Leads tab start with the columns setup() builds? (The team may add columns after them.)
function sameLayout_(sh) {
  var names = cols_(sh).names;
  return HEADERS.every(function (h, i) { return names[i] === h; });
}

// Name the Sheet and keep this backend project in the same Drive folder as the Sheet.
function tidyDrive_() {
  ss_().rename(SHEET_NAME);
  try {
    var folder = DriveApp.getFileById(ss_().getId()).getParents();
    if (!folder.hasNext()) return;
    var f = folder.next();
    var script = DriveApp.getFileById(ScriptApp.getScriptId());
    var inFolder = false, ps = script.getParents();
    while (ps.hasNext()) if (ps.next().getId() === f.getId()) inFolder = true;
    if (!inFolder) script.moveTo(f);
  } catch (err) { /* a script bound to its Sheet is not a Drive file */ }
}

function buildLeads_() {
  var sh = sheet_(LEADS);
  // New tabs only have 26 columns and 1,000 rows; size the table for every header and CAPACITY leads.
  if (sh.getMaxColumns() < HEADERS.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEADERS.length - sh.getMaxColumns());
  if (sh.getMaxRows() < CAPACITY + 2) sh.insertRowsAfter(sh.getMaxRows(), CAPACITY + 2 - sh.getMaxRows());
  // Row 1: group bands. Row 2: headers. Data from row 3.
  var c = 1;
  GROUPS.forEach(function (g) {
    // Coloured band without merging, so the first columns can stay frozen.
    var r = sh.getRange(1, c, 1, g.cols.length);
    r.breakApart().setBackground(g.color).setFontColor('#ffffff').setFontWeight('bold');
    sh.getRange(1, c).setValue(g.name);
    sh.getRange(2, c, 1, g.cols.length).setValues([g.cols]).setBackground(g.color).setFontColor('#ffffff').setFontWeight('bold');
    c += g.cols.length;
  });
  delete memo_.cols[LEADS];
  sh.setFrozenRows(2);
  sh.setFrozenColumns(3);
  sh.getRange(2, 1, 1, HEADERS.length).setWrap(true).setVerticalAlignment('middle');

  var n = sh.getMaxRows() - 2, at = function (h) { return HEADERS.indexOf(h) + 1; };
  Object.keys(LISTS).forEach(function (h) {
    sh.getRange(3, at(h), n, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(LISTS[h], true).setAllowInvalid(true).build());
  });
  sh.getRange(3, at('Merch given'), n, 1).insertCheckboxes();
  TEXT_COLS.forEach(function (h) { sh.getRange(3, at(h), n, 1).setNumberFormat('@'); });
  sh.setConditionalFormatRules(formatRules_(sh, at));

  var widths = { 'Name': 160, 'Company': 160, 'Next step': 280, 'Match reasons': 220, 'Company summary': 260,
                 'Relevance to Kleros': 260, 'Flags': 240, 'Sources': 220, 'Team notes': 220, 'Working on': 240 };
  HEADERS.forEach(function (h, i) { sh.setColumnWidth(i + 1, widths[h] || 120); });
  sh.hideColumns(at('Priority rank'), group_('System').cols.length);
}

// Every colour rule on Leads (setting them replaces the old set, so this is safe to re-apply).
function formatRules_(sh, at) {
  var n = sh.getMaxRows() - 2;
  var rng = function (h) { return sh.getRange(3, at(h), n, 1); };
  var rule = function (h, text, bg, fg) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text).setBackground(bg).setFontColor(fg).setRanges([rng(h)]).build();
  };
  return [
    rule('Priority', 'Hot', '#ffd6e0', '#9b0034'),
    rule('Priority', 'Warm', '#fff1cc', '#7a5200'),
    rule('Priority', 'Nurture', '#e6f7f4', '#0b6b5c'),
    rule('Level', 'Decision-maker', '#efe3ff', '#4d00b4'),
    rule('Wants call', 'Yes', '#ffd6e0', '#9b0034'),
    rule('Research status', 'Pending', '#f1f1f4', '#55565a'),
    rule('Research status', 'Needs human', '#fff1cc', '#7a5200'),
    SpreadsheetApp.newConditionalFormatRule().whenCellNotEmpty().setBackground('#fff1cc').setFontColor('#7a5200').setRanges([rng('Flags')]).build(),
    rule('Claim', 'Already claimed', '#ffd6e0', '#9b0034'),
    rule('Claim', 'Check at booth', '#fff1cc', '#7a5200')
  ].concat(C.merch.tiers.map(function (t) { return rule('Tier', t.name, t.color, '#1b1240'); }));
}

// Sheet clock in the event's local time, and check-in times shown with the hour.
function timeZone_() {
  ss_().setSpreadsheetTimeZone(C.timeZone);
  var sh = sheet_(LEADS), n = sh.getMaxRows() - 2;
  ['Checked in at', 'Client time'].forEach(function (h) {
    if (col_(sh, h)) sh.getRange(3, col_(sh, h), n, 1).setNumberFormat('d mmm yyyy, hh:mm');
  });
}

function docsSheet_() {
  var sh = sheet_(DOCS);
  if (sh.getLastRow() <= 1) {
    sh.getRange(1, 1, 1, DOCS_HEADERS.length).setValues([DOCS_HEADERS]).setFontWeight('bold').setBackground('#efe3ff');
    sh.setFrozenRows(1);
    delete memo_.cols[DOCS];
  }
  return sh;
}

function hotSheet_() {
  var sh = sheet_(HOT);
  if (sh.getLastRow() <= 1) {
    sh.getRange(1, 1, 1, HOT_HEADERS.length).setValues([HOT_HEADERS]).setFontWeight('bold').setBackground('#efe3ff');
    sh.setFrozenRows(1);
    delete memo_.cols[HOT];
  }
  return sh;
}

function buildHot_() {
  var sh = hotSheet_(), n = sh.getMaxRows() - 1;
  if (n < 1) return;
  cols_(sh).names.forEach(function (h, i) {
    if (h === 'Sent at') sh.getRange(2, i + 1, n, 1).setNumberFormat('d mmm yyyy, hh:mm');
    else if (h && h !== 'Telegram') sh.getRange(2, i + 1, n, 1).setNumberFormat('@');
  });
}

// Columns every view shows, in this order (those the Sheet has).
var VIEW_COLS = ['Ticket', 'Name', 'Company', 'Role', 'Team size', 'Level', 'Pipeline', 'Primary use case',
                 'Priority', 'Fit score', 'Work domain', 'Wants call', 'Next step', 'Owner', 'Flag type', 'Flags',
                 'Research status', 'Status', 'Email', 'Telegram', 'LinkedIn'];

function viewCols_() {
  var sh = sheet_(LEADS);
  return VIEW_COLS.filter(function (h) { return col_(sh, h); });
}

function query_(where, order, limit) {
  return '=IFERROR(QUERY(' + "'" + LEADS + "'!A3:" + letter_(cols_(sheet_(LEADS)).width) + ', "select ' +
    viewCols_().map(function (h) { return L_(h); }).join(', ') + ' where ' + where +
    (order ? ' order by ' + order : '') + (limit ? ' limit ' + limit : '') + '", 0), "Nothing here yet")';
}

// Per-section cap on the stacked views (By pipeline, By level). Priority queue and Leads hold everyone.
var SECTION_LIMIT = 100;
function countNote_(col, value, label) {
  return '="' + label + ' · " & COUNTIF(' + "'" + LEADS + "'!" + L_(col) + '3:' + L_(col) + ',"' + value + '") & " leads (best ' + SECTION_LIMIT + ' shown; filter Priority queue for all)"';
}

function header_(sh, row, title, note) {
  var cols = viewCols_();
  sh.getRange(row, 1).setValue(title).setFontWeight('bold').setFontSize(12).setFontColor('#4d00b4');
  if (note) sh.getRange(row, 2).setValue(note).setFontColor('#55565a');
  sh.getRange(row + 1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#efe3ff');
}

// Every Kleros track from matching.js, focus pipelines first, then the catch-all.
function pipelines_() { return KLEROS_USE_CASES.map(function (u) { return u.short; }).concat(['Other']); }

function buildViews_() {
  var best = L_('Priority rank') + ' asc, ' + L_('Level rank') + ' asc, ' + L_('Fit score') + ' desc';
  var notEmpty = L_('Ticket') + ' is not null';

  var pq = sheet_('Priority queue'); pq.clear();
  header_(pq, 1, 'Priority queue', 'Hot first, then decision-makers, then fit score. Read-only: edit in Leads.');
  pq.getRange(3, 1).setFormula(query_(notEmpty, best));
  pq.setFrozenRows(2);

  // Fixed-size blocks: each section shows its best SECTION_LIMIT leads, so sections never overlap.
  var BLOCK = SECTION_LIMIT;
  var fit = function (sh, sections) {   // a new tab has 1,000 rows, fewer than a dozen blocks need
    var need = sections * (BLOCK + 3);
    if (sh.getMaxRows() < need) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows());
  };
  var bp = sheet_('By pipeline'); bp.clear();
  fit(bp, pipelines_().length);
  pipelines_().forEach(function (p, i) {
    var r = 1 + i * (BLOCK + 3);
    var uc = KLEROS_USE_CASES.filter(function (u) { return u.short === p; })[0];
    header_(bp, r, p, '');
    bp.getRange(r, 2).setFormula(countNote_('Pipeline', p, uc ? (uc.focus ? 'Focus pipeline · ' : '') + uc.product : 'No clear signal yet'));
    bp.getRange(r + 2, 1).setFormula(query_(L_('Pipeline') + " = '" + p + "'", best, SECTION_LIMIT));
  });

  var bl = sheet_('By level'); bl.clear();
  fit(bl, 4);
  ['Decision-maker', 'Influencer', 'Practitioner', 'Community'].forEach(function (lv, i) {
    var r = 1 + i * (BLOCK + 3);
    header_(bl, r, lv, '');
    bl.getRange(r, 2).setFormula(countNote_('Level', lv, { 'Decision-maker': 'Founders with a team, executives', 'Influencer': 'BD, product, engineering, legal, investors',
      'Practitioner': 'Research, marketing, design and other roles', 'Community': 'Students and community' }[lv]));
    bl.getRange(r + 2, 1).setFormula(query_(L_('Level') + " = '" + lv + "'", best, SECTION_LIMIT));
  });

  var fl = sheet_('Flags'); fl.clear();
  header_(fl, 1, 'Flags', 'Research found something worth acting on.');
  fl.getRange(3, 1).setFormula(query_(L_('Flags') + ' is not null', best));

  var rq = sheet_('Research queue'); rq.clear();
  header_(rq, 1, 'Research queue', 'Waiting for background research. Agents work top to bottom.');
  rq.getRange(3, 1).setFormula(query_(L_('Research status') + " = 'Pending' or " + L_('Research status') + " = 'In progress'", best));
}

function buildDashboard_() {
  hotSheet_();   // the Hot leads count below reads it
  var leads = sheet_(LEADS), sh = sheet_('Dashboard'); sh.clear();
  var colRef = function (h) { return "'" + LEADS + "'!" + L_(h) + '3:' + L_(h); };
  var count = function (h, crit) { return '=COUNTIF(' + colRef(h) + ',' + crit + ')'; };
  sh.getRange('A1').setValue('Kleros at ' + C.edition + ' · lead dashboard').setFontWeight('bold').setFontSize(14).setFontColor('#4d00b4');

  // [label, the Leads column it counts, formula]. A row whose column this Sheet lacks is left out.
  var kpis = [
    ['Check-ins', 'Ticket', '=COUNTA(' + colRef('Ticket') + ')'],
    ['Hot', 'Priority', count('Priority', '"Hot"')],
    ['Decision-makers', 'Level', count('Level', '"Decision-maker"')],
    ['Work domain', 'Work domain', count('Work domain', '"<>"')],
    ['Students', 'Student', count('Student', '"Yes"')],
    ['Asked to connect', 'Wants call', count('Wants call', '"Yes"')],
    ['Hot leads (Connect form)', 'Ticket', "=COUNTA('" + HOT + "'!A2:A)"],
    ['Flagged by research', 'Flags', count('Flags', '"<>"')],
    ['Research pending', 'Research status', count('Research status', '"Pending"')],
    ['Merch given', 'Merch given', count('Merch given', 'TRUE')]
  ].concat(C.merch.tiers.map(function (t) {
    return [t.name + ' tier', 'Tier', count('Tier', '"' + String(t.name).replace(/"/g, '""') + '"')];
  })).concat([
    ['Joined Telegram', 'Telegram check', count('Telegram check', '"Joined"')],
    ['Already claimed', 'Claim', count('Claim', '"Already claimed"')],
    ['Check at booth', 'Claim', count('Claim', '"Check at booth"')]
  ]).filter(function (k) { return col_(leads, k[1]); }).map(function (k) { return [k[0], k[2]]; });
  sh.getRange(3, 1, kpis.length, 2).setValues(kpis);
  sh.getRange(3, 1, kpis.length, 1).setFontWeight('bold');

  var pipes = pipelines_();
  var levels = ['Decision-maker', 'Influencer', 'Practitioner', 'Community'];
  var top = 3 + kpis.length + 2;
  sh.getRange(top, 1).setValue('Pipeline × level').setFontWeight('bold').setFontColor('#4d00b4');
  sh.getRange(top + 1, 1, 1, levels.length + 3).setValues([['Pipeline'].concat(levels).concat(['Total', 'Hot'])])
    .setFontWeight('bold').setBackground('#efe3ff');
  pipes.forEach(function (p, i) {
    var row = [p];
    levels.forEach(function (lv) {
      row.push('=COUNTIFS(' + colRef('Pipeline') + ',"' + p + '",' + colRef('Level') + ',"' + lv + '")');
    });
    row.push('=COUNTIF(' + colRef('Pipeline') + ',"' + p + '")');
    row.push('=COUNTIFS(' + colRef('Pipeline') + ',"' + p + '",' + colRef('Priority') + ',"Hot")');
    sh.getRange(top + 2 + i, 1, 1, row.length).setValues([row]);
  });
  sh.setColumnWidth(1, 180);
}

function buildLog_() {
  var sh = sheet_(LOG);
  sh.getRange(1, 1, 1, 6).setValues([['Time', 'Agent', 'Ticket', 'Action', 'Fields written', 'Notes']])
    .setFontWeight('bold').setBackground('#0b6b5c').setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

var STEP_WORDS = { checkin: 'check in', telegram: 'join the Kleros Telegram', x: 'follow on X', linkedin: 'follow on LinkedIn',
  quiz: 'pass the Kleros 101 quiz', connect: 'send the Connect form' };

function buildReadme_() {
  var sh = sheet_('Read me'); sh.clear();
  var ladder = C.merch.tiers.map(function (t) {
    return t.name + ': ' + (t.needs || []).map(function (s) { return STEP_WORDS[s] || s; }).join(', ');
  }).join('. ');
  var titles = ['How data gets here', 'Priority', 'Level (from Role and Team size)', 'Merch', 'Rules'];
  var rows = [
    ['Kleros at ' + C.edition + ' · lead database'],
    [''],
    ['How data gets here'],
    ['1. A visitor scans the booth QR and checks in. The page posts to this Sheet (Apps Script web app), which sets the ticket, the time, the source (qr or kiosk) and the event.'],
    ['2. A new row lands in Leads. Kleros fit is filled in automatically by the matching rules (site/matching.js, version in Matching version).'],
    ['3. Research status starts as Pending, or Skip for students and repeat check-ins. Research agents pick rows from Research queue, look the person and company up, and write the Background research columns.'],
    ['4. The team works from Priority queue / By pipeline / Flags and updates Team follow-up.'],
    [''],
    ['Priority'],
    ['Hot: in a focus pipeline and asked to connect, or clear topic fit plus decision power (a work email or website counts too).'],
    ['Warm: topic fit, a senior role, a work domain, or asked to connect. Nurture: the rest. Students go to the Community track: Nurture, or Warm if they asked to connect.'],
    [''],
    ['Level (from Role and Team size)'],
    ['Decision-maker: founders with a team of 2 or more, executives. Influencer and Practitioner: by role. Community: students.'],
    [''],
    ['Merch'],
    ['One item per person, by tier. ' + ladder + '.'],
    ['Claim: Claimed is the person’s one merch. Already claimed: the same email or Telegram account checked in before (see Claim reason and Duplicate of); no merch. Check at booth: the same X, LinkedIn, or name and company as an earlier check-in. Look before giving merch; giving it on the dashboard marks the row Claimed.'],
    [''],
    ['Rules'],
    ['Edit only the Leads tab, and in Hot leads the Follow-up owner, Status and Team notes. Every other tab is a formula view and refreshes by itself.'],
    ['Hot leads: people who tapped "Connect with the Kleros team" and asked for a follow-up. If they sent it from their own check-in (the same phone, or their ticket with the same email), their Leads row says Wants call = Yes, as it does for anyone staff flag as a hot lead on the dashboard. Otherwise Check-in ticket shows the latest check-in with the same email, for staff to look at.'],
    ['Agents write only the Background research columns, and log every write in Agent log.'],
    ['Research uses public professional information only (company sites, LinkedIn headline, press, GitHub, X). No personal life, no sensitive data.'],
    ['Delete the whole row if someone asks to be removed. Delete this Sheet and every copy of its data by ' + C.privacy.deleteBy + '.'],
    [''],
    ['Kleros menu: Re-run matching after changing matching.js · Rebuild views if a tab was deleted · Show keys.']
  ];
  sh.getRange(1, 1, rows.length, 1).setValues(rows).setWrap(true);
  sh.setColumnWidth(1, 900);
  rows.forEach(function (r, i) { if (i === 0 || titles.indexOf(r[0]) >= 0) sh.getRange(i + 1, 1).setFontWeight('bold').setFontColor('#4d00b4'); });
  sh.getRange(1, 1).setFontSize(14);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kleros')
    .addItem('Re-run use-case matching', 'rematchAll')
    .addItem('Rebuild views & dashboard', 'rebuildViews')
    .addItem('Show keys', 'showKeys')
    .addSeparator()
    .addItem('Load example rows', 'loadExamples')
    .addItem('Delete example & test rows', 'deleteExamples')
    .addToUi();
}

function rebuildViews() { fresh_(); buildViews_(); buildDashboard_(); }

/** Sheet menu: the three keys, on screen only. Dashboard: staff (admin page). Agents: research. Kiosk: the booth tablet. */
function showKeys() {
  fresh_();
  var ui = SpreadsheetApp.getUi(), k = function (n) { return prop_(n) || '(none yet: run setup)'; };
  ui.alert('Kleros keys', 'Dashboard (admin page): ' + k('DASHBOARD_KEY') + '\n\nResearch agents: ' + k('AGENT_KEY') +
    '\n\nKiosk tablet: ' + k('KIOSK_KEY'), ui.ButtonSet.OK);
}

/** New dashboard, agent and kiosk keys (the old ones stop working at once). Hand them out from Kleros › Show keys. */
function rotateKeys() { fresh_(); rotateKeys_(); }

function rotateKeys_() {
  KEY_NAMES.forEach(function (k) { setProp_(k, newKey_()); });
  delProp_('ADMIN_KEY');
  Logger.log('Keys rotated. Sheet menu Kleros › Show keys.');
}

/** Opens check-ins (and verify, connect, kiosk) on this Sheet. */
function openEvent() {
  fresh_();
  var built = prop_('SHEET_EVENT'), leads = ss_().getSheetByName(LEADS);
  if ((built && built !== C.event) || !leads || !sameLayout_(leads)) {
    Logger.log('This Sheet is not set up for ' + C.event + ': run newEdition() first. Nothing changed.');
    return;
  }
  setProp_('EVENT_STATUS', 'open');
  Logger.log('Check-ins open for ' + C.event + '.');
}

/**
 * After the event: visitors' pages and the bot stop writing (check-in, verify, connect and kiosk answer "closed"),
 * the Telegram trigger and secrets go, and every key changes. Safe to run again.
 */
function closeEvent() {
  fresh_();
  var pending = docPending_();
  if (pending) Logger.log('WARNING: ' + pending + ' Ask Kleros follow-ups are still pending. They can’t be sent once the bot token is removed: ' +
    'run closeEvent about ' + (DOC_FOLLOW_DAYS + 1) + ' days after the event, or accept that they won’t go out.');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'docFollowUps') ScriptApp.deleteTrigger(t); });
  var stopped = 0;
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'telegramTick') { ScriptApp.deleteTrigger(t); stopped++; }
  });
  var gone = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_OFFSET', 'GHOST_WEBHOOK_SECRET', 'GHOST_HOOK_LOG', 'BLOG_GATE', 'ADMIN_KEY']
    .filter(function (k) { return props_().hasOwnProperty(k); });
  gone.forEach(function (k) { delProp_(k); });
  // A Sheet built by older code has no SHEET_EVENT: closing pins it to this event, so newEdition() can tell.
  if (prop_('SHEET_ID') && !prop_('SHEET_EVENT')) setProp_('SHEET_EVENT', C.event);
  setProp_('EVENT_STATUS', 'closed');
  Logger.log('Check-ins closed for ' + C.event + '. Telegram triggers stopped: ' + stopped + '. Script properties removed: ' +
    (gone.join(', ') || 'none') + '.');
  rotateKeys_();
  Logger.log('Revoke the bot token in @BotFather.');
}

/**
 * Next Devcon, after updating site/config.js and pasting the new bundle: a fresh Sheet (in FOLDER_ID, or the old
 * Sheet's folder), new keys, check-ins open. The old Sheet is left as it is.
 */
function newEdition() {
  fresh_();
  if (C.event === prop_('SHEET_EVENT')) { Logger.log('The Sheet is already for ' + C.event + ': update site/config.js first.'); return; }
  if (prop_('SHEET_ID') && !prop_('SHEET_EVENT')) {
    Logger.log('The Sheet does not say which event it holds: run closeEvent() with last edition\'s config.js first. Nothing changed.');
    return;
  }
  if (SpreadsheetApp.getActiveSpreadsheet()) {
    Logger.log('Run newEdition from the editor of the standalone backend project (this one is bound to a Sheet). Nothing changed.');
    return;
  }
  var folder = prop_('FOLDER_ID'), old = prop_('SHEET_ID');
  if (!folder && old) {
    var ps = DriveApp.getFileById(old).getParents();
    if (ps.hasNext()) folder = ps.next().getId();
  }
  delProp_('SHEET_ID');
  createSheet_(folder);
  setup_();
  rotateKeys_();
  setProp_('EVENT_STATUS', 'open');
  Logger.log('New Sheet for ' + C.event + ': ' + ss_().getUrl());
}

/* ------------------------------------------------------------------ API */

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Guard clauses: require_(condition, error) stops the request, and respond_ answers { ok: false, error }.
function RequireError_(message) { this.message = message; }
function require_(condition, error) {
  if (!condition) throw new RequireError_(error);
}

// Runs a request handler. A failed require_ comes back as its error; anything unexpected (a lock timeout,
// a Sheets hiccup) as its details, so the page keeps the request queued and retries.
function respond_(handler) {
  var out;
  try { out = handler(); }
  catch (err) { out = { ok: false, error: err instanceof RequireError_ ? err.message : String(err) }; }
  return json_(out);
}

function body_(e) {
  var d = null;
  try { d = JSON.parse(e.postData.contents); } catch (err) { /* reported just below */ }
  require_(d && typeof d === 'object' && !Array.isArray(d), 'bad request');
  return d;
}

// Visitor text as a plain cell: capped in length, and never read as a formula ("=IMPORTXML(...)" stays text).
function text_(v) {
  v = String(v == null ? '' : v).slice(0, 1000);
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}
function str_(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 1000); }
function yes_(v) { return v === true || v === 'true'; }
function list_(v) {
  return [].concat(v == null ? [] : v).map(function (x) { return str_(x, 200); }).filter(function (x) { return x !== ''; }).join(', ');
}

// Visitor actions run only while EVENT_STATUS is open. Keyed actions run any time.
var VISITOR_ACTIONS = { '': checkIn_, verify: verify_, connect: connect_, kiosk: kiosk_, redeem: redeem_ };
var KEYED_ACTIONS = { leads: allLeads_, merch: merchDesk_, hot: hotLead_, queue: queue_, enrich: enrich_ };

function doGet() {
  fresh_();
  return json_({ ok: true, service: 'kleros-booth', status: eventStatus_() });
}

function doPost(e) {
  fresh_();
  return respond_(function () {
    if (e && e.parameter && e.parameter.hook) return { ok: false, error: 'gone' };   // the retired Ghost webhook
    var d = body_(e), a = d.action == null ? '' : String(d.action);
    if (VISITOR_ACTIONS.hasOwnProperty(a)) return eventStatus_() === 'open' ? VISITOR_ACTIONS[a](d) : { ok: true, closed: true };
    require_(KEYED_ACTIONS.hasOwnProperty(a), 'bad request');
    return KEYED_ACTIONS[a](d);
  });
}

function kiosk_(d) {
  require_(keyOk_(d.key, ['KIOSK_KEY']), 'unauthorised');
  return { ok: true };
}

// Kleros fit columns for one matchLead result.
function fit_(m) {
  return { 'Pipeline': m.pipeline, 'Primary use case': m.primary, 'Secondary use case': m.secondary, 'Level': m.level,
    'Fit score': m.fitScore, 'Priority': m.priority, 'Suggested product': m.product, 'Owner': m.owner, 'Next step': m.nextStep,
    'Match reasons': m.reasons, 'Work domain': text_(m.workDomain || ''), 'Priority rank': m.priorityRank,
    'Level rank': m.levelRank, 'Matching version': m.version || '' };
}

// Matching for one Leads row ({ header: value }). Older layouts also have Seniority, Other interest and Kleros use case idea.
function matchRow_(o) {
  var g = function (h) { return o[h] == null ? '' : o[h]; };
  return matchLead({ company: g('Company'), position: g('Role'), teamSize: g('Team size'), student: g('Student') === 'Yes',
    email: g('Email'), url: g('Website'), interests: String(g('Interests')), focus: g('Main focus'), building: g('Working on'),
    wantsCall: g('Wants call'), seniority: g('Seniority'), otherInterest: g('Other interest'), klerosUse: g('Kleros use case idea') });
}

function newTicket_(taken) {
  var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', t;
  do {
    t = 'K-';
    for (var i = 0; i < 6; i++) t += abc.charAt(Math.floor(Math.random() * abc.length));
  } while (taken[t]);
  return t;
}

/**
 * Booth check-in. Idempotent on client id. The server sets the ticket, the time, the source and the event, and
 * decides the merch claim: one merch per person, by email, X, LinkedIn (and later Telegram), or a look at the
 * booth when only the name and company match an earlier check-in. `source` is for loadExamples only.
 */
function checkIn_(d, source) {
  var student = yes_(d.student);
  require_(/^[A-Za-z0-9_-]{8,64}$/.test(String(d.id || '')) && str_(d.name) &&
    (student ? str_(d.university) && str_(d.gradYear) : companyProblem(str_(d.company)) === '' && ROLE_OPTIONS.indexOf(d.position) >= 0),
    'invalid check-in');
  var email = str_(d.email, 254).toLowerCase();
  require_(emailProblem(email) === '', 'invalid email');
  var kiosk = str_(d.kiosk);
  require_(!kiosk || keyOk_(kiosk, ['KIOSK_KEY']), 'kiosk unauthorised');

  var handle = xHandle(d.x), slug = linkedinSlug(d.linkedin), focus = str_(d.focus, 200);
  var interests = [].concat(d.interests || []).map(function (x) { return str_(x, 200); }).filter(function (x) { return x !== ''; });
  if (focus && interests.indexOf(focus) < 0) interests.unshift(focus);
  var ts = d.ts ? new Date(d.ts) : null;

  var v = {};
  HEADERS.forEach(function (h) { v[h] = ''; });
  v['Checked in at'] = new Date();
  v['Name'] = text_(d.name);
  v['Company'] = text_(student ? d.university : d.company);
  v['Student'] = student ? 'Yes' : 'No';
  v['Graduation year'] = student ? text_(d.gradYear) : '';
  v['Role'] = student ? 'Student' : text_(d.position);
  v['Team size'] = !student && TEAM_SIZES.indexOf(d.teamSize) >= 0 ? d.teamSize : '';
  v['Email'] = text_(email);
  v['Website'] = text_(d.url);
  v['LinkedIn'] = slug ? text_(linkedinUrl(slug)) : '';
  v['X'] = handle ? text_('@' + handle) : '';
  v['Main focus'] = text_(focus);
  v['Interests'] = text_(interests.join(', '));
  v['Working on'] = text_(d.building);
  v['Wants call'] = 'No';
  v['Newsletter'] = yes_(d.newsletter) ? 'Yes' : 'No';
  merge_(v, fit_(matchRow_(v)));
  v['Status'] = 'New';
  v['Merch given'] = false;
  v['Source'] = source || (kiosk ? 'kiosk' : 'qr');
  v['Event'] = C.event;
  v['Client ID'] = text_(d.id);
  v['Client time'] = ts && !isNaN(ts.getTime()) ? ts : '';
  var keys = identityKeys({ email: email, x: handle || '', linkedin: slug || '', name: str_(d.name),
    company: str_(student ? d.university : d.company), university: str_(d.university), student: student });
  v['Identity keys'] = text_(keys.join(' '));

  return withLock_(30000, function () {
    var sh = leadsSheet_(), last = lastRow_(sh), n = last - 2;
    var ids = colValues_(sh, 'Client ID', n), tickets = colValues_(sh, 'Ticket', n),
        claims = colValues_(sh, 'Claim', n), known = colValues_(sh, 'Identity keys', n);
    for (var i = 0; i < n; i++) {
      if (String(ids[i]) !== String(d.id)) continue;
      var saved = rowObj_(sh, i + 3);   // the page retrying a check-in that was already saved
      return merge_(state_(saved), { duplicate: true, ticket: String(saved['Ticket']) });
    }
    // Earlier check-ins sharing a key: first ticket per key type among rows that hold the person's one merch.
    var hit = {}, returning = false;
    for (i = 0; i < n; i++) {
      var theirs = ' ' + known[i] + ' ', live = claims[i] === 'Claimed' || claims[i] === 'Check at booth';
      for (var k = 0; k < keys.length; k++) {
        if (theirs.indexOf(' ' + keys[k] + ' ') < 0) continue;
        returning = true;
        if (live && !hit[keys[k].charAt(0)]) hit[keys[k].charAt(0)] = String(tickets[i]);
      }
    }
    var reason = hit.e ? 'email' : hit.x ? 'x' : hit.l ? 'linkedin' : hit.n ? 'name' : '';
    // Only the email is a hard repeat: X, LinkedIn, name + company are typed, not checked, so staff look first.
    v['Claim'] = !reason ? 'Claimed' : reason === 'email' ? 'Already claimed' : 'Check at booth';
    v['Claim reason'] = reason;
    v['Duplicate of'] = reason ? text_(hit[reason.charAt(0)]) : '';
    v['Returning visitor'] = returning ? 'Yes' : '';
    v['Research status'] = student || v['Claim'] === 'Already claimed' ? 'Skip' : 'Pending';
    v['Tier'] = tier_(v).name;
    var taken = {};
    tickets.forEach(function (t) { taken[t] = true; });
    v['Ticket'] = TICKET_RE.test(String(d.ticket || '')) && !taken[d.ticket] ? d.ticket : newTicket_(taken);

    var row = last + 1;
    // Setup gives CAPACITY rows their Merch checkbox; rows added past that get theirs here.
    if (row > sh.getMaxRows()) {
      sh.insertRowsAfter(sh.getMaxRows(), 1000);
      if (col_(sh, 'Merch given')) sh.getRange(row, col_(sh, 'Merch given'), 1000, 1).insertCheckboxes();
    }
    writeCells_(sh, row, v);
    CacheService.getScriptCache().put('row:' + d.id, String(row), 21600);
    return merge_(state_(v), { ticket: v['Ticket'] });
  });
}

/**
 * Status of a check-in, polled by the page: merch tier, Telegram check and whether it is a repeat check-in.
 * `steps` are the page's merch steps ({ x, linkedin, quiz, wrong }); `tg` says the page is waiting for the bot.
 */
function verify_(d) {
  var sh = leadsSheet_(), row = rowById_(sh, d.id);
  if (row < 0) return { ok: true, pending: true };   // check-in not saved yet
  var m = rowObj_(sh, row);
  if (d.tg && m['Claim'] === 'Claimed' && m['Telegram check'] !== 'Joined') {
    var tg = tgConfig_();
    if (tg && telegramUpdates_(tg)) m = rowObj_(sh, row);
  }
  if (m['Claim'] !== 'Claimed') return state_(m);
  var s = d.steps || {}, set = {};
  if (s.x) set['Followed X'] = 'Tapped';
  if (s.linkedin) set['Followed LinkedIn'] = 'Tapped';
  if (s.quiz) { set['Kleros 101'] = 'Passed'; set['Quiz wrong picks'] = Math.min(Math.max(Math.floor(Number(s.wrong)) || 0, 0), 99); }
  // Most polls change nothing and never wait for the lock.
  if (Object.keys(edited_(m, function (n) { merge_(n, set); }).diff).length) m = merch_(sh, row, set);
  return state_(m);
}

/* ---------------------------------------------------------- merch tiers */

// The ladder is C.merch.tiers (config.js): a tier is reached when all its `needs` are done. Telegram is checked by
// the bot, X and LinkedIn are counted on tap (not checked), the quiz is on the page, connect is the Connect form.
// Only the person's one Claimed check-in gets a tier.
function done_(m) {
  return { checkin: m['Claim'] === 'Claimed', telegram: m['Telegram check'] === 'Joined', x: m['Followed X'] === 'Tapped',
    linkedin: m['Followed LinkedIn'] === 'Tapped', quiz: m['Kleros 101'] === 'Passed', connect: m['Wants call'] === 'Yes' };
}

function tier_(m) {
  var tiers = C.merch.tiers, i = m['Claim'] === 'Claimed' ? merchTier(done_(m), tiers) : 0;
  return { index: i, name: i ? tiers[i - 1].name : '' };
}

var TG_STATE = { 'Joined': 'joined', 'Not joined yet': 'not_member', 'Check failed': 'error' };
var CLAIM_REASONS = ['email', 'x', 'linkedin', 'telegram'];

function claimed_(m) {
  if (m['Claim'] === 'Already claimed') {
    if (CLAIM_REASONS.indexOf(m['Claim reason']) >= 0) return m['Claim reason'];
    return m['Telegram check'] === 'Already used' ? 'telegram' : 'email';   // rows from before Claim reason
  }
  return m['Claim'] === 'Check at booth' ? 'review' : '';
}

// What the page shows for one Leads row.
function state_(m) {
  var t = tier_(m);
  return { ok: true, tier: t.name, tierIndex: t.index, claimed: claimed_(m), given: m['Merch given'] === true || m['Merch given'] === 'TRUE',
    telegram: TG_STATE[m['Telegram check']] || (tgConfig_() ? '' : 'offline'), telegramUser: String(m['Telegram account'] || ''),
    steps: done_(m) };
}

// `m` (a row object) after `edit`, with Tier kept in step, and the cells that changed.
function edited_(m, edit) {
  var n = merge_({}, m), diff = {};
  edit(n);
  if (m.hasOwnProperty('Tier')) n['Tier'] = tier_(n).name;
  Object.keys(n).forEach(function (h) { if (String(n[h]) !== String(m[h])) diff[h] = n[h]; });
  if (Object.keys(diff).some(function (h) { return MERCH_COLS.indexOf(h) >= 0; })) diff['Steps updated'] = n['Steps updated'] = new Date();
  return { row: n, diff: diff };
}

// Reads one row, applies `edit` and writes back only the cells that changed. The caller holds the lock.
function editRow_(sh, row, edit) {
  var e = edited_(rowObj_(sh, row), edit);
  writeCells_(sh, row, e.diff);
  return e.row;
}

// The page's merch steps for one row, under a short lock with a fresh read. Without the lock nothing is written
// (the page asks again) and the row comes back as it is.
function merch_(sh, row, set) {
  return withLock_(5000, function () {
    return editRow_(sh, row, function (n) { if (n['Claim'] === 'Claimed') merge_(n, set); });
  }, true) || rowObj_(sh, row);
}

// Applies `set` to one row, then refreshes its Kleros fit and merch tier. The caller holds the lock.
function rematch_(sh, row, set) {
  return editRow_(sh, row, function (n) { merge_(n, set); merge_(n, fit_(matchRow_(n))); });
}

// The row the dashboard means: by client id, else by ticket (a bare 6-character code works too).
function deskRow_(sh, d) {
  var row = rowById_(sh, d.id), t = str_(d.ticket || d.id, 20).toUpperCase();
  if (row < 0 && /^[A-Z2-9]{6}$/.test(t)) t = 'K-' + t;
  if (row < 0) row = findRow_(sh, 'Ticket', t);
  require_(row > 0, 'ticket not found');
  return row;
}

/** Merch desk: merch given (value true) or undone. A Check at booth row becomes Claimed once staff give it merch. */
function merchDesk_(d) {
  require_(keyOk_(d.key, ['DASHBOARD_KEY']), 'unauthorised');
  return withLock_(30000, function () {
    var sh = leadsSheet_(), row = deskRow_(sh, d), giving = d.value !== false && d.value !== 'false';
    var m = rowObj_(sh, row);
    require_(!giving || m['Claim'] !== 'Already claimed', 'Already claimed: this person got merch on another check-in.');
    m = editRow_(sh, row, function (n) {
      if (giving && n['Claim'] === 'Check at booth') n['Claim'] = 'Claimed';   // staff checked it is someone new
      n['Merch given'] = giving;
    });
    return { ok: true, tier: m['Tier'] || '', claim: m['Claim'] || '' };
  });
}

/**
 * Redeem: the button on the visitor's own ticket, held down by the booth staff as they hand the merch over. No key:
 * pressing it only ever costs the visitor their own merch, so there is nothing to gain from pressing it yourself.
 * Same rules as the merch desk: never on an Already claimed check-in; a Check at booth one becomes Claimed.
 */
function redeem_(d) {
  return withLock_(30000, function () {
    var sh = leadsSheet_(), row = rowById_(sh, d.id);
    require_(row > 0, 'ticket not found');
    var m = rowObj_(sh, row);
    if (m['Merch given'] === true || m['Merch given'] === 'TRUE') return state_(m);   // pressed twice: already done
    require_(m['Claim'] !== 'Already claimed', 'Already claimed: this person got merch on another check-in.');
    m = editRow_(sh, row, function (n) {
      if (n['Claim'] === 'Check at booth') n['Claim'] = 'Claimed';
      n['Merch given'] = true;
    });
    return state_(m);
  });
}

/** Staff flag someone they talked to: Wants call = Yes, assigned to them if nobody is, noted, rematched. */
function hotLead_(d) {
  require_(keyOk_(d.key, ['DASHBOARD_KEY']), 'unauthorised');
  var by = str_(d.by, 60) || 'staff', note = 'Flagged at booth by ' + by + '. ';
  return withLock_(30000, function () {
    var sh = leadsSheet_(), row = deskRow_(sh, d);
    editRow_(sh, row, function (n) {
      n['Wants call'] = 'Yes';
      if (!str_(n['Assigned to'])) n['Assigned to'] = text_(by);
      if (String(n['Team notes'] || '').indexOf(note) < 0) n['Team notes'] = text_(note + String(n['Team notes'] || ''));
      merge_(n, fit_(matchRow_(n)));
    });
    return { ok: true };
  });
}

/* ------------------------------------------------------- dashboard, agents */

// Leads rows with a ticket, for the API (dates as ISO text).
function rowsAsObjects_(sh, keep) {
  return table_(sh).filter(function (o) { return o['Ticket'] && (!keep || keep(o)); }).map(function (o) {
    Object.keys(o).forEach(function (h) { if (o[h] instanceof Date) o[h] = o[h].toISOString(); });
    return o;
  });
}

function allLeads_(d) {
  require_(keyOk_(d.key, ['DASHBOARD_KEY']), 'unauthorised');
  return { ok: true, rows: rowsAsObjects_(leadsSheet_()), event: C.event, status: eventStatus_(), matchingVersion: MATCHING_VERSION,
    tiers: C.merch.tiers.map(function (t) { return t.name; }) };
}

// What a research agent sees of a lead: public professional details, the email's domain, no contact or system ids.
var AGENT_COLS = ['Ticket', 'Name', 'Company', 'Student', 'Role', 'Team size', 'Website', 'Work domain', 'LinkedIn', 'X',
  'Main focus', 'Interests', 'Working on', 'Wants call', 'Pipeline', 'Primary use case', 'Level', 'Fit score', 'Priority'].concat(RESEARCH_COLS);

function agentRow_(o) {
  var a = {};
  AGENT_COLS.forEach(function (h) { if (o.hasOwnProperty(h)) a[h] = o[h]; });
  a['Email domain'] = String(o['Email'] || '').split('@')[1] || '';
  return a;
}

/** Leads waiting for research, best first: Hot, then a work domain, then fit score. */
function queue_(d) {
  require_(keyOk_(d.key, ['AGENT_KEY', 'DASHBOARD_KEY']), 'unauthorised');
  var full = keyOk_(d.key, ['DASHBOARD_KEY']);
  var rank = function (o) { return Number(o['Priority rank']) || 9; };
  var rows = rowsAsObjects_(leadsSheet_(), function (o) { return o['Research status'] === 'Pending'; });
  rows.sort(function (a, b) {
    return (rank(a) - rank(b)) || ((b['Work domain'] ? 1 : 0) - (a['Work domain'] ? 1 : 0)) ||
      ((Number(b['Fit score']) || 0) - (Number(a['Fit score']) || 0)) || ((Number(a['Level rank']) || 9) - (Number(b['Level rank']) || 9));
  });
  var limit = Math.min(Math.max(Math.floor(Number(d.limit)) || 25, 1), 200);
  rows = rows.slice(0, limit);
  return { ok: true, rows: full ? rows : rows.map(agentRow_), researchColumns: RESEARCH_COLS, lists: LISTS, matchingVersion: MATCHING_VERSION };
}

/** Research agent write-back: only Background research columns, always logged. */
function enrich_(d) {
  require_(keyOk_(d.key, ['AGENT_KEY']), 'unauthorised');
  return withLock_(30000, function () {
    var sh = leadsSheet_(), ticket = str_(d.ticket, 20), row = findRow_(sh, 'Ticket', ticket);
    require_(row > 0, 'ticket not found');
    var fields = d.fields && typeof d.fields === 'object' ? d.fields : {}, v = {}, written = [];
    Object.keys(fields).forEach(function (h) {
      if (RESEARCH_COLS.indexOf(h) < 0 || !col_(sh, h)) return;   // ignore anything outside the research group
      var x = fields[h];
      v[h] = typeof x === 'number' || typeof x === 'boolean' ? x : text_(x);
      written.push(h);
    });
    if (!fields['Researched at']) { v['Researched at'] = new Date(); written.push('Researched at'); }
    if (d.agent && !fields['Researched by']) { v['Researched by'] = text_(d.agent); written.push('Researched by'); }
    writeCells_(sh, row, v);
    sheet_(LOG).appendRow([new Date(), text_(d.agent), text_(ticket), 'enrich', text_(written.join(', ')), text_(d.note)]);
    return { ok: true, written: written };
  });
}

/** Menu action: recompute matching for every row after changing matching.js. */
function rematchAll() {
  fresh_();
  var sh = leadsSheet_(), rows = table_(sh);
  writeBlock_(sh, 3, rows.map(function (o) { return fit_(matchRow_(o)); }));
}

/* ------------------------------------------------------------ hot leads */

/**
 * Connect page request → one Hot leads row, with a pipeline and owner from matching. Linked to the visitor's
 * check-in by client id, or by ticket with the same email: that Leads row then gets Wants call = Yes, fresh
 * matching and its connect step. Otherwise the latest check-in with the same email only fills Check-in ticket, for
 * staff. The answer never carries a ticket. Alerts the team on Telegram when ALERT_CHAT_ID is set.
 */
function connect_(d) {
  var email = str_(d.email, 254).toLowerCase(), link = str_(d.link), timing = list_(d.timing), rid = str_(d.rid, 64);
  require_(rid && str_(d.name) && str_(d.company) && emailProblem(email) === '' && str_(d.project) &&
    link.indexOf('.') >= 0 && link.length <= 300 && timing, 'invalid request');
  var topics = list_(d.topics), slug = linkedinSlug(d.linkedin), tgUser = str_(d.telegram, 64).replace(/^@+/, '');
  var fit = matchLead({ company: str_(d.company), position: str_(d.position), building: str_(d.project) + ' ' + topics, interests: [] });
  var out = withLock_(30000, function () {
    var hot = hotSheet_(), rc = col_(hot, 'Request ID'), last = hot.getLastRow();
    if (rc && last >= 2 && hot.getRange(2, rc, last - 1, 1).getValues().some(function (r) { return String(r[0]) === rid; })) {
      return { ok: true, duplicate: true };   // the page retrying a request that was already saved
    }
    var leads = leadsSheet_(), row = rowById_(leads, d.checkin), own = row > 0;
    if (!own && d.ticket) {
      var r = findRow_(leads, 'Ticket', str_(d.ticket, 20));
      own = r > 0 && normEmail(String(leads.getRange(r, col_(leads, 'Email')).getValue())) === normEmail(email);
      if (own) row = r;
    }
    if (!own) row = emailRow_(leads, email);
    var ticket = row > 0 ? String(leads.getRange(row, col_(leads, 'Ticket')).getValue()) : '';
    var v = { 'Sent at': new Date(), 'Name': d.name, 'Company': d.company, 'Role': d.position, 'Email': email,
      'Telegram': tgUser ? '@' + tgUser : '', 'LinkedIn': slug ? linkedinUrl(slug) : '', 'Wants to talk about': topics,
      'Their project': d.project, 'Project link': link, 'Timing': timing, 'Reach them by': list_(d.reach),
      'Talked to at the booth': d.met, 'Check-in ticket': ticket, 'Pipeline': fit.pipeline, 'Follow-up owner': fit.owner,
      'Status': 'New', 'Event': C.event, 'Request ID': rid };
    hot.appendRow(cols_(hot).names.map(function (h) {
      var x = v.hasOwnProperty(h) ? v[h] : '';
      return x instanceof Date ? x : text_(x);
    }));
    if (own) rematch_(leads, row, { 'Wants call': 'Yes' });
    return { ok: true };
  });
  if (!out.duplicate) tgAlert_('New Connect request: ' + str_(d.name).split(/\s+/)[0] + ', ' + str_(d.company, 80) + ', ' +
    fit.pipeline + ', owner ' + fit.owner);
  return out;
}

// Latest check-in with the same email, compared in normalised form.
function emailRow_(sh, email) {
  var want = normEmail(email), n = lastRow_(sh) - 2, emails = colValues_(sh, 'Email', n);
  for (var i = n - 1; i >= 0; i--) if (want && normEmail(String(emails[i])) === want) return i + 3;
  return -1;
}

/* ------------------------------------------------------------- telegram */

// @KlerosDevconBot (config.js telegram.bot) checks that a visitor joined the Kleros Telegram group. The page links
// to t.me/<bot>?start=<client id>; the visitor taps Start, and the backend reads the bot's new messages
// (getUpdates) whenever a waiting page polls, and every minute from the trigger telegramSetup installs.
// Needs TELEGRAM_BOT_TOKEN in Script properties (from @BotFather) and the bot in the group; Telegram only
// guarantees member lookups to admins (telegramSetup tests it). The token is part of every API URL, so never log a URL.
var TG_MEMBER = ['creator', 'administrator', 'member'];

function tgConfig_() {
  var token = prop_('TELEGRAM_BOT_TOKEN');
  if (!/^\d+:[\w-]{30,}$/.test(token)) return null;
  var group = prop_('TELEGRAM_GROUP') || '@' + String(C.telegram.group).replace(/\/+$/, '').split('/').pop();
  return { token: token, group: group, groupUrl: C.telegram.group };
}

// Bot API call. Failures come back as { ok: false } without the URL, so the token never reaches a response or log.
function tgApi_(cfg, method, payload) {
  try {
    var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + cfg.token + '/' + method,
      { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload || {}), muteHttpExceptions: true });
    return JSON.parse(res.getContentText());
  } catch (err) {
    return { ok: false, description: 'Telegram unreachable' };
  }
}

function tgSay_(cfg, chatId, text, keyboard) {
  tgApi_(cfg, 'sendMessage', keyboard ? { chat_id: chatId, text: text, reply_markup: { inline_keyboard: keyboard } } : { chat_id: chatId, text: text });
}

// New Connect request to the team's chat (ALERT_CHAT_ID): first name, company, pipeline, owner. No contact details.
function tgAlert_(text) {
  var cfg = tgConfig_(), chat = prop_('ALERT_CHAT_ID');
  if (cfg && chat) tgSay_(cfg, chat, text);
}

// Reads up to 10 new bot messages and answers them, one reader at a time (the tg:read flag). Telegram calls run
// outside the lock, which is held only while a row is read and written. True when a row changed.
function telegramUpdates_(cfg) {
  var cache = CacheService.getScriptCache();
  if (cache.get('tg:read')) return false;
  cache.put('tg:read', '1', 10);
  try {
    var res = tgApi_(cfg, 'getUpdates', { offset: Number(prop_('TELEGRAM_OFFSET') || 0), limit: 10, timeout: 0,
                                          allowed_updates: ['message', 'callback_query'] });
    if (!res.ok || !res.result || !res.result.length) return false;
    var sh = leadsSheet_(), list = res.result, next = list[list.length - 1].update_id + 1, changed = false;
    for (var i = 0; i < list.length; i++) {
      var r = false;
      try { r = tgUpdate_(cfg, sh, list[i]); } catch (err) { /* one odd message never blocks the rest */ }
      if (r === 'busy') { next = list[i].update_id; break; }   // the Sheet was busy: read this one again next time
      if (r) changed = true;
    }
    setProp_('TELEGRAM_OFFSET', String(next));
    return changed;
  } finally {
    cache.remove('tg:read');
  }
}

// The bot's answer for a check-in that needs no Telegram check, or ''.
function tgDone_(m) {
  if (m['Claim'] === 'Already claimed') return 'This check-in was already claimed: one merch per person.';
  if (m['Claim'] !== 'Claimed') return 'The Kleros team needs a quick look at this check-in first. Show your check-in screen at the booth.';
  if (m['Telegram check'] === 'Joined') return '✅ You’re already verified. Switch back to your browser to see your merch tier.';
  return '';
}

// Ticket of another Claimed or Check-at-booth row this Telegram account already verified, or ''.
function tgUsed_(sh, row, id) {
  var n = lastRow_(sh) - 2, claims = colValues_(sh, 'Claim', n), keys = colValues_(sh, 'Identity keys', n),
      ids = colValues_(sh, 'Telegram ID', n), tickets = colValues_(sh, 'Ticket', n);
  for (var i = 0; i < n; i++) {
    if (i === row - 3 || (claims[i] !== 'Claimed' && claims[i] !== 'Check at booth')) continue;
    if ((' ' + keys[i] + ' ').indexOf(' t:' + id + ' ') >= 0 || String(ids[i]) === String(id)) return String(tickets[i]) || '?';
  }
  return '';
}

function addKey_(keys, k) {
  var list = String(keys || '').split(/\s+/).filter(function (x) { return x; });
  if (list.indexOf(k) < 0) list.push(k);
  return list.join(' ');
}

// "/start <client id>" from the page's link, "/check" or the "I’ve joined" button after joining the group.
// True when it wrote the row, 'busy' when the Sheet was locked (the message is read again next time).
function tgUpdate_(cfg, sh, u) {
  var q = u.callback_query, msg = u.message;
  if (q) tgApi_(cfg, 'answerCallbackQuery', { callback_query_id: q.id });
  var from = q ? q.from : msg && msg.from;
  // As a group admin the bot would also receive the group's messages: skipped, never stored.
  if (!from || from.is_bot || (msg && !(msg.chat && msg.chat.type === 'private'))) return false;
  var text = q ? '/check' : String(msg.text || '').trim();
  var doc = /^\/start\s+doc-([a-z0-9-]{1,40})$/.exec(text);
  if (doc) return tgDoc_(cfg, from, doc[1]);
  if (/^\/stop\b/i.test(text)) return tgDocStop_(cfg, from);
  var start = /^\/start\s+([A-Za-z0-9_-]{1,64})$/.exec(text);
  var row = start ? rowById_(sh, start[1]) : /^\/(start|check)\b/.test(text) ? findRow_(sh, 'Telegram ID', from.id, true) : -1;
  if (row < 0) {
    tgSay_(cfg, from.id, 'Hi! I check that visitors to the Kleros booth at Devcon joined the Kleros Telegram group. Start from the check-in page: ' + C.siteUrl);
    return false;
  }
  var m = rowObj_(sh, row), done = tgDone_(m);
  if (done) { tgSay_(cfg, from.id, done); return false; }

  var cm = tgApi_(cfg, 'getChatMember', { chat_id: cfg.group, user_id: from.id });
  var joined = cm.ok && (TG_MEMBER.indexOf(cm.result.status) >= 0 || (cm.result.status === 'restricted' && cm.result.is_member));
  var check = !cm.ok ? 'Check failed' : joined ? 'Joined' : 'Not joined yet';
  var user = from.username ? '@' + from.username : '', account = user || [from.first_name, from.last_name].join(' ').trim();
  var out = withLock_(10000, function () {
    var n = rowObj_(sh, row);
    if (String(n['Client ID']) !== String(m['Client ID'])) return null;   // rows moved: read the message again later
    var again = tgDone_(n);
    if (again) return { say: again };
    // One Telegram account unlocks one check-in.
    var used = tgUsed_(sh, row, from.id);
    editRow_(sh, row, function (r) {
      r['Telegram ID'] = from.id;
      r['Telegram account'] = text_(account);
      if (user) r['Telegram'] = text_(user);
      r['Identity keys'] = text_(addKey_(r['Identity keys'], 't:' + from.id));
      r['Telegram check'] = used ? 'Already used' : check;
      if (!used) return;
      r['Claim'] = 'Already claimed'; r['Claim reason'] = 'telegram'; r['Duplicate of'] = text_(used);
      if (r['Research status'] === 'Pending') r['Research status'] = 'Skip';
    });
    if (used) return { say: 'This Telegram account already unlocked a check-in at the Kleros booth. Come say hi and tell us what you’re building!', changed: true };
    if (check === 'Check failed') return { say: 'I couldn’t check the Kleros group just now. Try again in a minute, or ask the Kleros team at the booth.',
      keyboard: [[{ text: 'Try again', callback_data: 'check' }]], changed: true };
    if (check === 'Joined') return { say: '✅ You’re in the Kleros group, thanks for joining! Switch back to your browser: your merch tier updates by itself.', changed: true };
    return { say: 'Almost there! Join the Kleros group first, then tap “I’ve joined”.', changed: true,
      keyboard: [[{ text: 'Join the Kleros group', url: cfg.groupUrl }], [{ text: 'I’ve joined', callback_data: 'check' }]] };
  }, true);
  if (!out) return 'busy';
  tgSay_(cfg, from.id, out.say, out.keyboard);
  return !!out.changed;
}

/* ------------------------------------------------------- Ask Kleros docs */

// The Doc requests tab has a fixed layout (DOCS_HEADERS), header in row 1, data from row 2.
function docCol_(h) { return DOCS_HEADERS.indexOf(h) + 1; }
function docVals_(sh, h, n) { return n < 1 ? [] : sh.getRange(2, docCol_(h), n, 1).getValues().map(function (r) { return r[0]; }); }

function docPacks_() { return typeof KLEROS_DOC_PACKS !== 'undefined' ? KLEROS_DOC_PACKS : []; }
function docPack_(id) { return docPacks_().filter(function (p) { return p.id === id; })[0] || null; }
function docsUrl_(id) { return String(C.siteUrl || '').replace(/\/+$/, '') + '/docs' + (id ? '#' + id : ''); }

// "/start doc-<id>" from a question's Telegram code: the pack's answer and links, and a row in Doc requests.
function tgDoc_(cfg, from, id) {
  var p = docPack_(id);
  if (!p) { tgSay_(cfg, from.id, 'Here are the questions people ask Kleros most, with their docs: ' + docsUrl_()); return false; }
  var text = p.title + '\n\n' + p.answer + (p.prompt ? '\n\nGive your agent this prompt:\n' + p.prompt : '') +
    '\n\nThe Kleros team will check in once, in a week. Not interested? Send /stop.';
  var keyboard = p.links.slice(0, 5).map(function (l) { return [{ text: l.label, url: l.url }]; });
  keyboard.push([{ text: 'More questions and answers', url: docsUrl_() }]);
  tgSay_(cfg, from.id, text, keyboard);
  var user = from.username ? '@' + from.username : '', name = [from.first_name, from.last_name].join(' ').trim();
  var due = new Date(Date.now() + DOC_FOLLOW_DAYS * 864e5);
  var ok = withLock_(10000, function () {
    var sh = docsSheet_(), n = sh.getLastRow() - 1, ids = docVals_(sh, 'Telegram ID', n), follows = docVals_(sh, 'Follow-up', n);
    // One follow-up per person: a second topic joins the pending one, and nobody who sent /stop hears from us again.
    var stopped = false, pending = false;
    for (var i = 0; i < n; i++) if (String(ids[i]) === String(from.id)) {
      if (follows[i] === 'Stopped') stopped = true;
      if (follows[i] === 'Pending') pending = true;
    }
    sh.appendRow([new Date(), String(from.id), text_(user), text_(name), text_(p.short), p.id, due,
      stopped ? 'Stopped' : pending ? 'With earlier request' : 'Pending', C.event]);
    return true;
  }, true);
  return ok ? true : 'busy';
}

// "/stop": no follow-up for this person.
function tgDocStop_(cfg, from) {
  var out = withLock_(10000, function () {
    var sh = docsSheet_(), n = sh.getLastRow() - 1, ids = docVals_(sh, 'Telegram ID', n), col = docCol_('Follow-up'), hit = 0;
    for (var i = 0; i < n; i++) if (String(ids[i]) === String(from.id)) { sh.getRange(i + 2, col).setValue('Stopped'); hit++; }
    return hit;
  }, true);
  if (out === undefined) return 'busy';
  tgSay_(cfg, from.id, out ? 'Done: no more messages from the Kleros booth bot.' : 'You’re all set: there’s nothing scheduled for you.');
  return !!out;
}

/**
 * Daily (trigger from telegramSetup, kept after closeEvent until the follow-ups are sent): one message to everyone
 * whose doc request is a week old, listing every topic they asked about.
 */
function docFollowUps() {
  fresh_();
  var cfg = tgConfig_();
  if (!cfg) return;
  telegramUpdates_(cfg);   // a late /stop counts before anything is sent
  var sh = docsSheet_(), n = sh.getLastRow() - 1;
  if (n < 1) return;
  var rows = sh.getRange(2, 1, n, DOCS_HEADERS.length).getValues(), col = docCol_('Follow-up'), now = Date.now(), people = {};
  rows.forEach(function (v, i) {
    var o = {}; DOCS_HEADERS.forEach(function (h, j) { o[h] = v[j]; });
    var who = String(o['Telegram ID']);
    if (!people[who]) people[who] = { name: o['Name'], topics: [], rows: [], due: false, stopped: false };
    var pp = people[who];
    if (o['Follow-up'] === 'Stopped') pp.stopped = true;
    if (o['Follow-up'] === 'Pending' || o['Follow-up'] === 'With earlier request') {
      pp.rows.push(i + 2);
      if (pp.topics.indexOf(o['Topic']) < 0) pp.topics.push(o['Topic']);
      if (o['Follow-up'] === 'Pending' && new Date(o['Follow-up due']).getTime() <= now) pp.due = true;
    }
  });
  var sent = 0;
  Object.keys(people).forEach(function (who) {
    var pp = people[who];
    if (!pp.due || pp.stopped || !pp.rows.length || sent >= 25) return;   // 25 a day keeps well inside Telegram's limits
    var first = String(pp.name || '').split(' ')[0];
    tgSay_(cfg, who, 'Hi' + (first ? ' ' + first : '') + '! Last week at the Kleros booth you asked about ' + pp.topics.join(', ') +
      '. Did you get a chance to look at the docs? If you’re building something with Kleros, tell the team what you need and the right person will follow up.',
      [[{ text: 'Talk to the Kleros team', url: String(C.siteUrl || '').replace(/\/+$/, '') + '/connect' }],
       [{ text: 'Questions and answers', url: docsUrl_() }]]);
    pp.rows.forEach(function (r) { sh.getRange(r, col).setValue('Sent ' + Utilities.formatDate(new Date(), C.timeZone || 'UTC', 'd MMM')); });
    sent++;
  });
  Logger.log('Doc follow-ups sent: ' + sent + '.');
}

// Doc requests still waiting for their follow-up.
function docPending_() {
  if (!ss_().getSheetByName(DOCS)) return 0;
  var sh = docsSheet_(), n = sh.getLastRow() - 1;
  return docVals_(sh, 'Follow-up', n).filter(function (v) { return v === 'Pending'; }).length;
}

/** Run once after adding TELEGRAM_BOT_TOKEN: checks the bot and its group, and answers visitors every minute even when no page is polling. */
function telegramSetup() {
  fresh_();
  var cfg = tgConfig_();
  if (!cfg) { Logger.log('NOT SET UP: no valid TELEGRAM_BOT_TOKEN in Script properties.'); return; }
  var me = tgApi_(cfg, 'getMe');
  if (!me.ok) { Logger.log('Telegram refused the token: ' + me.description); return; }
  tgApi_(cfg, 'deleteWebhook');   // getUpdates only works without a webhook
  tgApi_(cfg, 'setMyCommands', { commands: [{ command: 'check', description: 'Check that I joined the Kleros group' }] });
  // Can the bot look up members? Try it on one of the group's human admins.
  var bot = tgApi_(cfg, 'getChatMember', { chat_id: cfg.group, user_id: me.result.id });
  var admins = tgApi_(cfg, 'getChatAdministrators', { chat_id: cfg.group });
  var human = admins.ok && admins.result.filter(function (a) { return !a.user.is_bot; })[0];
  var probe = human && tgApi_(cfg, 'getChatMember', { chat_id: cfg.group, user_id: human.user.id });
  Logger.log('Bot @' + me.result.username + ' in ' + cfg.group + ': ' + (bot.ok ? bot.result.status : bot.description) + '. Member lookups: ' +
    (probe && probe.ok ? 'working.' : 'NOT working. A group admin who can add admins must make the bot an admin (no permissions needed).'));
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'telegramTick'; });
  if (!has) ScriptApp.newTrigger('telegramTick').timeBased().everyMinutes(1).create();
  var daily = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'docFollowUps'; });
  if (!daily) ScriptApp.newTrigger('docFollowUps').timeBased().everyDays(1).atHour(11).create();
  Logger.log('Ask Kleros: doc packs on /start doc-<id>, follow-ups daily (trigger docFollowUps).');
  Logger.log('Answering the bot every minute (trigger telegramTick). closeEvent stops it after the event.');
}

function telegramTick() {
  fresh_();
  var cfg = tgConfig_();
  if (cfg && eventStatus_() === 'open') telegramUpdates_(cfg);
}

/** Stops the every-minute bot check (closeEvent does this too). */
function telegramStop() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'telegramTick') ScriptApp.deleteTrigger(t); });
}

/* ------------------------------------------------------------- examples */

// Fictional people and companies (marked "(example)") so the team can see a filled-in database. They go through
// the normal check-in and enrich paths, with Source = example. Delete them before the event (Kleros menu).
var EXAMPLES = [
  { d: { name: 'Aria Menon', company: 'Agentra Labs (example)', position: 'Founder / Co-founder', team: 1, url: 'agentra.example.com',
         email: 'aria@example.com', focus: 'Disputes for AI Agents', also: ['Running an AI Juror Agent'],
         building: 'Agent-to-agent services marketplace: we need a way to settle failed jobs between agents' },
    r: { 'Research status': 'Done', 'Confidence': 'High', 'Verified title': 'Co-founder & CEO', 'Company summary': 'Agent marketplace where AI agents hire other agents for tasks.', 'Company stage': 'Seed', 'Ecosystems': 'Base, Ethereum', 'Relevance to Kleros': 'Needs a dispute route when an agent job fails; natural fit for the Dispute Service.', 'Flag type': 'Integration', 'Flags': 'Building agent payments with x402. Design-partner candidate.', 'Sources': 'example' } },
  { d: { name: 'Lina Shah', company: 'PayNova (example)', position: 'Product Manager', team: 2, url: '',
         email: 'lina@example.net', focus: 'Enterprise & Customer Disputes', also: [], building: 'Chargeback disputes for crypto card users' },
    r: { 'Research status': 'Done', 'Confidence': 'High', 'Verified title': 'Senior PM, Disputes', 'Company summary': 'Neobank with a crypto card.', 'Company stage': 'Series A+', 'Ecosystems': 'Polygon', 'Relevance to Kleros': 'Owns the disputes product; matches the Kleros Enterprise chargeback case.', 'Flag type': 'Enterprise deal', 'Flags': 'Owns budget for disputes tooling.', 'Sources': 'example' } },
  { d: { name: 'Omar Rizvi', student: true, university: 'Example University', email: 'omar@example.org',
         focus: 'DeFi Curation & Token Lists', also: ['Becoming a Juror'], building: 'Community-curated scam address list for wallets' }, r: null }
];

function loadExamples() {
  fresh_();
  var year = Number(String(C.dates.start).slice(0, 4)) + 1;
  EXAMPLES.forEach(function (x, i) {
    var c = x.d;
    var res = checkIn_({ id: 'example-' + (i + 1), ts: new Date().toISOString(), student: !!c.student, name: 'Example: ' + c.name,
      company: c.company || '', university: c.university || '', gradYear: c.student ? String(year) : '',
      position: c.student ? 'Student' : c.position, teamSize: c.student ? '' : TEAM_SIZES[c.team], url: c.url || '', email: c.email,
      linkedin: '', x: '', focus: c.focus, interests: [c.focus].concat(c.also), building: c.building, newsletter: true, kiosk: '' }, 'example');
    if (x.r && !res.duplicate) enrich_({ key: prop_('AGENT_KEY'), ticket: res.ticket, agent: 'example-agent', fields: x.r, note: 'example row' });
  });
}

function deleteExamples() {
  fresh_();
  var sh = leadsSheet_(), rows = table_(sh), gone = {};
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    if (r['Source'] !== 'example' && String(r['Name'] || '').indexOf('Test:') !== 0) continue;
    if (r['Ticket']) gone[String(r['Ticket'])] = true;
    sh.deleteRow(i + 3);
  }
  var log = sheet_(LOG), last = log.getLastRow();
  if (last < 2) return;
  var tickets = log.getRange(2, 3, last - 1, 1).getValues();
  for (var k = tickets.length - 1; k >= 0; k--) if (gone[String(tickets[k][0])]) log.deleteRow(k + 2);
}
