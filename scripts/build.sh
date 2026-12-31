#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p web
cd game
blood build hemorush --release --opt 3 --lto full --emit cdylib --target wasm32-unknown-unknown -o ../web/hemorush.wasm
chmod 644 ../web/hemorush.wasm
