# Gobble Dash — The Great Turkey Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/aldayy20/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/aldayy20/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A complete original turkey escape game for the [make.fun best turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01). Pip the turkey has 1,800 metres to run — from the farmyard, through the cornfield, past the kitchen oven — before Thanksgiving dinner. Farmer Bram is right behind her, and the carving knives are already flying.

No engine, no library, no network request: a 2D canvas game in plain ES modules, with synthesised WebAudio sound.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). Press Enter or click to run.

| Control | Action |
| --- | --- |
| Space / ↑ / W / click | Jump |
| ↓ / S (near hay or corn) | Hide from the farmer |
| Shift | Dash (3 s cooldown) |
| ← / → | Slow down / speed up a little |
| P or Esc | Pause |
| M | Mute |
| Enter | Start / restart |

## The escape

1. **Farmyard (0–600 m).** Jump fences and hay bales, eat corn, keep ahead of Bram. Haystacks are good hiding spots.
2. **Cornfield (600–1,200 m).** Taller corn to hide in, more knives, a scarecrow watching.
3. **Kitchen (1,200–1,800 m).** Jump the glowing ovens, time the swinging carving knife, reach the open window — and the forest beyond.

Farmer Bram strolls, spots, charges and searches: stay in the open too long and his suspicion fills — then he runs. Hide to lose him, but do not wait too long, or he walks right up to your haystack. Three lives; a hit costs one and scatters feathers.

## Files

- `game/` — the game (11 modules, one clear job per file).
- `main.ts` — handover to `/output` (copies `game/` + `screenshots/`, writes `dossier.json`).
- `serve.ts` — local static server for `game/`.
- `shots.json` — the 4 screenshot scenes.
- `screenshots/` — 4 real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `README.md`, `LICENSE` (MIT, SPDX first line).
