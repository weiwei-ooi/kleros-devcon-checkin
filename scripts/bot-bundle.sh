#!/bin/bash
# Prints the Ask Kleros bot as the one file to paste into its Apps Script project: the doc packs shared with the
# /docs page (site/docs-packs.js), then ask-kleros-bot/Bot.gs. See ask-kleros-bot/README.md.
#
#   bash scripts/bot-bundle.sh | pbcopy
set -euo pipefail
cd "$(dirname "$0")/.."
printf '/* ===== DocPacks (from site/docs-packs.js) ===== */\n'; cat site/docs-packs.js
printf '\n\n/* ===== Bot.gs (from ask-kleros-bot/Bot.gs) ===== */\n'; cat ask-kleros-bot/Bot.gs
