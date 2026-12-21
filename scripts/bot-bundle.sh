#!/bin/bash
# Prints the Ask Kleros bot as the one file to paste into its Apps Script project: the doc packs shared with the
# /docs page (site/docs-packs.js), the knowledge base (ask-kleros-bot/knowledge.md, as KNOWLEDGE), then Bot.gs.
#
#   bash scripts/bot-bundle.sh > ask-kleros-bot/ask-kleros-bot.bundle.gs
set -euo pipefail
cd "$(dirname "$0")/.."
printf '/* ===== DocPacks (from site/docs-packs.js) ===== */\n'; cat site/docs-packs.js
printf '\n\n/* ===== Knowledge (from ask-kleros-bot/knowledge.md) ===== */\nvar KNOWLEDGE = '
if [ -f ask-kleros-bot/knowledge.md ]; then node -e 'process.stdout.write(JSON.stringify(require("fs").readFileSync(process.argv[1],"utf8")))' ask-kleros-bot/knowledge.md; else printf '""'; fi
printf ';\n\n/* ===== Bot.gs (from ask-kleros-bot/Bot.gs) ===== */\n'; cat ask-kleros-bot/Bot.gs
