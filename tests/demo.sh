#!/bin/bash
# Builds tests/.www (gitignored), the clickable local demo served by tests/mock.py: a copy of site/ whose config
# talks to the mock (endpoint /exec, blog /blog) instead of the live backend, in the phase given (default: the
# phase site/config.js ships with), plus reset.html. Rerun after every site/ change.
#
#   bash tests/demo.sh open          # or closed / upcoming
#   bash tests/demo.sh open ethcc-10 # another conference: site/ with editions/ethcc-10/ laid over it
#   python3 tests/mock.py 8790       # then open http://127.0.0.1:8790/ (and /reset.html to start over)
set -euo pipefail
cd "$(dirname "$0")/.."
phase=${1:-}
edition=${2:-}
case "$phase" in ''|open|closed|upcoming) ;; *) echo "usage: bash tests/demo.sh [open|closed|upcoming]" >&2; exit 2 ;; esac
www=tests/.www
rm -rf "$www"
bash scripts/build.sh "$edition" >/dev/null
cp -R dist/site "$www"
src=site/config.js; [ -n "$edition" ] && src="editions/$edition/config.js"
find "$www" -name '.DS_Store' -delete
expr="s#^  endpoint: '[^']*'#  endpoint: '/exec'#; s#blog: \\{ url: '[^']*'#blog: { url: '/blog'#"
if [ -n "$phase" ]; then expr="$expr; s#^  phase: '[^']*'#  phase: '$phase'#"; fi
sed -E "$expr" "$src" > "$www/config.js"
for want in "  endpoint: '/exec'" "blog: { url: '/blog'"; do
  grep -qF "$want" "$www/config.js" || { echo "demo.sh: could not set $want in config.js (did its one-line form change?)" >&2; exit 1; }
done
if [ -n "$phase" ]; then
  grep -qF "  phase: '$phase'" "$www/config.js" || { echo "demo.sh: could not set the phase in config.js" >&2; exit 1; }
fi
cat > "$www/reset.html" <<'HTML'
<!doctype html><meta charset="utf-8"><title>Reset demo</title>
<script src="reset.js"></script>
HTML
cat > "$www/reset.js" <<'JS'
try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
fetch('/set?reset=1&status=open&tg=joined&tgid=&claimed=&fail=').then(function () { location.replace('/'); }, function () { location.replace('/'); });
JS
grep -n -E "^  (endpoint|phase):|blog: \{" "$www/config.js"
