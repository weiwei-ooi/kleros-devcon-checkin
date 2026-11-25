#!/bin/bash
# Prints the backend as one file, the way it lives in the Apps Script editor: site/config.js and site/matching.js
# (both shared with the site) followed by apps-script/Code.gs.
# Also rewrites apps-script/Config.gs and apps-script/Matching.gs, the generated copies kept next to Code.gs, so they
# never drift from the site (tests/matching.test.js and scripts/package.sh check them).
#
#   bash scripts/apps-script-bundle.sh | pbcopy     # then paste over everything in the editor, save, deploy a new version
set -euo pipefail
cd "$(dirname "$0")/.."
gen() {
  printf '// GENERATED from site/%s by scripts/apps-script-bundle.sh. Do not edit; edit site/%s and rerun.\n' "$1" "$1" > "apps-script/$2"
  cat "site/$1" >> "apps-script/$2"
}
gen config.js Config.gs
gen matching.js Matching.gs
printf '/* ===== Config.gs (from site/config.js) ===== */\n'
cat site/config.js
printf '\n\n/* ===== Matching.gs (from site/matching.js) ===== */\n'
cat site/matching.js
printf '\n\n/* ===== Code.gs ===== */\n'
cat apps-script/Code.gs
