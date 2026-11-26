# best-flight-game-20261126-0057 (v2)

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

**Storm Slalom** — a night-thunderstorm arcade slalom racer that runs offline in a desktop browser from static files. Take off from a storm-lit runway into the Tempest Strait, thread all 14 glowing gates against the clock while gusts shove you sideways and lightning splits the sky, then bring the plane home onto the far strip. Every gate adds 8 seconds and fuel; miss one and you lose 5 seconds. Keyboard + mouse controls, a lit instrument panel (airspeed, attitude, altimeter), HUD with altitude / speed / heading, procedural wind, engine and thunder sound, and chase + cockpit cameras.

This is the second variant of the entry: a different game from v1's dawn courier run — a timed arcade race at night in a storm, not a fuel-and-landing courier sim.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network requests.

## Controls

- **↑ / ↓** pitch, **← / →** bank, **Shift / Ctrl** throttle
- **Mouse** — hold + drag to steer like a yoke
- **C** camera (chase / cockpit), **P** pause, **R** restart, **M** sound
- **Enter / click** take off

## Layout

- `game/` — the playable game (Three.js r160 vendored under `game/vendor/`, everything else written for this entry)
- `game/src/` — one file per job: `config.js` tuning, `random.js` seeded random, `world.js` sea / storm / runway / gates, `plane.js` the aircraft, `physics.js` the flight model, `input.js`, `hud.js` instruments, `audio.js` procedural sound, `render.js` cameras, `main.js` the game loop
- `screenshots/` — real renders of the game, staged with `?shot=…` (see `shots.json`)
- `main.ts` — the make.fun hand-in program

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
