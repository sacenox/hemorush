# HEMORUSH

> **Play Live: [https://hemorush.xonecas.io](https://hemorush.xonecas.io)**

Clean-room high-speed aerial blood-sport arena FPS built in **Blood** (`wasm32`) on **[Gota `v0.5.0`](https://github.com/sacenox/gota)**.

![HEMORUSH — Blood Velodrome Concept](docs/concepts/01-gameplay-velodrome.jpg)

## Overview

**HEMORUSH** pairs 120 Hz clean-room midair rocket-arena combat (air-strafing, bunnyhopping, zero-self-damage rocket jumping, elevation-tiered instant-gib airshots, Head Stomp denials, and 5-vial Overdrive) with the **Blood Velodrome + R1 Syringe Sprinter** visual direction: sunlit 1970s Swiss-brutalist concrete bowls, crisp graphic ink shadows, functional `256` / `512` / `1024` arterial-conduit elevation pylons, persistent concrete blood-splatter decals, billowing ribbon contrails, and a pressurized crimson glass launcher.

- **3 Open-Sky Arenas:** `01 VELODROME BOWL`, `02 SPIRE PIT`, and `03 AMPHI RING`, each with exact 1:1 BVH colliders and modular Baku-sculpted GLB geometry.
- **Modes & Bots:** `DUEL 1v1` and `FFA 4P` against rigged `R1 // SYRINGE SPRINTER` bots (`ROOKIE`, `PRO`, `ACE`) with configurable `MIN H` (`BRONZE 128u`, `SILVER 256u`, `GOLD 512u`) altitude filters.
- **100% Clean-Room Original:** Original Blood simulation, physics, AI, 3D assets, synthesized WAV SFX, and a pure-Blood 174 BPM Drum & Bass soundtrack (`tools/music_gen`) under MIT — zero GPL Quake code or Quake assets.
- **Pure Blood Runtime (`game/`):** Deterministic `caps: []` WebAssembly package compiled with Blood (`--release --opt 3 --lto full`).
- **Zero DOM Gameplay UI:** 1970s Swiss motorsport split-flap clock, scoreboard, kill-feed, surgical elevation crosshair, analog air-speedometer, 5 glass blood-vial Overdrive pips, diagonal tier ribbons, live Settings & Pause overlay, and match telemetry slip render inside WebGL2.

## Controls

### In-Arena Gameplay
- **`W` / `A` / `S` / `D`** — Move & air-strafe
- **`Mouse`** — Aim (click canvas to lock pointer)
- **`Space`** — Jump / hold to bunnyhop / instant respawn when gibbed
- **`Left Click` (`LMB`)** — Fire rocket (infinite ammo, zero self-damage) / instant respawn when gibbed
- **`R`** — Quick restart match
- **`M`** — Toggle audio mute
- **`ESC`** — Release pointer lock & pause with live-editable Settings (`Click` / `Enter` to resume, `Up/Down` + `Left/Right` or drag sliders to tune Sensitivity/FOV/Audio/Invert Y live, `R` to restart, `ESC` for Arena Select)

### Arena & Mode Select / Settings / Match Telemetry Slip
- **`1` / `2` / `3`** or **Click Card** — Select arena (`01 VELODROME BOWL`, `02 SPIRE PIT`, `03 AMPHI RING`)
- **`S`** or **Click `[S] SETTINGS`** — Open Pilot Settings (`SENSITIVITY 0.20–3.00`, `FOV 85–120° Hor+`, `MUSIC VOL`, `SFX VOL`, `INVERT Y`, saved automatically to `localStorage`)
- **Click Pills** — Switch `DUEL 1v1` / `FFA 4P`, bot skill (`ROOKIE` / `PRO` / `ACE`), and `MIN H` (`BRONZE` / `SILVER` / `GOLD`)
- **`Enter`** — Launch match / Rematch on Telemetry Slip
- **`ESC`** — Close Settings / Return to Arena Select from Pause or Telemetry Slip

## Quickstart

Requirements:
- Blood toolchain (`blood` with `wasm32-unknown-unknown` target)
- `caddy` (used by `scripts/serve.sh`, or any static file server pointing at `web/`)

Run headless Blood tests:

```sh
cd game && blood test
```

Build the release WebAssembly module and start the local server:

```sh
./scripts/build.sh && ./scripts/serve.sh
```

Synthesize the 32-bar 174 BPM Drum & Bass soundtrack (`web/audio/soundtrack.mp3`) from pure Blood DSP (`tools/music_gen`, requires `ffmpeg`):

```sh
./scripts/build-music.sh
```

Open `http://127.0.0.1:4192` in a WebGL2-capable browser (pass a custom port as `./scripts/serve.sh <port>`).

## Concept Plates & Art Bible

- [`docs/concepts/style.txt`](docs/concepts/style.txt) — Locked Blood Velodrome + R1 Syringe Sprinter palette, material, and HUD spec
- [`docs/concepts/01-gameplay-velodrome.jpg`](docs/concepts/01-gameplay-velodrome.jpg) — Sweeping concrete velodrome bowl, arterial pylons, and pressurized glass launcher viewmodel
- [`docs/concepts/02-gameplay-olympiad.jpg`](docs/concepts/02-gameplay-olympiad.jpg) — Sanguine Olympiad sunlit brutalist arena and aerial silhouette framing
- [`docs/concepts/03-gameplay-pulse.jpg`](docs/concepts/03-gameplay-pulse.jpg) — Pulse Bowl rocket-jump chains, ramp blood decals, and Overdrive cyan rockets
- [`docs/concepts/04-actors-weapons-kit.jpg`](docs/concepts/04-actors-weapons-kit.jpg) — Arena kit, pressurized crimson glass launcher, rockets, and blood-vial packs
- [`docs/concepts/05-hud-menus.jpg`](docs/concepts/05-hud-menus.jpg) — 1970s Swiss motorsport HUD, Overdrive pips, tier ribbons, and telemetry slip
- [`docs/concepts/06-pilots-robotics.jpg`](docs/concepts/06-pilots-robotics.jpg) — Locked `R1 // SYRINGE SPRINTER` robotic combatant chassis

## License

MIT — see [LICENSE](LICENSE).
