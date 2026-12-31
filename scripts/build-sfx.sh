#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build web/audio
(cd tools/sfx_gen && blood build --release -o ../../build/sfx_gen)
./build/sfx_gen
chmod 644 web/audio/*.wav
