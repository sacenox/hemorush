#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
(cd native && blood build --release --opt 3 -o ../build/hemorush-native)
chmod 755 build/hemorush-native
