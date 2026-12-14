#!/bin/bash
# Builds the site for one conference into dist/site: a copy of site/ (the shared code, and Devcon's settings and look)
# with editions/<id>/ laid over it, so any file there (config.js, theme.css, matching.js, quiz.js, assets/…) replaces
# the shared one. With no edition, dist/site is site/ as is: that's the Devcon deploy, unchanged.
#
#   bash scripts/build.sh                # devcon.kleros.io: site/ as is
#   bash scripts/build.sh ethcc-10       # ethcc.kleros.io: site/ + editions/ethcc-10/
#
# On Netlify each conference is its own site from this one repo. netlify.toml runs this script with $EDITION, so the
# EthCC site only needs the environment variable EDITION=ethcc-10 (Site configuration › Environment variables).
set -euo pipefail
cd "$(dirname "$0")/.."
edition=${1:-${EDITION:-}}
out=dist/site
rm -rf "$out"; mkdir -p dist
cp -R site "$out"
if [ -n "$edition" ]; then
  src="editions/$edition"
  [ -d "$src" ] || { echo "build.sh: no editions/$edition folder" >&2; exit 2; }
  [ -f "$src/config.js" ] || { echo "build.sh: editions/$edition has no config.js" >&2; exit 2; }
  (cd "$src" && find . -type f ! -name '.DS_Store' ! -name 'README.md') | while IFS= read -r f; do
    mkdir -p "$out/$(dirname "$f")"; cp "$src/$f" "$out/$f"
  done
fi
find "$out" -name '.DS_Store' -delete
echo "Built $out${edition:+ for $edition}"
