#!/bin/bash
# Finds this edition's details written outside site/config.js, where next year's update would miss them: the edition,
# city, time zone, venue and the year of dates.start, in the pages, the backend, the posters, the docs, the scripts
# and the tests. Dated notes belong in docs/events/. Prints file:line for each hit and exits 1 if there is any.
#
#   bash scripts/check-edition.sh
set -euo pipefail
cd "$(dirname "$0")/.."
terms=$(node -e '
  var c = {}, vm = require("vm");
  vm.createContext(c);
  vm.runInContext(require("fs").readFileSync("site/config.js", "utf8"), c);
  var k = c.KLEROS_BOOTH_CONFIG;
  console.log([k.edition, k.city, k.timeZone, k.venue].filter(Boolean).join("\n"));
')
year=$(node -e '
  var c = {}, vm = require("vm");
  vm.createContext(c);
  vm.runInContext(require("fs").readFileSync("site/config.js", "utf8"), c);
  console.log(String(c.KLEROS_BOOTH_CONFIG.dates.start).slice(0, 4));
')
files=()
for f in site/*.html site/*.js apps-script/Code.gs qr/make_qr.py README.md docs/*.md tests/*.js; do
  if [ -f "$f" ] && [ "$f" != site/config.js ]; then files+=("$f"); fi
done
# scripts/curate-check.js is Fortunato's game checker, with its own dated notes.
while IFS= read -r f; do files+=("$f"); done < <(find scripts -type f ! -name '.DS_Store' ! -name 'curate-check.js' | sort)
# README's Curate game section is Fortunato's, kept verbatim with its own dated notes: from its heading to the next "## ".
skip=$(awk '/^### Curate game/ { s = NR } s && NR > s && /^## / { print s ":" NR; exit }' README.md)
hits=0
report() {   # grep options, term
  local out
  out=$(grep -n -F "$1" -- "$2" "${files[@]}" 2>/dev/null || true)
  out=$(printf '%s\n' "$out" | awk -F: -v r="$skip" 'BEGIN { split(r, a, ":") } $0 != "" && !($1 == "README.md" && $2 >= a[1] && $2 < a[2])')
  # MATCHING_VERSION starts like a year (year.n) but is a version number.
  out=$(printf '%s\n' "$out" | grep -v '^site/matching.js:[0-9]*:var MATCHING_VERSION = ' || true)
  if [ -n "$out" ]; then printf '%s\n' "$out" | awk -v t="$2" '{ print $0 "  [" t "]" }'; hits=1; fi
}
while IFS= read -r t; do
  if [ -n "$t" ]; then report -i "$t"; fi
done <<< "$terms"
if [ -n "$year" ]; then report -w "$year"; fi
if [ "$hits" = 1 ]; then
  echo "Edition details outside site/config.js (move them to config, or dated notes to docs/events/)." >&2
  exit 1
fi
echo "No edition details outside site/config.js."
