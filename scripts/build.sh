#!/bin/bash
# Builds the website into dist/ and the offline download zip into dist/download/.
set -euo pipefail
cd "$(dirname "$0")/.."
VER=$(cat VERSION)
rm -rf dist && mkdir -p dist/download
python3 scripts/make_app.py atlas.html dist/app.html --online
cp -R js vendor icons assets audio dist/
cp manifest.webmanifest dist/
sed "s/__VERSION__/$VER/g" index.html > dist/index.html
sed "s/__VERSION__/$VER/" sw.js > dist/sw.js

TMP=$(mktemp -d); STAGE="$TMP/Corpus"; mkdir -p "$STAGE"
python3 scripts/make_app.py atlas.html "$STAGE/Corpus.html" --offline
cp -R js vendor icons "$STAGE/"
mkdir -p "$STAGE/assets" && cp -R assets/histo "$STAGE/assets/"
sed "s/__VERSION__/$VER/" scripts/README-offline.txt > "$STAGE/README.txt"
(cd "$TMP" && zip -qr "Corpus-$VER.zip" Corpus)
# recorded narration ships separately (Pages limits files to 25 MiB); unzip it into the same folder
mkdir -p "$TMP/v/Corpus" && cp -R audio "$TMP/v/Corpus/" && (cd "$TMP/v" && zip -qr ../Corpus-voices.zip Corpus)
cp "$TMP/Corpus-voices.zip" dist/download/
cp "$TMP/Corpus-$VER.zip" dist/download/
cp "$TMP/Corpus-$VER.zip" dist/download/Corpus.zip
rm -rf "$TMP"
echo "Built dist/ (v$VER): $(du -sh dist | cut -f1), zip $(du -h dist/download/Corpus.zip | cut -f1)"
