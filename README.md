# ARUNIKA — Penjelajah Sabuk Asteroid

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Kataji-Repo/arunika-space-game/rank.svg)
![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Kataji-Repo/arunika-space-game/reward.svg)

An original 2D top-down space exploration game, built for the
[make.fun "Make the best space exploration game" bounty](https://make.fun/c/best-space-exploration-game-20261204-1200).
No libraries, no network requests: plain HTML, canvas and ES modules, with all art drawn in
code and all sounds synthesised with WebAudio.

## The mission

You fly the survey ship **Arunika** across a procedural star map: eight planets, three
stations and a drifting asteroid belt. Scan every world to fill the discovery log, mine the
belt for Helium-3, Titanium and Air Es, and keep your fuel topped up at the stations — run
dry and the mission ends. Three ancient artefacts sleep on the farthest worlds. Recover all
three to complete the expedition. Guard drones patrol two of the planets, and the asteroid
storm does not forgive a careless pilot.

## How to play

| Key | Action |
| --- | --- |
| W A S D / arrow keys | Thrust (the ship drifts — plan your burns) |
| Mouse | Aim — click to fire |
| E | Scan / dock when a body is in range |
| L | Open or close the discovery log |
| P | Pause |
| M | Mute |
| R | Restart the mission |

Serve `game/` with any static server and open `index.html` in a desktop browser:

```sh
python3 -m http.server 8080 --directory game
```

## Screenshots

`?shot=1` cover (ship at the ringed planet Vireo) · `?shot=2` mining the belt ·
`?shot=3` discovery log open · `?shot=4` victory over the full map.

## Hand-in

`main.ts` at the repository root copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
