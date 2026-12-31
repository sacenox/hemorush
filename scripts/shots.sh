#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build

PORT="${PORT:-4196}"
BASE_URL="http://127.0.0.1:${PORT}"
AB_SESSION="hemorush-shots$$"
SERVE_PID=""

caddy file-server --root web --listen "127.0.0.1:${PORT}" >/dev/null 2>&1 &
SERVE_PID=$!
i=0
while [ "$i" -lt 40 ]; do
  if curl -sf "${BASE_URL}/" >/dev/null 2>&1; then
    break
  fi
  sleep 0.1
  i=$((i + 1))
done

tab() {
  timeout 30 agent-browser --session "$AB_SESSION" "$@"
}

cleanup() {
  tab close >/dev/null 2>&1 || true
  if [ -n "$SERVE_PID" ]; then
    kill "$SERVE_PID" 2>/dev/null || true
    wait "$SERVE_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

timeout 30 agent-browser --session "$AB_SESSION" --args --use-angle=vulkan,--enable-features=Vulkan,--ignore-gpu-blocklist,--enable-gpu set viewport 1280 720 >/dev/null
tab open "${BASE_URL}/?shot=velodrome" >/dev/null

i=0
while [ "$i" -lt 80 ]; do
  ready="$(tab eval 'Boolean(window.__gota && window.__gota.ready)' 2>/dev/null || echo false)"
  if [ "$ready" = "true" ]; then
    break
  fi
  sleep 0.2
  i=$((i + 1))
done

capture_shot() {
  shot_name="$1"
  out_file="$2"
  tab eval "window.__gota.setShot('${shot_name}')" >/dev/null
  sleep 0.25
  tab screenshot "$out_file" >/dev/null
  prob_txt="$(tab eval 'document.getElementById("problem")?.textContent || "ok"')"
  gl_err="$(tab eval 'document.getElementById("view")?.getContext("webgl2")?.getError()')"
  assets="$(tab eval 'window.__gota?.assetsLoaded || 0')"
  texs="$(tab eval 'window.__gota?.texturesLoaded || 0')"
  echo "shot=${shot_name} file=${out_file} problem=${prob_txt} gl_err=${gl_err} assets=${assets} textures=${texs}"
}

capture_shot "velodrome" "build/gate3-velodrome.png"
capture_shot "spire-pit" "build/gate3-spire-pit.png"
capture_shot "amphi-ring" "build/gate3-amphi-ring.png"
capture_shot "midair-gib" "build/gate3-midair-gib.png"
capture_shot "arena-select" "build/gate3-arena-select.png"
capture_shot "telemetry-slip" "build/gate3-telemetry-slip.png"
capture_shot "settings" "build/gate3-settings.png"
capture_shot "pause" "build/gate3-pause.png"
echo "errors:"
tab errors
