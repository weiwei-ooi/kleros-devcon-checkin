// ES5 lint for the site's own scripts (site/*.js; site/curate/ and site/staff/ have their own checker), and the
// page rules the CSP needs: no inline scripts, no on* handlers, no javascript: links in site/*.html.
//   node tests/es5.js
'use strict';
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'site');

// Blanks comments, strings and regex literals (keeping newlines), so copy such as "let it through" is not code.
// Backticks are kept so a template literal is still caught. Same approach as scripts/curate-check.js.
function codeOnly(src) {
  let out = '', i = 0, prev = '';
  const n = src.length, blank = s => s.replace(/[^\n]/g, ' ');
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { let j = src.indexOf('\n', i); if (j < 0) j = n; out += blank(src.slice(i, j)); i = j; continue; }
    if (c === '/' && src[i + 1] === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; out += blank(src.slice(i, j)); i = j; continue; }
    if (c === '\'' || c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      out += c + blank(src.slice(i + 1, j)) + c; i = j + 1; prev = 'x'; continue;
    }
    if (c === '/') {
      const word = /(?:return|typeof|case|in|of|void|delete|throw|new)$/.test(out.replace(/\s+$/, ''));
      if (!prev || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || word) {
        let j = i + 1, cls = false;
        while (j < n && src[j] !== '\n' && (cls || src[j] !== '/')) {
          if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false;
          j++;
        }
        out += '/' + blank(src.slice(i + 1, j)) + '/'; i = j + 1; prev = 'x'; continue;
      }
    }
    out += c;
    if (!/\s/.test(c)) prev = c;
    i++;
  }
  return out;
}

const LINT = [
  [/=>/, 'arrow function'], [/\blet\b/, 'let'], [/\bconst\b/, 'const'], [/`/, 'backtick'], [/\bclass\s+\w/, 'class'],
  [/\.\.\./, 'spread or rest'], [/\bfor\s*\([^)]*\bof\b/, 'for…of'], [/\basync\b|\bawait\b/, 'async/await'],
  [/\bArray\.from\b/, 'Array.from'], [/\bObject\.assign\b/, 'Object.assign'], [/\.includes\(/, '.includes()'], [/\bnew\s+(Map|Set|Promise)\b/, 'Map/Set/Promise'],
];

let fail = 0;
const files = fs.readdirSync(SITE).filter(f => /\.js$/.test(f)).sort();
files.forEach(f => {
  codeOnly(fs.readFileSync(path.join(SITE, f), 'utf8')).split('\n').forEach((line, i) => {
    LINT.forEach(([re, what]) => { if (re.test(line)) { fail++; console.log('FAIL site/' + f + ':' + (i + 1) + ': ES5 only, found ' + what); } });
  });
});
console.log('ES5 lint: ' + files.length + ' file(s): ' + files.join(', '));

// script-src 'self' blocks inline code, so every script is a file and handlers are attached from JS.
const pages = fs.readdirSync(SITE).filter(f => /\.html$/.test(f)).sort();
pages.forEach(f => {
  const html = fs.readFileSync(path.join(SITE, f), 'utf8');
  const lineOf = at => html.slice(0, at).split('\n').length;
  let m;
  const scripts = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  while ((m = scripts.exec(html))) {
    const attrs = m[1];
    if (/\bsrc\s*=/.test(attrs) || /type\s*=\s*["']?application\/(ld\+)?json/i.test(attrs)) continue;
    if (m[2].trim()) { fail++; console.log('FAIL site/' + f + ':' + lineOf(m.index) + ': inline <script> (move it to a .js file)'); }
  }
  const tags = /<[a-z][^>]*>/gi;
  while ((m = tags.exec(html))) {
    if (/\son[a-z]+\s*=/i.test(m[0])) { fail++; console.log('FAIL site/' + f + ':' + lineOf(m.index) + ': inline on* handler'); }
    if (/(href|src|action)\s*=\s*["']?\s*javascript:/i.test(m[0])) { fail++; console.log('FAIL site/' + f + ':' + lineOf(m.index) + ': javascript: URL'); }
  }
});
console.log('CSP page check: ' + pages.length + ' page(s): ' + pages.join(', '));
console.log(fail ? fail + ' problem(s)' : 'clean');
process.exit(fail ? 1 : 0);
