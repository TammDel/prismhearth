#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Prismhearth needs Node.js (v18+) installed. Get it at https://nodejs.org"
  exit 1
fi

if [ ! -f "dist/server.mjs" ] || [ ! -f "dist/index.html" ]; then
  echo "First-time setup: installing dependencies and building Prismhearth..."
  npm install && npm run build
fi

exec node dist/server.mjs --open
