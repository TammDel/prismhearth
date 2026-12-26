#!/bin/bash
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "Prismhearth needs Node.js (v18+) installed to run."
  echo "Download it free from: https://nodejs.org"
  echo ""
  read -r -p "Press Enter to close..."
  exit 1
fi

if [ ! -f "dist/server.mjs" ] || [ ! -f "dist/index.html" ]; then
  echo "First-time setup: installing dependencies and building Prismhearth..."
  npm install && npm run build
fi

echo ""
echo "Launching Prismhearth..."
node dist/server.mjs --open
