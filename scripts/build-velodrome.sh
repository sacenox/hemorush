#!/bin/sh
set -eu

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/.." && pwd)"
cd "$root"

BAKU_BLOOD="${BAKU_BLOOD:-$HOME/.blood/toolchains/v0.0.26/blood}"
HOST_BLOOD="${HOST_BLOOD:-$HOME/.blood/toolchains/v0.0.28/blood}"
DEVICE="${BAKU_DEVICE:-AUTO}"

mkdir -p web/models build/bakes

(cd art/velodrome/tools && "$HOST_BLOOD" build --release -o "$root/build/glb_post")

ASSETS="
velodrome-floor
velodrome-floor-stripe
velodrome-halfpipe
velodrome-ramp
velodrome-wall
velodrome-pylon-256
velodrome-pylon-512
velodrome-pylon-1024
velodrome-jumppad
"

for asset in $ASSETS; do
  BLOOD="$BAKU_BLOOD" ./scripts/baku.sh run art/velodrome/main.blood -- \
    mode=build asset="$asset" out="web/models/${asset}.glb" tmp=build/bakes device="$DEVICE" >/dev/null
  ./build/glb_post "web/models/${asset}.glb"
  chmod 0644 "web/models/${asset}.glb"
done
