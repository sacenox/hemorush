# HEMORUSH

Play live: **[https://hemorush.xonecas.io](https://hemorush.xonecas.io)**

![HEMORUSH midair rocket explosion in Blood Velodrome](assets/gameplay-midair.png)

![HEMORUSH aerial duel in Blood Velodrome](assets/gameplay-velodrome.png)

A 120 Hz aerial rocket-arena FPS written in Blood (`652 KB` WebAssembly module and native Linux/Windows desktop binary) on [Gota `v0.9.2`](https://github.com/sacenox/gota). Rocket jump with zero self-damage, air-strafe across open-sky concrete bowls, and land elevation-tiered midair airshots against bots or 2 to 4 human pilots over browser `BroadcastChannel`, WebRTC, or native LAN sockets.

## Gameplay

Three arenas (`01 VELODROME BOWL`, `02 SPIRE PIT`, `03 AMPHI RING`) support `DUEL 1v1`, `FFA 4P`, and `MULTIPLAYER` (2 to 4 players with optional bot backfill) featuring `R1 // SYRINGE SPRINTER` combatants (`CRIMSON`, `COBALT`, `EMERALD`, `AMBER` liveries; `ROOKIE`, `PRO`, `ACE` bots). Direct rocket hits on airborne opponents score by target altitude above the floor: Bronze (`<= 256u`, +1), Silver (`<= 512u`, +2), Gold (`<= 1024u`, +4), and Platinum (`> 1024u`, +8), gated by the `MIN H` setting (`128u`, `256u`, or `512u`).

Landing on an opponent at high downward speed scores a Head Stomp (`-3` penalty to the victim). Collecting 5 blood vials triggers Overdrive for 30 s, doubling rocket speed from `1000 u/s` to `2000 u/s`. All HUD indicators, split-flap clock, live ping readout, scoreboard, multiplayer lobby, pause menu, settings, and post-match telemetry render inside WebGL2 with no DOM gameplay overlays.

## Multiplayer (2-4 Players)

Select `MULTIPLAYER` on the Arena Select screen to host or join a host-authoritative 120 Hz session (60 Hz client inputs, 30 Hz quantized arena snapshots, reliable midair gib and lobby events, join-in-progress resync, and host-disconnect recovery).

- Browser (two-tab local test): Click `[HOST 4P]`, copy the room code or invite link, and open a second tab at `https://hemorush.xonecas.io/?join=CODE`. When no signaling server is configured, `web/net.js` uses same-browser `BroadcastChannel` with no external server.
- Browser (online WebRTC / WebSocket): Pass `?signal=wss://your-signaling-host` for WebRTC DataChannels (ordered reliable + unordered unreliable) or `?relay=wss://your-relay-host` for WebSocket relay, plus optional `?name=CALLSIGN`.
- Native LAN (Linux & Windows): Launch a host with `./build/hemorush-native --host --name Alpha` (or `.\build\hemorush.exe --host --name Alpha` on Windows) and join from another terminal or LAN machine with `--join <ROOM_CODE> --name Bravo` (or paste the room code directly in the in-game lobby).

## Status & Limitations

Runs in desktop WebGL2 browsers, natively on Linux (Wayland, X11, and headless GLES 3.0 via EGL, linking only `libc.so.6`, `libm.so.6`, and `ld-linux`), and natively on Windows 11 (`x86_64-pc-windows-msvc` Win32/WGL OpenGL 3.3 Core and WASAPI, linking only `kernel32`). Browser online play across separate devices requires passing a `?signal=` or `?relay=` server URL; local two-tab browser play and native LAN play work out of the box with no external server.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Move and air-strafe |
| `Mouse` | Aim (click canvas to lock pointer) |
| `Space` | Jump, hold to bunnyhop, or instant respawn when gibbed |
| `Left Click` | Fire rocket (infinite ammo, zero self-damage), or instant respawn |
| `R` | Restart match |
| `M` | Toggle audio mute |
| `Esc` | Release pointer lock and pause with live-editable settings |
| Menu: `1` `2` `3` / `A` `D` / Arrows / Click | Select arena (`01 VELODROME BOWL`, `02 SPIRE PIT`, `03 AMPHI RING`) |
| Menu: `F` / `B` / `H` / Click pills | Toggle `DUEL`/`FFA`, cycle bot skill, cycle `MIN H` altitude filter |
| Menu: `S` / Click `SETTINGS` | Open Pilot Settings (`SENSITIVITY`, `FOV`, `MUSIC VOL`, `SFX VOL`, `INVERT Y`) |
| Menu / Pause / Post-match: `Enter` | Launch match, resume, or rematch (`Esc` returns to Arena Select) |

Settings save automatically to `localStorage` on web, `$XDG_STATE_HOME/hemorush/` (`~/.local/state/hemorush/`) on Linux, and `%LOCALAPPDATA%\hemorush\` on Windows. In Pause and Settings screens, use `Up`/`Down` and `Left`/`Right` or drag sliders directly.

## Run locally

Building requires the Blood compiler (`blood` with the `wasm32-unknown-unknown` target for web). Serving the web build locally requires `caddy` or any static file server pointing at `web/`.

Run all Blood simulation and native host tests:

```sh
blood test
```

### Web (WASM + WebGL2)

Build the release WebAssembly module (`652 KB`) and start the local server:

```sh
./scripts/build.sh && ./scripts/serve.sh
```

Open `http://127.0.0.1:4192` in a WebGL2-capable browser (pass a custom port as `./scripts/serve.sh <port>`).

### Native Linux (Wayland, X11, and Headless GLES 3.0)

Build and launch the native Linux executable (`build/hemorush-native`):

```sh
./scripts/build-native.sh && ./build/hemorush-native
```

The native binary runs the pure `game/` simulation directly in-process, loads all 14 GLBs, 4 textures, and 15 SFX WAVs from `web/`, and synthesizes or caches the 174 BPM Drum & Bass loop in `$XDG_CACHE_HOME/hemorush/soundtrack.wav`. Display (`libwayland-client`, `libX11`, `libEGL`, `libGLESv2`) and audio (`libpulse-simple`, `libasound`) libraries load dynamically via `dlopen`.

Useful CLI flags:

```sh
./build/hemorush-native \
  --display auto|wayland|x11|win32|headless \
  --windowed|--borderless|--fullscreen \
  --audio auto|pulse|alsa|wasapi|null \
  --shot velodrome|spire-pit|amphi-ring|midair-gib|arena-select|telemetry-slip|settings|pause|mp-lobby|mp-hud \
  --host --join <ROOM_CODE> --name Alpha --port 0 \
  --width 1920 --height 1080 --frames 180 --no-vsync --dump-png build/frame.png
```

### Native Windows (Win32, WGL OpenGL 3.3 Core, and WASAPI)

Build and launch the native Windows 11 executable (`build\hemorush.exe`) with Blood (`x86_64-pc-windows-msvc`):

```powershell
pwsh -File scripts\build-windows.ps1
.\build\hemorush.exe
```

`hemorush.exe` loads `user32.dll`, `gdi32.dll`, `opengl32.dll`, and `ole32.dll` at runtime with no bundled third-party DLLs, caches the synthesized soundtrack under `%LOCALAPPDATA%\hemorush\soundtrack.wav`, and accepts the same CLI flags (`--display auto|win32|headless`, `--windowed|--borderless|--fullscreen`, `--audio auto|wasapi|null`, `--host`, `--join <ROOM_CODE>`). On VMs without a hardware OpenGL ICD, point `GOTA_OPENGL_DLL` at Mesa's `opengl32.dll` or prepend its directory to `PATH`.

Optional: re-synthesize the 32-bar 174 BPM Drum & Bass soundtrack (`web/audio/soundtrack.mp3`) from Blood DSP (`tools/music_gen`, requires `ffmpeg`):

```sh
./scripts/build-music.sh
```

## Layout

- `game/`: Pure `caps: []` 120 Hz simulation, physics, BVH arena colliders, host-authoritative 4-player net sync (`net_sync.blood`), bot AI, camera, HUD, and WebAssembly exports in Blood.
- `native/`: Cross-platform native host (`hemorush_native`) using `gota` `v0.9.2` (Linux Wayland/X11/Headless GLES 3.0 + PulseAudio/ALSA and Windows Win32/WGL OpenGL 3.3 Core + WASAPI), UDP+TCP LAN sockets, custom cel-shading hooks, and local persistence.
- `web/`: Thin WebGL2 and Web Audio shell synced from `sacenox/gota`, exported `.glb` models, UI/VFX textures, and audio assets.
- `art/`: Baku (Blood) procedural 3D asset pipelines for the arenas, pylons, launcher, rockets, vials, and `R1 // SYRINGE SPRINTER` rig.
- `tools/`: Blood asset generators for SFX (`sfx_gen`) and the 174 BPM soundtrack (`music_synth`, `music_gen`).
- `scripts/`: Release builds (`build.sh`, `build-native.sh`, `build-windows.ps1`), local server (`serve.sh`), asset builders, and Chromium screenshot capture (`shots.sh`).

<details>
<summary>Pre-production concept plates and art bible</summary>

- [`docs/concepts/style.txt`](docs/concepts/style.txt): Blood Velodrome + R1 Syringe Sprinter palette, material, and HUD spec
- [`docs/concepts/01-gameplay-velodrome.jpg`](docs/concepts/01-gameplay-velodrome.jpg): Velodrome bowl, arterial pylons, and glass launcher viewmodel target
- [`docs/concepts/02-gameplay-olympiad.jpg`](docs/concepts/02-gameplay-olympiad.jpg): Sunlit concrete stadium and aerial silhouette framing target
- [`docs/concepts/03-gameplay-pulse.jpg`](docs/concepts/03-gameplay-pulse.jpg): Rocket-jump chains, ramp blood decals, and Overdrive cyan rockets
- [`docs/concepts/04-actors-weapons-kit.jpg`](docs/concepts/04-actors-weapons-kit.jpg): Arena kit, glass rocket launcher, rockets, and blood-vial packs
- [`docs/concepts/05-hud-menus.jpg`](docs/concepts/05-hud-menus.jpg): Split-flap clock, speedometer, Overdrive pips, tier ribbons, and telemetry slip
- [`docs/concepts/06-pilots-robotics.jpg`](docs/concepts/06-pilots-robotics.jpg): `R1 // SYRINGE SPRINTER` combatant chassis sheet

</details>

## License & Credits

MIT License; see [LICENSE](LICENSE). All simulation code, physics, AI, 3D models, textures, SFX, and music are original clean-room implementations written from scratch with no third-party Quake code or assets.
