#!/bin/bash
# Builds dist/kleros-devcon-deploy.zip for handing over: the site folder ready for Netlify (drag and drop,
# or use Import from GitHub instead), the backend as the single file that lives in the Apps Script editor,
# and docs/DEPLOY.md. Runs every test, the edition check and the generated-copy check first, and stops on a failure.
#
#   bash scripts/package.sh
set -euo pipefail
cd "$(dirname "$0")/.."
bash tests/run.sh
bash scripts/check-edition.sh
for pair in config.js:Config.gs matching.js:Matching.gs docs-packs.js:DocPacks.gs; do
  site=${pair%%:*} gs=${pair##*:}
  if ! tail -n +2 "apps-script/$gs" | cmp -s - "site/$site"; then
    echo "apps-script/$gs is out of date with site/$site: run bash scripts/apps-script-bundle.sh" >&2
    exit 1
  fi
done
out=dist/kleros-devcon-deploy
rm -rf "$out" "$out.zip"
mkdir -p "$out/backend"
cp -R site "$out/site"
find "$out" -name '.DS_Store' -delete
bash scripts/apps-script-bundle.sh > "$out/backend/Code.gs"
if [ -f docs/DEPLOY.md ]; then cp docs/DEPLOY.md "$out/DEPLOY.md"; fi
(cd dist && zip -qr -X kleros-devcon-deploy.zip kleros-devcon-deploy -x '*.DS_Store')
echo "$out.zip"
