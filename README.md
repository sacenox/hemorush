# HEMORUSH

> Clean-room high-speed aerial blood-sport arena FPS built in **Blood** (`wasm32`) on **[Gota](https://github.com/sacenox/gota)**.

![HEMORUSH — Blood Velodrome Concept](docs/concepts/01-gameplay-velodrome.jpg)

## Overview

**HEMORUSH** pairs 120 Hz clean-room midair rocket-arena combat (air-strafing, zero-self-damage rocket jumping, elevation-tiered instant-gib airshots, Head Stomp denials, and 5-vial Overdrive) with the **Blood Velodrome + R1 Syringe Sprinter** visual direction: sunlit 1970s Swiss-brutalist concrete bowls, crisp graphic ink shadows, functional `256` / `512` / `1024` arterial-conduit elevation pylons, persistent concrete blood-splatter decals, and a pressurized crimson glass launcher.

- **100% Clean-Room Original:** Original Blood simulation, physics, AI, 3D assets, and audio under MIT — zero GPL Quake code or Quake assets.
- **Pure Blood Runtime (`game/`):** Deterministic `caps: []` WebAssembly package compiled with Blood `0.0.28` (`--release --opt 3 --lto full`).
- **Engine-First Architecture ([Gota](https://github.com/sacenox/gota)):** Reusable 3D engine pillars live upstream in `sacenox/gota` (starting on `v0.4.0`, upgrading to `v0.5.0` as capsule physics, dynamic point lights, FPS camera, and 3D spatial audio land).
- **Zero DOM Gameplay UI:** 1970s Swiss motorsport split-flap clock, scoreboard, surgical elevation crosshair, analog air-speedometer, 5 glass blood-vial Overdrive pips, and diagonal tier ribbons render inside WebGL2.

## Quickstart

Requirements:
- Blood toolchain (`blood` `0.0.28` with `wasm32-unknown-unknown` target)
- `caddy` (used by `scripts/serve.sh`, or any static file server pointing at `web/`)

Run headless Blood tests:

```sh
cd game && blood test
```

Build the release WebAssembly module and start the local server:

```sh
./scripts/build.sh && ./scripts/serve.sh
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
