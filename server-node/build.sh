#!/bin/sh
set -eu

export NPM_CONFIG_REGISTRY='https://registry.npmjs.org/'
npm ci --omit=dev --omit=optional --no-audit --no-fund --registry='https://registry.npmjs.org/'

mkdir -p dist/tessdata
cp -R node_modules package.json server.js evidence.js conversation.js scan.js index.html run.sh dist/
cp node_modules/@tesseract.js-data/chi_sim/4.0.0/chi_sim.traineddata.gz dist/tessdata/
cp node_modules/@tesseract.js-data/eng/4.0.0/eng.traineddata.gz dist/tessdata/
chmod 755 dist/run.sh

test -f dist/server.js
test -f dist/evidence.js
test -f dist/conversation.js
test -f dist/scan.js
test -f dist/index.html
test -f dist/package.json
test -f dist/tessdata/chi_sim.traineddata.gz
test -f dist/tessdata/eng.traineddata.gz
test -x dist/run.sh
