#!/bin/sh
# Extracts the artifact form of the page (no doctype/head, as claude.ai expects) into dist-artifact/index.html.
cd "$(dirname "$0")/.." || exit 1
mkdir -p dist-artifact
sed -n '/<!-- ARTIFACT-START -->/,/<!-- ARTIFACT-END -->/p' index.html | sed '1d;$d' > dist-artifact/index.html
cp public/thumb.jpg dist-artifact/thumb.jpg
echo "wrote dist-artifact/index.html ($(wc -c < dist-artifact/index.html) bytes)"
