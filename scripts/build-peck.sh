#!/bin/sh
# Builds peck-engine into dist/. Needs Node and Emscripten 6.0.9 on the path.
set -e
cd "$(dirname "$0")/.."
NAME=stockfish-19-peck-2
node build.js --lite --single-threaded --force --strict-em-check --basename="$NAME" --make "$PWD/scripts/make-wasm.sh"
mkdir -p dist
mv "src/$NAME.js" "src/$NAME.wasm" dist/
cp Copying.txt dist/COPYING.txt
cd dist
shasum -a 256 "$NAME.js" "$NAME.wasm" | tee SHA256SUMS
