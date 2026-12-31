#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
export BLOOD="${BLOOD:-$HOME/.blood/toolchains/v0.0.26/blood}"
baku=./scripts/baku.sh
pieces=(rocket rocket-overdrive vial-pack launcher-vm sprinter)

mkdir -p build/art build/tex build/qa build/log web/models

job() {
  local task=$1 p=$2
  shift 2
  local log="build/log/actors_${task}_${p}.txt"
  for attempt in 1 2 3; do
    if "$baku" run art/actors/ --no-qa -- "task=${task}" "piece=${p}" "$@" > "$log" 2>&1 && grep -q '"ok":true' "$log"; then
      return 0
    fi
    sleep $((attempt * 2))
  done
  echo "TASK_FAIL ${task} ${p}" >&2
  tail -c 4000 "$log" >&2
  return 1
}

run_all() {
  local task=$1 max=$2
  local pids=() rc=0
  for p in "${pieces[@]}"; do
    while [ "$(jobs -rp | wc -l)" -ge "$max" ]; do
      wait -n || true
    done
    job "$task" "$p" &
    pids+=($!)
  done
  for pid in "${pids[@]}"; do
    wait "$pid" || rc=1
  done
  return $rc
}

compress() {
  local t="build/tex/$1"
  magick "${t}_basecolor.png" -alpha off -set colorspace RGB -colorspace sRGB -strip -sampling-factor 4:4:4 -quality 86 "${t}_basecolor.jpg"
  magick "${t}_normal.png" -alpha off -strip -depth 8 -define png:color-type=2 -define png:compression-level=9 "${t}_normal_opt.png"
  if [ "$(stat -c %s "${t}_normal_opt.png")" -gt 120000 ]; then
    magick "${t}_normal.png" -alpha off -strip -sampling-factor 4:4:4 -quality 90 "${t}_normal_opt.jpg"
    rm -f "${t}_normal_opt.png"
  else
    rm -f "${t}_normal_opt.jpg"
  fi
  magick \( "${t}_roughness.png" -colorspace Gray \) \( "${t}_roughness.png" -colorspace Gray \) \( "${t}_metallic.png" -colorspace Gray \) \
    -combine -channel R -evaluate set 100% +channel -posterize 32 -strip -depth 8 -define png:color-type=2 -define png:compression-level=9 "${t}_orm.png"
  if [ -f "${t}_emission.png" ]; then
    magick "${t}_emission.png" -alpha off -set colorspace RGB -colorspace sRGB -strip -sampling-factor 4:4:4 -quality 86 "${t}_emission.jpg"
  fi
}

export_one() {
  local p=$1 t="build/tex/$1" emit=false nrm
  [ -f "${t}_emission.png" ] && emit=true
  nrm=$(ls "${t}"_normal_opt.* | head -1)
  job export "$p" "emit=${emit}" "nrm=${nrm}"
  if [ "$p" = "sprinter" ]; then
    job rig sprinter
    chmod 644 art/actors/rig.json
  fi
  local glb="web/models/${p}.glb"
  LC_ALL=C sed -i 's/"doubleSided":true,/                   /g' "$glb"
  chmod 644 "$glb"
}

if [ "${ONLY:-}" != "render" ]; then
  for p in "${pieces[@]}"; do rm -f "build/tex/${p}"_*; done
  run_all bake 2
  for p in "${pieces[@]}"; do compress "$p" & done
  wait
  pids=()
  for p in "${pieces[@]}"; do export_one "$p" & pids+=($!); done
  for pid in "${pids[@]}"; do wait "$pid"; done
  run_all qa 5

  fail=0
  for p in "${pieces[@]}"; do
    glb="web/models/${p}.glb"
    sz=$(stat -c %s "$glb")
    hdr=$(head -c 32000 "$glb" | tr -cd '\11\12\15\40-\176')
    for key in baseColorTexture metallicRoughnessTexture normalTexture; do
      printf '%s' "$hdr" | grep -q "\"${key}\"" || { echo "MISSING_${key} ${glb}" >&2; fail=1; }
    done
    if printf '%s' "$hdr" | grep -q '"doubleSided":true'; then echo "DOUBLE_SIDED ${glb}" >&2; fail=1; fi
    if printf '%s' "$hdr" | grep -q '"KHR_lights_punctual"\|"cameras"'; then echo "STRAY_NODES ${glb}" >&2; fail=1; fi
    if [ "$p" = "sprinter" ]; then
      for key in JOINTS_0 WEIGHTS_0 '"name":"idle"' '"name":"run"' '"name":"air_jump"' '"name":"shoot"'; do
        printf '%s' "$hdr" | grep -q "${key}" || { echo "MISSING_RIG_${key} ${glb}" >&2; fail=1; }
      done
      test -s art/actors/rig.json || { echo "MISSING_RIG_JSON" >&2; fail=1; }
    fi
    emi=no
    printf '%s' "$hdr" | grep -q '"emissiveTexture"' && emi=yes
    [ "$sz" -ge 665600 ] && { echo "GLB_SIZE_FAIL ${glb} ${sz}" >&2; fail=1; }
    [ "$(stat -c %a "$glb")" = "644" ] || { echo "MODE_FAIL ${glb}" >&2; fail=1; }
    for img in basecolor normal roughness metallic; do
      dim=$(magick identify -format '%wx%h' "build/tex/${p}_${img}.png")
      [ "$dim" = "512x512" ] || { echo "TEX_SIZE_FAIL ${p} ${img} ${dim}" >&2; fail=1; }
    done
    qa=$(tr -d '\n' < "build/qa/${p}.txt")
    printf '%s' "$qa" | grep -q 'status=PASS' || fail=1
    printf '%s bytes=%s emissive=%s\n' "$qa" "$sz" "$emi"
  done
  [ "$fail" -eq 0 ] || { echo "QA_FAILED actors" >&2; exit 1; }
fi

job hero all &
h=$!
job game all &
g=$!
wait "$h"
wait "$g"

test -s build/actors-cycles-hero.png
test -s build/actors-game-glb.png
echo "BUILD_OK actors"
