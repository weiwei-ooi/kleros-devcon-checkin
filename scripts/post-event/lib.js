// Shared helpers for the post-event scripts: arguments, CSV, the site's config.js + matching.js, and the output
// folder rule (outside the repo, or under .claude/private/, which git ignores).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const REPO = path.resolve(__dirname, '..', '..');
const PRIVATE = path.join(REPO, '.claude', 'private');
const RESEARCH_COLS = ['Research status', 'Researched at', 'Researched by', 'Confidence', 'Verified title', 'Company summary', 'Company stage',
  'Funding & backers', 'Ecosystems', 'Relevance to Kleros', 'Flag type', 'Flags', 'Sources'];

// --key value, --key=value, repeated keys collect into an array, bare --flag is true.
function args(argv, usage) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') { console.log(usage); process.exit(0); }
    if (!a.startsWith('--')) { out._.push(a); continue; }
    let k = a.slice(2), v = true;
    if (k.includes('=')) { v = k.slice(k.indexOf('=') + 1); k = k.slice(0, k.indexOf('=')); }
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) v = argv[++i];
    out[k] = k in out ? [].concat(out[k], v) : v;
  }
  return out;
}

function die(msg) { console.error(msg); process.exit(1); }

// The site's own config and matching rules, so people are keyed and scored exactly as the booth did.
function loadSite() {
  const ctx = {};
  vm.createContext(ctx);
  ['config.js', 'matching.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(REPO, 'site', f), 'utf8'), ctx, { filename: f }));
  return { C: ctx.KLEROS_BOOTH_CONFIG, M: ctx };
}

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  text = String(text).replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function toCsv(rows) {
  return rows.map(r => r.map(v => {
    const s = v == null ? '' : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\n') + '\n';
}

// Text a spreadsheet must never run as a formula: same rule as the backend's text_().
function sheetText(v) {
  const s = String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim();
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

// A CSV export of a Sheet tab: the header row is the first row holding every name in `must`. Each data row keeps
// its Sheet row number (_row), so results can be pasted back in place.
function readTable(file, must) {
  const rows = parseCsv(fs.readFileSync(file, 'utf8'));
  const at = rows.findIndex(r => must.every(h => r.indexOf(h) >= 0));
  if (at < 0) die(path.basename(file) + ': no header row with ' + must.join(', ') + '. Export the whole tab as CSV (File › Download › CSV).');
  const headers = rows[at].map(h => h.trim());
  const data = rows.slice(at + 1).map((r, i) => {
    const o = { _row: at + 2 + i };
    headers.forEach((h, j) => { if (h && !(h in o)) o[h] = (r[j] == null ? '' : r[j]).trim(); });
    return o;
  });
  return { headers, headerRow: at + 1, rows: data };
}

const slug = s => String(s || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';

// Where outputs go: --out if given, else .claude/private/post-event/<event slug>/. Anything else inside the repo
// is refused, so visitor data never lands in a folder git tracks.
function resolveOut(given, event) {
  const dir = path.resolve(given || path.join(PRIVATE, 'post-event', slug(event)));
  const rel = path.relative(REPO, dir), relPrivate = path.relative(PRIVATE, dir);
  const outside = rel.startsWith('..') || path.isAbsolute(rel);
  const underPrivate = !relPrivate.startsWith('..') && !path.isAbsolute(relPrivate);
  if (!outside && !underPrivate) die('Refusing to write visitor data inside the repo (' + rel + '). Use a folder outside it, or under .claude/private/.');
  return dir;
}
function outDir(given, event) {
  const dir = resolveOut(given, event);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// Who counts as a student: since the refresh visitors say so; before it, a college name or email domain hinted at it.
const studentOf = layout => p => !!(p.student || (layout === 'pre-refresh' && p.studentHint));

const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const writeJson = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n');
const uniq = xs => { const seen = new Set(), out = []; xs.forEach(x => { const s = String(x == null ? '' : x).trim(); if (s && !seen.has(s.toLowerCase())) { seen.add(s.toLowerCase()); out.push(s); } }); return out; };
const count = (xs, f) => xs.reduce((o, x) => { const k = f(x); o[k] = (o[k] || 0) + 1; return o; }, {});
const letters = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

module.exports = { REPO, RESEARCH_COLS, args, die, loadSite, parseCsv, toCsv, sheetText, readTable, slug, resolveOut, outDir, studentOf, readJson, writeJson, uniq, count, letters };
