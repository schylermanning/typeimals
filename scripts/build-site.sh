#!/usr/bin/env bash
# Assemble the GitHub Pages site into site-dist/ from site/ and the project's images.
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf site-dist
mkdir -p site-dist/images
cp site/* site-dist/
cp docs/images/typeimals.gif docs/images/sprite-grid.png site-dist/images/
cp src/renderer/src/assets/logo.jpg site-dist/images/
A=src/renderer/src/assets/animals
cp "$A/bear/frames/1-idle.png" site-dist/images/frame-idle.png
cp "$A/cat/frames/3-typing.png" site-dist/images/frame-typing.png
cp "$A/dog/frames/4-aggressive.png" site-dist/images/frame-aggressive.png
echo "Site built in site-dist/"
