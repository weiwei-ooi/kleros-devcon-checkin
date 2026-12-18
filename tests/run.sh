#!/bin/bash
# Runs every test in tests/ (Node, no dependencies; the post-event workbook check also uses python3 + openpyxl
# when they are there). Exits 1 if any fails.
#
#   bash tests/run.sh
set -uo pipefail
cd "$(dirname "$0")/.."
failed=()
for t in es5.js config.test.js matching.test.js backend.test.js bot.test.js post-event.test.js; do
  echo "== tests/$t"
  node "tests/$t" || failed+=("$t")
done
echo "== python syntax"
python3 -m py_compile tests/mock.py qr/make_qr.py scripts/post-event/workbook.py || failed+=("py_compile")
find tests qr scripts -name '__pycache__' -type d -prune -exec rm -rf {} + 2>/dev/null
if [ ${#failed[@]} -gt 0 ]; then
  echo "FAILED: ${failed[*]}"
  exit 1
fi
echo "All tests passed."
