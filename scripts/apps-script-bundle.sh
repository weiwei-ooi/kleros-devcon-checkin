#!/bin/bash
# Prints the backend as one file, the way it lives in the Apps Script editor: site/config.js, site/matching.js and
# site/docs-packs.js (all shared with the site) followed by apps-script/Code.gs.
# Also rewrites apps-script/Config.gs, Matching.gs and DocPacks.gs, the generated copies kept next to Code.gs, so they
# never drift from the site (tests/matching.test.js and scripts/package.sh check them).
#
#   bash scripts/apps-script-bundle.sh | pbcopy            # Devcon: then paste over everything in the editor, save, deploy
#   bash scripts/apps-script-bundle.sh ethcc-10 | pbcopy   # another conference: its own Apps Script project and Sheet
#
# With an edition, editions/<id>/config.js (and matching.js, if that folder has one) take the place of site/'s, and the
# generated copies next to Code.gs are left alone (they stay Devcon's, which the tests check).
set -euo pipefail
cd "$(dirname "$0")/.."
edition=${1:-}
if [ -n "$edition" ]; then
  src="editions/$edition"
  [ -f "$src/config.js" ] || { echo "apps-script-bundle.sh: editions/$edition has no config.js" >&2; exit 2; }
  m="$src/matching.js"; [ -f "$m" ] || m=site/matching.js
  printf '/* ===== Config.gs (from %s) ===== */\n' "$src/config.js"; cat "$src/config.js"
  printf '\n\n/* ===== Matching.gs (from %s) ===== */\n' "$m"; cat "$m"
  printf '\n\n/* ===== DocPacks.gs (from site/docs-packs.js) ===== */\n'; cat site/docs-packs.js
  printf '\n\n/* ===== Code.gs ===== */\n'; cat apps-script/Code.gs
  exit 0
fi
gen() {
  printf '// GENERATED from site/%s by scripts/apps-script-bundle.sh. Do not edit; edit site/%s and rerun.\n' "$1" "$1" > "apps-script/$2"
  cat "site/$1" >> "apps-script/$2"
}
gen config.js Config.gs
gen matching.js Matching.gs
gen docs-packs.js DocPacks.gs
printf '/* ===== Config.gs (from site/config.js) ===== */\n'
cat site/config.js
printf '\n\n/* ===== Matching.gs (from site/matching.js) ===== */\n'
cat site/matching.js
printf '\n\n/* ===== DocPacks.gs (from site/docs-packs.js) ===== */\n'
cat site/docs-packs.js
printf '\n\n/* ===== Code.gs ===== */\n'
cat apps-script/Code.gs
